<?php
/**
 * TẬP LỆNH KIỂM THỬ TỰ ĐỘNG HỆ THỐNG DỊCH TỰ ĐỘNG (AUTO I18N)
 * Chạy từ dòng lệnh CLI:
 * E:\laragon\bin\php\php-8.3.36-Win32-vs16-x64\php.exe tests/test_i18n.php
 */

error_reporting(E_ALL);
ini_set('display_errors', '1');

require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/translator.php';

$testsPassed = 0;
$testsFailed = 0;

function assert_i18n(string $name, bool $condition, string $detail = ''): void
{
    global $testsPassed, $testsFailed;
    if ($condition) {
        echo "  [PASS] {$name}\n";
        $testsPassed++;
    } else {
        echo "  [FAIL] {$name}" . ($detail ? " — {$detail}" : '') . "\n";
        $testsFailed++;
    }
}

echo "====================================================================\n";
echo "   BẮT ĐẦU KIỂM THỬ HỆ THỐNG DỊCH TỰ ĐỘNG (AUTO I18N)\n";
echo "====================================================================\n\n";

// ---------------------------------------------------------------------
// TEST 1: Kiểm tra bộ lọc i18n_should_skip()
// ---------------------------------------------------------------------
echo "[1] KIỂM TRA BỘ LỌC CHUỖI KHÔNG CẦN DỊCH (i18n_should_skip)...\n";

assert_i18n("Bỏ qua email (hotro@datsanbmt24h.vn)", i18n_should_skip('hotro@datsanbmt24h.vn') === true);
assert_i18n("Bỏ qua URL (https://datsanbmt24h.vn/tim-san)", i18n_should_skip('https://datsanbmt24h.vn/tim-san') === true);
assert_i18n("Bỏ qua đường dẫn nội bộ (/tai-khoan)", i18n_should_skip('/tai-khoan') === true);
assert_i18n("Bỏ qua mã ưu đãi (QUAY50K)", i18n_should_skip('QUAY50K') === true);
assert_i18n("Bỏ qua mã ưu đãi (TANG20K)", i18n_should_skip('TANG20K') === true);
assert_i18n("Bỏ qua mã đơn hàng (#BMT20261204-9222)", i18n_should_skip('#BMT20261204-9222') === true);
assert_i18n("Bỏ qua ký hiệu 2 chữ in hoa (ĐL)", i18n_should_skip('ĐL') === true);
assert_i18n("Bỏ qua ký hiệu 2 chữ in hoa (TH)", i18n_should_skip('TH') === true);
assert_i18n("Bỏ qua chuỗi chỉ có số/tiền (180.000đ)", i18n_should_skip('180.000đ') === true);
assert_i18n("KHÔNG bỏ qua văn bản giao diện tiếng Việt bình thường", i18n_should_skip('Đặt sân bóng đá ngay hôm nay') === false);
assert_i18n("KHÔNG bỏ qua câu có số động (Còn 15 phút giữ chỗ)", i18n_should_skip('Còn 15 phút giữ chỗ') === false);

// ---------------------------------------------------------------------
// TEST 2: Kiểm tra che số thông minh i18n_mask_numbers() / unmask
// ---------------------------------------------------------------------
echo "\n[2] KIỂM TRA CHE SỐ THÔNG MINH (i18n_mask_numbers / unmask)...\n";

$tokens1 = [];
$maskedBrand = i18n_mask_numbers('Đặt Sân BMT 24H tặng mã QUAY50K', $tokens1);
assert_i18n("Giữ nguyên BMT 24H không che nhầm 24H, giữ nguyên QUAY50K", str_contains($maskedBrand, 'QUAY50K') && !str_contains($maskedBrand, 'QUAY{{'));

$tokensEmail = [];
$maskedEmail = i18n_mask_numbers('Liên hệ hotro@datsanbmt24h.vn hoặc đơn #BMT20261204-9222', $tokensEmail);
assert_i18n("Giữ nguyên email hotro@datsanbmt24h.vn không bị tách số", str_contains($maskedEmail, 'hotro@datsanbmt24h.vn'));
assert_i18n("Giữ nguyên mã đơn #BMT20261204-9222 không bị tách số", str_contains($maskedEmail, '#BMT20261204-9222'));

$tokensPrice = [];
$maskedPrice = i18n_mask_numbers('Giá sân 300.000đ cho 15 phút, còn 6 ngày 22:58:00', $tokensPrice);
assert_i18n("Che đúng giá 300.000đ, số 15 và đồng hồ 6 ngày 22:58:00", $maskedPrice === 'Giá sân {{0}} cho {{1}} phút, còn {{2}} ngày {{3}}');
$restoredPrice = i18n_unmask_numbers('Court price {{0}} for {{1}} minutes, {{2}} days {{3}} left', $tokensPrice, array_keys($tokensPrice));
assert_i18n("Trả đúng giá trị gốc khi unmask", $restoredPrice === 'Court price 300.000đ for 15 minutes, 6 days 22:58:00 left');
assert_i18n("Unmask từ chối bản dịch làm mất placeholder (trả về null)", i18n_unmask_numbers('Missing placeholder', $tokensPrice, array_keys($tokensPrice)) === null);

$tokensDay = [];
assert_i18n("Không che số của ngày trong tuần (Thứ 3)", i18n_mask_numbers('Tối Thứ 3 và thứ 6, còn 2 chỗ', $tokensDay) === 'Tối Thứ 3 và thứ 6, còn {{0}} chỗ');
assert_i18n("Bỏ dấu tên riêng (Đắk Lắk -> Dak Lak)", i18n_romanize('Buôn Ma Thuột, Đắk Lắk') === 'Buon Ma Thuot, Dak Lak');
assert_i18n("Nhận ra tên riêng, không nhầm với câu thường", i18n_is_proper_name('Trần Thu Hà') && !i18n_is_proper_name('Đặt sân ngay'));
assert_i18n("Dịch được đoạn văn dài hơn 600 ký tự", i18n_should_skip(str_repeat('đặt sân ', 100)) === false);
$batches = i18n_batches(array_fill(0, 5, str_repeat('a', 1500)), 40);
assert_i18n("Chia lô AI theo tổng số ký tự", count($batches) === 3 && count($batches[0]) === 2);

// ---------------------------------------------------------------------
// TEST 3: Kiểm tra endpoint api/i18n.php?action=dump&rev=...
// ---------------------------------------------------------------------
echo "\n[3] KIỂM TRA ENDPOINT API/I18N.PHP (DUMP & REVISION)...\n";

$phpBin = 'E:\laragon\bin\php\php-8.3.36-Win32-vs16-x64\php.exe';
if (!is_file($phpBin)) {
    $phpBin = PHP_BINARY;
}

$currentRev = i18n_revision('en');
$cmdDumpFull = '"' . $phpBin . '" -r "$_GET=[\'action\'=>\'dump\',\'lang\'=>\'en\']; require \'' . addslashes(__DIR__ . '/../api/i18n.php') . '\';"';
$jsonFull = json_decode((string) shell_exec($cmdDumpFull), true);
assert_i18n("API action=dump trả về JSON ok = true", ($jsonFull['ok'] ?? false) === true);
assert_i18n("API action=dump trả về rev khớp i18n_revision('en')", ($jsonFull['data']['rev'] ?? '') === $currentRev);
assert_i18n("API action=dump trả về map bản dịch", is_array($jsonFull['data']['map'] ?? null) && count($jsonFull['data']['map']) > 0);

$cmdDumpRev = '"' . $phpBin . '" -r "$_GET=[\'action\'=>\'dump\',\'lang\'=>\'en\',\'rev\'=>\'' . addslashes($currentRev) . '\']; require \'' . addslashes(__DIR__ . '/../api/i18n.php') . '\';"';
$jsonRev = json_decode((string) shell_exec($cmdDumpRev), true);
assert_i18n("API action=dump với rev trùng khớp trả về unchanged = true", ($jsonRev['data']['unchanged'] ?? false) === true);
assert_i18n("API action=dump khi unchanged không gửi lại map lớn", !isset($jsonRev['data']['map']));

// ---------------------------------------------------------------------
// TEST 4: Kiểm tra dịch tự động chuỗi mới qua AI + lưu cache + dọn dẹp
// ---------------------------------------------------------------------
echo "\n[4] KIỂM TRA DỊCH TỰ ĐỘNG CHUỖI MỚI (LIVE AI + CACHE)...\n";

$testPhrase = 'Kiểm tra nút đặt sân nhanh trong tuần';
// Đảm bảo chuỗi chưa tồn tại trước khi test
q('DELETE FROM i18n_translations WHERE lang = ? AND source_hash = ?', ['en', i18n_hash($testPhrase)]);

$cfg = chatbot_status();
if (!empty($cfg['configured']) && i18n_auto_enabled() && i18n_ai_enabled()) {
    $resLive = i18n_translate([$testPhrase], 'en');
    $translatedText = $resLive['map'][$testPhrase] ?? '';
    assert_i18n("Chuỗi mới được AI tự động dịch sang tiếng Anh", $translatedText !== '' && mb_strtolower($translatedText, 'UTF-8') !== mb_strtolower($testPhrase, 'UTF-8'));

    // Xác nhận đã được ghi vào bảng CSDL i18n_translations
    $dbCached = i18n_cache_get([$testPhrase], 'en');
    assert_i18n("Bản dịch mới được tự lưu vào bảng i18n_translations", ($dbCached[$testPhrase] ?? '') === $translatedText);

    // Lần gọi thứ 2 lấy ngay từ cache (nhanh, không phụ thuộc AI)
    $t0 = microtime(true);
    $resCached = i18n_translate([$testPhrase], 'en');
    $msCached = (int) round((microtime(true) - $t0) * 1000);
    assert_i18n("Lần gọi thứ 2 lấy từ cache (<100ms)", ($resCached['map'][$testPhrase] ?? '') === $translatedText && $msCached < 100);

    // Dọn dẹp key test để không làm bẩn CSDL
    q('DELETE FROM i18n_translations WHERE lang = ? AND source_hash = ?', ['en', i18n_hash($testPhrase)]);
} else {
    echo "  [SKIP] Bỏ qua test AI trực tiếp do chưa cấu hình API key hoặc đang tắt auto i18n.\n";
}

echo "\n====================================================================\n";
echo "   KẾT QUẢ KIỂM THỬ I18N: {$testsPassed} PASS / {$testsFailed} FAIL\n";
echo "====================================================================\n";

if ($testsFailed > 0) {
    exit(1);
}
exit(0);
