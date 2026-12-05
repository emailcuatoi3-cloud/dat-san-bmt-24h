<?php
/**
 * Module: Dịch tự động đa ngôn ngữ (Auto i18n)
 *
 * Kiến trúc 3 tầng, mục tiêu: THÊM TEXT MỚI KHÔNG CẦN SỬA CODE.
 *   Tầng 1 — Từ điển tĩnh (assets/js/i18n/*.js): bản dịch tinh chỉnh tay, ưu tiên cao nhất.
 *   Tầng 2 — Cache CSDL (bảng i18n_translations): dịch 1 lần rồi dùng mãi, không tốn phí AI lần sau.
 *   Tầng 3 — AI (Gemini / OpenAI / DeepSeek): gặp chuỗi lạ thì tự dịch theo lô rồi ghi vào Tầng 2.
 *
 * Quản trị viên có thể sửa lại bản dịch máy trong bảng i18n_translations (đặt source='manual'
 * để bản dịch đó không bao giờ bị AI ghi đè).
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/chatbot.php';

/** Các ngôn ngữ đích được phép (vi là ngôn ngữ gốc nên không cần dịch). */
function i18n_supported_langs(): array
{
    return ['en'];
}

function i18n_normalize_lang(string $lang): string
{
    $lang = strtolower(trim($lang));
    return in_array($lang, i18n_supported_langs(), true) ? $lang : '';
}

/** Chuẩn hoá chuỗi nguồn: gộp khoảng trắng để mọi biến thể cùng trỏ về 1 bản dịch. */
function i18n_normalize_text(string $text): string
{
    return trim(preg_replace('/\s+/u', ' ', $text) ?? '');
}

function i18n_hash(string $text): string
{
    return sha1($text);
}

/** Tạo bảng cache bản dịch (chạy 1 lần, idempotent). */
function ensure_i18n_schema(): void
{
    static $done = false;
    if ($done) return;
    $done = true;

    try {
        db()->exec("CREATE TABLE IF NOT EXISTS `i18n_translations` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `lang` VARCHAR(8) NOT NULL,
            `source_hash` CHAR(40) NOT NULL,
            `source_text` TEXT NOT NULL,
            `target_text` TEXT NOT NULL,
            `origin` VARCHAR(10) NOT NULL DEFAULT 'ai',
            `hits` INT UNSIGNED NOT NULL DEFAULT 1,
            `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_i18n_lang_hash` (`lang`, `source_hash`),
            KEY `idx_i18n_lang_origin` (`lang`, `origin`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    } catch (Throwable $t) {
        error_log('ensure_i18n_schema: ' . $t->getMessage());
    }
}

/**
 * Chuỗi KHÔNG cần dịch (tránh tốn lượt gọi AI và tránh phá dữ liệu).
 * Gồm: số, tiền, giờ, ngày, email, URL, mã code, chuỗi quá dài, chuỗi không có chữ cái.
 */
function i18n_should_skip(string $text): bool
{
    $t = i18n_normalize_text($text);
    if ($t === '') return true;

    $len = mb_strlen($t, 'UTF-8');
    if ($len < 2 || $len > 600) return true;

    // Không chứa chữ cái nào (chỉ số, ký hiệu, emoji...)
    if (!preg_match('/\p{L}/u', $t)) return true;

    // Số + đơn vị / giờ / ngày / tiền
    if (preg_match('/^[\d\s.,:\/+\-%đ]+$/u', $t)) return true;
    if (preg_match('/^\d{1,2}:\d{2}(\s*[-–]\s*\d{1,2}:\d{2})?$/u', $t)) return true;
    if (preg_match('/^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/u', $t)) return true;

    // Email, URL, đường dẫn, biến template
    if (preg_match('/^[\w.+-]+@[\w.-]+\.\w+$/u', $t)) return true;
    if (preg_match('#^(https?://|/|\./|\.\./|www\.)#u', $t)) return true;
    if (preg_match('/^[{<\[].*[}>\]]$/u', $t) && !preg_match('/\s/u', $t)) return true;

    // Mã ưu đãi, mã đơn, ký hiệu viết tắt 2 chữ in hoa (QUAY50K, #BMT20261204-9222, ĐL, TH)
    if (preg_match('/^#?[A-Z0-9][A-Z0-9_-]{1,23}$/', $t)) return true;
    if (preg_match('/^\p{Lu}{2}$/u', $t)) return true;

    // Tên riêng của hệ thống, không dịch
    static $brand = ['Đặt Sân BMT 24H', 'BMT 24H', 'DatSanBMT', 'VietQR', 'MB Bank', 'Google', 'Facebook', 'Zalo'];
    if (in_array($t, $brand, true)) return true;

    return false;
}

/** Bật/tắt toàn bộ cơ chế dịch tự động. */
function i18n_auto_enabled(): bool
{
    $v = system_setting('i18n_auto', '');
    if ($v !== '') return $v !== '0';
    return !defined('I18N_AUTO_TRANSLATE') || I18N_AUTO_TRANSLATE;
}

/** Bật/tắt riêng tầng AI (tắt thì chỉ dùng cache đã có). */
function i18n_ai_enabled(): bool
{
    $v = system_setting('i18n_ai', '');
    if ($v !== '') return $v !== '0';
    return !defined('I18N_AI_TRANSLATE') || I18N_AI_TRANSLATE;
}

/* =====================================================================
 *  TẦNG FILE: database/i18n/<lang>.json
 *  Đây là nơi lưu bản dịch DÙNG CHUNG CẢ NHÓM, commit lên git được.
 *  Ai chạy web có khóa AI thì bản dịch mới tự ghi vào file này; commit file đó
 *  là cả nhóm pull về có ngay bản dịch, không cần khóa AI, không cần sửa CSDL.
 *  Muốn sửa một câu dịch sai: mở file sửa tay rồi commit (file luôn thắng CSDL).
 * ===================================================================== */

function i18n_file_path(string $lang): string
{
    $safe = preg_replace('/[^a-z0-9_-]/', '', strtolower($lang)) ?: 'en';
    return __DIR__ . '/../database/i18n/' . $safe . '.json';
}

/** Đọc file bản dịch (cache trong 1 request). */
function i18n_file_load(string $lang, bool $fresh = false): array
{
    static $cache = [];
    if (!$fresh && isset($cache[$lang])) return $cache[$lang];

    $path = i18n_file_path($lang);
    $map = [];
    if (is_file($path)) {
        $raw = @file_get_contents($path);
        $decoded = $raw ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            foreach ($decoded as $k => $v) {
                if (is_string($k) && is_string($v) && $k !== '' && $v !== '') $map[$k] = $v;
            }
        }
    }
    $cache[$lang] = $map;
    return $map;
}

/**
 * Ghi thêm bản dịch vào file. Có khoá file + đọc lại trước khi ghi nên nhiều
 * người chạy cùng lúc không ghi đè lên nhau. Sắp xếp theo khoá để git diff gọn.
 */
function i18n_file_save_many(array $pairs, string $lang, bool $overwrite = false): void
{
    $pairs = array_filter($pairs, fn($v) => is_string($v) && trim($v) !== '');
    if (!$pairs) return;

    $path = i18n_file_path($lang);
    $dir = dirname($path);
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        error_log('i18n: không tạo được thư mục ' . $dir);
        return;
    }

    $handle = @fopen($path, 'c+');
    if (!$handle) {
        error_log('i18n: không mở được file ' . $path);
        return;
    }
    try {
        if (!flock($handle, LOCK_EX)) return;

        $existing = [];
        $raw = stream_get_contents($handle);
        if ($raw !== false && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) $existing = $decoded;
        }

        foreach ($pairs as $src => $dst) {
            if (!$overwrite && isset($existing[$src])) continue; // không đè bản sửa tay
            $existing[$src] = trim($dst);
        }
        ksort($existing, SORT_NATURAL | SORT_FLAG_CASE);

        $json = json_encode($existing, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) return;

        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, $json . "\n");
        fflush($handle);
        i18n_file_load($lang, true); // làm mới cache trong request
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

/** Xoá bản dịch khỏi file (dùng khi cần dịch lại). */
function i18n_file_forget(string $lang, ?string $source = null): void
{
    $path = i18n_file_path($lang);
    if (!is_file($path)) return;

    $handle = @fopen($path, 'c+');
    if (!$handle) return;
    try {
        if (!flock($handle, LOCK_EX)) return;
        $map = [];
        if ($source !== null) {
            $raw = stream_get_contents($handle);
            $decoded = $raw ? json_decode($raw, true) : null;
            if (is_array($decoded)) {
                $map = $decoded;
                unset($map[i18n_normalize_text($source)]);
            }
        }
        $json = json_encode($map, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, ($json === false ? '{}' : $json) . "\n");
        fflush($handle);
        i18n_file_load($lang, true);
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

/** Tra cache CSDL cho một danh sách chuỗi. Trả về map [chuỗi gốc => bản dịch]. */
function i18n_cache_get(array $texts, string $lang): array
{
    ensure_i18n_schema();
    $map = [];

    // Tầng file (dùng chung cả nhóm) được ưu tiên trước CSDL cục bộ
    $fileMap = i18n_file_load($lang);
    $byHash = [];
    foreach ($texts as $raw) {
        $t = i18n_normalize_text((string) $raw);
        if ($t === '') continue;
        if (isset($fileMap[$t])) { $map[$t] = $fileMap[$t]; continue; }
        $byHash[i18n_hash($t)] = $t;
    }
    if (!$byHash) return $map;

    $hashes = array_keys($byHash);
    foreach (array_chunk($hashes, 200) as $chunk) {
        $ph = implode(',', array_fill(0, count($chunk), '?'));
        $rows = q_all(
            "SELECT source_hash, target_text FROM i18n_translations WHERE lang = ? AND source_hash IN ($ph)",
            array_merge([$lang], $chunk)
        );
        foreach ($rows as $r) {
            $src = $byHash[$r['source_hash']] ?? null;
            if ($src !== null) $map[$src] = $r['target_text'];
        }
    }
    return $map;
}

/** Ghi một bản dịch vào cache. Không ghi đè bản dịch do người sửa tay (origin='manual'). */
function i18n_cache_put(string $source, string $target, string $lang, string $origin = 'ai'): void
{
    ensure_i18n_schema();
    $source = i18n_normalize_text($source);
    $target = trim($target);
    if ($source === '' || $target === '') return;

    try {
        q(
            "INSERT INTO i18n_translations (lang, source_hash, source_text, target_text, origin)
             VALUES (?,?,?,?,?)
             ON DUPLICATE KEY UPDATE
                target_text = IF(origin = 'manual', target_text, VALUES(target_text)),
                origin      = IF(origin = 'manual', 'manual', VALUES(origin)),
                hits        = hits + 1",
            [$lang, i18n_hash($source), $source, $target, $origin]
        );
    } catch (Throwable $t) {
        error_log('i18n_cache_put: ' . $t->getMessage());
    }
}

/** Xuất toàn bộ cache của một ngôn ngữ để client nạp sẵn (warm start). */
function i18n_dump(string $lang, int $limit = 4000): array
{
    ensure_i18n_schema();
    $rows = q_all(
        "SELECT source_text, target_text FROM i18n_translations WHERE lang = ? ORDER BY hits DESC, id ASC LIMIT " . max(1, min(20000, $limit)),
        [$lang]
    );
    $map = [];
    foreach ($rows as $r) {
        $map[$r['source_text']] = $r['target_text'];
    }
    // File dùng chung ghi đè CSDL cục bộ
    return array_merge($map, i18n_file_load($lang));
}

/** Phiên bản cache (để client biết khi nào cần tải lại bản dump). */
function i18n_revision(string $lang): string
{
    ensure_i18n_schema();
    $row = q_one("SELECT COUNT(*) AS total, COALESCE(MAX(updated_at), '') AS last FROM i18n_translations WHERE lang = ?", [$lang]);
    $path = i18n_file_path($lang);
    $fileStamp = is_file($path) ? (string) filemtime($path) . ':' . (string) filesize($path) : '0';
    return substr(md5(($row['total'] ?? '0') . '|' . ($row['last'] ?? '') . '|' . $fileStamp), 0, 12);
}

/** Thuật ngữ bắt buộc, giữ cho bản dịch máy nhất quán với từ điển tay. */
function i18n_glossary(string $lang): string
{
    if ($lang !== 'en') return '';
    return implode("\n", [
        'sân = court (sân bóng đá = football pitch, sân cầu lông = badminton court)',
        'đặt sân = book a court; đơn sân = booking',
        'chủ sân = court owner; quản trị = admin; khách = guest',
        'khung giờ = time slot; giờ vàng = peak hours',
        'cọc = deposit; hoàn tiền = refund; ví voucher = voucher wallet',
        'ưu đãi = promotion; vòng quay = lucky wheel; mã giảm giá = discount code',
        'vé QR = QR ticket; đánh giá = review; thông báo = notification',
        'địa danh tiếng Anh không dấu: Buôn Ma Thuột = Buon Ma Thuot, Đắk Lắk = Dak Lak; giữ nguyên thương hiệu: Đặt Sân BMT 24H, VietQR, MB Bank',
    ]);
}

/**
 * Che mọi con số (tiền, giờ, ngày, phần trăm) bằng placeholder {{n}} trước khi gửi AI.
 * AI hay "dịch" luôn định dạng số kiểu Việt: 300.000đ -> 300,0 VND. Che đi thì số về
 * nguyên vẹn, việc đổi sang 300,000 VND để client tự làm bằng quy tắc cố định.
 */
function i18n_mask_numbers(string $text, array &$tokens): string
{
    $index = count($tokens);
    return preg_replace_callback(
        // Chuỗi số phải đứng độc lập (không nằm trong mã code/email như BMT24H, QUAY50K, hotro@datsanbmt24h.vn),
        // kết thúc bằng chữ số và đơn vị tiền chỉ tính khi không có chữ cái theo sau.
        '/(?<![\p{L}\d@#_-])\d(?:[\d.,:\/]*\d)?(?:\s*(?:đ|VNĐ|VND|%)(?!\p{L}))?(?![\p{L}\d@_-])/u',
        function ($m) use (&$tokens, &$index) {
            $key = '{{' . $index . '}}';
            $tokens[$key] = $m[0];
            $index++;
            return $key;
        },
        $text
    ) ?? $text;
}

/** Trả số thật về chỗ cũ. Thiếu placeholder nào thì coi như bản dịch hỏng. */
function i18n_unmask_numbers(string $text, array $tokens, array $usedKeys): ?string
{
    foreach ($usedKeys as $key) {
        if (!str_contains($text, $key)) return null; // AI làm mất số -> bỏ bản dịch này
    }
    foreach ($tokens as $key => $value) {
        $text = str_replace($key, $value, $text);
    }
    return $text;
}

/**
 * Gọi AI dịch một lô chuỗi. Trả về map [chuỗi gốc => bản dịch].
 * Lô lỗi thì trả về mảng rỗng (giao diện tự giữ nguyên tiếng Việt, không vỡ).
 */
function i18n_ai_translate(array $texts, string $lang): array
{
    $texts = array_values(array_unique(array_filter(array_map('i18n_normalize_text', $texts), fn($t) => $t !== '')));
    if (!$texts) return [];

    $cfg = chatbot_status();
    $provider = $cfg['provider'] ?? 'gemini';
    if (empty($cfg['configured'])) return [];

    $settings = system_settings_all();
    $apiKey = !empty($settings['ai_api_key']) ? trim($settings['ai_api_key']) : (defined('CHATBOT_API_KEY') ? CHATBOT_API_KEY : '');
    $model = $cfg['model'] ?? '';
    $baseUrl = $cfg['base_url'] ?? '';
    if ($apiKey === '') return [];

    $langName = $lang === 'en' ? 'English' : $lang;

    // Che số trước khi gửi, mỗi dòng giữ danh sách placeholder của riêng nó
    $tokens = [];
    $lineKeys = [];
    $items = [];
    foreach ($texts as $i => $t) {
        if (preg_match_all('/\{\{\d+\}\}/', $t, $found)) {
            // Client đã che số sẵn -> giữ nguyên, chỉ kiểm tra AI có làm mất placeholder không
            $lineKeys[$i] = array_values(array_unique($found[0]));
            $items[] = ($i + 1) . '. ' . $t;
            continue;
        }
        $before = array_keys($tokens);
        $masked = i18n_mask_numbers($t, $tokens);
        $lineKeys[$i] = array_values(array_diff(array_keys($tokens), $before));
        $items[] = ($i + 1) . '. ' . $masked;
    }

    $prompt = implode("\n", [
        "You translate UI strings of a Vietnamese sports-court booking website into {$langName}.",
        '',
        'RULES:',
        '- Translate each numbered line. Keep the SAME numbering in your answer.',
        '- Natural, short UI wording (button/label/toast style). No extra explanation.',
        '- Placeholders like {{0}} {{1}} are numbers/prices. Copy them EXACTLY, never edit, reformat or drop them.',
        '- Keep punctuation and emoji as-is.',
        '- Keep proper nouns untranslated.',
        '- If a line is already in ' . $langName . ', repeat it unchanged.',
        '',
        'GLOSSARY (must follow):',
        i18n_glossary($lang),
        '',
        'Answer with ONLY a JSON object mapping the line number (as string) to the translation.',
        'Example: {"1":"Home","2":"Book a court"}',
        '',
        'LINES:',
        implode("\n", $items),
    ]);

    $raw = null;
    if ($provider === 'openai') {
        $raw = call_openai_api($apiKey, $model ?: 'gpt-4o-mini', [
            'model' => $model ?: 'gpt-4o-mini',
            'messages' => [['role' => 'user', 'content' => $prompt]],
            'temperature' => 0.1,
        ], $baseUrl);
    } elseif ($provider === 'deepseek') {
        $dsPayload = [
            'model' => $model ?: 'deepseek-chat',
            'messages' => [['role' => 'user', 'content' => $prompt]],
            'temperature' => 0.1,
            'max_tokens' => 2048,
        ];
        if (!str_contains((string)$model, 'reasoner')) {
            $dsPayload['thinking'] = ['type' => 'disabled'];
        }
        $raw = call_deepseek_api($apiKey, $model ?: 'deepseek-chat', $dsPayload, $baseUrl);
    } else {
        $raw = call_gemini_api($apiKey, $model ?: 'gemini-flash-lite-latest', [
            'contents' => [['role' => 'user', 'parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'temperature' => 0.1,
                'maxOutputTokens' => 4096,
                'responseMimeType' => 'application/json',
            ],
        ]);
    }
    if (!is_string($raw) || trim($raw) === '') return [];

    // Bóc khối ```json ... ``` nếu model trả kèm
    $clean = trim($raw);
    if (preg_match('/\{.*\}/s', $clean, $m)) $clean = $m[0];
    $decoded = json_decode($clean, true);
    if (!is_array($decoded)) return [];

    $out = [];
    foreach ($decoded as $key => $value) {
        $idx = (int) $key - 1;
        if ($idx < 0 || !isset($texts[$idx]) || !is_string($value)) continue;
        $value = trim($value);
        if ($value === '') continue;
        $restored = i18n_unmask_numbers($value, $tokens, $lineKeys[$idx] ?? []);
        if ($restored === null) continue; // AI làm hỏng số -> giữ nguyên tiếng Việt
        // Không cache vĩnh viễn trường hợp AI lặp lại nguyên văn tiếng Việt có dấu
        if ($lang === 'en'
            && preg_match('/[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/iu', $texts[$idx])
            && mb_strtolower($restored, 'UTF-8') === mb_strtolower($texts[$idx], 'UTF-8')) {
            continue;
        }
        $out[$texts[$idx]] = $restored;
    }
    return $out;
}

/** Giới hạn số chuỗi mới được dịch bằng AI trong mỗi phiên / mỗi phút (chống lạm dụng). */
function i18n_rate_allow(int $count): int
{
    $maxPerMinute = defined('I18N_AI_MAX_PER_MINUTE') ? (int) I18N_AI_MAX_PER_MINUTE : 300;
    $now = time();
    $bucket = $_SESSION['i18n_rate'] ?? ['at' => $now, 'used' => 0];
    if ($now - (int) $bucket['at'] >= 60) {
        $bucket = ['at' => $now, 'used' => 0];
    }
    $left = max(0, $maxPerMinute - (int) $bucket['used']);
    $take = min($count, $left);
    $bucket['used'] = (int) $bucket['used'] + $take;
    $_SESSION['i18n_rate'] = $bucket;
    return $take;
}

/**
 * Hàm chính: dịch danh sách chuỗi sang $lang.
 * Trả về ['map' => [gốc => dịch], 'missing' => [...chuỗi chưa dịch được]]
 */
function i18n_translate(array $texts, string $lang): array
{
    $lang = i18n_normalize_lang($lang);
    if ($lang === '' || !i18n_auto_enabled()) {
        return ['map' => [], 'missing' => [], 'limited' => false];
    }

    $clean = [];
    foreach ($texts as $raw) {
        $t = i18n_normalize_text((string) $raw);
        if ($t === '' || i18n_should_skip($t)) continue;
        $clean[$t] = true;
    }
    $clean = array_keys($clean);
    if (!$clean) return ['map' => [], 'missing' => [], 'limited' => false];

    $maxInput = defined('I18N_MAX_TEXTS_PER_REQUEST') ? (int) I18N_MAX_TEXTS_PER_REQUEST : 120;
    if (count($clean) > $maxInput) $clean = array_slice($clean, 0, $maxInput);

    // Tầng 2: cache
    $map = i18n_cache_get($clean, $lang);
    $missing = array_values(array_diff($clean, array_keys($map)));
    if (!$missing) return ['map' => $map, 'missing' => [], 'limited' => false];

    // Tầng 3: AI
    if (!i18n_ai_enabled()) return ['map' => $map, 'missing' => $missing, 'limited' => true];

    $allowed = i18n_rate_allow(count($missing));
    if ($allowed <= 0) return ['map' => $map, 'missing' => $missing, 'limited' => true];
    $todo = array_slice($missing, 0, $allowed);
    // Vượt hạn mức: phần còn lại sẽ được xin dịch lại ở lượt sau, không coi là "không dịch được"
    $limited = $allowed < count($missing);

    $batchSize = defined('I18N_AI_BATCH_SIZE') ? max(5, (int) I18N_AI_BATCH_SIZE) : 40;
    $fresh = [];
    $hadAiFailure = false;
    foreach (array_chunk($todo, $batchSize) as $chunk) {
        $translated = i18n_ai_translate($chunk, $lang);
        if (empty($translated) && !empty($chunk)) {
            $hadAiFailure = true;
        }
        foreach ($translated as $src => $dst) {
            i18n_cache_put($src, $dst, $lang, 'ai');
            $map[$src] = $dst;
            $fresh[$src] = $dst;
        }
    }
    // Ghi vào file dùng chung để commit lên git cho cả nhóm
    i18n_file_save_many($fresh, $lang);

    return [
        'map' => $map,
        'missing' => array_values(array_diff($clean, array_keys($map))),
        'limited' => $limited || $hadAiFailure,
    ];
}