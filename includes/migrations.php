<?php
/**
 * Tự động bổ sung các bảng và cột mở rộng theo kiến trúc Sitemap (Client, Chủ sân, Admin).
 * Chạy an toàn nhiều lần (idempotent) và chỉ kiểm tra 1 lần mỗi tiến trình hoặc khi bảng chưa tồn tại.
 */

function wheel_default_prizes(): array
{
    return [
        ['code' => 'QUAY10', 'short' => '-10%', 'sub' => 'Tiền sân', 'badge' => '-10%', 'title' => 'Giảm 10% tiền sân', 'type' => 'percent', 'value' => 10, 'minOrder' => 100000, 'desc' => 'Áp dụng cho mọi khung giờ từ 100.000đ', 'color' => '#15803d', 'colorDark' => '#166534', 'weight' => 100, 'active' => true],
        ['code' => 'QUAY20K', 'short' => '20K', 'sub' => 'Voucher', 'badge' => '20K', 'title' => 'Voucher 20.000đ', 'type' => 'amount', 'value' => 20000, 'minOrder' => 0, 'desc' => 'Trừ trực tiếp 20.000đ vào đơn đặt sân', 'color' => '#ea580c', 'colorDark' => '#c2410c', 'weight' => 100, 'active' => true],
        ['code' => 'NUOCFREE', 'short' => '2 Nước', 'sub' => 'Miễn phí', 'badge' => 'FREE', 'title' => 'Tặng 2 chai nước suối', 'type' => 'gift', 'value' => 0, 'minOrder' => 0, 'desc' => 'Đưa mã cho nhân viên sân khi check-in', 'color' => '#0f766e', 'colorDark' => '#115e59', 'weight' => 100, 'active' => true],
        ['code' => 'QUAY15', 'short' => '-15%', 'sub' => 'Giờ vàng', 'badge' => '-15%', 'title' => 'Giảm 15% giờ vàng', 'type' => 'percent', 'value' => 15, 'minOrder' => 0, 'desc' => 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'color' => '#d97706', 'colorDark' => '#b45309', 'weight' => 100, 'active' => true],
        ['code' => 'QUAY50K', 'short' => '50K', 'sub' => 'VIP', 'badge' => '50K', 'title' => 'Voucher VIP 50.000đ', 'type' => 'amount', 'value' => 50000, 'minOrder' => 300000, 'desc' => 'Áp dụng cho đơn đặt từ 300.000đ', 'color' => '#2563eb', 'colorDark' => '#1d4ed8', 'weight' => 100, 'active' => true],
        ['code' => 'THEM30P', 'short' => '+30 Phút', 'sub' => 'Chơi thêm', 'badge' => '+30P', 'title' => 'Tặng 30 phút chơi thêm', 'type' => 'gift', 'value' => 0, 'minOrder' => 0, 'desc' => 'Áp dụng khi sân còn trống khung liền kề', 'color' => '#7c3aed', 'colorDark' => '#6d28d9', 'weight' => 100, 'active' => true],
    ];
}

function wheel_config(bool $fresh = false): array
{
    $settings = system_settings_all($fresh);
    $raw = trim((string) ($settings['wheel_prizes'] ?? ''));
    if ($raw === '') {
        $prizes = wheel_default_prizes();
    } else {
        $prizes = json_decode($raw, true);
        if (!is_array($prizes) || json_last_error() !== JSON_ERROR_NONE) {
            throw new RuntimeException('Cấu hình phần thưởng vòng quay không hợp lệ.');
        }
    }

    $known = [];
    foreach (wheel_default_prizes() as $prize) $known[$prize['code']] = $prize;
    $resolved = [];
    $seen = [];
    foreach ($prizes as $prize) {
        if (!is_array($prize) || empty($prize['code']) || !is_string($prize['code'])) {
            throw new RuntimeException('Cấu hình vòng quay chứa mã phần thưởng không hợp lệ.');
        }
        $code = strtoupper(trim($prize['code']));
        if ($code === '' || isset($seen[$code])) continue;
        $seen[$code] = true;
        $base = $known[$code] ?? [
            'code' => $code,
            'short' => $code,
            'sub' => 'Ưu đãi',
            'badge' => $code,
            'title' => 'Mã ưu đãi ' . $code,
            'type' => 'amount',
            'value' => 10000,
            'minOrder' => 0,
            'desc' => '',
            'color' => '#15803d',
            'colorDark' => '#166534',
            'weight' => 100,
            'active' => true,
        ];
        $merged = array_merge($base, $prize);
        $merged['code'] = $code;
        $resolved[] = $merged;
    }

    return [
        'enabled' => (string) ($settings['wheel_enabled'] ?? '1') === '1',
        'cooldownHours' => max(1, min(8760, (int) ($settings['wheel_cooldown_hours'] ?? (defined('WHEEL_COOLDOWN_HOURS') ? WHEEL_COOLDOWN_HOURS : 168)))),
        'prizes' => $resolved,
    ];
}

function system_settings_all(bool $fresh = false): array
{
    static $cache = null;
    if ($fresh) $cache = null;
    if ($cache !== null) return $cache;
    ensure_sitemap_schema();
    $rows = q_all('SELECT skey, svalue FROM system_settings');
    $map = [];
    foreach ($rows as $r) $map[$r['skey']] = $r['svalue'];
    $defaults = [
        'site_name' => SITE_NAME,
        'hotline' => HOTLINE,
        'support_email' => SUPPORT_EMAIL,
        'site_address' => 'TP. Buôn Ma Thuột, Tỉnh Đắk Lắk',
        'bank_id' => BANK_BIN,
        'bank_name' => BANK_NAME,
        'bank_account' => BANK_ACCOUNT,
        'bank_holder' => BANK_ACCOUNT_NAME,
        'deposit_rate' => (string) ((int) round(DEPOSIT_RATE * 100)),
        'hold_minutes' => (string) HOLD_MINUTES,
        'cancel_cutoff_hours' => (string) CANCEL_CUTOFF_HOURS,
        'general_policy' => "Khách hàng hủy sân trước giờ chơi từ 4 giờ trở lên được hoàn 100% tiền cọc.\nTrong vòng 4 giờ trước giờ chơi, nút hủy sẽ khóa — vui lòng gọi hotline để chủ sân hỗ trợ.\nSau khi chủ sân duyệt đơn, khách hàng có 15 phút để chuyển khoản tiền cọc giữ chỗ.",
        'mail_enabled' => '1',
        'smtp_host' => defined('SMTP_HOST') ? SMTP_HOST : 'smtp.gmail.com',
        'smtp_port' => (string) (defined('SMTP_PORT') ? SMTP_PORT : 587),
        'smtp_user' => defined('SMTP_USER') ? SMTP_USER : '',
        'smtp_pass' => '',
        'smtp_from_name' => defined('SMTP_FROM_NAME') ? SMTP_FROM_NAME : SITE_NAME,
        'mail_admin_notify' => '',
        'mail_admin_copy_all' => '1',
        'wheel_enabled' => '1',
        'wheel_cooldown_hours' => (string) (defined('WHEEL_COOLDOWN_HOURS') ? WHEEL_COOLDOWN_HOURS : 168),
        'wheel_prizes' => j(wheel_default_prizes()),
        'ai_enabled' => '1',
        'ai_bot_name' => 'Trợ lý AI BMT 24H',
        'ai_greeting' => 'Chào bạn, mình là trợ lý AI của Đặt Sân BMT 24H. Bạn cần hỏi về giá sân, khung giờ trống, lịch cố định hay ưu đãi hôm nay?',
        'ai_quick_replies' => j(['Xem giá sân', 'Sân trống tối nay', 'Cách đặt sân', 'Chính sách hủy', 'Vòng quay ưu đãi']),
        'ai_fallback_reply' => 'Mình chưa chắc đã hiểu đúng câu này. Bạn có thể hỏi về giá sân, giờ mở cửa, chính sách hủy, ưu đãi hoặc gọi hotline để gặp nhân viên hỗ trợ nhé.',
        'ai_custom_qa' => j([
            ['keywords' => 'lich co dinh, dat thang, co dinh', 'answer' => 'Bạn có thể đăng ký Lịch cố định theo tuần (ví dụ Thứ 3 – Thứ 5 hằng tuần) ngay trong mục Tài khoản của tôi → Lịch cố định để chủ sân giữ sân dài hạn với giá ưu đãi.'],
            ['keywords' => 'voucher, vi voucher, ma giam', 'answer' => 'Bạn hãy mở trang Ưu đãi để lưu mã giảm giá hoặc tham gia Vòng quay ưu đãi. Mọi mã nhận được sẽ lưu tự động trong Tài khoản → Ví voucher.'],
        ]),
    ];
    $cache = array_merge($defaults, $map);
    return $cache;
}

function system_setting(string $key, string $default = ''): string
{
    $all = system_settings_all();
    return array_key_exists($key, $all) ? (string) $all[$key] : $default;
}

function system_settings_save(array $pairs): void
{
    ensure_sitemap_schema();
    foreach ($pairs as $k => $v) {
        q('INSERT INTO system_settings (skey, svalue) VALUES (?, ?) ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)', [(string) $k, (string) $v]);
    }
    system_settings_all(true);
}

// push_notification() được cung cấp bởi includes/notifications.php (nạp qua includes/bootstrap.php).

function ensure_sitemap_schema(): void
{
    static $done = false;
    if ($done) return;
    $done = true;

    $pdo = db();
    // Nếu DB chưa được import (thiếu bảng lõi `users`), dừng ngay để tránh tự tạo bảng lẻ gây lỗi khi import database.sql
    try {
        if (!$pdo->query("SHOW TABLES LIKE 'users'")->fetchColumn()) {
            return;
        }
    } catch (Throwable $e) {
        return;
    }

    $schemaVersion = '20261215_01';
    try {
        $curVer = $pdo->query("SELECT svalue FROM system_settings WHERE skey = 'schema_version'")->fetchColumn();
        if ($curVer === $schemaVersion) {
            return;
        }
    } catch (Throwable $e) {
        // Bảng system_settings chưa tồn tại — tiếp tục chạy migration đầy đủ bên dưới
    }
    $markSchemaDone = function () use ($pdo, $schemaVersion): void {
        try {
            $stmt = $pdo->prepare("INSERT INTO system_settings (skey, svalue) VALUES ('schema_version', ?) ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)");
            $stmt->execute([$schemaVersion]);
        } catch (Throwable $e) {}
    };

    // Nâng cấp bảng notifications (role_scope, dedup_key, meta, type mở rộng) & users.notify_prefs
    $hasNotifDedup = false;
    $hasUserNotifyPrefs = false;
    try {
        $hasNotifDedup = (bool) $pdo->query("SHOW COLUMNS FROM notifications LIKE 'dedup_key'")->fetchColumn();
        if (!$hasNotifDedup) {
            $pdo->exec("ALTER TABLE notifications
                MODIFY COLUMN `type` VARCHAR(30) NOT NULL DEFAULT 'system',
                ADD COLUMN `role_scope` VARCHAR(20) NOT NULL DEFAULT 'all' AFTER `type`,
                ADD COLUMN `dedup_key` VARCHAR(120) NULL DEFAULT NULL AFTER `is_read`,
                ADD COLUMN `meta` TEXT NULL AFTER `dedup_key`,
                ADD INDEX `idx_nt_dedup` (`user_id`, `dedup_key`)");
            $pdo->exec("UPDATE notifications SET role_scope = CASE
                WHEN link LIKE '/chu-san%' THEN 'owner'
                WHEN link LIKE '/quan-tri%' THEN 'admin'
                ELSE 'customer'
            END WHERE role_scope = 'all'");
            $hasNotifDedup = true;
        }
        $hasUserNotifyPrefs = (bool) $pdo->query("SHOW COLUMNS FROM users LIKE 'notify_prefs'")->fetchColumn();
        if (!$hasUserNotifyPrefs) {
            $pdo->exec("ALTER TABLE users ADD COLUMN `notify_prefs` TEXT NULL AFTER `avatar`");
            $hasUserNotifyPrefs = true;
        }
    } catch (Throwable $e) {}

    // Nâng cấp mặc định thời gian giữ chỗ chờ thanh toán từ 5 phút -> 15 phút (chạy 1 lần)
    try {
        $migrated15m = $pdo->query("SELECT svalue FROM system_settings WHERE skey = 'migrated_hold_15m'")->fetchColumn();
        if (!$migrated15m) {
            try { $pdo->exec("ALTER TABLE owner_settings MODIFY COLUMN hold_minutes INT NOT NULL DEFAULT 15"); } catch (Throwable $e) {}
            try { $pdo->exec("UPDATE owner_settings SET hold_minutes = 15 WHERE hold_minutes = 5"); } catch (Throwable $e) {}
            try { $pdo->exec("UPDATE system_settings SET svalue = '15' WHERE skey = 'hold_minutes' AND svalue = '5'"); } catch (Throwable $e) {}
            try { $pdo->exec("UPDATE system_settings SET svalue = REPLACE(svalue, '5 phút', '15 phút') WHERE skey = 'general_policy'"); } catch (Throwable $e) {}
            $pdo->exec("INSERT INTO system_settings (skey, svalue) VALUES ('migrated_hold_15m', '1') ON DUPLICATE KEY UPDATE svalue = '1'");
        }
    } catch (Throwable $e) {}

    // Bổ sung cột court_id cho owner_staff (phân quyền nhân viên theo đúng sân cơ sở)
    try {
        $hasStaffCourt = $pdo->query("SHOW COLUMNS FROM owner_staff LIKE 'court_id'")->fetchColumn();
        if (!$hasStaffCourt) {
            $pdo->exec("ALTER TABLE owner_staff ADD COLUMN court_id VARCHAR(40) NULL DEFAULT NULL AFTER owner_id");
            $pdo->exec("ALTER TABLE owner_staff ADD KEY idx_staff_court (court_id)");
        }
    } catch (Throwable $e) {}

    // Bổ sung sân con (Sân 1, Sân 2, Sân 3...) cho courts, bookings và recurring_bookings
    try {
        if (!$pdo->query("SHOW COLUMNS FROM courts LIKE 'sub_courts'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE courts ADD COLUMN sub_courts TEXT NULL AFTER field_types");
        }
        if (!$pdo->query("SHOW COLUMNS FROM courts LIKE 'sub_court_details'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE courts ADD COLUMN sub_court_details TEXT NULL AFTER sub_courts");
        }
        if (!$pdo->query("SHOW COLUMNS FROM bookings LIKE 'sub_court'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN sub_court VARCHAR(80) NULL DEFAULT NULL AFTER court_name, ADD KEY idx_bk_sub (court_id, booking_date, sub_court)");
        }
        if (!$pdo->query("SHOW COLUMNS FROM recurring_bookings LIKE 'sub_court'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE recurring_bookings ADD COLUMN sub_court VARCHAR(80) NULL DEFAULT NULL AFTER court_name");
        }
    } catch (Throwable $e) {}

    // Bổ sung password_hash cho owner_staff (tài khoản nhân viên cơ sở)
    try {
        $hasStaffPwd = $pdo->query("SHOW COLUMNS FROM owner_staff LIKE 'password_hash'")->fetchColumn();
        if (!$hasStaffPwd) {
            $pdo->exec("ALTER TABLE owner_staff ADD COLUMN password_hash VARCHAR(255) NULL AFTER email");
            $defPwd = password_hash('123456', PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE owner_staff SET password_hash = ? WHERE password_hash IS NULL OR password_hash = ''");
            $stmt->execute([$defPwd]);
        }
    } catch (Throwable $e) {}

    // Bổ sung cột images cho owner_requests (lưu danh sách ảnh bao quát sân tải lên)
    try {
        $hasReqImages = $pdo->query("SHOW COLUMNS FROM owner_requests LIKE 'images'")->fetchColumn();
        if (!$hasReqImages) {
            $pdo->exec("ALTER TABLE owner_requests ADD COLUMN images TEXT NULL AFTER note");
        }
    } catch (Throwable $e) {}

    // Bổ sung cột đăng nhập mạng xã hội (Google / Facebook OAuth) cho users
    try {
        if (!$pdo->query("SHOW COLUMNS FROM users LIKE 'oauth_provider'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE users ADD COLUMN oauth_provider VARCHAR(20) NULL DEFAULT NULL AFTER status");
        }
        if (!$pdo->query("SHOW COLUMNS FROM users LIKE 'oauth_id'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE users ADD COLUMN oauth_id VARCHAR(120) NULL DEFAULT NULL AFTER oauth_provider");
        }
        if (!$pdo->query("SHOW COLUMNS FROM users LIKE 'avatar'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE users ADD COLUMN avatar VARCHAR(500) NOT NULL DEFAULT '' AFTER oauth_id");
        }
        if (!$pdo->query("SHOW INDEX FROM users WHERE Key_name = 'idx_users_oauth'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE users ADD INDEX idx_users_oauth (oauth_provider, oauth_id)");
        }
        // Đồng bộ dữ liệu từ cột cũ (google_id / facebook_id) nếu có
        $hasGoogleCol = (bool) $pdo->query("SHOW COLUMNS FROM users LIKE 'google_id'")->fetchColumn();
        if ($hasGoogleCol) {
            $pdo->exec("UPDATE users SET oauth_provider = 'google', oauth_id = google_id WHERE oauth_provider IS NULL AND google_id IS NOT NULL AND google_id <> ''");
        }
        $hasFacebookCol = (bool) $pdo->query("SHOW COLUMNS FROM users LIKE 'facebook_id'")->fetchColumn();
        if ($hasFacebookCol) {
            $pdo->exec("UPDATE users SET oauth_provider = 'facebook', oauth_id = facebook_id WHERE oauth_provider IS NULL AND facebook_id IS NOT NULL AND facebook_id <> ''");
        }
    } catch (Throwable $e) {}

    // Bổ sung bảng lưu lịch sử hội thoại chatbot
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS `chatbot_history` (
            `id` VARCHAR(50) PRIMARY KEY,
            `user_id` INT NULL,
            `session_id` VARCHAR(100) NOT NULL,
            `user_message` TEXT NOT NULL,
            `bot_reply` TEXT NOT NULL,
            `provider` VARCHAR(50) DEFAULT 'gemini',
            `is_fallback` TINYINT(1) DEFAULT 0,
            `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
            INDEX `idx_user` (`user_id`),
            INDEX `idx_session` (`session_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    } catch (Throwable $e) {}

    // Bổ sung countdown_hours cho promotions (thời gian đếm ngược sau khi khách lưu mã)
    try {
        $hasCountdown = $pdo->query("SHOW COLUMNS FROM promotions LIKE 'countdown_hours'")->fetchColumn();
        if (!$hasCountdown) {
            $pdo->exec("ALTER TABLE promotions ADD COLUMN countdown_hours INT NOT NULL DEFAULT 24 AFTER usage_limit");
        }
    } catch (Throwable $e) {}

    // Cập nhật expires_at trong user_vouchers sang DATETIME để hỗ trợ đếm ngược chính xác đến từng giây
    try {
        $pdo->exec("ALTER TABLE user_vouchers MODIFY COLUMN expires_at DATETIME NULL");
    } catch (Throwable $e) {}

    // Mở rộng bookings.promo_code để lưu nhiều mã giảm giá cùng lúc (VD: "CHAOMUNG,VONGQUAY20K")
    try {
        $len = (int) $pdo->query("SELECT CHARACTER_MAXIMUM_LENGTH FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'promo_code'")->fetchColumn();
        if ($len > 0 && $len < 120) {
            $pdo->exec("ALTER TABLE bookings MODIFY COLUMN promo_code VARCHAR(120) NULL");
        }
    } catch (Throwable $e) {}

    // Thuộc tính chung cho Chủ sân & Admin trên owner_services
    try {
        $hasSharedCol = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'is_shared'")->fetchColumn();
        if (!$hasSharedCol) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN is_shared TINYINT(1) NOT NULL DEFAULT 0 AFTER active");
            $pdo->exec("UPDATE owner_services SET is_shared = 1 WHERE id IN ('sv-water', 'sv-revive', 'sv-sting', 'sv-bib', 'sv-racket', 'sv-shuttle')");
        }
    } catch (Throwable $e) {}

    // Bổ sung cancelled_by và action_log cho bookings (theo dõi ai hủy & nhật ký đơn)
    $hasActionLog = false;
    try {
        $hasCancelledBy = $pdo->query("SHOW COLUMNS FROM bookings LIKE 'cancelled_by'")->fetchColumn();
        if (!$hasCancelledBy) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN cancelled_by VARCHAR(60) NULL AFTER cancel_reason");
        }
        $hasActionLog = (bool) $pdo->query("SHOW COLUMNS FROM bookings LIKE 'action_log'")->fetchColumn();
        if (!$hasActionLog) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN action_log TEXT NULL AFTER note");
            $hasActionLog = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung thông tin ngân hàng & trạng thái xử lý hoàn cọc trong bảng refunds
    try {
        $hasRefundStatus = $pdo->query("SHOW COLUMNS FROM refunds LIKE 'status'")->fetchColumn();
        if (!$hasRefundStatus) {
            $pdo->exec("ALTER TABLE refunds ADD COLUMN status ENUM('pending','completed') NOT NULL DEFAULT 'completed' AFTER method");
            $pdo->exec("ALTER TABLE refunds ADD COLUMN bank_bin VARCHAR(20) NULL AFTER status");
            $pdo->exec("ALTER TABLE refunds ADD COLUMN bank_name VARCHAR(120) NULL AFTER bank_bin");
            $pdo->exec("ALTER TABLE refunds ADD COLUMN bank_account VARCHAR(60) NULL AFTER bank_name");
            $pdo->exec("ALTER TABLE refunds ADD COLUMN bank_holder VARCHAR(120) NULL AFTER bank_account");
            $pdo->exec("ALTER TABLE refunds ADD COLUMN completed_at DATETIME NULL AFTER note");
        }
        $hasRefundQr = $pdo->query("SHOW COLUMNS FROM refunds LIKE 'qr_image'")->fetchColumn();
        if (!$hasRefundQr) {
            $pdo->exec("ALTER TABLE refunds ADD COLUMN qr_image VARCHAR(255) NULL AFTER bank_holder");
        }
    } catch (Throwable $e) {}

    // Bổ sung đa thuộc tính cho Revive chanh muối & gỡ Sting dâu khỏi danh sách dịch vụ mặc định
    try {
        $pdo->exec("DELETE FROM service_variants WHERE service_id = 'sv-sting'");
        $pdo->exec("DELETE FROM owner_services WHERE id = 'sv-sting'");
        $revRow = $pdo->query("SELECT id, has_variants FROM owner_services WHERE id = 'sv-revive'")->fetch(PDO::FETCH_ASSOC);
        if ($revRow && empty($revRow['has_variants'])) {
            $revSchema = json_encode([
                ['name' => 'Quy cách & Nhiệt độ', 'options' => ['Chai 500ml (Ướp lạnh)', 'Chai 500ml (Nhiệt độ phòng)', 'Lốc 6 chai (Ướp lạnh)']],
            ], JSON_UNESCAPED_UNICODE);
            $pdo->prepare("UPDATE owner_services SET has_variants = 1, attributes_schema = ?, stock = 96 WHERE id = 'sv-revive'")->execute([$revSchema]);
            $revVars = [
                ['svvar-revive-cold', 'REV-500-COLD', 'Chai 500ml · Ướp lạnh', ['Quy cách & Nhiệt độ' => 'Chai 500ml (Ướp lạnh)'], 15000, 50, 1],
                ['svvar-revive-room', 'REV-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', ['Quy cách & Nhiệt độ' => 'Chai 500ml (Nhiệt độ phòng)'], 15000, 36, 2],
                ['svvar-revive-pack', 'REV-PACK-6', 'Lốc 6 chai · Ướp lạnh', ['Quy cách & Nhiệt độ' => 'Lốc 6 chai (Ướp lạnh)'], 80000, 10, 3],
            ];
            $insVar = $pdo->prepare("INSERT IGNORE INTO service_variants (id, service_id, owner_id, sku, name, attributes, price, stock, active, sort_order) VALUES (?, 'sv-revive', 2, ?, ?, ?, ?, ?, 1, ?)");
            foreach ($revVars as $rv) {
                $insVar->execute([$rv[0], $rv[1], $rv[2], json_encode($rv[3], JSON_UNESCAPED_UNICODE), $rv[4], $rv[5], $rv[6]]);
            }
        }
    } catch (Throwable $e) {}

    // Bổ sung cấu hình dịch vụ theo từng chủ sân (owner_settings) và phạm vi sân + hiển thị thanh toán (owner_services)
    $hasSvcCourtIds = false;
    $hasShowOnBooking = false;
    $hasOwnerSvcPrefs = false;
    try {
        $hasSvcCourtIds = (bool) $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'court_ids'")->fetchColumn();
        if (!$hasSvcCourtIds) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN court_ids TEXT NULL AFTER sport");
            $hasSvcCourtIds = true;
        }
        $hasShowOnBooking = (bool) $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'show_on_booking'")->fetchColumn();
        if (!$hasShowOnBooking) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN show_on_booking TINYINT(1) NOT NULL DEFAULT 1 AFTER active");
            $hasShowOnBooking = true;
        }
        $hasOwnerSvcPrefs = (bool) $pdo->query("SHOW COLUMNS FROM owner_settings LIKE 'show_services_on_booking'")->fetchColumn();
        if (!$hasOwnerSvcPrefs) {
            $pdo->exec("ALTER TABLE owner_settings
                ADD COLUMN show_services_on_booking TINYINT(1) NOT NULL DEFAULT 1 AFTER policy_note,
                ADD COLUMN allow_service_variants TINYINT(1) NOT NULL DEFAULT 1 AFTER show_services_on_booking,
                ADD COLUMN use_shared_services TINYINT(1) NOT NULL DEFAULT 1 AFTER allow_service_variants,
                ADD COLUMN hidden_shared_services TEXT NULL AFTER use_shared_services");
            $hasOwnerSvcPrefs = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung trạng thái 'refund_pending' & cột refund_info cho đơn khách hủy sau khi đã đặt cọc (chờ chủ sân hoàn cọc tay)
    $hasRefundPendingEnum = false;
    $hasRefundInfoCol = false;
    try {
        $payColType = (string) ($pdo->query("SHOW COLUMNS FROM bookings LIKE 'payment_status'")->fetchColumn(1) ?: '');
        if (!str_contains($payColType, "'refund_pending'")) {
            $pdo->exec("ALTER TABLE bookings MODIFY COLUMN payment_status ENUM('unpaid','deposit_claimed','deposit_paid','paid','refund_pending','refunded') NOT NULL DEFAULT 'unpaid'");
            $pdo->exec("DELETE r FROM refunds r JOIN bookings b ON b.code = r.booking_code WHERE r.id LIKE 'ref-%' AND b.payment_status <> 'refunded'");
            $pdo->exec("UPDATE bookings SET payment_status = 'refund_pending' WHERE status = 'cancelled' AND cancelled_by = 'customer' AND payment_status IN ('deposit_paid','paid','deposit_claimed')");
        }
        $hasRefundPendingEnum = true;
        $hasRefundInfoCol = (bool) $pdo->query("SHOW COLUMNS FROM bookings LIKE 'refund_info'")->fetchColumn();
        if (!$hasRefundInfoCol) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN refund_info TEXT NULL AFTER payment_label");
            $hasRefundInfoCol = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung cột trạng thái & phản hồi quản trị cho bảng contact_messages
    $hasContactStatus = false;
    try {
        $hasContactStatus = (bool) $pdo->query("SHOW COLUMNS FROM contact_messages LIKE 'status'")->fetchColumn();
        if (!$hasContactStatus) {
            $pdo->exec("ALTER TABLE contact_messages
                ADD COLUMN `status` ENUM('new','in_progress','resolved') NOT NULL DEFAULT 'new' AFTER `message`,
                ADD COLUMN `admin_note` TEXT NULL AFTER `status`,
                ADD COLUMN `replied_by` VARCHAR(120) NULL DEFAULT NULL AFTER `admin_note`,
                ADD COLUMN `replied_at` DATETIME NULL DEFAULT NULL AFTER `replied_by`,
                ADD COLUMN `mail_sent` TINYINT(1) NOT NULL DEFAULT 0 AFTER `replied_at`");
            $hasContactStatus = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung bảng nhật ký hoạt động chủ sân & nhân viên (owner_activity_logs)
    $hasOwnerActivityLogs = false;
    try {
        $hasOwnerActivityLogs = (bool) $pdo->query("SHOW TABLES LIKE 'owner_activity_logs'")->fetchColumn();
        if (!$hasOwnerActivityLogs) {
            $pdo->exec("CREATE TABLE IF NOT EXISTS owner_activity_logs (
                id VARCHAR(40) PRIMARY KEY,
                owner_id INT NOT NULL,
                actor_type ENUM('owner','staff','system','customer') NOT NULL DEFAULT 'owner',
                actor_id VARCHAR(40) NULL DEFAULT NULL,
                actor_name VARCHAR(120) NOT NULL,
                actor_role VARCHAR(80) NOT NULL DEFAULT '',
                module VARCHAR(40) NOT NULL DEFAULT 'bookings',
                action VARCHAR(160) NOT NULL,
                target_id VARCHAR(60) NULL DEFAULT NULL,
                target_label VARCHAR(200) NOT NULL DEFAULT '',
                detail VARCHAR(500) NOT NULL DEFAULT '',
                level ENUM('info','success','warning','danger') NOT NULL DEFAULT 'info',
                ip_address VARCHAR(45) NULL DEFAULT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                KEY idx_oal_owner_time (owner_id, created_at),
                KEY idx_oal_mod (owner_id, module),
                KEY idx_oal_level (owner_id, level)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $hasOwnerActivityLogs = true;
        }
    } catch (Throwable $e) {}

    // Mở rộng cột bookings.promo_code lên VARCHAR(255) để hỗ trợ áp dụng nhiều mã giảm giá cùng lúc
    try {
        $promoColType = (string) ($pdo->query("SHOW COLUMNS FROM bookings LIKE 'promo_code'")->fetchColumn(1) ?: '');
        if ($promoColType !== '' && preg_match('/varchar\((\d+)\)/i', $promoColType, $pm) && (int) $pm[1] < 255) {
            $pdo->exec("ALTER TABLE bookings MODIFY COLUMN promo_code VARCHAR(255) NULL DEFAULT NULL");
        }
    } catch (Throwable $e) {}

    // Bổ sung cột checkin_reminder_sent_at để gửi email nhắc khách đúng 1 lần khi mở cửa check-in (trước giờ chơi 30 phút)
    $hasCheckinRem = false;
    try {
        $hasCheckinRem = (bool) $pdo->query("SHOW COLUMNS FROM bookings LIKE 'checkin_reminder_sent_at'")->fetchColumn();
        if (!$hasCheckinRem) {
            try {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN checkin_reminder_sent_at DATETIME NULL DEFAULT NULL AFTER checked_in_at");
            } catch (Throwable $e2) {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN checkin_reminder_sent_at DATETIME NULL DEFAULT NULL");
            }
            $hasCheckinRem = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung cột pending_reminder_sent_at để gửi email nhắc chủ sân & admin đúng 1 lần khi đơn mới chờ duyệt quá 15 phút
    $hasPendingRem = false;
    try {
        $hasPendingRem = (bool) $pdo->query("SHOW COLUMNS FROM bookings LIKE 'pending_reminder_sent_at'")->fetchColumn();
        if (!$hasPendingRem) {
            try {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN pending_reminder_sent_at DATETIME NULL DEFAULT NULL AFTER checkin_reminder_sent_at");
            } catch (Throwable $e2) {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN pending_reminder_sent_at DATETIME NULL DEFAULT NULL");
            }
            $hasPendingRem = true;
        }
    } catch (Throwable $e) {}

    // Bổ sung cột review_invite_sent_at để gửi email mời đánh giá 1-click đúng 1 lần sau trận
    $hasReviewInviteSent = false;
    try {
        $hasReviewInviteSent = (bool) $pdo->query("SHOW COLUMNS FROM bookings LIKE 'review_invite_sent_at'")->fetchColumn();
        if (!$hasReviewInviteSent) {
            try {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN review_invite_sent_at DATETIME NULL DEFAULT NULL AFTER pending_reminder_sent_at");
            } catch (Throwable $e2) {
                $pdo->exec("ALTER TABLE bookings ADD COLUMN review_invite_sent_at DATETIME NULL DEFAULT NULL");
            }
            $hasReviewInviteSent = true;
        }
    } catch (Throwable $e) {}

    // Kiểm tra nhanh nếu các cột mở rộng mới nhất đã tồn tại thì bỏ qua DDL nặng
    try {
        $hasSport = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'sport'")->fetchColumn();
        $hasShared = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'is_shared'")->fetchColumn();
        if ($hasSport && $hasShared && $hasSvcCourtIds && $hasShowOnBooking && $hasOwnerSvcPrefs && $hasRefundPendingEnum && $hasRefundInfoCol && $hasActionLog && $hasNotifDedup && $hasUserNotifyPrefs && $hasContactStatus && $hasOwnerActivityLogs && $hasCheckinRem && $hasPendingRem && $hasReviewInviteSent) {
            $markSchemaDone();
            return;
        }
    } catch (Throwable $e) {
        return;
    }

    $ddl = [
        "CREATE TABLE IF NOT EXISTS recurring_bookings (
            id VARCHAR(40) PRIMARY KEY,
            court_id VARCHAR(40) NOT NULL,
            court_name VARCHAR(160) NOT NULL,
            owner_id INT NULL,
            customer_id INT NULL,
            customer_name VARCHAR(120) NOT NULL,
            customer_phone VARCHAR(30) NOT NULL DEFAULT '',
            weekdays TEXT NOT NULL COMMENT 'JSON: 1=T2..7=CN',
            start_slot VARCHAR(5) NOT NULL,
            duration_minutes INT NOT NULL DEFAULT 60,
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            price_per_session INT NOT NULL DEFAULT 0,
            status ENUM('active','paused','cancelled') NOT NULL DEFAULT 'active',
            note VARCHAR(500) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_rec_owner (owner_id),
            KEY idx_rec_customer (customer_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS user_vouchers (
            id VARCHAR(40) PRIMARY KEY,
            user_id INT NOT NULL,
            code VARCHAR(40) NOT NULL,
            title VARCHAR(160) NOT NULL,
            description VARCHAR(300) NOT NULL DEFAULT '',
            discount_type ENUM('percent','amount','gift') NOT NULL DEFAULT 'percent',
            discount_value INT NOT NULL DEFAULT 0,
            min_order INT NOT NULL DEFAULT 0,
            source ENUM('promo','wheel','system') NOT NULL DEFAULT 'promo',
            status ENUM('available','used','expired') NOT NULL DEFAULT 'available',
            expires_at DATE NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_uv_user (user_id),
            UNIQUE KEY uq_uv_user_code (user_id, code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS wheel_spins (
            id VARCHAR(40) PRIMARY KEY,
            user_id INT NOT NULL,
            prize_code VARCHAR(40) NOT NULL,
            prize_title VARCHAR(160) NOT NULL,
            prize_desc VARCHAR(300) NOT NULL DEFAULT '',
            spun_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_ws_user_time (user_id, spun_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS notifications (
            id VARCHAR(40) PRIMARY KEY,
            user_id INT NOT NULL,
            title VARCHAR(200) NOT NULL,
            body VARCHAR(500) NOT NULL DEFAULT '',
            type ENUM('booking','payment','promo','system') NOT NULL DEFAULT 'system',
            link VARCHAR(255) NOT NULL DEFAULT '',
            is_read TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_nt_user (user_id, is_read)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS inventory_logs (
            id VARCHAR(40) PRIMARY KEY,
            owner_id INT NOT NULL,
            service_id VARCHAR(40) NOT NULL,
            service_name VARCHAR(160) NOT NULL,
            type ENUM('import','export','adjust') NOT NULL DEFAULT 'import',
            quantity INT NOT NULL DEFAULT 0,
            unit_cost INT NOT NULL DEFAULT 0,
            note VARCHAR(255) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_inv_owner (owner_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS owner_staff (
            id VARCHAR(40) PRIMARY KEY,
            owner_id INT NOT NULL,
            court_id VARCHAR(40) NULL DEFAULT NULL,
            full_name VARCHAR(120) NOT NULL,
            phone VARCHAR(30) NOT NULL DEFAULT '',
            email VARCHAR(190) NOT NULL DEFAULT '',
            password_hash VARCHAR(255) NULL,
            role_name VARCHAR(80) NOT NULL DEFAULT 'Nhân viên lễ tân',
            permissions TEXT NULL COMMENT 'JSON',
            status ENUM('active','inactive') NOT NULL DEFAULT 'active',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_staff_owner (owner_id),
            KEY idx_staff_court (court_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS owner_settings (
            owner_id INT PRIMARY KEY,
            deposit_rate INT NOT NULL DEFAULT 30,
            cancel_cutoff_hours INT NOT NULL DEFAULT 4,
            hold_minutes INT NOT NULL DEFAULT 15,
            auto_approve TINYINT(1) NOT NULL DEFAULT 0,
            policy_note TEXT NULL,
            notify_new_booking TINYINT(1) NOT NULL DEFAULT 1,
            notify_cancel TINYINT(1) NOT NULL DEFAULT 1,
            notify_review TINYINT(1) NOT NULL DEFAULT 1,
            bank_name VARCHAR(120) NOT NULL DEFAULT '',
            bank_account VARCHAR(60) NOT NULL DEFAULT '',
            bank_holder VARCHAR(120) NOT NULL DEFAULT '',
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS payouts (
            id VARCHAR(40) PRIMARY KEY,
            owner_id INT NOT NULL,
            owner_name VARCHAR(160) NOT NULL,
            period_label VARCHAR(80) NOT NULL,
            gross_amount INT NOT NULL DEFAULT 0,
            commission_rate INT NOT NULL DEFAULT 5,
            commission_amount INT NOT NULL DEFAULT 0,
            net_amount INT NOT NULL DEFAULT 0,
            status ENUM('pending','transferred') NOT NULL DEFAULT 'pending',
            note VARCHAR(255) NOT NULL DEFAULT '',
            transferred_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_payout_owner (owner_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS system_settings (
            skey VARCHAR(80) PRIMARY KEY,
            svalue TEXT NULL,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS service_variants (
            id VARCHAR(40) PRIMARY KEY,
            service_id VARCHAR(40) NOT NULL,
            owner_id INT NOT NULL,
            sku VARCHAR(60) NOT NULL DEFAULT '',
            name VARCHAR(160) NOT NULL,
            attributes TEXT NOT NULL COMMENT 'JSON: {\"Màu sắc\":\"Cam\",\"Kích cỡ\":\"L\"}',
            price INT NOT NULL DEFAULT 0,
            stock INT NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            KEY idx_sv_service (service_id),
            KEY idx_sv_owner (owner_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS owner_activity_logs (
            id VARCHAR(40) PRIMARY KEY,
            owner_id INT NOT NULL,
            actor_type ENUM('owner','staff','system','customer') NOT NULL DEFAULT 'owner',
            actor_id VARCHAR(40) NULL DEFAULT NULL,
            actor_name VARCHAR(120) NOT NULL,
            actor_role VARCHAR(80) NOT NULL DEFAULT '',
            module VARCHAR(40) NOT NULL DEFAULT 'bookings',
            action VARCHAR(160) NOT NULL,
            target_id VARCHAR(60) NULL DEFAULT NULL,
            target_label VARCHAR(200) NOT NULL DEFAULT '',
            detail VARCHAR(500) NOT NULL DEFAULT '',
            level ENUM('info','success','warning','danger') NOT NULL DEFAULT 'info',
            ip_address VARCHAR(45) NULL DEFAULT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_oal_owner_time (owner_id, created_at),
            KEY idx_oal_mod (owner_id, module),
            KEY idx_oal_level (owner_id, level)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    ];

    foreach ($ddl as $sql) {
        $pdo->exec($sql);
    }

    // Mở rộng ENUM cho categories.kind (thêm 'amenity') và courts.status (thêm 'pending')
    try {
        $pdo->exec("ALTER TABLE categories MODIFY COLUMN kind ENUM('sport','area','amenity') NOT NULL DEFAULT 'sport'");
    } catch (Throwable $e) {}
    try {
        $pdo->exec("ALTER TABLE courts MODIFY COLUMN status ENUM('active','pending','maintenance','paused') NOT NULL DEFAULT 'active'");
    } catch (Throwable $e) {}
    try {
        $pdo->exec("ALTER TABLE bookings MODIFY COLUMN payment_status ENUM('unpaid','deposit_claimed','deposit_paid','paid','refunded') NOT NULL DEFAULT 'unpaid'");
    } catch (Throwable $e) {}
    try {
        $hasApproved = $pdo->query("SHOW COLUMNS FROM bookings LIKE 'approved_at'")->fetchColumn();
        if (!$hasApproved) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN approved_at DATETIME NULL AFTER status");
        }
    } catch (Throwable $e) {}
    try {
        $hasVariantsCol = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'has_variants'")->fetchColumn();
        if (!$hasVariantsCol) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN has_variants TINYINT(1) NOT NULL DEFAULT 0 AFTER stock");
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN attributes_schema TEXT NULL AFTER has_variants");
        }
    } catch (Throwable $e) {}
    try {
        $hasSportCol = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'sport'")->fetchColumn();
        if (!$hasSportCol) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN sport ENUM('all','football','badminton') NOT NULL DEFAULT 'all' AFTER category");
            $pdo->exec("UPDATE owner_services SET sport = 'football' WHERE id IN ('sv-ball', 'sv-bib')");
            $pdo->exec("UPDATE owner_services SET sport = 'badminton' WHERE id IN ('sv-racket', 'sv-shuttle')");
            $pdo->exec("UPDATE owner_services SET sport = 'all' WHERE id IN ('sv-water', 'sv-revive', 'sv-sting')");
        }
        // Xóa dịch vụ không hợp lý (mì tôm)
        $pdo->exec("DELETE FROM owner_services WHERE id = 'sv-noodle'");
    } catch (Throwable $e) {}
    try {
        $hasSharedCol = $pdo->query("SHOW COLUMNS FROM owner_services LIKE 'is_shared'")->fetchColumn();
        if (!$hasSharedCol) {
            $pdo->exec("ALTER TABLE owner_services ADD COLUMN is_shared TINYINT(1) NOT NULL DEFAULT 0 AFTER active");
            $pdo->exec("UPDATE owner_services SET is_shared = 1 WHERE id IN ('sv-water', 'sv-revive', 'sv-sting', 'sv-bib', 'sv-racket', 'sv-shuttle')");
        }
    } catch (Throwable $e) {}

    // Bổ sung cột court_id cho owner_staff (phân quyền nhân viên theo đúng sân cơ sở)
    try {
        $hasStaffCourt = $pdo->query("SHOW COLUMNS FROM owner_staff LIKE 'court_id'")->fetchColumn();
        if (!$hasStaffCourt) {
            $pdo->exec("ALTER TABLE owner_staff ADD COLUMN court_id VARCHAR(40) NULL DEFAULT NULL AFTER owner_id");
            $pdo->exec("ALTER TABLE owner_staff ADD KEY idx_staff_court (court_id)");
        }
    } catch (Throwable $e) {}

    // Bổ sung sân con (Sân 1, Sân 2, Sân 3...) cho courts, bookings và recurring_bookings
    try {
        if (!$pdo->query("SHOW COLUMNS FROM courts LIKE 'sub_courts'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE courts ADD COLUMN sub_courts TEXT NULL AFTER field_types");
        }
        if (!$pdo->query("SHOW COLUMNS FROM courts LIKE 'sub_court_details'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE courts ADD COLUMN sub_court_details TEXT NULL AFTER sub_courts");
        }
        if (!$pdo->query("SHOW COLUMNS FROM bookings LIKE 'sub_court'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE bookings ADD COLUMN sub_court VARCHAR(80) NULL DEFAULT NULL AFTER court_name, ADD KEY idx_bk_sub (court_id, booking_date, sub_court)");
        }
        if (!$pdo->query("SHOW COLUMNS FROM recurring_bookings LIKE 'sub_court'")->fetchColumn()) {
            $pdo->exec("ALTER TABLE recurring_bookings ADD COLUMN sub_court VARCHAR(80) NULL DEFAULT NULL AFTER court_name");
        }
    } catch (Throwable $e) {}

    // Bổ sung password_hash cho owner_staff (tài khoản nhân viên cơ sở)
    try {
        $hasStaffPwd = $pdo->query("SHOW COLUMNS FROM owner_staff LIKE 'password_hash'")->fetchColumn();
        if (!$hasStaffPwd) {
            $pdo->exec("ALTER TABLE owner_staff ADD COLUMN password_hash VARCHAR(255) NULL AFTER email");
            $defPwd = password_hash('123456', PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE owner_staff SET password_hash = ? WHERE password_hash IS NULL OR password_hash = ''");
            $stmt->execute([$defPwd]);
        }
    } catch (Throwable $e) {}

    // Dữ liệu mẫu ban đầu (chỉ chèn nếu chưa có)
    seed_sitemap_defaults();
}

function seed_sitemap_defaults(): void
{
    // 1. Tiện ích mẫu trong bảng categories
    if ((int) q_val("SELECT COUNT(*) FROM categories WHERE kind = 'amenity'") === 0) {
        $amenities = [
            ['cat-am-1', 'Bãi giữ xe miễn phí', 'bai-giu-xe', 'Khu vực để xe máy và ô tô có bảo vệ', 'ri-parking-box-line', 1],
            ['cat-am-2', 'Đèn LED chiếu sáng', 'den-led', 'Hệ thống chiếu sáng tiêu chuẩn thi đấu buổi tối', 'ri-lightbulb-flash-line', 2],
            ['cat-am-3', 'Phòng thay đồ & tắm', 'phong-thay-do', 'Khu vệ sinh, thay đồ sạch sẽ riêng biệt', 'ri-t-shirt-line', 3],
            ['cat-am-4', 'Căng tin nước uống', 'cang-tin', 'Phục vụ nước suối, nước tăng lực, khăn lạnh', 'ri-cup-line', 4],
            ['cat-am-5', 'Wifi miễn phí', 'wifi-mien-phi', 'Phủ sóng wifi tốc độ cao tại khu chờ', 'ri-wifi-line', 5],
            ['cat-am-6', 'Cho thuê bóng / vợt', 'cho-thue-dung-cu', 'Hỗ trợ thuê bóng thi đấu, áo bib, vợt cầu lông', 'ri-ping-pong-line', 6],
        ];
        foreach ($amenities as $a) {
            q("INSERT IGNORE INTO categories (id, kind, name, slug, description, icon, sort_order, active) VALUES (?,'amenity',?,?,?,?,?,1)", $a);
        }
    }

    // 2. Lịch cố định mẫu
    if ((int) q_val('SELECT COUNT(*) FROM recurring_bookings') === 0) {
        $start = date('Y-m-d');
        $end = date('Y-m-d', strtotime('+60 days'));
        q('INSERT INTO recurring_bookings (id, court_id, court_name, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            ['rec-01', 'c01', 'Sân bóng BMT Arena', 2, 3, 'Nguyễn Minh Quân', '0912 345 678', '[2,5]', '18:00', 120, $start, $end, 440000, 'active', 'Đội FC Ea Tam đá cố định tối Thứ 3 & Thứ 6 hằng tuần.']);
        q('INSERT INTO recurring_bookings (id, court_id, court_name, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            ['rec-02', 'c10', 'Cầu lông Victory BMT', 2, 3, 'Nguyễn Minh Quân', '0912 345 678', '[3,6]', '19:00', 60, $start, $end, 130000, 'active', 'Nhóm cầu lông Phố Núi đánh tối Thứ 4 & Thứ 7.']);
    }

    // 3. Ví voucher mẫu cho khách hàng (user_id = 3)
    if ((int) q_val('SELECT COUNT(*) FROM user_vouchers') === 0) {
        $exp = date('Y-m-d', strtotime('+30 days'));
        q("INSERT IGNORE INTO user_vouchers (id, user_id, code, title, description, discount_type, discount_value, min_order, source, status, expires_at) VALUES
            ('uv-01', 3, 'BMT10', 'Giảm 10% khung giờ sáng – chiều', 'Áp dụng cho đơn đặt sân từ 150.000đ trên toàn hệ thống.', 'percent', 10, 150000, 'promo', 'available', ?),
            ('uv-02', 3, 'VONGQUAY20K', 'Voucher 20.000đ từ Vòng quay ưu đãi', 'Quà tặng thành viên Đặt Sân BMT 24H, dùng cho mọi sân.', 'amount', 20000, 100000, 'wheel', 'available', ?)", [$exp, $exp]);
    }

    // 4. Thông báo mẫu
    if ((int) q_val('SELECT COUNT(*) FROM notifications') === 0) {
        q("INSERT INTO notifications (id, user_id, title, body, type, link, is_read) VALUES
            ('nt-01', 3, 'Chào mừng bạn đến với Đặt Sân BMT 24H!', 'Bạn đang có 2 voucher ưu đãi trong Ví voucher. Đặt sân ngay để áp dụng nhé.', 'promo', '/tai-khoan?tab=vouchers', 0),
            ('nt-02', 3, 'Lịch cố định đang hoạt động', 'Lịch cố định Sân bóng BMT Arena (Thứ 3 & Thứ 6, 18:00) đã được chủ sân xác nhận.', 'booking', '/tai-khoan?tab=recurring', 0),
            ('nt-03', 2, 'Có đơn đặt sân mới cần duyệt', 'Kiểm tra danh sách đơn đặt sân hôm nay để xác nhận lịch sớm cho khách.', 'booking', '/chu-san?tab=bookings', 0)");
    }

    // 5. Cài đặt & Nhân viên chủ sân mẫu (owner_id = 2)
    if ((int) q_val('SELECT COUNT(*) FROM owner_settings') === 0) {
        q("INSERT IGNORE INTO owner_settings (owner_id, deposit_rate, cancel_cutoff_hours, hold_minutes, auto_approve, policy_note, bank_name, bank_account, bank_holder) VALUES
            (2, 30, 4, 15, 0, 'Khách đến trước 10 phút để nhận sân. Hủy trước 4 giờ hoàn 100% cọc.', 'Vietcombank', '0231000688999', 'TRAN QUOC HUNG')");
    }
    if ((int) q_val('SELECT COUNT(*) FROM owner_staff') === 0) {
        $stPwd = password_hash('123456', PASSWORD_DEFAULT);
        q("INSERT INTO owner_staff (id, owner_id, court_id, full_name, phone, email, password_hash, role_name, permissions, status) VALUES
            ('st-01', 2, 'c01', 'Nguyễn Văn Tài', '0935 111 222', 'tai.nv@hungsport.vn', ?, 'Quản lý', '[\"overview\",\"bookings\",\"courts\",\"services\",\"payments\",\"promotions\",\"customers\"]', 'active'),
            ('st-02', 2, 'c01', 'Lê Thị Ngọc', '0935 333 444', 'ngoc.lt@hungsport.vn', ?, 'Lễ tân & thu ngân', '[\"bookings\",\"services\"]', 'active')", [$stPwd, $stPwd]);
    }

    // 6. Nhật ký nhập kho mẫu
    if ((int) q_val('SELECT COUNT(*) FROM inventory_logs') === 0) {
        $svc = q_one('SELECT id, name FROM owner_services WHERE owner_id = 2 LIMIT 1');
        if ($svc) {
            q("INSERT INTO inventory_logs (id, owner_id, service_id, service_name, type, quantity, unit_cost, note) VALUES
                ('inv-01', 2, ?, ?, 'import', 48, 6000, 'Nhập kho đầu tuần từ đại lý BMT')", [$svc['id'], $svc['name']]);
        }
    }

    // 7. Đối soát chuyển tiền mẫu cho Admin
    if ((int) q_val('SELECT COUNT(*) FROM payouts') === 0) {
        $period = 'Tháng ' . date('m/Y');
        q("INSERT INTO payouts (id, owner_id, owner_name, period_label, gross_amount, commission_rate, commission_amount, net_amount, status, note) VALUES
            ('po-01', 2, 'Hưng Sport BMT', ?, 4850000, 5, 242500, 4607500, 'pending', 'Đối soát doanh thu đặt sân online kỳ hiện tại'),
            ('po-02', 5, 'Lộc Sport', ?, 2100000, 5, 105000, 1995000, 'transferred', 'Đã chuyển khoản đợt 1 qua VietQR')", [$period, $period]);
    }

    // 8. Đa thuộc tính & Biến thể dịch vụ mẫu (Hướng 2 - Dự án 1)
    if ((int) q_val('SELECT COUNT(*) FROM service_variants') === 0) {
        q("UPDATE owner_services SET has_variants = 1, attributes_schema = ? WHERE id = 'sv-bib' AND owner_id = 2",
            [j([['name' => 'Màu sắc', 'options' => ['Cam', 'Xanh neon', 'Đỏ']], ['name' => 'Kích cỡ', 'options' => ['L (Dưới 70kg)', 'XL (Trên 70kg)']]])]);
        q("UPDATE owner_services SET has_variants = 1, attributes_schema = ? WHERE id = 'sv-racket' AND owner_id = 2",
            [j([['name' => 'Dòng vợt', 'options' => ['Yonex Nanoray', 'Lining Windstorm']], ['name' => 'Độ căng cước', 'options' => ['10.5 kg', '11.0 kg']]])]);
        q("UPDATE owner_services SET has_variants = 1, attributes_schema = ? WHERE id = 'sv-water' AND owner_id = 2",
            [j([['name' => 'Quy cách & Nhiệt độ', 'options' => ['Chai 500ml (Ướp lạnh)', 'Chai 500ml (Nhiệt độ phòng)', 'Chai lớn 1.5L (Ướp lạnh)']]])]);
        q("UPDATE owner_services SET has_variants = 1, attributes_schema = ? WHERE id = 'sv-ball' AND owner_id = 2",
            [j([['name' => 'Loại bóng', 'options' => ['Bóng số 4 (Sân 5 người)', 'Bóng số 5 (Sân 7 & 11 người)']]])]);

        $variants = [
            ['sv-bib-v1', 'sv-bib', 2, 'BIB-CAM-L', 'Màu Cam · Size L', j(['Màu sắc' => 'Cam', 'Kích cỡ' => 'L (Dưới 70kg)']), 30000, 12, 1],
            ['sv-bib-v2', 'sv-bib', 2, 'BIB-CAM-XL', 'Màu Cam · Size XL', j(['Màu sắc' => 'Cam', 'Kích cỡ' => 'XL (Trên 70kg)']), 30000, 8, 1],
            ['sv-bib-v3', 'sv-bib', 2, 'BIB-XANH-L', 'Màu Xanh neon · Size L', j(['Màu sắc' => 'Xanh neon', 'Kích cỡ' => 'L (Dưới 70kg)']), 30000, 15, 1],
            ['sv-bib-v4', 'sv-bib', 2, 'BIB-XANH-XL', 'Màu Xanh neon · Size XL', j(['Màu sắc' => 'Xanh neon', 'Kích cỡ' => 'XL (Trên 70kg)']), 30000, 10, 1],
            ['sv-bib-v5', 'sv-bib', 2, 'BIB-DO-L', 'Màu Đỏ · Size L', j(['Màu sắc' => 'Đỏ', 'Kích cỡ' => 'L (Dưới 70kg)']), 30000, 10, 1],
            ['sv-bib-v6', 'sv-bib', 2, 'BIB-DO-XL', 'Màu Đỏ · Size XL', j(['Màu sắc' => 'Đỏ', 'Kích cỡ' => 'XL (Trên 70kg)']), 30000, 10, 1],
            ['sv-racket-v1', 'sv-racket', 2, 'VOT-YN-105', 'Yonex Nanoray · 10.5 kg', j(['Dòng vợt' => 'Yonex Nanoray', 'Độ căng cước' => '10.5 kg']), 25000, 6, 1],
            ['sv-racket-v2', 'sv-racket', 2, 'VOT-YN-110', 'Yonex Nanoray · 11.0 kg', j(['Dòng vợt' => 'Yonex Nanoray', 'Độ căng cước' => '11.0 kg']), 30000, 4, 1],
            ['sv-racket-v3', 'sv-racket', 2, 'VOT-LN-105', 'Lining Windstorm · 10.5 kg', j(['Dòng vợt' => 'Lining Windstorm', 'Độ căng cước' => '10.5 kg']), 25000, 5, 1],
            ['sv-racket-v4', 'sv-racket', 2, 'VOT-LN-110', 'Lining Windstorm · 11.0 kg', j(['Dòng vợt' => 'Lining Windstorm', 'Độ căng cước' => '11.0 kg']), 30000, 5, 1],
            ['sv-water-v1', 'sv-water', 2, 'AQ-500-COLD', 'Chai 500ml · Ướp lạnh', j(['Quy cách & Nhiệt độ' => 'Chai 500ml (Ướp lạnh)']), 10000, 60, 1],
            ['sv-water-v2', 'sv-water', 2, 'AQ-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', j(['Quy cách & Nhiệt độ' => 'Chai 500ml (Nhiệt độ phòng)']), 10000, 40, 1],
            ['sv-water-v3', 'sv-water', 2, 'AQ-1500-COLD', 'Chai lớn 1.5L · Ướp lạnh', j(['Quy cách & Nhiệt độ' => 'Chai lớn 1.5L (Ướp lạnh)']), 20000, 20, 1],
            ['sv-ball-v1', 'sv-ball', 2, 'BALL-S4', 'Bóng số 4 (Sân 5 người)', j(['Loại bóng' => 'Bóng số 4 (Sân 5 người)']), 20000, 8, 1],
            ['sv-ball-v2', 'sv-ball', 2, 'BALL-S5', 'Bóng số 5 (Sân 7 & 11 người)', j(['Loại bóng' => 'Bóng số 5 (Sân 7 & 11 người)']), 30000, 6, 1],
        ];
        foreach ($variants as $idx => $v) {
            q('INSERT INTO service_variants (id, service_id, owner_id, sku, name, attributes, price, stock, active, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)',
                [$v[0], $v[1], $v[2], $v[3], $v[4], $v[5], $v[6], $v[7], $v[8], $idx + 1]);
        }
    }
    $markSchemaDone();
}
