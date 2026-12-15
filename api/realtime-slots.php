<?php
/**
 * CỔNG REAL-TIME CẬP NHẬT LỊCH SÂN (SERVER-SENT EVENTS & ADAPTIVE POLLING)
 * - Phát hiện tức thì khi có người đặt chỗ, giữ sân (hold), hủy đơn, hoặc hết hạn 5 phút.
 * - Hỗ trợ cả 2 chế độ:
 *     1. HTML5 Server-Sent Events (SSE: text/event-stream) đẩy luồng sự kiện thời gian thực.
 *     2. Lightweight Polling (JSON với ETag/hash) cho các trình duyệt/mạng không hỗ trợ SSE.
 * - Giải phóng session lock ngay lập tức (session_write_close) để không làm nghẽn các tác vụ khác.
 */

require_once __DIR__ . '/../includes/bootstrap.php';

$channel = trim((string) ($_GET['channel'] ?? 'slots'));
$isControlChannel = in_array($channel, ['owner', 'admin', 'notifications'], true);

// Đọc thông tin phiên đăng nhập (nếu cần cho kênh thông báo/chủ sân/quản trị) TRƯỚC khi giải phóng session lock
$authUser = $isControlChannel ? current_user() : null;
$authStaff = ($channel === 'owner' && function_exists('current_staff')) ? current_staff() : null;
$authImp = ($isControlChannel && function_exists('impersonating_admin')) ? impersonating_admin() : null;

// Giải phóng lock session ngay lập tức để không cản trở các request khác cùng trình duyệt
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}

// ==========================================
// CHẾ ĐỘ 0: KÊNH THÔNG BÁO & ĐỒNG BỘ CHỦ SÂN / QUẢN TRỊ / USER (HOSTING-SAFE)
// ==========================================
if ($isControlChannel) {
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-cache, no-store, must-revalidate');
        header('X-Accel-Buffering: no');
    }

    if (!$authUser || empty($authUser['id'])) {
        echo json_encode([
            'success' => true,
            'authenticated' => false,
            'channel' => $channel,
            'changed' => false,
            'notifChanged' => false,
            'bookingChanged' => false,
            'hash' => '',
            'notifHash' => '',
            'bookingHash' => '',
            'timestamp' => time(),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $uid = (int) $authUser['id'];
    $lastHash = trim((string) ($_GET['lastHash'] ?? ''));
    $lastNotifHash = trim((string) ($_GET['lastNotifHash'] ?? ''));
    $lastBookingHash = trim((string) ($_GET['lastBookingHash'] ?? ''));

    // Kiểm tra nhanh có đơn hết hạn giữ chỗ hoặc hết giờ chơi cần xử lý không (chỉ chạy nặng khi thực sự có bản ghi đến hạn)
    try {
        $hasDueHold = (bool) q_val(
            "SELECT 1 FROM bookings WHERE source = 'online' AND status IN ('pending','confirmed') AND payment_status = 'unpaid' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW() LIMIT 1"
        );
        if ($hasDueHold && function_exists('auto_cancel_expired_holds')) {
            auto_cancel_expired_holds();
        }
        $hasDueComplete = false;
        try {
            $hasDueComplete = (bool) q_val(
                "SELECT 1 FROM bookings
                 WHERE booking_date <= CURDATE()
                   AND booking_date >= DATE_SUB(CURDATE(), INTERVAL 2 DAY)
                   AND (
                     (status = 'confirmed' AND NOT (source = 'online' AND payment_status = 'unpaid' AND deposit_amount > 0))
                     OR (status = 'completed' AND review_invite_sent_at IS NULL)
                   )
                 LIMIT 1"
            );
        } catch (Throwable $e) {
            $hasDueComplete = (bool) q_val(
                "SELECT 1 FROM bookings
                 WHERE booking_date <= CURDATE()
                   AND booking_date >= DATE_SUB(CURDATE(), INTERVAL 2 DAY)
                   AND status = 'confirmed'
                   AND NOT (source = 'online' AND payment_status = 'unpaid' AND deposit_amount > 0)
                 LIMIT 1"
            );
        }
        if ($hasDueComplete && function_exists('auto_complete_bookings')) {
            auto_complete_bookings();
        }
    } catch (Throwable $e) {
        // Không làm gián đoạn phản hồi realtime
    }

    // 1. Dấu vân tay thông báo của tài khoản đang đăng nhập
    $scopeFilterSql = '';
    $scopeParams = [$uid];
    if ($channel === 'owner') {
        $scopeFilterSql = " AND (role_scope = 'owner' OR (role_scope = 'all' AND link LIKE '/chu-san%'))";
    } elseif ($channel === 'admin') {
        $scopeFilterSql = " AND (role_scope = 'admin' OR (role_scope = 'all' AND link LIKE '/quan-tri%'))";
    }
    $ntRow = q_one(
        "SELECT COUNT(*) AS total_cnt,
                SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS unread_cnt,
                MAX(created_at) AS latest_at,
                MAX(id) AS latest_id
         FROM notifications
         WHERE user_id = ?{$scopeFilterSql}",
        $scopeParams
    ) ?: [];
    $notifHash = md5(implode('|', [
        (int) ($ntRow['total_cnt'] ?? 0),
        (int) ($ntRow['unread_cnt'] ?? 0),
        (string) ($ntRow['latest_at'] ?? ''),
        (string) ($ntRow['latest_id'] ?? ''),
    ]));

    // 2. Dấu vân tay đơn đặt sân / hàng đợi theo vai trò
    $bookingHash = '';
    if ($channel === 'owner') {
        $staffCourtId = trim((string) ($authStaff['courtId'] ?? ''));
        if ($staffCourtId !== '' && $staffCourtId !== 'all') {
            $courtIds = array_column(q_all('SELECT id FROM courts WHERE id = ? AND owner_id = ?', [$staffCourtId, $uid]), 'id');
        } else {
            $courtIds = array_column(q_all('SELECT id FROM courts WHERE owner_id = ?', [$uid]), 'id');
        }
        if ($courtIds) {
            $in = in_list($courtIds);
            $bkRow = q_one(
                "SELECT COUNT(*) AS cnt,
                        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_cnt,
                        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_cnt,
                        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_cnt,
                        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_cnt,
                        SUM(CASE WHEN payment_status = 'deposit_claimed' THEN 1 ELSE 0 END) AS claimed_cnt,
                        SUM(CASE WHEN payment_status IN ('deposit_paid','paid') THEN 1 ELSE 0 END) AS paid_cnt,
                        SUM(CASE WHEN checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checkedin_cnt,
                        MAX(updated_at) AS max_updated,
                        MAX(created_at) AS max_created
                 FROM bookings
                 WHERE court_id IN ({$in})",
                $courtIds
            ) ?: [];
            $bookingHash = md5(implode('|', [
                (int) ($bkRow['cnt'] ?? 0),
                (int) ($bkRow['pending_cnt'] ?? 0),
                (int) ($bkRow['confirmed_cnt'] ?? 0),
                (int) ($bkRow['completed_cnt'] ?? 0),
                (int) ($bkRow['cancelled_cnt'] ?? 0),
                (int) ($bkRow['claimed_cnt'] ?? 0),
                (int) ($bkRow['paid_cnt'] ?? 0),
                (int) ($bkRow['checkedin_cnt'] ?? 0),
                (string) ($bkRow['max_updated'] ?? ''),
                (string) ($bkRow['max_created'] ?? ''),
            ]));
        } else {
            $bookingHash = md5('no-courts');
        }
    } elseif ($channel === 'admin' && (($authUser['role'] ?? '') === 'admin' || !empty($authImp))) {
        $bkRow = q_one(
            "SELECT COUNT(*) AS cnt, MAX(updated_at) AS max_updated, MAX(created_at) AS max_created FROM bookings"
        ) ?: [];
        $orCnt = (int) (q_val("SELECT COUNT(*) FROM owner_requests WHERE status = 'pending'") ?: 0);
        $rpCnt = (int) (q_val("SELECT COUNT(*) FROM reports WHERE status = 'open'") ?: 0);
        $ctCnt = (int) (q_val("SELECT COUNT(*) FROM courts WHERE status = 'pending' AND deleted_at IS NULL") ?: 0);
        $bookingHash = md5(implode('|', [
            (int) ($bkRow['cnt'] ?? 0),
            (string) ($bkRow['max_updated'] ?? ''),
            (string) ($bkRow['max_created'] ?? ''),
            $orCnt,
            $rpCnt,
            $ctCnt,
        ]));
    }

    $hash = md5($notifHash . ':' . $bookingHash);
    $hasPrev = ($lastHash !== '' || $lastNotifHash !== '' || $lastBookingHash !== '');
    $notifChanged = $hasPrev && ($lastNotifHash !== '' ? $lastNotifHash !== $notifHash : $lastHash !== $hash);
    $bookingChanged = $hasPrev && $bookingHash !== '' && ($lastBookingHash !== '' ? $lastBookingHash !== $bookingHash : $lastHash !== $hash);
    $changed = ($lastHash === '' || $lastHash !== $hash);

    $body = json_encode([
        'success' => true,
        'authenticated' => true,
        'channel' => $channel,
        'changed' => $changed,
        'notifChanged' => $notifChanged,
        'bookingChanged' => $bookingChanged,
        'hash' => $hash,
        'notifHash' => $notifHash,
        'bookingHash' => $bookingHash,
        'unreadCount' => (int) ($ntRow['unread_cnt'] ?? 0),
        'timestamp' => time(),
    ], JSON_UNESCAPED_UNICODE);
    $hasAsync = !empty($GLOBALS['BMT_ASYNC_MAIL_QUEUE']);
    if ($hasAsync && !headers_sent()) {
        header('Content-Length: ' . strlen($body));
        header('Connection: close');
    }
    echo $body;
    if ($hasAsync) {
        while (ob_get_level() > 0) {
            @ob_end_flush();
        }
        @flush();
        if (function_exists('fastcgi_finish_request')) {
            @fastcgi_finish_request();
        } elseif (function_exists('litespeed_finish_request')) {
            @litespeed_finish_request();
        }
        $GLOBALS['BMT_RESPONSE_FINISHED'] = true;
    }
    exit;
}

$date = (string) ($_GET['date'] ?? date('Y-m-d'));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}

$courtId = trim((string) ($_GET['court'] ?? ''));
$lastHash = trim((string) ($_GET['lastHash'] ?? ''));
$isStream = isset($_GET['stream']) || (isset($_SERVER['HTTP_ACCEPT']) && str_contains($_SERVER['HTTP_ACCEPT'], 'text/event-stream'));

// Hàm tính toán dữ liệu và băm (hash) trạng thái lịch hiện tại
function get_slot_state(string $date, string $courtId = ''): array
{
    return ws_build_slot_state($date, true);
}

// ==========================================
// CHẾ ĐỘ 1: STANDARD JSON POLLING
// ==========================================
if (!$isStream) {
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-cache, no-store, must-revalidate');
    }

    $state = get_slot_state($date, $courtId);
    $changed = ($lastHash === '' || $lastHash !== $state['hash']);

    echo json_encode([
        'success' => true,
        'changed' => $changed,
        'date' => $state['date'],
        'hash' => $state['hash'],
        'occupied' => $changed ? $state['occupied'] : null,
        'occupiedDetails' => $changed ? $state['occupiedDetails'] : null,
        'blocked' => $changed ? $state['blocked'] : null,
        'timestamp' => $state['timestamp'],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// ==========================================
// CHẾ ĐỘ 2: SERVER-SENT EVENTS (SSE STREAM)
// ==========================================
if (!headers_sent()) {
    header('Content-Type: text/event-stream; charset=utf-8');
    header('Cache-Control: no-cache, no-transform');
    header('Connection: keep-alive');
    header('X-Accel-Buffering: no');
}

// Tắt hoàn toàn bộ đệm đầu ra (Output Buffering) để dữ liệu bay thẳng về trình duyệt
@ini_set('zlib.output_compression', '0');
while (ob_get_level() > 0) {
    ob_end_clean();
}
@ob_implicit_flush(1);
ignore_user_abort(false);

// Gửi 2KB đệm khởi đầu để vượt qua bộ đệm proxy / Apache Windows
echo ":" . str_repeat(" ", 2048) . "\n\n";

// Thông báo cho EventSource thời gian tự động kết nối lại nếu bị ngắt là 1.2 giây
echo "retry: 1200\n\n";
flush();

$currentHash = $lastHash;
$startTime = time();
$maxExecutionSeconds = 25; // Giới hạn vòng đời mỗi stream 25 giây để Apache tái chế worker an toàn
$pingCounter = 0;

while (!connection_aborted()) {
    $state = get_slot_state($date, $courtId);

    // Nếu trạng thái lịch sân có sự thay đổi so với lần gửi trước (hoặc lần đầu kết nối)
    if ($state['hash'] !== $currentHash) {
        $payload = json_encode([
            'date' => $state['date'],
            'hash' => $state['hash'],
            'occupied' => $state['occupied'],
            'occupiedDetails' => $state['occupiedDetails'],
            'blocked' => $state['blocked'],
            'timestamp' => $state['timestamp'],
        ], JSON_UNESCAPED_UNICODE);

        echo "event: slots_update\n";
        echo "data: {$payload}\n\n";
        flush();

        $currentHash = $state['hash'];
    } else {
        // Gửi heartbeat giữ kết nối sau mỗi 8 giây
        $pingCounter++;
        if ($pingCounter >= 5) {
            echo ": ping\n\n";
            flush();
            $pingCounter = 0;
        }
    }

    // Nếu phiên stream đã chạy đủ 25 giây, đóng nhẹ nhàng để EventSource tự tạo luồng mới
    if (time() - $startTime >= $maxExecutionSeconds) {
        echo "event: cycle\n";
        echo "data: {\"hash\":\"{$currentHash}\"}\n\n";
        flush();
        break;
    }

    // Nghỉ 1.5 giây giữa mỗi chu kỳ kiểm tra
    usleep(1500000);
}

exit;
