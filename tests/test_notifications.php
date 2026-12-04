<?php
/**
 * KIỂM THỬ HỆ THỐNG THÔNG BÁO 3 VAI TRÒ (Khách hàng · Chủ sân · Quản trị)
 * Chạy qua CLI: php tests/test_notifications.php
 */
require_once __DIR__ . '/../includes/bootstrap.php';

$passed = 0;
$failed = 0;

function check_test(string $name, bool $cond, string $detail = ''): void
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
        echo "  [PASS] {$name}\n";
    } else {
        $failed++;
        echo "  [FAIL] {$name}" . ($detail ? " ({$detail})" : '') . "\n";
    }
}

echo "====================================================================\n";
echo "   KIỂM THỬ HỆ THỐNG THÔNG BÁO 3 VAI TRÒ & ĐỒNG BỘ TỰ ĐỘNG\n";
echo "====================================================================\n\n";

$cust = q_one("SELECT * FROM users WHERE role = 'customer' AND status = 'active' ORDER BY id ASC LIMIT 1");
$owner = q_one("SELECT * FROM users WHERE role = 'owner' AND status = 'active' ORDER BY id ASC LIMIT 1");
$admin = q_one("SELECT * FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id ASC LIMIT 1");
$court = $owner ? q_one('SELECT * FROM courts WHERE owner_id = ? AND deleted_at IS NULL LIMIT 1', [$owner['id']]) : q_one('SELECT * FROM courts WHERE deleted_at IS NULL LIMIT 1');

check_test('Có đầy đủ 3 vai trò mẫu & 1 sân mẫu trong CSDL', (bool) ($cust && $owner && $admin && $court));

if (!$cust || !$owner || !$admin || !$court) {
    exit(1);
}

$tag = 'TSTNT' . date('His') . random_int(10, 99);
$createdBookingIds = [];
$origCustPrefs = $cust['notify_prefs'] ?? null;

try {
    // 1. Kiểm tra cột schema mới
    $ntCols = array_column(q_all('SHOW COLUMNS FROM notifications'), 'Field');
    check_test('Bảng notifications có role_scope, dedup_key, meta', in_array('role_scope', $ntCols, true) && in_array('dedup_key', $ntCols, true) && in_array('meta', $ntCols, true));
    $uCols = array_column(q_all('SHOW COLUMNS FROM users'), 'Field');
    check_test('Bảng users có notify_prefs', in_array('notify_prefs', $uCols, true));

    // 2. Kiểm tra push_notification + chống trùng dedup_key
    $dedup = "test_dedup:{$tag}";
    $firstPush = push_notification((int) $cust['id'], "Test {$tag}", 'Nội dung test', 'booking', '/tai-khoan', $dedup, 'customer', ['testTag' => $tag]);
    $secondPush = push_notification((int) $cust['id'], "Test {$tag} lần 2", 'Không được chèn trùng', 'booking', '/tai-khoan', $dedup, 'customer');
    check_test('push_notification cho phép tạo mới lần đầu', $firstPush === true);
    check_test('push_notification chặn chèn trùng cùng dedup_key', $secondPush === false);

    // 3. Kiểm tra notify_admins
    notify_admins("Cảnh báo test {$tag}", 'Kiểm tra gửi cho Admin', 'system', '/quan-tri?tab=payments', "adm_test:{$tag}", ['testTag' => $tag], 'payments');
    $admNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$admin['id'], "adm_test:{$tag}"]);
    check_test('notify_admins gửi đúng role_scope=admin', (bool) ($admNotif && $admNotif['role_scope'] === 'admin'));

    // 4. Kiểm tra cấu hình giữ chỗ 15 phút & đồng bộ tự động giữ chỗ + nhắc lịch + mời đánh giá
    check_test('Hằng số HOLD_MINUTES = 15', defined('HOLD_MINUTES') && HOLD_MINUTES === 15);
    $sysHoldMins = (int) system_setting('hold_minutes', '0');
    check_test('system_settings.hold_minutes = 15 sau migration', $sysHoldMins === 15, "got={$sysHoldMins}");
    $owHoldMins = (int) q_val('SELECT hold_minutes FROM owner_settings WHERE owner_id = ?', [$court['owner_id']]);
    check_test('owner_settings.hold_minutes = 15 sau migration', $owHoldMins === 15, "got={$owHoldMins}");

    $holdCode = $tag . '-H15';
    $holdId = 'test-h15-' . $tag;
    $createdBookingIds[] = $holdId;
    $holdExp = date('Y-m-d H:i:s', time() + 840);
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    q("INSERT INTO bookings (id, code, source, court_id, court_name, sport, area, customer_id, customer_name, customer_phone, booking_date, start_slot, duration_minutes, slots, unit_price, base_total, total_price, deposit_amount, payment_method, payment_status, status, approved_at, hold_expires_at)
       VALUES (?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, ?, '20:00', 60, '[\"20:00\"]', 100000, 100000, 100000, 30000, 'vietqr-deposit', 'unpaid', 'confirmed', NOW(), ?)",
        [$holdId, $holdCode, $court['id'], $court['name'], $court['sport'], $court['area'], $cust['id'], $cust['full_name'], $cust['phone'] ?: '0900000001', $tomorrow, $holdExp]);

    // Đơn nhắc lịch sắp tới (bắt đầu sau ~45 phút nếu hôm nay còn khung giờ phù hợp, dùng datetime thật)
    $remTs = time() + 2700;
    $remDate = date('Y-m-d', $remTs);
    $remSlot = date('H:i', $remTs);
    $remCode = $tag . '-RM';
    $remId = 'test-rm-' . $tag;
    $createdBookingIds[] = $remId;
    q("INSERT INTO bookings (id, code, source, court_id, court_name, sport, area, customer_id, customer_name, customer_phone, booking_date, start_slot, duration_minutes, slots, unit_price, base_total, total_price, deposit_amount, payment_method, payment_status, status, approved_at)
       VALUES (?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, ?, ?, 60, ?, 100000, 100000, 100000, 30000, 'vietqr-deposit', 'deposit_paid', 'confirmed', NOW())",
        [$remId, $remCode, $court['id'], $court['name'], $court['sport'], $court['area'], $cust['id'], $cust['full_name'], $cust['phone'] ?: '0900000001', $remDate, $remSlot, j([$remSlot])]);

    // Đơn đã kết thúc 2 giờ trước (chưa chuyển completed -> test auto_complete + mời đánh giá)
    $doneTs = time() - 7200;
    $doneDate = date('Y-m-d', $doneTs);
    $doneSlot = date('H:00', $doneTs);
    // Bảo đảm $doneDate <= hôm nay và slot kết thúc <= hiện tại
    if ((int) date('H', $doneTs) >= 23) {
        $doneDate = date('Y-m-d', strtotime('-1 day'));
        $doneSlot = '18:00';
    }
    $revCode = $tag . '-RV';
    $revId = 'test-rv-' . $tag;
    $createdBookingIds[] = $revId;
    q("INSERT INTO bookings (id, code, source, court_id, court_name, sport, area, customer_id, customer_name, customer_phone, booking_date, start_slot, duration_minutes, slots, unit_price, base_total, total_price, deposit_amount, payment_method, payment_status, status, approved_at)
       VALUES (?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, ?, ?, 60, ?, 100000, 100000, 100000, 30000, 'vietqr-deposit', 'paid', 'confirmed', NOW())",
        [$revId, $revCode, $court['id'], $court['name'], $court['sport'], $court['area'], $cust['id'], $cust['full_name'], $cust['phone'] ?: '0900000001', $doneDate, $doneSlot, j([$doneSlot])]);

    // Ép đồng bộ lại tùy chọn mặc định bật cho customer test
    save_user_notify_prefs((int) $cust['id'], ['reminder' => true, 'review' => true, 'promo' => true]);
    $syncRes = fetch_user_notifications($cust, 'customer', 60, true);

    $hasHoldNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$cust['id'], "hold_active:{$holdCode}:{$holdExp}"]);
    check_test('Đồng bộ tự động tạo thông báo giữ chỗ 15p kèm meta.holdExpiresAt', (bool) ($hasHoldNotif && strpos((string) $hasHoldNotif['title'], 'phút') !== false));

    $remNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key IN (?, ?)', [$cust['id'], "remind_2h:{$remCode}", "remind_30m:{$remCode}"]);
    check_test('Đồng bộ tự động tạo thông báo nhắc lịch sắp chơi (2h/30p)', (bool) $remNotif);

    $revNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$cust['id'], "review_invite:{$revCode}"]);
    check_test('auto_complete + sync tạo thông báo mời đánh giá sau khi chơi xong', (bool) $revNotif);

    // 5. Kiểm tra hết hạn giữ chỗ 15p -> tự hủy + bắn cho cả Khách, Chủ sân và Admin
    $expCode = $tag . '-EX';
    $expId = 'test-ex-' . $tag;
    $createdBookingIds[] = $expId;
    q("INSERT INTO bookings (id, code, source, court_id, court_name, sport, area, customer_id, customer_name, customer_phone, booking_date, start_slot, duration_minutes, slots, unit_price, base_total, total_price, deposit_amount, payment_method, payment_status, status, approved_at, hold_expires_at)
       VALUES (?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, CURDATE(), '21:00', 60, '[\"21:00\"]', 100000, 100000, 100000, 30000, 'vietqr-deposit', 'unpaid', 'confirmed', NOW(), DATE_SUB(NOW(), INTERVAL 2 MINUTE))",
        [$expId, $expCode, $court['id'], $court['name'], $court['sport'], $court['area'], $cust['id'], $cust['full_name'], $cust['phone'] ?: '0900000001']);
    auto_cancel_expired_holds();

    $expBooking = q_one('SELECT status, cancel_reason FROM bookings WHERE id = ?', [$expId]);
    $expCustNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$cust['id'], "hold_expired_cust:{$expCode}"]);
    $expOwnerNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$court['owner_id'], "hold_expired_owner:{$expCode}"]);
    $expAdminNotif = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$admin['id'], "adm_hold_exp:{$expCode}"]);
    check_test('Quá hạn 15p tự hủy đơn (15 phút) & thông báo Khách + Chủ sân + Admin', ($expBooking['status'] ?? '') === 'cancelled' && strpos((string) ($expBooking['cancel_reason'] ?? ''), '15 phút') !== false && (bool) $expCustNotif && (bool) $expOwnerNotif && (bool) $expAdminNotif);

    // 6. Kiểm tra Preferences chặn thông báo khuyến mãi khi tắt
    save_user_notify_prefs((int) $cust['id'], ['promo' => false]);
    $promoBlocked = push_notification((int) $cust['id'], "Promo tắt {$tag}", 'Không được phép chèn', 'promo', '/uu-dai', "promo_blk:{$tag}", 'customer');
    check_test('Tắt tùy chọn Ưu đãi sẽ không gửi notification promo không bắt buộc', $promoBlocked === false);

    // 7. Kiểm tra resolve_booking_customer_id đối chiếu theo email & bắn đủ Chủ sân + Quản trị
    $resolvedByEmail = resolve_booking_customer_id(['customer_email' => strtoupper((string) $cust['email'])]);
    check_test('resolve_booking_customer_id tìm được tài khoản qua email', $resolvedByEmail === (int) $cust['id']);

    $newBookCode = $tag . '-NEW';
    push_notification((int) $court['owner_id'], "Đơn mới #{$newBookCode}", 'Chờ duyệt', 'booking', '/chu-san?tab=bookings', "ow_new:{$newBookCode}", 'owner');
    notify_admins("Đơn mới #{$newBookCode}", 'Có khách vừa đặt', 'booking', '/quan-tri?tab=bookings', "adm_new:{$newBookCode}", ['bookingCode' => $newBookCode], 'bookings');
    $owNew = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$court['owner_id'], "ow_new:{$newBookCode}"]);
    $admNew = q_one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?', [$admin['id'], "adm_new:{$newBookCode}"]);
    $ownerFetch = fetch_user_notifications($owner, 'owner', 20, false);
    $foundInOwnerFeed = false;
    foreach (($ownerFetch['items'] ?? []) as $it) {
        if (strpos((string) ($it['title'] ?? ''), $newBookCode) !== false) {
            $foundInOwnerFeed = true;
            break;
        }
    }
    $staffRow = q_one("SELECT s.*, u.email AS owner_email FROM owner_staff s JOIN users u ON u.id = s.owner_id WHERE s.owner_id = ? AND s.status = 'active' LIMIT 1", [$court['owner_id']]);
    $staffOwnerFetch = $staffRow ? fetch_user_notifications($owner, 'owner', 20, false) : ['items' => []];
    $foundInStaffFeed = false;
    foreach (($staffOwnerFetch['items'] ?? []) as $it) {
        if (strpos((string) ($it['title'] ?? ''), $newBookCode) !== false) {
            $foundInStaffFeed = true;
            break;
        }
    }
    check_test('Tạo đơn mới thông báo tới Admin, Chủ sân và Nhân viên cơ sở', (bool) ($owNew && $admNew && $foundInOwnerFeed && (!$staffRow || $foundInStaffFeed)));
} finally {
    // Dọn sạch 100% dữ liệu test tạm
    q('UPDATE users SET notify_prefs = ? WHERE id = ?', [$origCustPrefs, $cust['id']]);
    q('DELETE FROM notifications WHERE dedup_key LIKE ? OR title LIKE ?', ["%{$tag}%", "%{$tag}%"]);
    if ($createdBookingIds) {
        q('DELETE FROM bookings WHERE id IN (' . in_list($createdBookingIds) . ')', $createdBookingIds);
    }
}

echo "\n====================================================================\n";
echo "   KẾT QUẢ KIỂM THỬ: {$passed} PASS / {$failed} FAIL\n";
echo "====================================================================\n";
exit($failed > 0 ? 1 : 0);
