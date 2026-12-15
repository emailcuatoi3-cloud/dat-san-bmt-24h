<?php
/**
 * HỆ THỐNG THÔNG BÁO 3 VAI TRÒ (Khách hàng · Chủ sân · Quản trị viên)
 * - Lưu trữ tập trung vào bảng `notifications` kèm chống trùng lặp (dedup_key), phân vai trò (role_scope) và metadata (meta).
 * - Hỗ trợ đồng bộ tự động các mốc nghiệp vụ: giữ chỗ 5p, nhắc lịch chơi (2h / 30p), mời đánh giá sau khi chơi xong, voucher sắp hết hạn và việc cần xử lý cho Chủ sân / Quản trị.
 */

const NOTIFICATION_TYPES = ['booking', 'payment', 'reminder', 'review', 'promo', 'system'];
const NOTIFICATION_SCOPES = ['all', 'customer', 'owner', 'admin'];

function default_notify_prefs(): array
{
    return [
        'browserPush' => true,
        'sound' => true,
        'booking' => true,
        'payment' => true,
        'reminder' => true,
        'review' => true,
        'promo' => true,
    ];
}

function user_notify_prefs($userOrId): array
{
    $uid = is_array($userOrId) ? (int) ($userOrId['id'] ?? 0) : (int) $userOrId;
    $defaults = default_notify_prefs();
    if ($uid <= 0) return $defaults;

    $raw = is_array($userOrId) && array_key_exists('notify_prefs', $userOrId)
        ? $userOrId['notify_prefs']
        : q_val('SELECT notify_prefs FROM users WHERE id = ?', [$uid]);
    $parsed = jd($raw);
    foreach ($defaults as $k => $def) {
        if (array_key_exists($k, $parsed)) {
            $defaults[$k] = (bool) $parsed[$k];
        }
    }
    return $defaults;
}

function save_user_notify_prefs(int $userId, array $input): array
{
    $cur = user_notify_prefs($userId);
    foreach (array_keys(default_notify_prefs()) as $k) {
        if (array_key_exists($k, $input)) {
            $cur[$k] = (bool) $input[$k];
        }
    }
    q('UPDATE users SET notify_prefs = ? WHERE id = ?', [j($cur), $userId]);
    return $cur;
}

/** Chuẩn hóa SĐT chỉ còn chữ số để đối chiếu tài khoản. */
function normalize_phone_digits(?string $phone): string
{
    return preg_replace('/\D/', '', (string) $phone);
}

/** Tìm ID tài khoản khách hàng từ bản ghi booking (ưu tiên customer_id, sau đó đối chiếu SĐT và email). */
function resolve_booking_customer_id(array $b): int
{
    $cid = (int) ($b['customer_id'] ?? $b['customerId'] ?? 0);
    if ($cid > 0) return $cid;

    $phone = trim((string) ($b['customer_phone'] ?? $b['customerPhone'] ?? ''));
    if ($phone !== '') {
        $digits = normalize_phone_digits($phone);
        if ($digits !== '') {
            $byPhone = (int) (q_val(
                "SELECT id FROM users WHERE phone = ? OR REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', '') = ? LIMIT 1",
                [$phone, $digits]
            ) ?: 0);
            if ($byPhone > 0) return $byPhone;
        }
    }

    $email = trim((string) ($b['customer_email'] ?? $b['customerEmail'] ?? ''));
    if ($email !== '') {
        $byEmail = (int) (q_val('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [$email]) ?: 0);
        if ($byEmail > 0) return $byEmail;
    }

    return 0;
}

/** Kiểm tra cấu hình nhận thông báo của Chủ sân theo từng nhóm sự kiện. */
function owner_allows_notif(int $ownerId, string $prefKey): bool
{
    $colMap = [
        'new_booking' => 'notify_new_booking',
        'cancel' => 'notify_cancel',
        'review' => 'notify_review',
    ];
    $col = $colMap[$prefKey] ?? null;
    if (!$col) return true;
    $row = q_one("SELECT `$col` AS enabled FROM owner_settings WHERE owner_id = ?", [$ownerId]);
    if (!$row) return true;
    return (bool) $row['enabled'];
}

/**
 * Đẩy một thông báo vào DB (tương thích ngược các lời gọi 3-5 tham số cũ).
 * - Có dedupKey để tránh bắn trùng khi polling/đồng bộ nhiều lần.
 */
function push_notification(
    int $userId,
    string $title,
    string $body = '',
    string $type = 'system',
    string $link = '',
    ?string $dedupKey = null,
    string $roleScope = 'all',
    array $meta = []
): bool {
    if ($userId <= 0) return false;
    ensure_sitemap_schema();

    $safeType = in_array($type, NOTIFICATION_TYPES, true) ? $type : 'system';
    $safeScope = in_array($roleScope, NOTIFICATION_SCOPES, true) ? $roleScope : 'all';
    if ($safeScope === 'all') {
        if (strpos($link, '/chu-san') === 0) $safeScope = 'owner';
        elseif (strpos($link, '/quan-tri') === 0) $safeScope = 'admin';
        else $safeScope = 'customer';
    }

    // Kiểm tra tùy chọn của chủ sân nếu có gắn ownerPref
    if ($safeScope === 'owner' && !empty($meta['ownerPref'])) {
        if (!owner_allows_notif($userId, (string) $meta['ownerPref'])) return false;
    }

    // Kiểm tra tùy chọn người dùng với các thông báo không mang tính bắt buộc
    if ($safeScope === 'customer' && empty($meta['force']) && in_array($safeType, ['reminder', 'promo'], true)) {
        $prefs = user_notify_prefs($userId);
        if (!$prefs[$safeType]) return false;
    }

    $cleanDedup = $dedupKey !== null && $dedupKey !== '' ? mb_substr($dedupKey, 0, 120) : null;
    if ($cleanDedup !== null) {
        if (q_val('SELECT id FROM notifications WHERE user_id = ? AND dedup_key = ? LIMIT 1', [$userId, $cleanDedup])) {
            return false;
        }
    }

    q(
        'INSERT INTO notifications (id, user_id, title, body, type, role_scope, link, dedup_key, meta) VALUES (?,?,?,?,?,?,?,?,?)',
        [
            uid('nt-'),
            $userId,
            mb_substr($title, 0, 200),
            mb_substr($body, 0, 500),
            $safeType,
            $safeScope,
            mb_substr($link, 0, 255),
            $cleanDedup,
            $meta ? j($meta) : null,
        ]
    );
    if (function_exists('ws_push_emit')) {
        ws_push_emit([
            'event' => 'notif_update',
            'userId' => $userId,
            'roleScope' => $safeScope,
            'type' => $safeType,
            'timestamp' => time(),
        ]);
    }
    return true;
}

/** Gửi thông báo cho các Quản trị viên đang hoạt động (tùy chọn lọc theo module được phân quyền). */
function notify_admins(
    string $title,
    string $body = '',
    string $type = 'system',
    string $link = '/quan-tri',
    ?string $dedupKey = null,
    array $meta = [],
    ?string $requiredModule = null
): void {
    ensure_sitemap_schema();
    $admins = q_all(
        "SELECT u.id, a.role_key, r.permissions
         FROM users u
         LEFT JOIN admin_role_assignments a ON a.user_id = u.id
         LEFT JOIN admin_roles r ON r.`key` = a.role_key
         WHERE u.role = 'admin' AND u.status = 'active'"
    );
    $legacyMap = ['invoices' => 'payments', 'audit' => 'settings', 'owners' => 'accounts'];

    foreach ($admins as $adm) {
        if ($requiredModule !== null && $requiredModule !== '') {
            $roleKey = $adm['role_key'] ?? '';
            if ($roleKey && $roleKey !== 'super_admin') {
                $perms = jd($adm['permissions'] ?? '[]');
                foreach ($legacyMap as $old => $new) {
                    if (in_array($old, $perms, true) && !in_array($new, $perms, true)) $perms[] = $new;
                }
                if ($perms && !in_array($requiredModule, $perms, true)) {
                    continue;
                }
            }
        }
        push_notification((int) $adm['id'], $title, $body, $type, $link, $dedupKey, 'admin', $meta);
    }
}

function map_notification(array $r): array
{
    $link = (string) ($r['link'] ?? '');
    $scope = (string) ($r['role_scope'] ?? 'all');
    if ($scope === 'all' || $scope === '') {
        if (strpos($link, '/chu-san') === 0) $scope = 'owner';
        elseif (strpos($link, '/quan-tri') === 0) $scope = 'admin';
        else $scope = 'customer';
    }
    $meta = !empty($r['meta']) ? jd($r['meta']) : [];
    return [
        'id' => $r['id'],
        'title' => $r['title'],
        'body' => $r['body'],
        'type' => $r['type'] ?: 'system',
        'roleScope' => $scope,
        'link' => $link,
        'isRead' => (bool) $r['is_read'],
        'meta' => $meta ?: (object) [],
        'createdAt' => iso($r['created_at']),
    ];
}

/**
 * Tự động tạo thông báo kịp thời theo trạng thái CSDL khi người dùng truy cập/poll:
 * - Khách hàng: Giữ chỗ 5p đang chạy, Nhắc lịch trước 2h/30p, Mời đánh giá sau khi chơi xong, Voucher sắp hết hạn 24h.
 * - Chủ sân: Lịch cố định sắp kết thúc, Đơn mới chờ duyệt chưa tạo thông báo.
 * - Quản trị: Hồ sơ chủ sân chờ duyệt, Khiếu nại đang mở, Sân mới chờ duyệt (khớp quyền module).
 */
function sync_user_notifications(array $user, bool $force = false): void
{
    $uid = (int) ($user['id'] ?? 0);
    if ($uid <= 0) return;

    static $ranInRequest = [];
    if (!$force && !empty($ranInRequest[$uid])) return;

    $sessKey = 'nt_sync_at_' . $uid;
    $lastTs = (int) ($_SESSION[$sessKey] ?? 0);
    if (!$force && (time() - $lastTs) < 60) return;

    $ranInRequest[$uid] = true;
    $_SESSION[$sessKey] = time();

    if (function_exists('ensure_sitemap_schema')) {
        try { ensure_sitemap_schema(); } catch (Throwable $e) {}
    }
    if (function_exists('auto_cancel_expired_holds')) {
        try { auto_cancel_expired_holds(); } catch (Throwable $e) {}
    }
    if (function_exists('auto_complete_bookings')) {
        try { auto_complete_bookings(); } catch (Throwable $e) {}
    }

    $prefs = user_notify_prefs($user);
    $digits = normalize_phone_digits($user['phone'] ?? '');
    $hasPhone = strlen($digits) >= 9;
    $custSql = $hasPhone
        ? "(b.customer_id = ? OR REPLACE(REPLACE(REPLACE(b.customer_phone, ' ', ''), '-', ''), '.', '') = ?)"
        : 'b.customer_id = ?';
    $custParams = $hasPhone ? [$uid, $digits] : [$uid];

    // 1. Giữ chỗ 5 phút đang hoạt động (đơn đã được duyệt, chờ khách chuyển cọc)
    $holds = q_all(
        "SELECT b.id, b.code, b.court_name, b.deposit_amount, b.hold_expires_at
         FROM bookings b
         WHERE $custSql
           AND b.source = 'online'
           AND b.status = 'confirmed'
           AND b.approved_at IS NOT NULL
           AND b.payment_status = 'unpaid'
           AND b.hold_expires_at IS NOT NULL
           AND b.hold_expires_at > NOW()",
        $custParams
    );
    foreach ($holds as $h) {
        $expAt = iso($h['hold_expires_at']);
        $expTs = strtotime((string) $h['hold_expires_at']);
        $minsLeft = max(1, (int) ceil(($expTs - time()) / 60));
        $expClock = date('H:i:s', $expTs);
        push_notification(
            $uid,
            "Còn {$minsLeft} phút chuyển cọc đơn #{$h['code']}!",
            'Chủ sân đã duyệt lịch tại ' . $h['court_name'] . '. Vui lòng chuyển ' . money((int) $h['deposit_amount']) . " trước {$expClock} để giữ chỗ.",
            'payment',
            '/don-dat-san/' . $h['code'],
            'hold_active:' . $h['code'] . ':' . $h['hold_expires_at'],
            'customer',
            [
                'kind' => 'hold_5m',
                'bookingId' => $h['id'],
                'bookingCode' => $h['code'],
                'courtName' => $h['court_name'],
                'depositAmount' => (int) $h['deposit_amount'],
                'holdExpiresAt' => $expAt,
            ]
        );
    }

    // 2. Nhắc lịch sắp chơi (trước 2 giờ và trước 30 phút)
    if ($prefs['reminder']) {
        $upcoming = q_all(
            "SELECT b.id, b.code, b.court_name, b.booking_date, b.start_slot, b.slots, b.payment_status, b.source
             FROM bookings b
             WHERE $custSql
               AND b.status = 'confirmed'
               AND b.booking_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 1 DAY)
               AND (b.payment_status IN ('paid','deposit_paid') OR b.source = 'owner' OR (b.approved_at IS NOT NULL AND b.deposit_amount = 0))",
            $custParams
        );
        $now = time();
        foreach ($upcoming as $ub) {
            $slots = jd($ub['slots']);
            $startSlot = (string) ($ub['start_slot'] ?: ($slots[0] ?? ''));
            if (!$startSlot) continue;
            $startTs = strtotime($ub['booking_date'] . ' ' . $startSlot . ':00');
            if (!$startTs) continue;
            $diff = $startTs - $now;
            if ($diff > 0 && $diff <= 7200) {
                $stage = $diff <= 1800 ? '30m' : '2h';
                $mins = max(1, (int) ceil($diff / 60));
                $title = $stage === '30m'
                    ? "Sắp đến giờ ra sân #{$ub['code']} (còn {$mins} phút)"
                    : "Nhắc lịch chơi hôm nay #{$ub['code']} · {$startSlot}";
                $body = "{$ub['court_name']} bắt đầu lúc {$startSlot} ngày " . date('d/m/Y', strtotime($ub['booking_date'])) . '. Bấm để mở vé QR nhận sân nhanh!';
                push_notification(
                    $uid,
                    $title,
                    $body,
                    'reminder',
                    '/don-dat-san/' . $ub['code'] . '?ve=1',
                    "remind_{$stage}:{$ub['code']}",
                    'customer',
                    [
                        'kind' => 'reminder',
                        'stage' => $stage,
                        'bookingId' => $ub['id'],
                        'bookingCode' => $ub['code'],
                        'courtName' => $ub['court_name'],
                        'startSlot' => $startSlot,
                        'startAt' => date('c', $startTs),
                    ]
                );
            }
        }
    }

    // 3. Mời đánh giá sân sau khi lượt chơi đã thực sự kết thúc (trong 14 ngày gần nhất)
    if ($prefs['review']) {
        $hasReviewInviteCol = true;
        try {
            $toReview = q_all(
                "SELECT b.id, b.code, b.court_id, b.court_name, b.booking_date, b.start_slot, b.duration_minutes, b.slots,
                        b.customer_id, b.customer_name, b.customer_phone, b.customer_email, b.total_price, b.deposit_amount, b.review_invite_sent_at
                 FROM bookings b
                 WHERE $custSql
                   AND b.status = 'completed'
                   AND b.booking_date <= CURDATE()
                   AND b.booking_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
                   AND NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.booking_id = b.id)
                 ORDER BY b.booking_date DESC
                 LIMIT 5",
                $custParams
            );
        } catch (Throwable $e) {
            $hasReviewInviteCol = false;
            try {
                $toReview = q_all(
                    "SELECT b.id, b.code, b.court_id, b.court_name, b.booking_date, b.start_slot, b.duration_minutes, b.slots,
                            b.customer_id, b.customer_name, b.customer_phone, b.customer_email, b.total_price, b.deposit_amount
                     FROM bookings b
                     WHERE $custSql
                       AND b.status = 'completed'
                       AND b.booking_date <= CURDATE()
                       AND b.booking_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
                       AND NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.booking_id = b.id)
                     ORDER BY b.booking_date DESC
                     LIMIT 5",
                    $custParams
                );
            } catch (Throwable $e2) {
                $toReview = [];
            }
        }
        $recentCutoff = date('Y-m-d', strtotime('-2 days'));
        $emailsSent = 0;
        foreach ($toReview as $rb) {
            if (function_exists('session_ended') && !session_ended($rb['booking_date'], jd($rb['slots'] ?? '[]'), $rb['start_slot'] ?? null, (int) ($rb['duration_minutes'] ?? 0))) {
                continue;
            }
            push_notification(
                $uid,
                'Đánh giá sân sau lượt chơi #' . $rb['code'],
                'Bạn vừa hoàn thành trận tại ' . $rb['court_name'] . ' ngày ' . date('d/m/Y', strtotime($rb['booking_date'])) . '. Chia sẻ cảm nhận để giúp người chơi khác nhé!',
                'review',
                '/don-dat-san/' . $rb['code'] . '?danh-gia=1#review-card',
                'review_invite:' . $rb['code'],
                'customer',
                [
                    'kind' => 'review_invite',
                    'action' => 'review',
                    'bookingId' => $rb['id'],
                    'bookingCode' => $rb['code'],
                    'courtId' => $rb['court_id'],
                    'courtName' => $rb['court_name'],
                ]
            );
            if ($hasReviewInviteCol && $emailsSent < 2 && ($rb['booking_date'] ?? '') >= $recentCutoff && empty($rb['review_invite_sent_at'])) {
                try {
                    $claimed = q('UPDATE bookings SET review_invite_sent_at = NOW() WHERE id = ? AND review_invite_sent_at IS NULL', [$rb['id']]);
                    if ($claimed->rowCount() > 0) {
                        require_once __DIR__ . '/mailer.php';
                        @send_review_invite_email($rb);
                        $emailsSent++;
                    }
                } catch (Throwable $e) {}
            }
        }
    }

    // 4. Voucher sắp hết hạn trong vòng 24 giờ
    if ($prefs['promo']) {
        $expVouchers = q_all(
            "SELECT id, code, title, expires_at
             FROM user_vouchers
             WHERE user_id = ?
               AND status = 'available'
               AND expires_at IS NOT NULL
               AND expires_at > NOW()
               AND expires_at <= DATE_ADD(NOW(), INTERVAL 24 HOUR)
             LIMIT 3",
            [$uid]
        );
        foreach ($expVouchers as $uv) {
            push_notification(
                $uid,
                "Voucher {$uv['code']} sắp hết hạn!",
                "{$uv['title']} sẽ hết hiệu lực lúc " . date('H:i d/m', strtotime((string) $uv['expires_at'])) . '. Dùng ngay trước khi bỏ lỡ ưu đãi.',
                'promo',
                '/tai-khoan?tab=vouchers',
                'voucher_exp:' . $uv['id'],
                'customer',
                ['kind' => 'voucher_exp', 'voucherCode' => $uv['code'], 'expiresAt' => iso($uv['expires_at'])]
            );
        }
    }

    // 5. Đồng bộ thông báo Chủ sân
    $imp = function_exists('impersonating_admin') ? impersonating_admin() : null;
    if (($user['role'] ?? '') === 'owner' || !empty($imp)) {
        $expRecs = q_all(
            "SELECT id, court_name, customer_name, end_date
             FROM recurring_bookings
             WHERE owner_id = ? AND status = 'active'
               AND end_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 3 DAY)
             LIMIT 5",
            [$uid]
        );
        foreach ($expRecs as $rec) {
            push_notification(
                $uid,
                'Lịch cố định sắp hết hạn · ' . $rec['court_name'],
                "Lịch của {$rec['customer_name']} sẽ kết thúc ngày " . date('d/m/Y', strtotime($rec['end_date'])) . '. Chủ động liên hệ gia hạn nhé.',
                'reminder',
                '/chu-san?tab=bookings',
                'rec_exp_owner:' . $rec['id'],
                'owner',
                ['kind' => 'recurring_expiring', 'recurringId' => $rec['id']]
            );
        }
    }

    // 6. Đồng bộ thông báo Quản trị viên (theo đúng quyền module)
    if (($user['role'] ?? '') === 'admin' && empty($imp)) {
        // Loại bỏ thông báo duyệt đơn đặt sân (nghiệp vụ riêng của Chủ sân, không liên quan Quản trị)
        q("DELETE FROM notifications
           WHERE user_id = ?
             AND (role_scope = 'admin' OR link LIKE '/quan-tri%')
             AND (dedup_key LIKE 'adm_new:%'
                  OR dedup_key LIKE 'adm_pending_rem:%'
                  OR dedup_key LIKE 'adm_claim:%'
                  OR dedup_key LIKE 'adm_cancel:%'
                  OR dedup_key LIKE 'adm_counter:%'
                  OR dedup_key LIKE 'adm_ow_cancel:%'
                  OR dedup_key LIKE 'adm_checkin_exp:%'
                  OR dedup_key LIKE 'adm_hold_exp:%'
                  OR (type = 'booking' AND (dedup_key IS NULL OR dedup_key NOT LIKE 'adm_refund:%')))", [$uid]);

        $allowed = function_exists('admin_access') ? admin_access()['allowed'] : ['overview', 'accounts', 'courts', 'bookings', 'payments', 'moderation'];

        if (in_array('accounts', $allowed, true)) {
            $pendingReqs = q_all("SELECT id, business_name, contact_name FROM owner_requests WHERE status = 'pending' ORDER BY created_at DESC LIMIT 5");
            foreach ($pendingReqs as $req) {
                push_notification(
                    $uid,
                    'Hồ sơ đăng ký chủ sân mới: ' . $req['business_name'],
                    ($req['contact_name'] ?: 'Ứng viên') . ' vừa gửi yêu cầu mở cơ sở sân, đang chờ quản trị xét duyệt.',
                    'system',
                    '/quan-tri?tab=accounts&sub=owners',
                    'adm_or:' . $req['id'],
                    'admin',
                    ['kind' => 'owner_request', 'requestId' => $req['id']]
                );
            }
        }

        if (in_array('moderation', $allowed, true)) {
            $openReps = q_all("SELECT id, target_label, reason, severity FROM reports WHERE status = 'open' ORDER BY created_at DESC LIMIT 5");
            foreach ($openReps as $rep) {
                push_notification(
                    $uid,
                    'Khiếu nại mới: ' . $rep['target_label'],
                    'Lý do: ' . $rep['reason'] . ' · Cần kiểm tra và xử lý.',
                    'system',
                    '/quan-tri?tab=moderation',
                    'adm_rep:' . $rep['id'],
                    'admin',
                    ['kind' => 'report', 'reportId' => $rep['id'], 'severity' => $rep['severity']]
                );
            }
        }

        if (in_array('courts', $allowed, true)) {
            $pendingCourts = q_all("SELECT id, name, area FROM courts WHERE status = 'pending' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 5");
            foreach ($pendingCourts as $ct) {
                push_notification(
                    $uid,
                    'Sân mới chờ duyệt: ' . $ct['name'],
                    'Khu vực ' . ($ct['area'] ?: 'Buôn Ma Thuột') . ' · Vui lòng kiểm tra thông tin trước khi hiển thị công khai.',
                    'system',
                    '/quan-tri?tab=courts',
                    'adm_court:' . $ct['id'],
                    'admin',
                    ['kind' => 'court_pending', 'courtId' => $ct['id']]
                );
            }
        }
    }
}

/** Đếm số chưa đọc theo tất cả và từng vai trò + trả về danh sách thông báo đã chuẩn hóa. */
function fetch_user_notifications(array $user, string $scope = 'all', int $limit = 60, bool $forceSync = false, bool $skipSync = false): array
{
    $uid = (int) ($user['id'] ?? 0);
    if ($uid <= 0) {
        return ['items' => [], 'unreadCount' => 0, 'scopeCounts' => ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0], 'prefs' => default_notify_prefs()];
    }

    if (!$skipSync) {
        try {
            sync_user_notifications($user, $forceSync);
        } catch (Throwable $e) {
            // Không để lỗi đồng bộ nền làm hỏng danh sách thông báo của người dùng
        }
    }

    $scope = in_array($scope, NOTIFICATION_SCOPES, true) ? $scope : 'all';
    $limit = max(1, min(100, $limit));

    $countRows = q_all(
        'SELECT role_scope, link, COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0 GROUP BY role_scope, link',
        [$uid]
    );
    $scopeCounts = ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0];
    foreach ($countRows as $cr) {
        $c = (int) $cr['cnt'];
        $s = (string) ($cr['role_scope'] ?? 'all');
        $lnk = (string) ($cr['link'] ?? '');
        if ($s === 'all' || $s === '') {
            if (strpos($lnk, '/chu-san') === 0) $s = 'owner';
            elseif (strpos($lnk, '/quan-tri') === 0) $s = 'admin';
            else $s = 'customer';
        }
        $scopeCounts['all'] += $c;
        if (isset($scopeCounts[$s])) $scopeCounts[$s] += $c;
    }

    if ($scope === 'customer') {
        $rows = q_all(
            "SELECT * FROM notifications WHERE user_id = ? AND (role_scope = 'customer' OR (role_scope = 'all' AND link NOT LIKE '/chu-san%' AND link NOT LIKE '/quan-tri%')) ORDER BY created_at DESC, id DESC LIMIT $limit",
            [$uid]
        );
    } elseif ($scope === 'owner' || $scope === 'admin') {
        $prefix = $scope === 'owner' ? '/chu-san%' : '/quan-tri%';
        $rows = q_all(
            "SELECT * FROM notifications WHERE user_id = ? AND (role_scope = ? OR (role_scope = 'all' AND link LIKE ?)) ORDER BY created_at DESC, id DESC LIMIT $limit",
            [$uid, $scope, $prefix]
        );
        if ($scope === 'owner' && function_exists('current_staff')) {
            $staff = current_staff();
            $staffCourtId = trim((string) ($staff['courtId'] ?? ''));
            if ($staffCourtId !== '' && $staffCourtId !== 'all') {
                $rows = array_values(array_filter($rows, static function ($r) use ($staffCourtId) {
                    $meta = !empty($r['meta']) ? jd($r['meta']) : [];
                    $cid = trim((string) ($meta['courtId'] ?? ''));
                    return $cid === '' || $cid === $staffCourtId;
                }));
            }
        }
    } else {
        $rows = q_all("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT $limit", [$uid]);
    }

    $mapped = array_map('map_notification', $rows);

    // Đối chiếu các thông báo giữ chỗ (hold_5m) với trạng thái thực tế của đơn trong DB:
    // nếu đơn đã thanh toán hoặc đã hủy thì gỡ đếm ngược để chuông không hiện badge vàng ảo.
    $holdCodes = [];
    foreach ($mapped as $it) {
        $m = is_array($it['meta'] ?? null) ? $it['meta'] : [];
        if (($m['kind'] ?? '') === 'hold_5m' && !empty($m['bookingCode'])) {
            $holdCodes[] = (string) $m['bookingCode'];
        }
    }
    if ($holdCodes) {
        $holdCodes = array_values(array_unique($holdCodes));
        $bRows = q_all(
            'SELECT code, status, payment_status, hold_expires_at FROM bookings WHERE code IN (' . in_list($holdCodes) . ')',
            $holdCodes
        );
        $bMap = [];
        foreach ($bRows as $br) {
            $bMap[strtoupper((string) $br['code'])] = $br;
        }
        foreach ($mapped as &$it) {
            if (!is_array($it['meta'] ?? null) || ($it['meta']['kind'] ?? '') !== 'hold_5m') continue;
            $code = strtoupper((string) ($it['meta']['bookingCode'] ?? ''));
            $bk = $bMap[$code] ?? null;
            $stillWaiting = $bk
                && $bk['status'] !== 'cancelled'
                && !in_array((string) $bk['payment_status'], ['paid', 'deposit_paid', 'refunded', 'refund_pending'], true)
                && !empty($bk['hold_expires_at'])
                && strtotime((string) $bk['hold_expires_at']) > time();
            if (!$stillWaiting) {
                $it['meta']['holdExpiresAt'] = null;
                $it['meta']['holdActive'] = false;
            } else {
                $it['meta']['holdExpiresAt'] = iso($bk['hold_expires_at']);
                $it['meta']['holdActive'] = true;
            }
        }
        unset($it);
    }

    return [
        'items' => $mapped,
        'unreadCount' => $scopeCounts['all'],
        'scopeCounts' => $scopeCounts,
        'prefs' => user_notify_prefs($user),
    ];
}
