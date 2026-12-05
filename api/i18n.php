<?php
/**
 * API Dịch tự động (Auto i18n)
 *
 *  GET  /api/i18n.php?action=dump&lang=en        -> toàn bộ bản dịch đã cache (nạp sẵn cho client)
 *  POST /api/i18n.php?action=translate           -> { lang, texts: [...] } dịch các chuỗi mới
 *  POST /api/i18n.php?action=set    (admin)      -> { lang, source, target } sửa bản dịch thủ công
 *  POST /api/i18n.php?action=forget (admin)      -> { lang, source } xoá 1 bản dịch để dịch lại
 */

require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/translator.php';

run_api([
    // Nạp sẵn cache bản dịch -> lần sau khách vào là đổi ngôn ngữ tức thì, không chờ AI
    'dump' => function () {
        $lang = i18n_normalize_lang((string) ($_GET['lang'] ?? in_str('lang')));
        if ($lang === '') return ['lang' => '', 'rev' => '', 'map' => new stdClass()];

        $rev = i18n_revision($lang);
        $enabled = i18n_auto_enabled();
        $clientRev = trim((string) ($_GET['rev'] ?? in_str('rev')));
        if ($clientRev !== '' && $clientRev === $rev) {
            return [
                'lang' => $lang,
                'rev' => $rev,
                'enabled' => $enabled,
                'unchanged' => true,
            ];
        }

        return [
            'lang' => $lang,
            'rev' => $rev,
            'enabled' => $enabled,
            'map' => i18n_dump($lang),
        ];
    },

    // Dịch các chuỗi client gặp mà chưa có bản dịch
    'translate' => function () {
        $lang = i18n_normalize_lang(in_str('lang'));
        if ($lang === '') return ['lang' => '', 'map' => new stdClass(), 'missing' => [], 'limited' => false];

        $texts = in_arr('texts');
        $texts = array_filter(array_map(fn($t) => is_scalar($t) ? (string) $t : '', $texts), fn($t) => $t !== '');

        $result = i18n_translate(array_values($texts), $lang);

        return [
            'lang' => $lang,
            'rev' => i18n_revision($lang),
            'map' => $result['map'] ?: new stdClass(),
            'missing' => $result['missing'],
            // limited = true: do hạn mức / AI đang tắt, client sẽ thử lại sau chứ không bỏ hẳn
            'limited' => (bool) ($result['limited'] ?? false),
        ];
    },

    // Quản trị viên sửa lại bản dịch máy (origin='manual' sẽ không bị AI ghi đè)
    'set' => function () {
        api_require_admin('ai');
        $lang = i18n_normalize_lang(in_str('lang'));
        $source = in_str('source');
        $target = in_str('target');
        if ($lang === '' || $source === '' || $target === '') fail('Thiếu lang, source hoặc target.');

        i18n_cache_put($source, $target, $lang, 'manual');
        // Ghi đè vào file dùng chung để bản sửa tay theo git về cho cả nhóm
        i18n_file_save_many([i18n_normalize_text($source) => $target], $lang, true);
        return ['ok' => true, 'rev' => i18n_revision($lang)];
    },

    // Xoá bản dịch để hệ thống dịch lại từ đầu
    'forget' => function () {
        api_require_admin('ai');
        ensure_i18n_schema();
        $lang = i18n_normalize_lang(in_str('lang'));
        $source = in_str('source');
        if ($lang === '') fail('Thiếu lang.');

        if ($source === '') {
            q('DELETE FROM i18n_translations WHERE lang = ? AND origin = ?', [$lang, 'ai']);
            i18n_file_forget($lang);
        } else {
            q('DELETE FROM i18n_translations WHERE lang = ? AND source_hash = ?', [$lang, i18n_hash(i18n_normalize_text($source))]);
            i18n_file_forget($lang, $source);
        }
        return ['ok' => true, 'rev' => i18n_revision($lang)];
    },
]);