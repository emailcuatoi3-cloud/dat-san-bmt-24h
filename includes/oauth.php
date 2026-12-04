<?php
/**
 * Xác thực OAuth 2.0 cho Google và Facebook.
 * Đọc cấu hình từ .env (qua database/config.php), xử lý chuyển hướng đăng nhập,
 * callback đổi mã lấy token, lấy thông tin người dùng và tạo/liên kết tài khoản.
 */

function oauth_provider_config(string $provider): ?array
{
    $provider = strtolower(trim($provider));
    if ($provider === 'google') {
        return [
            'id' => 'google',
            'label' => 'Google',
            'client_id' => defined('GOOGLE_CLIENT_ID') ? GOOGLE_CLIENT_ID : '',
            'client_secret' => defined('GOOGLE_CLIENT_SECRET') ? GOOGLE_CLIENT_SECRET : '',
            'redirect_uri' => oauth_redirect_uri('google'),
            'auth_url' => 'https://accounts.google.com/o/oauth2/v2/auth',
            'token_url' => 'https://oauth2.googleapis.com/token',
            'userinfo_url' => 'https://openidconnect.googleapis.com/v1/userinfo',
            'scope' => 'openid email profile',
        ];
    }

    if ($provider === 'facebook') {
        $graphVer = defined('FACEBOOK_GRAPH_VERSION') && FACEBOOK_GRAPH_VERSION !== '' ? FACEBOOK_GRAPH_VERSION : 'v19.0';
        return [
            'id' => 'facebook',
            'label' => 'Facebook',
            'client_id' => defined('FACEBOOK_APP_ID') ? FACEBOOK_APP_ID : '',
            'client_secret' => defined('FACEBOOK_APP_SECRET') ? FACEBOOK_APP_SECRET : '',
            'redirect_uri' => oauth_redirect_uri('facebook'),
            'auth_url' => "https://www.facebook.com/{$graphVer}/dialog/oauth",
            'token_url' => "https://graph.facebook.com/{$graphVer}/oauth/access_token",
            'userinfo_url' => "https://graph.facebook.com/{$graphVer}/me",
            'scope' => 'email,public_profile',
        ];
    }

    return null;
}

function oauth_is_configured(string $provider): bool
{
    $cfg = oauth_provider_config($provider);
    return $cfg !== null && $cfg['client_id'] !== '' && $cfg['client_secret'] !== '';
}

function oauth_providers_status(): array
{
    return [
        'google' => oauth_is_configured('google'),
        'facebook' => oauth_is_configured('facebook'),
    ];
}

function oauth_app_origin(): string
{
    if (defined('APP_URL') && APP_URL !== '') {
        return rtrim(APP_URL, '/');
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || ((int) ($_SERVER['SERVER_PORT'] ?? 80) === 443);
    $scheme = $isHttps ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    return $scheme . '://' . $host . base_path();
}

function oauth_redirect_uri(string $provider): string
{
    $provider = strtolower(trim($provider));
    if ($provider === 'google' && defined('GOOGLE_REDIRECT_URI') && GOOGLE_REDIRECT_URI !== '') {
        return GOOGLE_REDIRECT_URI;
    }
    if ($provider === 'facebook' && defined('FACEBOOK_REDIRECT_URI') && FACEBOOK_REDIRECT_URI !== '') {
        return FACEBOOK_REDIRECT_URI;
    }
    return oauth_app_origin() . '/auth/' . $provider . '/callback';
}

function oauth_authorize_url(string $provider, string $state): string
{
    $cfg = oauth_provider_config($provider);
    if (!$cfg || $cfg['client_id'] === '' || $cfg['client_secret'] === '') {
        throw new RuntimeException('Cấu hình đăng nhập mạng xã hội chưa đầy đủ.');
    }

    $params = [
        'client_id' => $cfg['client_id'],
        'redirect_uri' => $cfg['redirect_uri'],
        'response_type' => 'code',
        'scope' => $cfg['scope'],
        'state' => $state,
    ];

    if ($cfg['id'] === 'google') {
        $params['access_type'] = 'online';
        $params['prompt'] = 'select_account';
    }

    return $cfg['auth_url'] . '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
}

function oauth_http_request(string $url, string $method = 'GET', array $params = [], array $headers = []): array
{
    if (!function_exists('curl_init')) {
        throw new RuntimeException('Máy chủ chưa bật extension PHP cURL để kết nối OAuth.');
    }

    $method = strtoupper($method);
    if ($method === 'GET' && !empty($params)) {
        $sep = str_contains($url, '?') ? '&' : '?';
        $url .= $sep . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    }

    $ch = curl_init($url);
    if (!$ch) {
        throw new RuntimeException('Không thể khởi tạo kết nối HTTP.');
    }

    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_HTTPHEADER => array_merge(['Accept: application/json'], $headers),
    ];

    if ($method === 'POST') {
        $opts[CURLOPT_POST] = true;
        $opts[CURLOPT_POSTFIELDS] = http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    }

    curl_setopt_array($ch, $opts);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        throw new RuntimeException('Lỗi kết nối tới máy chủ xác thực: ' . ($curlErr ?: 'không xác định'));
    }

    $decoded = json_decode($raw, true);
    return [
        'status' => $status,
        'data' => is_array($decoded) ? $decoded : [],
        'raw' => $raw,
    ];
}

function oauth_exchange_code(string $provider, string $code): string
{
    $cfg = oauth_provider_config($provider);
    if (!$cfg || !oauth_is_configured($provider)) {
        throw new RuntimeException('Nhà cung cấp đăng nhập không hợp lệ hoặc chưa cấu hình.');
    }

    $params = [
        'client_id' => $cfg['client_id'],
        'client_secret' => $cfg['client_secret'],
        'redirect_uri' => $cfg['redirect_uri'],
        'code' => $code,
    ];

    if ($cfg['id'] === 'google') {
        $params['grant_type'] = 'authorization_code';
        $res = oauth_http_request($cfg['token_url'], 'POST', $params, [
            'Content-Type: application/x-www-form-urlencoded',
        ]);
    } else {
        $res = oauth_http_request($cfg['token_url'], 'GET', $params);
    }

    $token = (string) ($res['data']['access_token'] ?? '');
    if ($res['status'] < 200 || $res['status'] >= 300 || $token === '') {
        $apiErr = $res['data']['error']['message'] ?? ($res['data']['error_description'] ?? ($res['data']['error'] ?? 'HTTP ' . $res['status']));
        error_log("OAuth token exchange failed ({$cfg['id']}): {$apiErr}");
        throw new RuntimeException("Không thể xác thực mã đăng nhập với {$cfg['label']}. Vui lòng thử lại.");
    }

    return $token;
}

function oauth_fetch_profile(string $provider, string $accessToken): array
{
    $cfg = oauth_provider_config($provider);
    if (!$cfg) {
        throw new RuntimeException('Nhà cung cấp đăng nhập không hợp lệ.');
    }

    if ($cfg['id'] === 'google') {
        $res = oauth_http_request($cfg['userinfo_url'], 'GET', [], [
            'Authorization: Bearer ' . $accessToken,
        ]);
        $data = $res['data'];
        if ($res['status'] < 200 || $res['status'] >= 300 || empty($data['sub'])) {
            error_log('Google userinfo failed: HTTP ' . $res['status']);
            throw new RuntimeException('Không lấy được thông tin tài khoản từ Google.');
        }

        return [
            'id' => (string) $data['sub'],
            'email' => mb_strtolower(trim((string) ($data['email'] ?? ''))),
            'name' => trim((string) ($data['name'] ?? '')),
            'avatar' => trim((string) ($data['picture'] ?? '')),
            'email_verified' => !empty($data['email_verified']),
        ];
    }

    $res = oauth_http_request($cfg['userinfo_url'], 'GET', [
        'fields' => 'id,name,email,picture.type(large)',
        'access_token' => $accessToken,
        'appsecret_proof' => hash_hmac('sha256', $accessToken, $cfg['client_secret']),
    ]);
    $data = $res['data'];
    if ($res['status'] < 200 || $res['status'] >= 300 || empty($data['id'])) {
        error_log('Facebook userinfo failed: HTTP ' . $res['status']);
        throw new RuntimeException('Không lấy được thông tin tài khoản từ Facebook.');
    }

    return [
        'id' => (string) $data['id'],
        'email' => mb_strtolower(trim((string) ($data['email'] ?? ''))),
        'name' => trim((string) ($data['name'] ?? '')),
        'avatar' => trim((string) ($data['picture']['data']['url'] ?? '')),
        'email_verified' => !empty($data['email']),
    ];
}

function oauth_find_or_create_user(string $provider, array $profile): array
{
    $cfg = oauth_provider_config($provider);
    if (!$cfg) {
        throw new RuntimeException('Nhà cung cấp đăng nhập không hợp lệ.');
    }

    $oauthId = trim((string) ($profile['id'] ?? ''));
    $email = mb_strtolower(trim((string) ($profile['email'] ?? '')));
    $name = trim((string) ($profile['name'] ?? ''));
    $avatar = mb_substr(trim((string) ($profile['avatar'] ?? '')), 0, 500);

    if ($oauthId === '') {
        throw new RuntimeException("Không lấy được mã định danh từ {$cfg['label']}.");
    }

    // 1. Tìm theo liên kết OAuth đã lưu
    $user = q_one('SELECT * FROM users WHERE oauth_provider = ? AND oauth_id = ? LIMIT 1', [$cfg['id'], $oauthId]);

    // 2. Nếu chưa liên kết, đối chiếu theo email để gộp tài khoản an toàn
    if (!$user && $email !== '') {
        $user = q_one('SELECT * FROM users WHERE email = ? LIMIT 1', [$email]);
        if ($user) {
            if ($user['status'] === 'suspended') {
                throw new RuntimeException('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
            }
            $newName = trim((string) $user['full_name']) !== '' ? $user['full_name'] : $name;
            $newAvatar = trim((string) ($user['avatar'] ?? '')) !== '' ? $user['avatar'] : $avatar;
            q(
                'UPDATE users SET oauth_provider = ?, oauth_id = ?, avatar = ?, full_name = ? WHERE id = ?',
                [$cfg['id'], $oauthId, $newAvatar, $newName, $user['id']]
            );
            $user = q_one('SELECT * FROM users WHERE id = ?', [$user['id']]);
        }
    }

    // 3. Nếu chưa có tài khoản, tự động tạo tài khoản khách hàng mới
    if (!$user) {
        if ($email === '') {
            throw new RuntimeException("Tài khoản {$cfg['label']} của bạn chưa chia sẻ địa chỉ email. Vui lòng cấp quyền email hoặc đăng nhập bằng email.");
        }
        $displayName = $name !== '' ? mb_substr($name, 0, 120) : explode('@', $email)[0];
        $randomPasswordHash = password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT);
        q(
            'INSERT INTO users (email, password_hash, full_name, phone, role, business_name, status, oauth_provider, oauth_id, avatar, favorites) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            [$email, $randomPasswordHash, $displayName, '', 'customer', '', 'active', $cfg['id'], $oauthId, $avatar, '[]']
        );
        $newId = (int) db()->lastInsertId();
        $user = q_one('SELECT * FROM users WHERE id = ?', [$newId]);
    } elseif ($avatar !== '' && trim((string) ($user['avatar'] ?? '')) === '') {
        q('UPDATE users SET avatar = ? WHERE id = ?', [$avatar, $user['id']]);
        $user['avatar'] = $avatar;
    }

    if (!$user) {
        throw new RuntimeException('Không thể khởi tạo phiên đăng nhập.');
    }

    if ($user['status'] === 'suspended') {
        throw new RuntimeException('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
    }

    return $user;
}

function oauth_resolve_post_login_redirect(array $user): string
{
    $explicit = $_SESSION['auth_redirect'] ?? null;
    $target = get_auth_redirect_target($explicit, $user['role'] ?? 'customer');
    if ($user['role'] === 'customer' && (str_starts_with($target, '/chu-san') || str_starts_with($target, '/quan-tri'))) {
        $target = '/';
    } elseif ($user['role'] === 'owner' && str_starts_with($target, '/quan-tri')) {
        $target = '/chu-san';
    }
    unset($_SESSION['auth_redirect']);
    return $target;
}

function oauth_flash_error(string $message, string $source = '/dang-nhap'): void
{
    $source = $source === '/dang-ky' ? '/dang-ky' : '/dang-nhap';
    $_SESSION['oauth_flash_error'] = [
        'message' => $message,
        'source' => $source,
    ];
    redirect($source);
}

function oauth_consume_flash_error(): ?array
{
    $flash = $_SESSION['oauth_flash_error'] ?? null;
    unset($_SESSION['oauth_flash_error']);
    return is_array($flash) && !empty($flash['message']) ? $flash : null;
}

function oauth_handle_start(string $provider): void
{
    $cfg = oauth_provider_config($provider);
    $source = ($_GET['source'] ?? '') === 'register' ? '/dang-ky' : '/dang-nhap';
    if (!$cfg) {
        oauth_flash_error('Phương thức đăng nhập không được hỗ trợ.', $source);
    }

    $redirectParam = trim((string) ($_GET['redirect'] ?? ''));
    if ($redirectParam !== '') {
        $clean = get_auth_redirect_target($redirectParam, null);
        if ($clean !== '/') {
            $_SESSION['auth_redirect'] = $clean;
        } else {
            unset($_SESSION['auth_redirect']);
        }
    } else {
        unset($_SESSION['auth_redirect']);
    }

    if (!oauth_is_configured($provider)) {
        $envHint = $cfg['id'] === 'google'
            ? 'GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET'
            : 'FACEBOOK_APP_ID và FACEBOOK_APP_SECRET';
        oauth_flash_error("Đăng nhập bằng {$cfg['label']} chưa được kích hoạt. Vui lòng cấu hình {$envHint} trong file .env.", $source);
    }

    $state = bin2hex(random_bytes(24));
    $_SESSION['oauth_state'] = [
        'token' => $state,
        'provider' => $cfg['id'],
        'source' => $source,
        'created_at' => time(),
    ];

    redirect(oauth_authorize_url($cfg['id'], $state));
}

function oauth_handle_callback(string $provider): void
{
    $cfg = oauth_provider_config($provider);
    $savedState = $_SESSION['oauth_state'] ?? null;
    unset($_SESSION['oauth_state']);

    $source = is_array($savedState) && (($savedState['source'] ?? '') === '/dang-ky') ? '/dang-ky' : '/dang-nhap';
    if (!$cfg) {
        oauth_flash_error('Phương thức đăng nhập không được hỗ trợ.', $source);
    }

    if (!empty($_GET['error'])) {
        $errCode = (string) $_GET['error'];
        if ($errCode === 'access_denied') {
            oauth_flash_error("Bạn đã hủy đăng nhập bằng {$cfg['label']}.", $source);
        }
        $desc = trim((string) ($_GET['error_description'] ?? ''));
        oauth_flash_error($desc !== '' ? "Đăng nhập {$cfg['label']} thất bại: {$desc}" : "Đăng nhập {$cfg['label']} không thành công.", $source);
    }

    $incomingState = (string) ($_GET['state'] ?? '');
    $code = trim((string) ($_GET['code'] ?? ''));
    $validState = is_array($savedState)
        && ($savedState['provider'] ?? '') === $cfg['id']
        && !empty($savedState['token'])
        && $incomingState !== ''
        && hash_equals((string) $savedState['token'], $incomingState)
        && (time() - (int) ($savedState['created_at'] ?? 0)) <= 600;

    if (!$validState) {
        oauth_flash_error("Phiên đăng nhập {$cfg['label']} đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.", $source);
    }

    if ($code === '') {
        oauth_flash_error("Không nhận được mã xác thực từ {$cfg['label']}.", $source);
    }

    try {
        $accessToken = oauth_exchange_code($cfg['id'], $code);
        $profile = oauth_fetch_profile($cfg['id'], $accessToken);
        $user = oauth_find_or_create_user($cfg['id'], $profile);
        login_user((int) $user['id']);
        redirect(oauth_resolve_post_login_redirect($user));
    } catch (Throwable $ex) {
        error_log("OAuth callback error ({$cfg['id']}): " . $ex->getMessage());
        oauth_flash_error($ex->getMessage(), $source);
    }
}
