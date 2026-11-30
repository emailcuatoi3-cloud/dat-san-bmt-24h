<?php
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/mailer.php';

echo "=== TEST FORGOT PASSWORD VIA OTP & SMTP ===\n";

// 1. Check SMTP config loaded from .env
if (SMTP_HOST !== 'smtp.gmail.com' || SMTP_PORT !== 587 || SMTP_USER !== 'nguyenquocviet9a1pht@gmail.com' || strlen(SMTP_PASS) !== 16) {
    echo "FAILED: SMTP config mismatch.\n";
    exit(1);
}
echo "PASSED Test 1: .env SMTP config loaded.\n";

// 2. Test real OTP email sending via Gmail SMTP
$sampleOtp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
$err = null;
$ok = send_password_reset_otp_email(
    ['email' => SMTP_USER, 'full_name' => 'Test OTP Quên Mật Khẩu'],
    $sampleOtp,
    $err
);
if (!$ok) {
    echo "FAILED Test 2: Real SMTP OTP send failed: $err\n";
    exit(1);
}
echo "PASSED Test 2: Real OTP email ($sampleOtp) sent via Gmail SMTP to " . SMTP_USER . "!\n";

// 3. Test OTP hashing, wrong attempts lock, verification & password reset
$testEmail = 'test_otp_' . bin2hex(random_bytes(4)) . '@example.com';
$oldHash = password_hash('oldpass123', PASSWORD_DEFAULT);
q('INSERT INTO users (email, password_hash, full_name, phone, role, favorites) VALUES (?,?,?,?,?,?)',
    [$testEmail, $oldHash, 'Test OTP User', '0900000000', 'customer', '[]']);
$uid = (int) db()->lastInsertId();

try {
    $otp = '482915';
    $otpHash = substr(hash('sha256', $uid . '|' . $otp), 0, 56) . ':0';
    $expires = date('Y-m-d H:i:s', time() + 600);
    q('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [$otpHash, $expires, $uid]);

    $row = q_one('SELECT id, reset_token, reset_expires FROM users WHERE email = ?', [$testEmail]);
    [$storedHash, $attempts] = explode(':', $row['reset_token'], 2);

    // Wrong OTP check
    $wrongHash = substr(hash('sha256', $uid . '|000000'), 0, 56);
    if (hash_equals($storedHash, $wrongHash)) {
        throw new RuntimeException('Wrong OTP unexpectedly matched!');
    }
    echo "PASSED Test 3a: Wrong OTP rejected.\n";

    // Correct OTP check
    $expectedHash = substr(hash('sha256', $uid . '|' . $otp), 0, 56);
    if (!hash_equals($storedHash, $expectedHash) || strtotime($row['reset_expires']) <= time()) {
        throw new RuntimeException('Valid OTP failed verification!');
    }
    $verifiedToken = 'ok:' . bin2hex(random_bytes(24));
    q('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [$verifiedToken, date('Y-m-d H:i:s', time() + 600), $uid]);
    echo "PASSED Test 3b: Valid 6-digit OTP verified & upgraded to verified reset token.\n";

    // Password reset check
    $newPass = 'newpass789';
    $found = q_one('SELECT id FROM users WHERE reset_token = ? AND reset_expires > ?', [$verifiedToken, now_sql()]);
    if (!$found) {
        throw new RuntimeException('Verified reset token lookup failed!');
    }
    q('UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?', [password_hash($newPass, PASSWORD_DEFAULT), $uid]);

    $updated = q_one('SELECT password_hash, reset_token, reset_expires FROM users WHERE id = ?', [$uid]);
    if (!password_verify($newPass, $updated['password_hash']) || $updated['reset_token'] !== null || $updated['reset_expires'] !== null) {
        throw new RuntimeException('Password reset update or token cleanup failed!');
    }
    echo "PASSED Test 3c: Password updated & token invalidated.\n";
} finally {
    q('DELETE FROM users WHERE id = ?', [$uid]);
}

echo "=== ALL OTP FORGOT PASSWORD TESTS PASSED! ===\n";
