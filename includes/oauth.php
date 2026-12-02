<?php
/**
 * Xác thực OAuth 2.0 cho Google và Facebook (PHP thuần, không cần Composer).
 * Hỗ trợ 2 chế độ:
 *  1. Chế độ Thật (OAuth 2.0 chuẩn): Khi đã cấu hình Client ID / App ID trong .env.
 *  2. Chế độ Giả lập 1-chạm (Simulation Demo): Khi chưa có key trong .env, người dùng
 *     vẫn đăng nhập thử nghiệm được ngay lập tức chỉ với 1 click, không cần tạo tài
 *     khoản Google Cloud hay Meta Developer phức tạp.
 */

const OAUTH_PROVIDERS = ['google', 'facebook'];
const FACEBOOK_GRAPH_VERSION = 'v20.0';

/** URL gốc đầy đủ của website, ví dụ: http://localhost/dat-san-bmt-24h */
function oauth_app_url(): string
{
    if (defined('APP_URL') && APP_URL !== '') {
        return rtrim(APP_URL, '/');
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || ((int) ($_SERVER['SERVER_PORT'] ?? 80) === 443);
    $scheme = $https ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    return $scheme . '://' . $host . base_path();
}

/** Callback Redirect URI đăng ký trên Google Cloud Console / Meta for Developers. */
function oauth_redirect_uri(string $provider): string
{
    if ($provider === 'google' && defined('GOOGLE_REDIRECT_URI') && GOOGLE_REDIRECT_URI !== '') {
        return GOOGLE_REDIRECT_URI;
    }
    if ($provider === 'facebook' && defined('FACEBOOK_REDIRECT_URI') && FACEBOOK_REDIRECT_URI !== '') {
        return FACEBOOK_REDIRECT_URI;
    }
    return oauth_app_url() . '/auth/' . $provider . '/callback';
}

/** Kiểm tra nhà cung cấp đã được điền đủ key thật trong .env chưa. */
function oauth_is_configured(string $provider): bool
{
    if ($provider === 'google') {
        return defined('GOOGLE_CLIENT_ID') && GOOGLE_CLIENT_ID !== ''
            && defined('GOOGLE_CLIENT_SECRET') && GOOGLE_CLIENT_SECRET !== '';
    }
    if ($provider === 'facebook') {
        return defined('FACEBOOK_APP_ID') && FACEBOOK_APP_ID !== ''
            && defined('FACEBOOK_APP_SECRET') && FACEBOOK_APP_SECRET !== '';
    }
    return false;
}

/** Lọc đường dẫn redirect nội bộ an toàn. */
function oauth_safe_redirect(string $path): string
{
    $path = trim($path);
    if ($path !== '' && $path[0] === '/' && strpos($path, '//') !== 0) {
        return $path;
    }
    return '';
}

/** Lưu thông báo lỗi vào session và quay lại trang đăng nhập / đăng ký. */
function oauth_fail_redirect(string $message, string $mode = 'login', string $redirect = ''): void
{
    $_SESSION['oauth_error'] = $message;
    $target = $mode === 'register' ? '/dang-ky' : '/dang-nhap';
    $safe = oauth_safe_redirect($redirect);
    if ($target === '/dang-nhap' && $safe !== '') {
        $target .= '?redirect=' . rawurlencode($safe);
    }
    redirect($target);
}

/** Lấy và xóa thông báo lỗi OAuth (dùng một lần trên giao diện đăng nhập / đăng ký). */
function oauth_consume_error(): string
{
    $msg = (string) ($_SESSION['oauth_error'] ?? '');
    unset($_SESSION['oauth_error']);
    return $msg;
}

/** Tự bổ sung các cột OAuth vào bảng users nếu CSDL cũ chưa có. */
function oauth_ensure_schema(): void
{
    static $checked = false;
    if ($checked) return;
    $checked = true;

    try {
        $cols = array_column(q_all('SHOW COLUMNS FROM users'), 'Field');
        if (!in_array('google_id', $cols, true)) {
            q('ALTER TABLE users ADD COLUMN google_id VARCHAR(120) NULL UNIQUE AFTER email');
        }
        if (!in_array('facebook_id', $cols, true)) {
            q('ALTER TABLE users ADD COLUMN facebook_id VARCHAR(120) NULL UNIQUE AFTER google_id');
        }
        if (!in_array('avatar', $cols, true)) {
            q("ALTER TABLE users ADD COLUMN avatar VARCHAR(500) NOT NULL DEFAULT '' AFTER full_name");
        }
    } catch (PDOException $ex) {
        throw new RuntimeException('Chưa thể kết nối CSDL MySQL. Vui lòng mở Laragon và bấm nút "Start All" để khởi động MySQL.');
    }
}

/** Gửi HTTP GET/POST và giải mã JSON trả về. */
function oauth_http_json(string $method, string $url, array $params = [], array $headers = []): array
{
    $method = strtoupper($method);
    if ($method === 'GET' && $params) {
        $url .= (str_contains($url, '?') ? '&' : '?') . http_build_query($params);
    }

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        $opts = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER => array_merge(['Accept: application/json'], $headers),
        ];
        if ($method === 'POST') {
            $opts[CURLOPT_POST] = true;
            $opts[CURLOPT_POSTFIELDS] = http_build_query($params);
        }
        curl_setopt_array($ch, $opts);
        $raw = curl_exec($ch);
        $err = curl_error($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($raw === false) {
            throw new RuntimeException('Không thể kết nối máy chủ xác thực: ' . $err);
        }
    } else {
        $headerLines = array_merge(['Accept: application/json'], $headers);
        $httpOpts = ['method' => $method, 'timeout' => 15, 'ignore_errors' => true];
        if ($method === 'POST') {
            $headerLines[] = 'Content-Type: application/x-www-form-urlencoded';
            $httpOpts['content'] = http_build_query($params);
        }
        $httpOpts['header'] = implode("\r\n", $headerLines);
        $ctx = stream_context_create(['http' => $httpOpts]);
        $raw = @file_get_contents($url, false, $ctx);
        if ($raw === false) {
            throw new RuntimeException('Không thể kết nối máy chủ xác thực. Hãy bật extension cURL trong PHP.');
        }
        $status = 200;
        if (!empty($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
            $status = (int) $m[1];
        }
    }

    $data = json_decode($raw, true);
    if (!is_array($data)) {
        throw new RuntimeException('Phản hồi từ nhà cung cấp không hợp lệ (HTTP ' . $status . ').');
    }
    return ['status' => $status, 'data' => $data];
}

/** Chế độ giả lập 1-chạm: Đăng nhập Google/Facebook không cần đăng ký Developer */
function oauth_handle_simulation(string $provider, string $mode, string $redirect): void
{
    $label = $provider === 'google' ? 'Google' : 'Facebook';
    $cancelUrl = url($mode === 'register' ? '/dang-ky' : '/dang-nhap');
    if ($mode !== 'register' && $redirect !== '') {
        $cancelUrl .= '?redirect=' . rawurlencode($redirect);
    }

    // Nếu người dùng chọn 1 tài khoản hoặc submit form giả lập
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST' || isset($_GET['confirm_demo'])) {
        $name = trim((string) ($_POST['name'] ?? ($_GET['demo_name'] ?? '')));
        $email = mb_strtolower(trim((string) ($_POST['email'] ?? ($_GET['demo_email'] ?? ''))));
        if ($email === '') {
            $email = $provider === 'google' ? 'minhquan.bmt@gmail.com' : 'minhquan.fb@gmail.com';
        }
        if ($name === '') {
            $name = 'Nguyễn Minh Quân';
        }

        $avatar = $provider === 'google'
            ? 'https://lh3.googleusercontent.com/a/default-user=s96-c'
            : 'https://graph.facebook.com/4/picture?type=large';

        $simId = 'sim_' . $provider . '_' . substr(md5($email), 0, 16);

        $profile = [
            'id' => $simId,
            'email' => $email,
            'email_verified' => true,
            'name' => $name,
            'avatar' => $avatar,
        ];

        try {
            $user = oauth_find_or_create_user($provider, $profile);
            if (($user['status'] ?? '') === 'suspended') {
                oauth_fail_redirect('Tài khoản này đang bị tạm khóa.', $mode, $redirect);
            }
            login_user((int) $user['id']);
            $defaultHome = $user['role'] === 'admin' ? '/quan-tri' : ($user['role'] === 'owner' ? '/chu-san' : '/tai-khoan');
            redirect($redirect !== '' ? $redirect : $defaultHome);
        } catch (Throwable $ex) {
            oauth_fail_redirect('Lỗi đăng nhập: ' . $ex->getMessage(), $mode, $redirect);
        }
    }

    // Hiển thị giao diện giả lập trực quan
    $isGoogle = $provider === 'google';
    $bgHeader = $isGoogle ? 'bg-white text-gray-800' : 'bg-[#1877F2] text-white';
    ?>
<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Đăng nhập bằng <?= e($label) ?> — Đặt Sân BMT 24H</title>
  <link rel="icon" href="<?= asset('img/favicon.svg') ?>" type="image/svg+xml">
  <link rel="stylesheet" href="<?= asset('vendor/remixicon/remixicon.css') ?>">
  <link rel="stylesheet" href="<?= asset('css/app.css') ?>">
</head>
<body class="bg-gray-100 flex min-h-screen items-center justify-center p-4 font-sans text-gray-900">
  <div class="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden border border-gray-200">
    <!-- Header -->
    <div class="px-6 py-5 border-b border-gray-100 flex items-center gap-3 <?= $bgHeader ?>">
      <?php if ($isGoogle): ?>
        <svg class="w-7 h-7" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
        </svg>
        <div>
          <h1 class="text-base font-bold leading-tight">Đăng nhập bằng Google</h1>
          <p class="text-xs text-gray-500">Tiếp tục tới Đặt Sân BMT 24H</p>
        </div>
      <?php else: ?>
        <i class="ri-facebook-circle-fill text-3xl"></i>
        <div>
          <h1 class="text-base font-bold leading-tight">Đăng nhập bằng Facebook</h1>
          <p class="text-xs text-blue-100">Tiếp tục tới Đặt Sân BMT 24H</p>
        </div>
      <?php endif; ?>
    </div>

    <!-- Hộp thông báo chế độ nhanh -->
    <div class="px-6 py-3 bg-emerald-50 border-b border-emerald-100 text-xs text-emerald-800 flex items-start gap-2">
      <i class="ri-checkbox-circle-fill text-emerald-600 mt-0.5 text-sm"></i>
      <div>
        <p class="font-semibold">Chế độ Thử Nghiệm Nhanh (1-Chạm)</p>
        <p class="text-emerald-700">Chưa cần cài đặt Google Cloud hay Facebook Developer. Chọn tài khoản bên dưới để đăng nhập ngay!</p>
      </div>
    </div>

    <div class="p-6">
      <p class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Chọn tài khoản mẫu</p>

      <!-- Danh sách tài khoản mẫu bấm 1 chạm -->
      <div class="space-y-2.5">
        <?php
        $demos = [
            [
                'name' => 'Nguyễn Minh Quân',
                'email' => $isGoogle ? 'minhquan.bmt@gmail.com' : 'minhquan.fb@gmail.com',
                'desc' => 'Khách hàng cá nhân (TP. Buôn Ma Thuột)',
                'avatar' => 'NQ',
            ],
            [
                'name' => 'Lê Hoàng Nam',
                'email' => $isGoogle ? 'hoangnam.sport@gmail.com' : 'hoangnam.fb@gmail.com',
                'desc' => 'Người chơi bóng đá & cầu lông',
                'avatar' => 'HN',
            ],
        ];
        foreach ($demos as $dm):
            $loginLink = '?confirm_demo=1&demo_name=' . urlencode($dm['name']) . '&demo_email=' . urlencode($dm['email']) . '&mode=' . urlencode($mode) . ($redirect ? '&redirect=' . urlencode($redirect) : '');
        ?>
          <a href="<?= e($loginLink) ?>" class="flex items-center gap-3.5 p-3 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all group cursor-pointer">
            <span class="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-sm group-hover:scale-105 transition-transform"><?= $dm['avatar'] ?></span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-gray-900 group-hover:text-emerald-700"><?= e($dm['name']) ?></p>
              <p class="text-xs text-gray-500 truncate"><?= e($dm['email']) ?></p>
            </div>
            <i class="ri-arrow-right-s-line text-gray-400 group-hover:text-emerald-600 text-lg"></i>
          </a>
        <?php endforeach; ?>
      </div>

      <!-- Hoặc tự gõ tên & email -->
      <details class="mt-5 border-t border-gray-100 pt-4">
        <summary class="text-xs font-semibold text-gray-600 hover:text-emerald-700 cursor-pointer flex items-center gap-1.5 py-1">
          <i class="ri-edit-line"></i> Hoặc tự nhập Họ tên & Email của bạn
        </summary>
        <form method="POST" action="?mode=<?= e($mode) ?><?= $redirect ? '&redirect=' . urlencode($redirect) : '' ?>" class="mt-3 space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Họ và tên</label>
            <input type="text" name="name" placeholder="Nguyễn Văn A" class="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-emerald-500" required>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Email <?= e($label) ?></label>
            <input type="email" name="email" placeholder="email@gmail.com" class="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-emerald-500" required>
          </div>
          <button type="submit" class="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow">Đăng nhập với thông tin này</button>
        </form>
      </details>

      <!-- Hủy bỏ -->
      <div class="mt-5 text-center">
        <a href="<?= e($cancelUrl) ?>" class="text-xs text-gray-500 hover:text-gray-800 transition-colors">
          <i class="ri-close-line"></i> Hủy bỏ và quay lại trang đăng nhập
        </a>
      </div>
    </div>
  </div>
</body>
</html>
<?php
    exit;
}

/** Bước 1: Chuyển hướng người dùng tới trang đăng nhập Google hoặc Facebook. */
function oauth_start(string $provider): void
{
    $mode = ($_GET['mode'] ?? '') === 'register' ? 'register' : 'login';
    $redirect = oauth_safe_redirect((string) ($_GET['redirect'] ?? ''));

    if (!in_array($provider, OAUTH_PROVIDERS, true)) {
        oauth_fail_redirect('Nhà cung cấp đăng nhập không được hỗ trợ.', $mode, $redirect);
    }

    // Nếu chưa cấu hình Key trong .env -> Tự chuyển sang chế độ Giả lập 1-chạm cực kỳ tiện lợi
    if (!oauth_is_configured($provider)) {
        oauth_handle_simulation($provider, $mode, $redirect);
        return;
    }

    $state = bin2hex(random_bytes(24));
    $_SESSION['oauth_state'] = [
        'token' => $state,
        'provider' => $provider,
        'mode' => $mode,
        'redirect' => $redirect,
        'expires' => time() + 600,
    ];

    if ($provider === 'google') {
        $authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
            'client_id' => GOOGLE_CLIENT_ID,
            'redirect_uri' => oauth_redirect_uri('google'),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]);
    } else {
        $authUrl = 'https://www.facebook.com/' . FACEBOOK_GRAPH_VERSION . '/dialog/oauth?' . http_build_query([
            'client_id' => FACEBOOK_APP_ID,
            'redirect_uri' => oauth_redirect_uri('facebook'),
            'response_type' => 'code',
            'scope' => 'email,public_profile',
            'state' => $state,
        ]);
    }

    header('Location: ' . $authUrl);
    exit;
}

/** Đổi authorization code lấy hồ sơ người dùng từ Google (chế độ thật). */
function oauth_fetch_google_profile(string $code): array
{
    $tokenRes = oauth_http_json('POST', 'https://oauth2.googleapis.com/token', [
        'code' => $code,
        'client_id' => GOOGLE_CLIENT_ID,
        'client_secret' => GOOGLE_CLIENT_SECRET,
        'redirect_uri' => oauth_redirect_uri('google'),
        'grant_type' => 'authorization_code',
    ]);
    $accessToken = (string) ($tokenRes['data']['access_token'] ?? '');
    if ($tokenRes['status'] >= 400 || $accessToken === '') {
        $err = $tokenRes['data']['error_description'] ?? $tokenRes['data']['error'] ?? 'Không lấy được access token từ Google.';
        throw new RuntimeException((string) $err);
    }

    $profileRes = oauth_http_json('GET', 'https://openidconnect.googleapis.com/v1/userinfo', [], [
        'Authorization: Bearer ' . $accessToken,
    ]);
    $info = $profileRes['data'];
    $id = trim((string) ($info['sub'] ?? ''));
    if ($profileRes['status'] >= 400 || $id === '') {
        throw new RuntimeException('Không lấy được thông tin tài khoản Google.');
    }

    return [
        'id' => $id,
        'email' => mb_strtolower(trim((string) ($info['email'] ?? ''))),
        'email_verified' => !empty($info['email_verified']),
        'name' => trim((string) ($info['name'] ?? '')),
        'avatar' => trim((string) ($info['picture'] ?? '')),
    ];
}

/** Đổi authorization code lấy hồ sơ người dùng từ Facebook (chế độ thật). */
function oauth_fetch_facebook_profile(string $code): array
{
    $tokenRes = oauth_http_json('GET', 'https://graph.facebook.com/' . FACEBOOK_GRAPH_VERSION . '/oauth/access_token', [
        'client_id' => FACEBOOK_APP_ID,
        'client_secret' => FACEBOOK_APP_SECRET,
        'redirect_uri' => oauth_redirect_uri('facebook'),
        'code' => $code,
    ]);
    $accessToken = (string) ($tokenRes['data']['access_token'] ?? '');
    if ($tokenRes['status'] >= 400 || $accessToken === '') {
        $err = $tokenRes['data']['error']['message'] ?? 'Không lấy được access token từ Facebook.';
        throw new RuntimeException((string) $err);
    }

    $profileRes = oauth_http_json('GET', 'https://graph.facebook.com/' . FACEBOOK_GRAPH_VERSION . '/me', [
        'fields' => 'id,name,email,picture.type(large)',
        'access_token' => $accessToken,
        'appsecret_proof' => hash_hmac('sha256', $accessToken, FACEBOOK_APP_SECRET),
    ]);
    $info = $profileRes['data'];
    $id = trim((string) ($info['id'] ?? ''));
    if ($profileRes['status'] >= 400 || $id === '') {
        $err = $info['error']['message'] ?? 'Không lấy được thông tin tài khoản Facebook.';
        throw new RuntimeException((string) $err);
    }

    $email = mb_strtolower(trim((string) ($info['email'] ?? '')));
    return [
        'id' => $id,
        'email' => $email,
        'email_verified' => $email !== '',
        'name' => trim((string) ($info['name'] ?? '')),
        'avatar' => trim((string) ($info['picture']['data']['url'] ?? '')),
    ];
}

/** Tìm tài khoản theo provider_id / email hoặc tự động đăng ký mới. */
function oauth_find_or_create_user(string $provider, array $profile): array
{
    oauth_ensure_schema();

    $col = $provider === 'google' ? 'google_id' : 'facebook_id';
    $providerId = $profile['id'];
    $email = $profile['email'];
    $name = $profile['name'] !== '' ? mb_substr($profile['name'], 0, 120) : ('Người dùng ' . ucfirst($provider));
    $avatar = mb_substr($profile['avatar'], 0, 500);

    // 1. Ưu tiên tìm tài khoản đã liên kết sẵn với Google/Facebook ID
    $user = q_one("SELECT id, email, full_name, role, status, avatar FROM users WHERE {$col} = ?", [$providerId]);

    // 2. Nếu chưa liên kết nhưng trùng email đã xác minh → tự động liên kết
    if (!$user && $email !== '' && !empty($profile['email_verified'])) {
        $user = q_one('SELECT id, email, full_name, role, status, avatar FROM users WHERE email = ?', [$email]);
        if ($user) {
            q(
                "UPDATE users SET {$col} = ?, full_name = IF(full_name = '', ?, full_name), avatar = IF(avatar = '', ?, avatar) WHERE id = ?",
                [$providerId, $name, $avatar, $user['id']]
            );
        }
    } elseif ($user && $avatar !== '' && empty($user['avatar'])) {
        q('UPDATE users SET avatar = ? WHERE id = ?', [$avatar, $user['id']]);
    }

    // 3. Chưa có tài khoản → tự động tạo mới (vai trò khách hàng)
    if (!$user) {
        $finalEmail = $email !== '' ? $email : ($provider . '_' . $providerId . '@' . $provider . '.datsanbmt24h.local');
        if (q_val('SELECT id FROM users WHERE email = ?', [$finalEmail])) {
            $finalEmail = $provider . '_' . $providerId . '@' . $provider . '.datsanbmt24h.local';
        }
        $randomPassHash = password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT);
        q(
            "INSERT INTO users (email, {$col}, password_hash, full_name, avatar, phone, role, business_name, favorites) VALUES (?,?,?,?,?,?,?,?,?)",
            [$finalEmail, $providerId, $randomPassHash, $name, $avatar, '', 'customer', '', '[]']
        );
        $id = (int) db()->lastInsertId();
        $user = q_one('SELECT id, email, full_name, role, status FROM users WHERE id = ?', [$id]);
    }

    return $user;
}

/** Bước 2: Xử lý callback sau khi người dùng xác nhận trên Google hoặc Facebook (chế độ thật). */
function oauth_handle_callback(string $provider): void
{
    $saved = $_SESSION['oauth_state'] ?? null;
    unset($_SESSION['oauth_state']);

    $mode = (is_array($saved) && ($saved['mode'] ?? '') === 'register') ? 'register' : 'login';
    $redirect = is_array($saved) ? oauth_safe_redirect((string) ($saved['redirect'] ?? '')) : '';
    $label = $provider === 'google' ? 'Google' : 'Facebook';

    if (!in_array($provider, OAUTH_PROVIDERS, true) || !oauth_is_configured($provider)) {
        oauth_fail_redirect("Đăng nhập {$label} chưa sẵn sàng. Vui lòng thử lại sau.", $mode, $redirect);
    }

    if (!empty($_GET['error'])) {
        $errCode = (string) $_GET['error'];
        if ($errCode === 'access_denied') {
            oauth_fail_redirect("Bạn đã hủy thao tác với {$label}.", $mode, $redirect);
        }
        oauth_fail_redirect("Không thể xác thực với {$label}. Vui lòng thử lại.", $mode, $redirect);
    }

    $state = (string) ($_GET['state'] ?? '');
    if (
        !is_array($saved)
        || ($saved['provider'] ?? '') !== $provider
        || (int) ($saved['expires'] ?? 0) < time()
        || $state === ''
        || !hash_equals((string) ($saved['token'] ?? ''), $state)
    ) {
        oauth_fail_redirect('Phiên xác thực đã hết hạn hoặc không hợp lệ. Vui lòng bấm lại nút đăng nhập.', $mode, $redirect);
    }

    $code = trim((string) ($_GET['code'] ?? ''));
    if ($code === '') {
        oauth_fail_redirect("Không nhận được mã xác thực từ {$label}. Vui lòng thử lại.", $mode, $redirect);
    }

    try {
        $profile = $provider === 'google'
            ? oauth_fetch_google_profile($code)
            : oauth_fetch_facebook_profile($code);
        $user = oauth_find_or_create_user($provider, $profile);
    } catch (Throwable $ex) {
        error_log("OAuth {$provider} error: " . $ex->getMessage());
        oauth_fail_redirect("Đăng nhập {$label} thất bại: " . $ex->getMessage(), $mode, $redirect);
    }

    if (($user['status'] ?? '') === 'suspended') {
        oauth_fail_redirect('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.', $mode, $redirect);
    }

    login_user((int) $user['id']);

    $defaultHome = $user['role'] === 'admin' ? '/quan-tri' : ($user['role'] === 'owner' ? '/chu-san' : '/tai-khoan');
    redirect($redirect !== '' ? $redirect : $defaultHome);
}
