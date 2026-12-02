<?php
/**
 * TEST SUITE: KIỂM THỬ CẤU HÌNH VÀ XỬ LÝ ĐĂNG NHẬP GOOGLE / FACEBOOK (OAUTH 2.0)
 */
require_once __DIR__ . '/../includes/bootstrap.php';

$passed = 0;
$failed = 0;

function assert_oauth(string $name, bool $condition, string $detail = ''): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        echo "  [PASS] {$name}\n";
    } else {
        $failed++;
        echo "  [FAIL] {$name}" . ($detail ? " ({$detail})" : '') . "\n";
    }
}

echo "====================================================================\n";
echo "   KIỂM THỬ OAUTH GOOGLE & FACEBOOK + SCHEMA TÀI KHOẢN\n";
echo "====================================================================\n\n";

// [1] Kiểm tra hằng số cấu hình từ .env / config.php
echo "[1] KIỂM TRA CẤU HÌNH .ENV & CONFIG...\n";
assert_oauth('Hằng số APP_URL đã được định nghĩa', defined('APP_URL'));
assert_oauth('Hằng số GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET & GOOGLE_REDIRECT_URI tồn tại',
    defined('GOOGLE_CLIENT_ID') && defined('GOOGLE_CLIENT_SECRET') && defined('GOOGLE_REDIRECT_URI'));
assert_oauth('Hằng số FACEBOOK_APP_ID & FACEBOOK_APP_SECRET & FACEBOOK_REDIRECT_URI tồn tại',
    defined('FACEBOOK_APP_ID') && defined('FACEBOOK_APP_SECRET') && defined('FACEBOOK_REDIRECT_URI'));

$envExample = file_get_contents(__DIR__ . '/../.env.example');
$envFile = file_get_contents(__DIR__ . '/../.env');
assert_oauth('.env.example có đủ biến Google & Facebook OAuth',
    str_contains($envExample, 'GOOGLE_CLIENT_ID=')
    && str_contains($envExample, 'GOOGLE_CLIENT_SECRET=')
    && str_contains($envExample, 'GOOGLE_REDIRECT_URI=')
    && str_contains($envExample, 'FACEBOOK_APP_ID=')
    && str_contains($envExample, 'FACEBOOK_APP_SECRET=')
    && str_contains($envExample, 'FACEBOOK_REDIRECT_URI='));
assert_oauth('.env có đủ biến Google & Facebook OAuth',
    str_contains($envFile, 'GOOGLE_CLIENT_ID=')
    && str_contains($envFile, 'GOOGLE_CLIENT_SECRET=')
    && str_contains($envFile, 'GOOGLE_REDIRECT_URI=')
    && str_contains($envFile, 'FACEBOOK_APP_ID=')
    && str_contains($envFile, 'FACEBOOK_APP_SECRET=')
    && str_contains($envFile, 'FACEBOOK_REDIRECT_URI='));

// [2] Kiểm tra Redirect URI & Provider config
echo "\n[2] KIỂM TRA REDIRECT URI & PROVIDER CONFIG...\n";
$gCfg = oauth_provider_config('google');
$fCfg = oauth_provider_config('facebook');
assert_oauth('oauth_provider_config(google) hợp lệ', $gCfg !== null && $gCfg['id'] === 'google');
assert_oauth('oauth_provider_config(facebook) hợp lệ', $fCfg !== null && $fCfg['id'] === 'facebook');
assert_oauth('oauth_provider_config(unknown) trả về null', oauth_provider_config('twitter') === null);
assert_oauth('Google redirect URI kết thúc bằng /auth/google/callback (khi chưa ép riêng)',
    GOOGLE_REDIRECT_URI !== '' || str_ends_with(oauth_redirect_uri('google'), '/auth/google/callback'));
assert_oauth('Facebook redirect URI kết thúc bằng /auth/facebook/callback (khi chưa ép riêng)',
    FACEBOOK_REDIRECT_URI !== '' || str_ends_with(oauth_redirect_uri('facebook'), '/auth/facebook/callback'));

// [3] Kiểm tra schema CSDL (cột oauth_provider, oauth_id, avatar trên users)
echo "\n[3] KIỂM TRA SCHEMA CSDL...\n";
$cols = array_column(q_all('SHOW COLUMNS FROM users'), 'Field');
assert_oauth('Bảng users có cột oauth_provider', in_array('oauth_provider', $cols, true));
assert_oauth('Bảng users có cột oauth_id', in_array('oauth_id', $cols, true));
assert_oauth('Bảng users có cột avatar', in_array('avatar', $cols, true));

// [4] Kiểm tra luồng tạo mới & liên kết tài khoản OAuth
echo "\n[4] KIỂM TRA TẠO MỚI & LIÊN KẾT TÀI KHOẢN OAUTH...\n";
$uniq = 'oauth_test_' . time() . '_' . bin2hex(random_bytes(3));
$testEmail = $uniq . '@example.com';

try {
    // 4a. Tạo tài khoản mới qua Google
    $created = oauth_find_or_create_user('google', [
        'id' => 'gg-' . $uniq,
        'email' => $testEmail,
        'name' => 'Người Chơi Google',
        'avatar' => 'https://example.com/avatar-gg.png',
    ]);
    assert_oauth('Tạo mới tài khoản khách hàng từ Google thành công',
        !empty($created['id'])
        && $created['email'] === $testEmail
        && $created['role'] === 'customer'
        && $created['oauth_provider'] === 'google'
        && $created['oauth_id'] === 'gg-' . $uniq
        && $created['avatar'] === 'https://example.com/avatar-gg.png');

    // 4b. Đăng nhập lại cùng Google ID
    $foundAgain = oauth_find_or_create_user('google', [
        'id' => 'gg-' . $uniq,
        'email' => $testEmail,
        'name' => 'Người Chơi Google',
        'avatar' => 'https://example.com/avatar-gg.png',
    ]);
    assert_oauth('Đăng nhập lại khớp đúng user ID đã tạo', (int) $foundAgain['id'] === (int) $created['id']);

    // 4c. Đăng nhập bằng Facebook có cùng email -> tự động gộp vào tài khoản hiện có
    $linkedFb = oauth_find_or_create_user('facebook', [
        'id' => 'fb-' . $uniq,
        'email' => $testEmail,
        'name' => 'Người Chơi Facebook',
        'avatar' => 'https://example.com/avatar-fb.png',
    ]);
    assert_oauth('Liên kết cùng email từ Facebook vào tài khoản hiện có',
        (int) $linkedFb['id'] === (int) $created['id'] && $linkedFb['oauth_provider'] === 'facebook');

    // 4d. Tài khoản bị khóa -> từ chối đăng nhập
    q("UPDATE users SET status = 'suspended' WHERE id = ?", [$created['id']]);
    $blocked = false;
    try {
        oauth_find_or_create_user('facebook', [
            'id' => 'fb-' . $uniq,
            'email' => $testEmail,
            'name' => 'Người Chơi Facebook',
            'avatar' => '',
        ]);
    } catch (RuntimeException $ex) {
        $blocked = str_contains($ex->getMessage(), 'tạm khóa');
    }
    assert_oauth('Chặn đăng nhập OAuth nếu tài khoản đang bị tạm khóa', $blocked);

    // 4e. Thiếu email khi tạo tài khoản mới -> báo lỗi rõ ràng
    $missingEmailRejected = false;
    try {
        oauth_find_or_create_user('facebook', [
            'id' => 'fb-noemail-' . $uniq,
            'email' => '',
            'name' => 'No Email',
            'avatar' => '',
        ]);
    } catch (RuntimeException $ex) {
        $missingEmailRejected = str_contains($ex->getMessage(), 'email');
    }
    assert_oauth('Từ chối tạo tài khoản mới nếu nhà cung cấp không trả về email', $missingEmailRejected);

    // 4f. Kiểm tra điều hướng sau đăng nhập theo role
    $_SESSION['auth_redirect'] = '/quan-tri';
    $customerRedirect = oauth_resolve_post_login_redirect(['role' => 'customer']);
    assert_oauth('Khách hàng không bị chuyển nhầm sang /quan-tri', $customerRedirect === '/tai-khoan');
} finally {
    q('DELETE FROM users WHERE email = ?', [$testEmail]);
}

echo "\n====================================================================\n";
echo "   KẾT QUẢ KIỂM THỬ: {$passed} PASS / {$failed} FAIL\n";
echo "====================================================================\n";

if ($failed > 0) {
    exit(1);
}
