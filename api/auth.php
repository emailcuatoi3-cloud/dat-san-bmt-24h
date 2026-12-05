<?php
/**
 * API xác thực: đăng nhập, đăng ký, đăng xuất, quên / đặt lại mật khẩu.
 */
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/mailer.php';

function home_of_role(string $role): string
{
    return $role === 'admin' ? '/quan-tri' : ($role === 'owner' ? '/chu-san' : '/tai-khoan');
}

if (!function_exists('valid_email')) {
    function valid_email(string $email): bool
    {
        return (bool) filter_var($email, FILTER_VALIDATE_EMAIL) || (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email);
    }
}

run_api([
    'login' => function () {
        $email = mb_strtolower(in_str('email'));
        $password = (string) (input()['password'] ?? '');
        if (!valid_email($email)) fail('Email chưa đúng định dạng.');
        if (strlen($password) < 6) fail('Mật khẩu cần ít nhất 6 ký tự.');

        // 1. Kiểm tra tài khoản users trước (Quản trị viên, Chủ sân, Khách hàng)
        $u = q_one('SELECT id, password_hash, role, status FROM users WHERE email = ?', [$email]);
        if ($u && password_verify($password, $u['password_hash'])) {
            if ($u['status'] === 'suspended') fail('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
            login_user((int) $u['id']);
            $redirect = in_str('redirect');
            $target = get_auth_redirect_target($redirect !== '' ? $redirect : null, $u['role']);
            if ($u['role'] === 'customer' && (str_starts_with($target, '/chu-san') || str_starts_with($target, '/quan-tri'))) {
                $target = '/tai-khoan';
            } elseif ($u['role'] === 'owner' && str_starts_with($target, '/quan-tri')) {
                $target = '/chu-san';
            }
            unset($_SESSION['auth_redirect']);
            return ['redirect' => url($target), 'role' => $u['role']];
        }

        // 2. Kiểm tra tài khoản Nhân viên cơ sở (owner_staff)
        $st = q_one('SELECT s.*, u.business_name, u.full_name as owner_name FROM owner_staff s JOIN users u ON u.id = s.owner_id WHERE s.email = ?', [$email]);
        if ($st && !empty($st['password_hash']) && password_verify($password, $st['password_hash'])) {
            if ($st['status'] === 'inactive') fail('Tài khoản nhân viên này đang tạm khóa hoặc đã nghỉ việc tại cơ sở.');
            login_staff($st);
            $redirect = in_str('redirect');
            $target = ($redirect !== '' && str_starts_with($redirect, '/chu-san')) ? $redirect : '/chu-san';
            unset($_SESSION['auth_redirect']);
            return ['redirect' => url($target), 'role' => 'staff'];
        }

        fail('Email hoặc mật khẩu không đúng. Vui lòng thử lại.');
    },

    'register' => function () {
        $role = in_str('role') === 'owner' ? 'owner' : 'customer';
        $email = mb_strtolower(in_str('email'));
        $name = in_str('name');
        $phone = preg_replace('/[^\d+]/', '', in_str('phone'));
        $business = in_str('businessName');
        $password = (string) (input()['password'] ?? '');
        if ($role === 'owner' && mb_strlen($business) < 3) fail('Vui lòng nhập tên sân hoặc cơ sở của bạn.');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập họ tên đầy đủ.');
        if (!valid_email($email)) fail('Email chưa đúng định dạng.');
        if (!preg_match('/^0\d{9,10}$/', $phone) && !preg_match('/^\+84\d{9,10}$/', $phone)) fail('Số điện thoại chưa đúng (ví dụ 0912 345 678).');
        if (strlen($password) < 6) fail('Mật khẩu cần ít nhất 6 ký tự.');
        if (q_val('SELECT id FROM users WHERE email = ?', [$email])) fail('Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.');
        if ($role === 'owner' && mb_strlen(trim(in_str('address'))) < 8) fail('Vui lòng nhập địa chỉ sân đầy đủ (số nhà, đường, phường).');
        // Chủ sân mới được tạo như tài khoản khách; quyền chủ sân chỉ mở khi quản trị viên duyệt yêu cầu
        q('INSERT INTO users (email, password_hash, full_name, phone, role, business_name, favorites) VALUES (?,?,?,?,?,?,?)',
            [$email, password_hash($password, PASSWORD_DEFAULT), $name, $phone, 'customer', '', '[]']);
        $id = (int) db()->lastInsertId();
        login_user($id);
        if ($role === 'owner') {
            create_owner_request(q_one('SELECT * FROM users WHERE id = ?', [$id]), input() + ['contactName' => $name]);
            return ['redirect' => url('/dang-ky-chu-san')];
        }
        $target = get_auth_redirect_target(in_str('redirect') ?: null, 'customer');
        unset($_SESSION['auth_redirect']);
        return ['redirect' => url($target)];
    },

    'logout' => function () {
        logout_user();
        return ['redirect' => url('/')];
    },

    'stop_impersonate' => function () {
        stop_impersonating();
        return ['redirect' => url('/quan-tri?tab=accounts')];
    },

    'me' => function () {
        return public_profile(current_user());
    },

    'oauth_providers' => function () {
        return [
            'providers' => oauth_providers_status(),
            'googleUrl' => url('/auth/google'),
            'facebookUrl' => url('/auth/facebook'),
        ];
    },

    'forgot' => function () {
        $email = mb_strtolower(in_str('email'));
        if (!valid_email($email)) fail('Email chưa đúng định dạng. Ví dụ: minhquan@gmail.com.');

        $u = q_one('SELECT id, email, full_name, status, reset_token, reset_expires FROM users WHERE email = ?', [$email]);
        if (!$u) {
            fail('Không tìm thấy tài khoản nào được đăng ký với email này.');
        }
        if ($u['status'] === 'suspended') {
            fail('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
        }

        // Chống gửi OTP liên tục trong vòng 60 giây
        if (!empty($u['reset_expires']) && !empty($u['reset_token']) && !str_starts_with((string) $u['reset_token'], 'ok:')) {
            $sentAt = strtotime($u['reset_expires']) - 600;
            $wait = 60 - (time() - $sentAt);
            if ($wait > 0 && $wait <= 60) {
                fail("Bạn vừa yêu cầu mã OTP trước đó. Vui lòng đợi {$wait} giây rồi thử gửi lại.");
            }
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $otpHash = substr(hash('sha256', $u['id'] . '|' . $otp), 0, 56) . ':0';
        $expiresAt = date('Y-m-d H:i:s', time() + 600); // OTP hiệu lực 10 phút
        q('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [$otpHash, $expiresAt, $u['id']]);

        $smtpErr = null;
        if (!send_password_reset_otp_email($u, $otp, $smtpErr)) {
            q('UPDATE users SET reset_token = NULL, reset_expires = NULL WHERE id = ?', [$u['id']]);
            fail('Không thể gửi mã OTP qua email lúc này. Vui lòng thử lại sau hoặc gọi hotline hỗ trợ.');
        }

        return [
            'sent' => true,
            'email' => $u['email'],
            'expiresInMinutes' => 10,
            'cooldownSeconds' => 60,
        ];
    },

    'verify_otp' => function () {
        $email = mb_strtolower(in_str('email'));
        $otp = preg_replace('/\D/', '', in_str('otp'));
        if (!valid_email($email)) fail('Email chưa đúng định dạng.');
        if (!preg_match('/^\d{6}$/', $otp)) fail('Vui lòng nhập đủ mã OTP gồm 6 chữ số.');

        $u = q_one('SELECT id, email, status, reset_token, reset_expires FROM users WHERE email = ?', [$email]);
        if (!$u || empty($u['reset_token']) || str_starts_with((string) $u['reset_token'], 'ok:')) {
            fail('Chưa có mã OTP hợp lệ hoặc mã đã được sử dụng. Vui lòng yêu cầu mã mới.');
        }
        if ($u['status'] === 'suspended') {
            fail('Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.');
        }
        if (empty($u['reset_expires']) || strtotime($u['reset_expires']) <= time()) {
            q('UPDATE users SET reset_token = NULL, reset_expires = NULL WHERE id = ?', [$u['id']]);
            fail('Mã OTP đã hết hạn (quá 10 phút). Vui lòng bấm gửi lại mã mới.');
        }

        [$storedHash, $attemptsRaw] = array_pad(explode(':', (string) $u['reset_token'], 2), 2, '0');
        $attempts = (int) $attemptsRaw;
        $expectedHash = substr(hash('sha256', $u['id'] . '|' . $otp), 0, 56);

        if (!hash_equals($storedHash, $expectedHash)) {
            $attempts++;
            if ($attempts >= 5) {
                q('UPDATE users SET reset_token = NULL, reset_expires = NULL WHERE id = ?', [$u['id']]);
                fail('Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu gửi lại mã OTP mới.');
            }
            q('UPDATE users SET reset_token = ? WHERE id = ?', [$storedHash . ':' . $attempts, $u['id']]);
            $left = 5 - $attempts;
            fail("Mã OTP không chính xác. Bạn còn {$left} lần thử.");
        }

        $verifiedToken = 'ok:' . bin2hex(random_bytes(24));
        q('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [$verifiedToken, date('Y-m-d H:i:s', time() + 600), $u['id']]);

        return [
            'verified' => true,
            'resetToken' => $verifiedToken,
        ];
    },

    'reset' => function () {
        $token = trim(in_str('token'));
        $password = (string) (input()['password'] ?? '');
        $confirm = input()['confirm'] ?? null;
        if (!$token || !str_starts_with($token, 'ok:')) fail('Phiên xác thực OTP không hợp lệ. Vui lòng xác thực lại OTP.');
        if (strlen($password) < 6) fail('Mật khẩu cần ít nhất 6 ký tự.');
        if ($confirm !== null && $password !== (string) $confirm) fail('Mật khẩu nhập lại không khớp.');

        $u = q_one('SELECT id, status FROM users WHERE reset_token = ? AND reset_expires > ?', [$token, now_sql()]);
        if (!$u) fail('Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
        if ($u['status'] === 'suspended') fail('Tài khoản đang bị tạm khóa, không thể đặt lại mật khẩu.');

        q('UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
        return ['redirect' => url('/dang-nhap?reset=success')];
    },
]);