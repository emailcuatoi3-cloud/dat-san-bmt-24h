<?php
/**
 * API KÊNH CHỦ SÂN — mọi thao tác chỉ áp dụng cho sân thuộc chủ sân đang đăng nhập (owner_id = tài khoản).
 */
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/stats.php';
require_once __DIR__ . '/../includes/mailer.php';
ensure_sitemap_schema();

$OWNER = api_require_owner();

function owner_actor_label(): string
{
    global $OWNER;
    if (is_staff()) {
        $st = current_staff();
        return trim($st['name'] . ' (' . $st['roleName'] . ')');
    }
    return trim((string) ($OWNER['full_name'] ?? '')) ?: 'Chủ sân';
}

/** Ghi nhận nhật ký hoạt động của chủ sân & nhân viên vào bảng owner_activity_logs. */
function owner_log_activity(string $module, string $action, string $targetLabel, string $detail = '', string $level = 'info', ?string $targetId = null): void
{
    global $OWNER;
    if (empty($OWNER['id'])) return;
    $st = current_staff();
    $actorType = $st ? 'staff' : 'owner';
    $actorId = $st ? (string) $st['id'] : (string) $OWNER['id'];
    $actorName = $st
        ? (trim((string) ($st['name'] ?? '')) ?: 'Nhân viên')
        : (trim((string) ($OWNER['full_name'] ?? '')) ?: ($OWNER['business_name'] ?? 'Chủ sân'));
    $actorRole = $st ? ((string) ($st['roleName'] ?? 'Nhân viên')) : 'Chủ sân';
    $level = in_array($level, ['info', 'success', 'warning', 'danger'], true) ? $level : 'info';
    $ip = trim((string) ($_SERVER['REMOTE_ADDR'] ?? '')) ?: null;

    try {
        q(
            'INSERT INTO owner_activity_logs (id, owner_id, actor_type, actor_id, actor_name, actor_role, module, action, target_id, target_label, detail, level, ip_address) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                uid('log-'),
                (int) $OWNER['id'],
                $actorType,
                $actorId,
                mb_substr($actorName, 0, 120),
                mb_substr($actorRole, 0, 80),
                mb_substr($module, 0, 40),
                mb_substr($action, 0, 160),
                $targetId ? mb_substr($targetId, 0, 60) : null,
                mb_substr($targetLabel, 0, 200),
                mb_substr($detail, 0, 500),
                $level,
                $ip ? mb_substr($ip, 0, 45) : null,
            ]
        );
    } catch (Throwable $ex) {
        // Không làm gián đoạn thao tác chính nếu ghi log gặp sự cố.
    }
}

function owner_services_list(int $ownerId): array
{
    $cfg = owner_service_settings($ownerId);
    $hiddenSet = array_flip($cfg['hiddenSharedServices'] ?? []);
    $services = q_all('SELECT * FROM owner_services WHERE (owner_id = ? OR is_shared = 1) ORDER BY is_shared ASC, sort_order, name', [$ownerId]);
    $sIds = array_column($services, 'id');
    $variantsMap = [];
    if ($sIds) {
        $vars = q_all('SELECT * FROM service_variants WHERE service_id IN (' . in_list($sIds) . ') ORDER BY sort_order, id', $sIds);
        foreach ($vars as $v) {
            $variantsMap[$v['service_id']][] = [
                'id' => $v['id'],
                'serviceId' => $v['service_id'],
                'sku' => $v['sku'],
                'name' => $v['name'],
                'attributes' => jd($v['attributes'] ?? '{}'),
                'price' => (int) $v['price'],
                'stock' => (int) $v['stock'],
                'active' => (bool) $v['active'],
            ];
        }
    }
    return array_map(fn($s) => [
        'id' => $s['id'],
        'ownerId' => (int) $s['owner_id'],
        'isShared' => (bool) ($s['is_shared'] ?? 0),
        'isMine' => (int) $s['owner_id'] === $ownerId,
        'hiddenForMe' => !empty($s['is_shared']) && isset($hiddenSet[(string) $s['id']]),
        'name' => $s['name'],
        'category' => $s['category'],
        'sport' => $s['sport'] ?? 'all',
        'courtIds' => array_values(array_filter(array_map('strval', jd($s['court_ids'] ?? '[]')))),
        'unit' => $s['unit'],
        'price' => (int) $s['price'],
        'stock' => (int) $s['stock'],
        'hasVariants' => (bool) ($s['has_variants'] ?? 0),
        'attributesSchema' => jd($s['attributes_schema'] ?? '[]'),
        'variants' => $variantsMap[$s['id']] ?? [],
        'active' => (bool) $s['active'],
        'showOnBooking' => !isset($s['show_on_booking']) || (bool) $s['show_on_booking'],
    ], $services);
}

/** Danh sách id sân của chủ sân (kể cả sân trong thùng rác) hoặc sân được phân công cho nhân viên. */
function my_court_ids(): array
{
    global $OWNER;
    $st = current_staff();
    if ($st && !empty($st['courtId']) && $st['courtId'] !== 'all') {
        // Nhân viên phụ trách sân cụ thể: CHỈ trả về đúng sân đó nếu sân thuộc cơ sở của chủ sân
        return array_column(q_all('SELECT id FROM courts WHERE id = ? AND owner_id = ?', [$st['courtId'], $OWNER['id']]), 'id');
    }
    // Chủ sân hoặc Quản lý chung: toàn bộ các sân thuộc sở hữu của chủ sân
    return array_column(q_all('SELECT id FROM courts WHERE owner_id = ?', [$OWNER['id']]), 'id');
}

/** Lấy sân của tôi theo id, không phải của tôi thì báo lỗi. */
function my_court(string $id): array
{
    global $OWNER;
    $ids = my_court_ids();
    if (!in_array($id, $ids, true)) fail('Bạn không có quyền thao tác trên sân này.');
    $row = q_one('SELECT * FROM courts WHERE id = ? AND owner_id = ?', [$id, $OWNER['id']]);
    if (!$row) fail('Không tìm thấy sân trong danh sách bạn quản lý.');
    return $row; 
}

function my_booking(string $id): array
{
    $ids = my_court_ids();
    $row = $ids ? q_one(BOOKING_SELECT . ' WHERE b.id = ? AND b.court_id IN (' . in_list($ids) . ')', array_merge([$id], $ids)) : null;
    if (!$row) fail('Không tìm thấy đơn đặt sân của sân bạn.');
    return $row;
}

/** Cập nhật trạng thái thanh toán (unpaid / deposit_paid / paid) kèm kiểm tra logic và ghi nhật ký. */
function owner_apply_booking_payment(array $b, string $target, string $method, ?string $customLogAction = null): array
{
    if (!in_array($target, ['unpaid', 'deposit_paid', 'paid'], true)) {
        fail('Trạng thái thanh toán không hợp lệ.');
    }
    $method = in_array($method, ['cash', 'vietqr', 'transfer'], true) ? $method : 'cash';
    if ($b['status'] === 'cancelled') {
        fail('Đơn đã hủy không thể xác nhận thu tiền.');
    }
    if (in_array($b['payment_status'], ['refund_pending', 'refunded'], true)) {
        fail('Đơn đang ở trạng thái hoàn tiền, không thể đổi sang trạng thái thu tiền.');
    }
    if ((!empty($b['checked_in_at']) || $b['status'] === 'completed') && $target === 'unpaid') {
        fail('Đơn đã nhận sân hoặc hoàn thành không thể chuyển về chưa thanh toán.');
    }
    if ((!empty($b['checked_in_at']) || $b['status'] === 'completed') && $b['payment_status'] === 'paid' && $target !== 'paid') {
        fail('Đơn đã nhận sân / hoàn thành và đã thu đủ tiền, không thể hạ xuống chỉ mới cọc.');
    }
    if ($target === 'deposit_paid' && (int) $b['deposit_amount'] <= 0) {
        fail('Đơn này không có mức cọc riêng (cọc = 0đ). Vui lòng chọn Đã thu đủ 100%.');
    }

    $actorName = owner_actor_label();
    $nextStatus = $b['status'];
    $approvedAt = $b['approved_at'];
    $holdExp = $b['hold_expires_at'];
    if ($target !== 'unpaid') {
        $holdExp = null;
        if ($nextStatus === 'pending') {
            $slots = jd($b['slots']);
            $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '', $b['sub_court'] ?? '');
            $startSlot = (string) ($b['start_slot'] ?: ($slots[0] ?? '00:00'));
            $durMin = (int) ($b['duration_minutes'] ?: (max(1, count($slots)) * 60));
            $unavailable = slots_conflict($b['court_id'], $b['booking_date'], $startSlot, $durMin, $b['id'], $bAttrs['fieldType'], $bAttrs['spaceType'], $bAttrs['subCourt']);
            if (!empty($unavailable)) {
                fail('Không thể duyệt & xác nhận thanh toán vì khung giờ ' . implode(', ', $unavailable) . ' đã trùng lịch.');
            }
            $nextStatus = 'confirmed';
            $approvedAt = $approvedAt ?: date('Y-m-d H:i:s');
        }
        // Chỉ chuyển sang Hoàn thành khi đã thu đủ tiền VÀ đã hết khung giờ thi đấu;
        // nếu chưa hết giờ thì giữ trạng thái Đã xác nhận (confirmed) với thanh toán Đã thu đủ (paid).
        if ($target === 'paid' && $nextStatus !== 'cancelled') {
            $approvedAt = $approvedAt ?: date('Y-m-d H:i:s');
            $paidSlots = jd($b['slots']) ?: [];
            $paidStart = (string) ($b['start_slot'] ?? '');
            $paidDur = !empty($b['duration_minutes']) ? (int) $b['duration_minutes'] : null;
            if (session_ended((string) ($b['booking_date'] ?? ''), $paidSlots, $paidStart ?: null, $paidDur)) {
                $nextStatus = 'completed';
            }
        }
    }

    $methodLbl = payment_method_label($method);
    $ownerLabel = $target === 'paid'
        ? ('Đã thu đủ · ' . $methodLbl)
        : ($target === 'deposit_paid' ? ('Đã nhận cọc · ' . $methodLbl) : 'Thanh toán tại sân');
    $logAction = $customLogAction ?: ($target === 'paid' ? 'Xác nhận thu đủ tiền sân' : ($target === 'deposit_paid' ? 'Xác nhận đã nhận tiền cọc' : 'Đặt lại chưa thanh toán'));
    $logDetail = $target === 'paid'
        ? (money((int) $b['total_price']) . ' · ' . $methodLbl)
        : ($target === 'deposit_paid' ? (money((int) $b['deposit_amount']) . ' · ' . $methodLbl) : 'Chưa thu tiền');
    if ($b['status'] === 'pending' && $nextStatus === 'confirmed') {
        $logDetail .= ' (tự động duyệt giữ sân)';
    }
    $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, $logAction, $logDetail);

    q(
        "UPDATE bookings SET status = ?, approved_at = ?, hold_expires_at = ?, payment_status = ?, payment_method = ?, payment_label = IF(source = 'owner', ?, payment_label), action_log = ? WHERE id = ?",
        [$nextStatus, $approvedAt, $holdExp, $target, $method, $ownerLabel, $newLog, $b['id']]
    );

    $custUid = resolve_booking_customer_id($b);
    if ($custUid > 0 && in_array($target, ['deposit_paid', 'paid'], true)) {
        $title = $target === 'paid'
            ? 'Đã xác nhận thu đủ tiền sân #' . $b['code']
            : 'Đã xác nhận nhận tiền cọc #' . $b['code'];
        $body = $target === 'paid'
            ? ('Chủ sân xác nhận đã thanh toán ' . money((int) $b['total_price']) . ' (' . $methodLbl . ').')
            : ('Chủ sân xác nhận đã nhận cọc ' . money((int) $b['deposit_amount']) . ' (' . $methodLbl . ') và giữ sân cho bạn.');
        push_notification(
            $custUid,
            $title,
            $body,
            'payment',
            '/don-dat-san/' . $b['code'] . '?ve=1',
            ($target === 'paid' ? 'paid_cust:' : 'dep_cust:') . $b['code'],
            'customer',
            ['bookingId' => $b['id'], 'bookingCode' => $b['code']]
        );
    }
    owner_log_activity(
        'payments',
        $logAction,
        '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'),
        trim(($b['court_name'] ? $b['court_name'] . ' — ' : '') . $logDetail),
        $target === 'unpaid' ? 'warning' : 'success',
        $b['id']
    );
    ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], $nextStatus, $target, 'payment_updated');
    return map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
}

function my_bookings(): array
{
    auto_cancel_expired_holds();
    auto_complete_bookings();
    $ids = my_court_ids();
    if (!$ids) return [];
    $rows = q_all(BOOKING_SELECT . ' WHERE b.court_id IN (' . in_list($ids) . ') ORDER BY b.created_at DESC, b.booking_date DESC', $ids);
    // Lượt giữ sân quá hạn mà chưa báo cọc thì không đưa vào danh sách cho đỡ rối
    return array_values(array_filter(array_map('map_booking', $rows), fn($b) => !$b['expiredHold']));
}

function clean_list($value): array
{
    return array_values(array_filter(array_map(fn($s) => trim((string) $s), is_array($value) ? $value : []), 'strlen'));
}

function owner_to_minutes(string $t): int
{
    $parts = explode(':', $t);
    return ((int) ($parts[0] ?? 0)) * 60 + ((int) ($parts[1] ?? 0));
}

function owner_minutes_to_time(int $m): string
{
    return sprintf('%02d:%02d', intdiv($m, 60), $m % 60);
}

function owner_hours_for_date(array $cMapped, string $dStr): array
{
    $open = $cMapped['openTime'] ?: '05:00';
    $close = $cMapped['closeTime'] ?: '23:00';
    $weekly = $cMapped['weeklyHours'] ?? null;
    if (is_array($weekly)) {
        $wKey = date('N', strtotime($dStr));
        if (isset($weekly[$wKey]) && is_array($weekly[$wKey])) {
            $day = $weekly[$wKey];
            return [
                'closed' => !empty($day['closed']),
                'open' => $day['open'] ?: $open,
                'close' => $day['close'] ?: $close,
            ];
        }
    }
    return ['closed' => false, 'open' => $open, 'close' => $close];
}

/** Danh sách các khung giờ đang khóa từ hôm nay trở đi theo phạm vi sân được phép quản lý. */
function owner_blocked_list(array $ids): array
{
    if (!$ids) return [];
    $rows = q_all(
        'SELECT b.id, b.court_id, c.name AS court_name, b.block_date, b.slot, b.created_at
         FROM blocked_slots b
         JOIN courts c ON c.id = b.court_id
         WHERE b.court_id IN (' . in_list($ids) . ') AND b.block_date >= CURDATE()
         ORDER BY b.block_date ASC, b.slot ASC, c.name ASC',
        $ids
    );
    return array_map(fn($r) => [
        'id' => (int) $r['id'],
        'courtId' => $r['court_id'],
        'courtName' => $r['court_name'],
        'date' => $r['block_date'],
        'slot' => $r['slot'],
        'createdAt' => iso($r['created_at']),
    ], $rows);
}

function my_recurring(array $ids): array
{
    if (!$ids) return [];
    $rows = q_all('SELECT * FROM recurring_bookings WHERE court_id IN (' . in_list($ids) . ') ORDER BY created_at DESC', $ids);
    return array_map(fn($r) => [
        'id' => $r['id'],
        'courtId' => $r['court_id'],
        'courtName' => $r['court_name'],
        'subCourt' => (string) ($r['sub_court'] ?: 'Sân 1'),
        'customerName' => $r['customer_name'],
        'customerPhone' => $r['customer_phone'],
        'weekdays' => jd($r['weekdays']),
        'startSlot' => $r['start_slot'],
        'durationMinutes' => (int) $r['duration_minutes'],
        'startDate' => $r['start_date'],
        'endDate' => $r['end_date'],
        'pricePerSession' => (int) $r['price_per_session'],
        'status' => $r['status'],
        'note' => $r['note'],
        'createdAt' => iso($r['created_at']),
    ], $rows);
}

run_api([
    // Toàn bộ dữ liệu cho bảng điều khiển
    'data' => function () {
        global $OWNER;
        $ids = my_court_ids();
        if (!$ids) {
            return [
                'courts' => [],
                'trash' => [],
                'bookings' => [],
                'blocked' => (object) [],
                'blockedList' => [],
                'unreplied' => 0,
            ];
        }
        $courts = array_map('map_court', q_all('SELECT * FROM courts WHERE owner_id = ? AND deleted_at IS NULL AND id IN (' . in_list($ids) . ') ORDER BY sort_order, created_at', array_merge([$OWNER['id']], $ids)));
        $trash = array_map('map_court', q_all('SELECT * FROM courts WHERE owner_id = ? AND deleted_at IS NOT NULL AND id IN (' . in_list($ids) . ') ORDER BY deleted_at DESC', array_merge([$OWNER['id']], $ids)));
        $unreplied = (int) q_val("SELECT COUNT(*) FROM reviews WHERE moderation_status <> 'hidden' AND (owner_reply IS NULL OR owner_reply = '') AND court_id IN (" . in_list($ids) . ')', $ids);
        return [
            'courts' => $courts,
            'trash' => $trash,
            'bookings' => my_bookings(),
            'recurring' => my_recurring($ids),
            'blocked' => (object) blocked_slots_map(null, $ids),
            'blockedList' => owner_blocked_list($ids),
            'unreplied' => $unreplied,
            'services' => owner_services_list((int) $OWNER['id']),
            'serviceSettings' => owner_service_settings((int) $OWNER['id']),
        ];
    },

    // ---------------- Đơn đặt sân ----------------
    'booking_status' => function () {
        global $OWNER;
        staff_need('bookings');
        auto_cancel_expired_holds();
        $b = my_booking(in_str('id'));
        $status = in_str('status');
        if (!in_array($status, ['confirmed', 'cancelled', 'completed', 'pending'], true)) fail('Trạng thái không hợp lệ.');
        if (!empty($b['checked_in_at']) && in_array($status, ['cancelled', 'pending'], true)) {
            fail('Đơn đã check-in nhận sân, không thể hủy hoặc hoàn về chờ duyệt.');
        }
        if ($b['status'] === 'completed' && in_array($status, ['cancelled', 'pending'], true)) {
            fail('Đơn đã hoàn thành lượt chơi, không thể hủy hoặc hoàn về chờ duyệt.');
        }
        if ($b['status'] === 'cancelled' && $status !== 'cancelled') {
            fail('Đơn đã hủy không thể chuyển sang trạng thái hoạt động.');
        }
        $reason = $status === 'cancelled' ? (mb_substr(in_str('reason'), 0, 250) ?: null) : null;
        $now = date('Y-m-d H:i:s');
        $actorName = owner_actor_label();
        if ($status === 'confirmed') {
            if ((int) date('H') >= 23) {
                fail('Đã quá 23:00 — hết giờ làm việc duyệt đơn trong ngày. Vui lòng xử lý vào ngày mai.');
            }
            $slots = jd($b['slots']);
            $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '', $b['sub_court'] ?? '');
            $startSlot = (string) ($b['start_slot'] ?: ($slots[0] ?? '00:00'));
            $durMin = (int) ($b['duration_minutes'] ?: (max(1, count($slots)) * 60));
            $unavailable = slots_conflict($b['court_id'], $b['booking_date'], $startSlot, $durMin, $b['id'], $bAttrs['fieldType'], $bAttrs['spaceType'], $bAttrs['subCourt']);
            if (!empty($unavailable)) {
                fail('Không thể xác nhận đơn vì khung giờ ' . implode(', ', $unavailable) . ' ngày ' . $b['booking_date'] . ' đã bị trùng lịch với đơn khác hoặc đang bị khóa.');
            }
            $holdMins = max(1, (int) (q_val('SELECT hold_minutes FROM owner_settings WHERE owner_id = ?', [$OWNER['id']]) ?: (system_setting('hold_minutes', (string) HOLD_MINUTES) ?: HOLD_MINUTES)));
            $logAction = 'Duyệt đơn đặt sân';
            $logDetail = ($b['source'] === 'online' && (int)$b['deposit_amount'] > 0 && $b['payment_status'] === 'unpaid')
                ? "Mở cổng VietQR chờ khách chuyển cọc trong {$holdMins} phút"
                : 'Xác nhận giữ sân thành công';
            $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, $logAction, $logDetail);
            if ($b['source'] === 'online' && (int)$b['deposit_amount'] > 0 && $b['payment_status'] === 'unpaid') {
                // Khách đặt online chưa cọc: chủ sân duyệt đơn -> cấp 15 phút để khách chuyển cọc
                $holdExp = date('Y-m-d H:i:s', time() + $holdMins * 60);
                q('UPDATE bookings SET approved_at = ?, hold_expires_at = ?, status = ?, action_log = ? WHERE id = ?', [$now, $holdExp, 'confirmed', $newLog, $b['id']]);
            } else {
                // Đã cọc hoặc đơn tại quầy / tiền mặt: xác nhận giữ sân thành công, không giới hạn cọc
                q('UPDATE bookings SET approved_at = COALESCE(approved_at, ?), hold_expires_at = NULL, status = ?, action_log = ? WHERE id = ?', [$now, 'confirmed', $newLog, $b['id']]);
            }
        } else {
            if ($status === 'cancelled') {
                restore_booking_extras_stock($b['id']);
                q("UPDATE recurring_bookings SET status = 'cancelled' WHERE note LIKE ?", ['%Đơn gốc: ' . $b['code'] . '%']);
            }
            $nextPay = $b['payment_status'];
            if ($status === 'cancelled' && in_array($nextPay, ['paid', 'deposit_paid', 'deposit_claimed'], true)) {
                $nextPay = 'refund_pending';
            }
            $cancelActor = is_staff() ? ('staff:' . current_staff()['name']) : 'owner';
            $logAction = empty($b['approved_at']) ? 'Chủ sân từ chối đơn' : 'Chủ sân hủy đơn';
            $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, $logAction, (string) ($reason ?: ''));
            $payStatusAfter = $nextPay;

            if ($status === 'cancelled' && in_array($b['payment_status'], ['deposit_paid', 'paid', 'deposit_claimed'], true)) {
                $refundAction = in_str('refundAction') === 'now' ? 'now' : 'pending';
                $refundAmt = $b['payment_status'] === 'paid' ? (int) $b['total_price'] : (int) $b['deposit_amount'];
                $rfMethod = in_array(in_str('refundMethod'), ['cash', 'transfer', 'vietqr'], true) ? in_str('refundMethod') : 'transfer';
                $rfBin = preg_replace('/\D/', '', in_str('refundBankBin'));
                $rfBank = in_str('refundBank');
                $rfAcc = preg_replace('/\s+/', '', in_str('refundAccount'));
                $rfHolder = mb_strtoupper(in_str('refundName'));
                $rfQrImage = save_refund_qr_image(in_str('refundQrImage'));
                $rfNote = mb_substr(in_str('refundNote'), 0, 250);
                if (!$rfNote) {
                    $rfNote = trim(($refundAction === 'now' ? 'Hoàn cọc ngay khi hủy đơn' : 'Chờ hoàn cọc do chủ sân hủy') . ($rfBank || $rfAcc ? " · {$rfBank} {$rfAcc}" : ($rfQrImage ? ' · qua ảnh QR' : '')));
                }
                if ($refundAction === 'now') {
                    q("DELETE FROM refunds WHERE booking_code = ? AND owner_id = ? AND id LIKE 'ref-%'", [$b['code'], $OWNER['id']]);
                    $existingRf = q_one('SELECT id FROM refunds WHERE booking_code = ? AND owner_id = ?', [$b['code'], $OWNER['id']]);
                    if ($existingRf) {
                        q("UPDATE refunds SET amount = ?, method = ?, status = 'completed', bank_bin = COALESCE(NULLIF(?, ''), bank_bin), bank_name = COALESCE(NULLIF(?, ''), bank_name), bank_account = COALESCE(NULLIF(?, ''), bank_account), bank_holder = COALESCE(NULLIF(?, ''), bank_holder), qr_image = COALESCE(NULLIF(?, ''), qr_image), note = ?, completed_at = NOW() WHERE id = ?",
                            [$refundAmt, $rfMethod, $rfBin, $rfBank, $rfAcc, $rfHolder, $rfQrImage, $rfNote, $existingRf['id']]);
                    } else {
                        q("INSERT INTO refunds (id, owner_id, booking_code, customer_name, court_name, amount, method, status, bank_bin, bank_name, bank_account, bank_holder, qr_image, note, completed_at, created_at) VALUES (?,?,?,?,?,?,?,'completed',?,?,?,?,?,?,NOW(),NOW())",
                            [uid('rf-'), $OWNER['id'], $b['code'], $rfHolder ?: $b['customer_name'], $b['court_name'], $refundAmt, $rfMethod, $rfBin ?: null, $rfBank ?: null, $rfAcc ?: null, $rfHolder ?: null, $rfQrImage ?: null, $rfNote]);
                    }
                    if ($rfQrImage || $rfBin || $rfBank || $rfAcc || $rfHolder) {
                        $prevRi = jd($b['refund_info'] ?? '');
                        $mergedRi = is_array($prevRi) ? $prevRi : [];
                        $mergedRi['bankBin'] = $rfBin ?: ($mergedRi['bankBin'] ?? '');
                        $mergedRi['bankName'] = $rfBank ?: ($mergedRi['bankName'] ?? '');
                        $mergedRi['bankAccount'] = $rfAcc ?: ($mergedRi['bankAccount'] ?? '');
                        $mergedRi['bankHolder'] = $rfHolder ?: ($mergedRi['bankHolder'] ?? '');
                        $mergedRi['qrImage'] = $rfQrImage ?: ($mergedRi['qrImage'] ?? '');
                        $mergedRi['amount'] = $refundAmt;
                        $mergedRi['status'] = 'completed';
                        $mergedRi['note'] = $rfNote;
                        q('UPDATE bookings SET refund_info = ? WHERE id = ?', [j($mergedRi), $b['id']]);
                    }
                    $payStatusAfter = 'refunded';
                    $newLog = append_booking_log($newLog, $actorName, 'Hoàn cọc thủ công cho khách', money($refundAmt) . ' · ' . $rfMethod);
                } else {
                    $payStatusAfter = 'refund_pending';
                    if ($rfBin || $rfBank || $rfAcc || $rfHolder || $rfQrImage) {
                        $rfJson = j(['bankBin' => $rfBin, 'bankName' => $rfBank, 'bankAccount' => $rfAcc, 'bankHolder' => $rfHolder, 'qrImage' => $rfQrImage, 'amount' => $refundAmt, 'status' => 'pending', 'note' => $rfNote]);
                        q('UPDATE bookings SET refund_info = ? WHERE id = ?', [$rfJson, $b['id']]);
                    }
                    $newLog = append_booking_log($newLog, $actorName, 'Chuyển chờ hoàn tiền cọc', money($refundAmt));
                }
            }

            q('UPDATE bookings SET status = ?, payment_status = ?, reject_reason = ?, cancelled_by = ?, action_log = ? WHERE id = ?',
                [$status, $payStatusAfter, $reason, $status === 'cancelled' ? $cancelActor : null, $newLog, $b['id']]);
        }

        $targetUserId = resolve_booking_customer_id($b);
        if ($targetUserId > 0) {
            if ($status === 'confirmed' && $b['source'] === 'online' && (int) $b['deposit_amount'] > 0 && $b['payment_status'] === 'unpaid' && !empty($holdExp)) {
                push_notification(
                    $targetUserId,
                    "Còn {$holdMins} phút chuyển cọc đơn #{$b['code']}!",
                    'Chủ sân đã duyệt đơn tại ' . ($b['court_name'] ?: 'sân thể thao') . '. Vui lòng chuyển ' . money((int) $b['deposit_amount']) . ' trước ' . date('H:i:s', strtotime($holdExp)) . ' để giữ chỗ.',
                    'payment',
                    '/don-dat-san/' . $b['code'],
                    'hold_active:' . $b['code'] . ':' . $holdExp,
                    'customer',
                    ['kind' => 'hold_5m', 'bookingId' => $b['id'], 'bookingCode' => $b['code'], 'holdExpiresAt' => iso($holdExp), 'depositAmount' => (int) $b['deposit_amount']]
                );
            } elseif ($status === 'confirmed') {
                push_notification(
                    $targetUserId,
                    'Đơn đặt sân #' . $b['code'] . ' đã được duyệt!',
                    'Chủ sân đã xác nhận đơn đặt sân tại ' . ($b['court_name'] ?: 'sân thể thao') . ' ngày ' . date('d/m/Y', strtotime($b['booking_date'])) . '. Vui lòng kiểm tra vé và giờ chơi.',
                    'booking',
                    '/don-dat-san/' . $b['code'] . '?ve=1',
                    'cust_confirmed:' . $b['code'],
                    'customer',
                    ['kind' => 'booking_confirmed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            } elseif ($status === 'completed') {
                if (!q_val('SELECT id FROM reviews WHERE booking_id = ?', [$b['id']])) {
                    push_notification(
                        $targetUserId,
                        'Đánh giá sân sau lượt chơi #' . $b['code'],
                        'Lượt chơi tại ' . ($b['court_name'] ?: 'sân thể thao') . ' đã hoàn thành. Chia sẻ cảm nhận của bạn nhé!',
                        'review',
                        '/don-dat-san/' . $b['code'] . '?danh-gia=1#review-card',
                        'review_invite:' . $b['code'],
                        'customer',
                        ['kind' => 'review_invite', 'action' => 'review', 'bookingId' => $b['id'], 'bookingCode' => $b['code'], 'courtId' => $b['court_id']]
                    );
                }
            } else {
                push_notification(
                    $targetUserId,
                    'Đơn đặt sân #' . $b['code'] . ' đã bị từ chối / hủy',
                    'Lý do: ' . ($reason ?: 'Chủ sân từ chối đơn') . '.',
                    'booking',
                    '/don-dat-san/' . $b['code'],
                    null,
                    'customer',
                    ['kind' => 'booking_cancelled', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            }
        }
        $updated = map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
        $logTitle = $status === 'confirmed'
            ? 'Duyệt đơn đặt sân'
            : ($status === 'completed'
                ? 'Đánh dấu hoàn thành lượt chơi'
                : ($status === 'cancelled'
                    ? (empty($b['approved_at']) ? 'Từ chối đơn đặt sân' : 'Hủy đơn đặt sân')
                    : 'Cập nhật trạng thái đơn'));
        $logLevel = $status === 'cancelled' ? 'danger' : ($status === 'confirmed' || $status === 'completed' ? 'success' : 'info');
        owner_log_activity(
            'bookings',
            $logTitle,
            '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'),
            trim(($b['court_name'] ?: '') . ($reason ? " — Lý do: {$reason}" : '')),
            $logLevel,
            $b['id']
        );
        ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], $status, $updated['paymentStatus'] ?? $b['payment_status'], 'booking_status');
        if (in_array($status, ['confirmed', 'cancelled'], true)) {
            @send_booking_status_email($updated, $status, (string) ($reason ?: ''), 'owner');
        } elseif ($status === 'completed' && empty($b['review_invite_sent_at']) && (!empty($updated['customerEmail']) || !empty($b['customer_id'])) && !q_val('SELECT id FROM reviews WHERE booking_id = ?', [$b['id']])) {
            $claimed = q('UPDATE bookings SET review_invite_sent_at = NOW() WHERE id = ? AND review_invite_sent_at IS NULL', [$b['id']]);
            if ($claimed->rowCount() > 0) {
                @send_review_invite_email($updated);
            }
        }
        return $updated;
    },

    'booking_reschedule' => function () {
        staff_need('bookings');
        auto_cancel_expired_holds();
        $b = my_booking(in_str('id'));
        if (!empty($b['checked_in_at'])) fail('Đơn đã check-in nhận sân, không thể đổi sân hoặc đổi giờ.');
        if (in_array($b['status'], ['completed', 'cancelled'], true)) fail('Không thể đổi giờ cho đơn đã hoàn thành hoặc đã hủy.');
        $court = map_court(my_court($b['court_id']));
        $newDate = in_str('date');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $newDate)) fail('Ngày chơi không hợp lệ.');
        $slots = clean_list(input()['slots'] ?? []);
        sort($slots);
        if (!$slots) fail('Vui lòng chọn ít nhất 1 khung giờ.');

        $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '');
        $occ = taken_slots($court['id'], $newDate, $b['id'], $bAttrs['fieldType'], $bAttrs['spaceType']);
        if ($clash = array_values(array_intersect($slots, $occ))) fail('Khung giờ ' . implode(', ', $clash) . ' đã có người đặt hoặc đang khóa.');

        $total = 0;
        foreach ($slots as $s) {
            $price = $court['pricePerHour'];
            foreach ($court['priceBands'] as $pb) {
                if ($s >= $pb['start'] && $s < $pb['end']) { $price = (int) $pb['price']; break; }
            }
            $total += $price;
        }

        $oldSlots = jd($b['slots']);
        $oldInfo = $b['booking_date'] . ' (' . implode(', ', $oldSlots) . ')';
        $newInfo = $newDate . ' (' . implode(', ', $slots) . ')';
        $actorName = owner_actor_label();
        $note = trim(($b['note'] ?: '') . "\n[Đổi lịch từ " . $oldInfo . " sang " . $newInfo . " bởi " . $actorName . " vào " . date('d/m/Y H:i') . "]");
        $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, 'Đổi lịch chơi', "Từ {$oldInfo} sang {$newInfo}");

        q('UPDATE bookings SET booking_date = ?, start_slot = ?, duration_minutes = ?, slots = ?, total_price = ?, note = ?, action_log = ? WHERE id = ?',
            [$newDate, $slots[0], count($slots) * 60, j($slots), $total, $note, $newLog, $b['id']]);

        $custUid = resolve_booking_customer_id($b);
        if ($custUid > 0) {
            push_notification(
                $custUid,
                'Đơn #' . $b['code'] . ' đã được đổi giờ chơi',
                'Lịch mới: ' . date('d/m/Y', strtotime($newDate)) . ' (' . implode(', ', $slots) . ') tại ' . $court['name'] . '.',
                'booking',
                '/don-dat-san/' . $b['code'],
                null,
                'customer',
                ['bookingId' => $b['id'], 'bookingCode' => $b['code']]
            );
        }

        owner_log_activity(
            'bookings',
            'Đổi lịch chơi',
            '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'),
            "Từ {$oldInfo} sang {$newInfo}",
            'info',
            $b['id']
        );
        if ($b['booking_date'] !== $newDate) {
            ws_emit_slots($b['booking_date'], $b['court_id'], 'booking_rescheduled');
        }
        ws_emit_booking($b['court_id'], $newDate, $b['code'], $b['status'], $b['payment_status'], 'booking_rescheduled');
        return map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
    },

    // Chỉnh sửa thông tin đơn đặt sân (khách hàng, SĐT, email, ghi chú, thanh toán, lịch giờ)
    'booking_edit' => function () {
        staff_need('bookings');
        auto_cancel_expired_holds();
        $b = my_booking(in_str('id'));
        $name = in_str('customerName') ?: $b['customer_name'];
        if (mb_strlen($name) < 2) fail('Tên khách hàng cần ít nhất 2 ký tự.');
        $phone = preg_replace('/[^\d+]/', '', in_str('customerPhone'));
        $email = trim(in_str('customerEmail'));
        if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email khách hàng không hợp lệ.');
        $note = mb_substr(in_str('note'), 0, 1000);
        $actorName = owner_actor_label();

        $date = in_str('date') ?: $b['booking_date'];
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Ngày chơi không hợp lệ.');
        $reqCourtId = in_str('courtId') ?: $b['court_id'];
        $court = map_court(my_court($reqCourtId));
        $slots = clean_list(input()['slots'] ?? jd($b['slots']));
        sort($slots);
        $duration = in_int('durationMinutes') ?: (int) $b['duration_minutes'];
        $startSlot = in_str('startSlot') ?: ($slots[0] ?? $b['start_slot']);

        $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '', $b['sub_court'] ?? '');
        $bSpaceDefault = $bAttrs['spaceType'] ?: ($court['sport'] === 'badminton' ? 'indoor' : 'outdoor');
        $subList = !empty($court['subCourts']) && is_array($court['subCourts']) ? $court['subCourts'] : ['Sân 1', 'Sân 2', 'Sân 3'];
        $bSubDefault = $bAttrs['subCourt'] ?: $subList[0];
        $fieldType = in_str('fieldType') !== '' ? in_str('fieldType') : $bAttrs['fieldType'];
        $spaceType = in_str('spaceType') !== '' ? in_str('spaceType') : $bSpaceDefault;
        $reqSub = in_str('subCourt');
        $subCourt = ($reqSub !== '' && in_array($reqSub, $subList, true)) ? $reqSub : ($reqSub !== '' ? $reqSub : $bSubDefault);

        $rawInput = input();
        $hasExtrasInput = array_key_exists('extras', $rawInput) && is_array($rawInput['extras']);
        $hasDiscountInput = array_key_exists('discount', $rawInput);
        $hasDepositInput = array_key_exists('depositAmount', $rawInput);

        $courtChanged = ($court['id'] !== $b['court_id']);
        $scheduleChanged = ($courtChanged || $date !== $b['booking_date'] || $startSlot !== $b['start_slot'] || $duration !== (int) $b['duration_minutes'] || $fieldType !== $bAttrs['fieldType'] || $spaceType !== $bSpaceDefault || $subCourt !== $bSubDefault);
        if ($scheduleChanged) {
            if (!empty($b['checked_in_at'])) fail('Đơn đã check-in nhận sân, không thể đổi sân hoặc đổi giờ.');
            if (in_array($b['status'], ['completed', 'cancelled'], true)) fail('Không thể đổi lịch cho đơn đã hoàn thành hoặc đã hủy.');
        }

        $extrasItems = jd($b['extras']) ?: [];
        if ($hasExtrasInput) {
            if (!in_array($b['status'], ['cancelled'], true)) {
                restore_booking_extras_stock($b['id']);
            }
            $catalogRaw = [];
            $customItems = [];
            foreach ($rawInput['extras'] as $ex) {
                if (!is_array($ex)) continue;
                $exId = trim((string) ($ex['id'] ?? ''));
                $isCustom = !empty($ex['isCustom']) || $exId === '' || str_starts_with($exId, 'custom-');
                if ($isCustom) {
                    $cName = mb_substr(trim((string) ($ex['label'] ?? $ex['name'] ?? '')), 0, 120);
                    if ($cName === '') continue;
                    $cPrice = max(0, (int) ($ex['price'] ?? 0));
                    $cQty = max(1, (int) ($ex['quantity'] ?? 1));
                    $customItems[] = [
                        'id' => $exId !== '' ? $exId : ('custom-' . substr(md5($cName . $cPrice), 0, 8)),
                        'variantId' => '',
                        'label' => $cName,
                        'variantName' => mb_substr(trim((string) ($ex['variantName'] ?? '')), 0, 80),
                        'price' => $cPrice,
                        'quantity' => $cQty,
                        'total' => $cPrice * $cQty,
                        'isCustom' => true,
                    ];
                } else {
                    $catalogRaw[] = $ex;
                }
            }
            $resolvedCatalog = $catalogRaw ? resolve_booking_extras($catalogRaw, null) : ['items' => [], 'total' => 0];
            $extrasItems = array_merge($resolvedCatalog['items'], $customItems);
            if (!in_array($b['status'], ['cancelled'], true)) {
                foreach ($resolvedCatalog['items'] as $it) {
                    $qty = (int) ($it['quantity'] ?? 1);
                    if (!empty($it['variantId'])) {
                        q('UPDATE service_variants SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['variantId']]);
                        q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
                    } elseif (!empty($it['id'])) {
                        q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
                    }
                }
            }
        }
        $extrasSum = array_sum(array_map(fn($x) => (int) ($x['total'] ?? ((int) ($x['price'] ?? 0) * max(1, (int) ($x['quantity'] ?? 1)))), $extrasItems));
        $discountAmount = $hasDiscountInput ? max(0, in_int('discount')) : (int) $b['discount_amount'];
        $depositAmount = $hasDepositInput ? max(0, in_int('depositAmount')) : (int) $b['deposit_amount'];

        $totalPrice = (int) $b['total_price'];
        $baseTotal = (int) $b['base_total'];

        if ($scheduleChanged && !in_array($b['status'], ['cancelled', 'completed'], true)) {
            $clash = slots_conflict($court['id'], $date, $startSlot, $duration, $b['id'], $fieldType, $spaceType, $subCourt);
            if ($clash) fail("Khung giờ {$subCourt} " . implode(', ', $clash) . ' đã bị trùng lịch hoặc đang khóa.');
            $slots = [];
            $sm = slot_to_minutes($startSlot);
            for ($m = $sm; $m < $sm + $duration; $m += 60) {
                $slots[] = sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60);
            }
            $courtFee = court_price_calc($court, $startSlot, $duration, $fieldType, $spaceType);
            $baseTotal = $courtFee + $extrasSum;
            $totalPrice = max(0, $baseTotal - $discountAmount);
        } elseif ($hasExtrasInput || $hasDiscountInput) {
            $oldExtras = jd($b['extras']) ?: [];
            $oldExtrasSum = array_sum(array_map(fn($x) => (int) ($x['total'] ?? ((int) ($x['price'] ?? 0) * max(1, (int) ($x['quantity'] ?? 1)))), $oldExtras));
            $courtFeeOnly = max(0, (int) $b['base_total'] - $oldExtrasSum);
            $baseTotal = $courtFeeOnly + $extrasSum;
            $totalPrice = max(0, $baseTotal - $discountAmount);
        }

        $nextStatus = $b['status'];
        $approvedAt = $b['approved_at'];
        $holdExpiresAt = $b['hold_expires_at'];
        $rejectReason = $b['reject_reason'];
        $cancelReason = $b['cancel_reason'];
        $reqStatus = in_str('status');
        if ($reqStatus && in_array($reqStatus, ['pending', 'confirmed', 'completed', 'cancelled'], true) && $reqStatus !== $b['status']) {
            $nextStatus = $reqStatus;
            if (in_array($nextStatus, ['confirmed', 'completed'], true)) {
                $approvedAt = $approvedAt ?: date('Y-m-d H:i:s');
                $holdExpiresAt = null;
                $rejectReason = null;
                $cancelReason = null;
            } elseif ($nextStatus === 'cancelled') {
                $holdExpiresAt = null;
            } elseif ($nextStatus === 'pending') {
                $rejectReason = null;
                $cancelReason = null;
            }
        }

        $paymentStatus = $b['payment_status'];
        $paymentLabel = $b['payment_label'];
        $reqPay = in_str('paymentStatus');
        if ($reqPay && in_array($reqPay, ['unpaid', 'deposit_claimed', 'deposit_paid', 'paid', 'refund_pending', 'refunded'], true) && $reqPay !== $b['payment_status']) {
            $paymentStatus = $reqPay;
            if ($b['source'] === 'owner') {
                $paymentLabel = $reqPay === 'paid'
                    ? 'Đã thu đủ tại quầy'
                    : ($reqPay === 'deposit_paid' ? 'Đã cọc tại quầy' : ($reqPay === 'refund_pending' ? 'Chờ hoàn tiền cọc' : ($reqPay === 'refunded' ? 'Đã hoàn cọc' : ($reqPay === 'deposit_claimed' ? 'Đã báo chuyển cọc' : 'Thanh toán tại sân'))));
            }
        }

        $spaceLabel = ($court['sport'] === 'badminton') ? 'Trong nhà' : ($spaceType === 'indoor' ? 'Có mái che' : 'Ngoài trời');
        $courtNameUpdated = $fieldType ? "{$court['name']} ({$subCourt} - {$fieldType} - {$spaceLabel})" : "{$court['name']} ({$subCourt})";

        $changes = [];
        if ($courtChanged) $changes[] = "Sân: {$court['name']}";
        if ($name !== $b['customer_name']) $changes[] = "Tên: {$b['customer_name']} → {$name}";
        if ($phone !== $b['customer_phone']) $changes[] = "SĐT: {$phone}";
        if ($email !== (string) $b['customer_email']) $changes[] = "Email: {$email}";
        if ($scheduleChanged) $changes[] = "Lịch: {$subCourt} · {$date} {$startSlot} ({$duration}p)";
        if ($hasExtrasInput) $changes[] = 'Cập nhật dịch vụ/đồ uống (' . count($extrasItems) . ' món)';
        if ($nextStatus !== $b['status']) $changes[] = "Trạng thái: {$b['status']} → {$nextStatus}";
        if ($paymentStatus !== $b['payment_status']) $changes[] = "TT: {$paymentStatus}";
        $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, 'Cập nhật đơn', implode(' · ', $changes) ?: 'Cập nhật ghi chú/thông tin');

        q('UPDATE bookings SET court_id = ?, court_name = ?, sub_court = ?, sport = ?, area = ?, customer_name = ?, customer_phone = ?, customer_email = ?, booking_date = ?, start_slot = ?, duration_minutes = ?, slots = ?, extras = ?, discount_amount = ?, deposit_amount = ?, base_total = ?, total_price = ?, status = ?, approved_at = ?, hold_expires_at = ?, reject_reason = ?, cancel_reason = ?, payment_status = ?, payment_label = ?, note = ?, action_log = ? WHERE id = ?',
            [$court['id'], $courtNameUpdated, $subCourt, $court['sport'], $court['area'], $name, $phone, $email ?: null, $date, $startSlot, $duration, j($slots), j($extrasItems), $discountAmount, $depositAmount, $baseTotal, $totalPrice, $nextStatus, $approvedAt, $holdExpiresAt, $rejectReason, $cancelReason, $paymentStatus, $paymentLabel, $note ?: null, $newLog, $b['id']]);

        if ($scheduleChanged) {
            $custUid = resolve_booking_customer_id($b);
            if ($custUid > 0) {
                push_notification(
                    $custUid,
                    'Lịch chơi đơn #' . $b['code'] . ' vừa được cập nhật',
                    "{$court['name']}: " . date('d/m/Y', strtotime($date)) . " lúc {$startSlot} ({$duration} phút).",
                    'booking',
                    '/don-dat-san/' . $b['code'],
                    null,
                    'customer',
                    ['bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            }
        }

        owner_log_activity(
            'bookings',
            'Cập nhật thông tin đơn',
            '#' . $b['code'] . ' · ' . $name,
            implode(' · ', $changes) ?: 'Cập nhật ghi chú/thông tin',
            'info',
            $b['id']
        );
        if ($b['booking_date'] !== $date) {
            ws_emit_slots($b['booking_date'], $b['court_id'], 'booking_updated');
        }
        ws_emit_booking($court['id'], $date, $b['code'], $nextStatus, $paymentStatus, 'booking_updated');
        return map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
    },

    // Kho voucher khả dụng khi tạo đơn tại quầy (toàn bộ mã đang chạy + ví voucher cá nhân của khách nếu có SĐT/email)
    'counter_promos' => function () {
        staff_need('bookings');
        $rows = q_all(
            "SELECT * FROM promotions WHERE status = 'active' AND end_date >= CURDATE() ORDER BY owner_id DESC, discount_value DESC, updated_at DESC"
        );
        $promos = array_map(function ($r) {
            $p = map_promotion($r);
            $claimed = promo_claimed_count($p['code']);
            $p['claimedCount'] = $claimed;
            $p['remainingCount'] = $p['usageLimit'] ? max(0, $p['usageLimit'] - $claimed) : null;
            return $p;
        }, $rows);

        $phone = preg_replace('/[^\d+]/', '', in_str('customerPhone'));
        $email = trim(in_str('customerEmail'));
        $custUser = null;
        if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $custUser = q_one('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [$email]);
        }
        if (!$custUser && strlen($phone) >= 9) {
            $custUser = q_one("SELECT id FROM users WHERE REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '.', '') = ? LIMIT 1", [$phone]);
        }
        if ($custUser) {
            $uvs = q_all("SELECT * FROM user_vouchers WHERE user_id = ? AND status = 'available' AND (expires_at IS NULL OR expires_at >= NOW())", [$custUser['id']]);
            $existingCodes = array_map(fn($p) => strtoupper($p['code']), $promos);
            foreach ($uvs as $uv) {
                $c = strtoupper($uv['code']);
                if (!in_array($c, $existingCodes, true)) {
                    $promos[] = [
                        'id' => $uv['id'],
                        'ownerId' => null,
                        'ownerName' => 'Ví khách hàng',
                        'code' => $c,
                        'title' => $uv['title'],
                        'description' => $uv['description'],
                        'discountType' => $uv['discount_type'],
                        'discountValue' => (int) $uv['discount_value'],
                        'maxDiscount' => null,
                        'minOrder' => (int) $uv['min_order'],
                        'startDate' => substr($uv['created_at'], 0, 10),
                        'endDate' => $uv['expires_at'] ? substr($uv['expires_at'], 0, 10) : '2099-12-31',
                        'expiresAt' => $uv['expires_at'] ? iso($uv['expires_at']) : null,
                        'weekdays' => [],
                        'startTime' => '',
                        'endTime' => '',
                        'usageLimit' => 1,
                        'remainingCount' => 1,
                        'status' => 'active',
                        'isUserVoucher' => true,
                    ];
                    $existingCodes[] = $c;
                }
            }
        }
        return $promos;
    },

    // Tạo đơn tại quầy (khách gọi điện / đến trực tiếp — hỗ trợ 60/90/120p, thuộc tính sân, dịch vụ thêm, mã giảm giá, email vé)
    'counter_create' => function () {
        staff_need('bookings');
        $court = map_court(my_court(in_str('courtId')));
        $date = in_str('date');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Ngày chơi không hợp lệ.');

        $slots = clean_list(input()['slots'] ?? []);
        sort($slots);
        $duration = in_int('durationMinutes');
        $startSlot = in_str('startSlot') ?: ($slots[0] ?? '');
        if (!$startSlot || !preg_match('/^\d{2}:\d{2}$/', $startSlot)) fail('Vui lòng chọn khung giờ bắt đầu.');
        if (!in_array($duration, [60, 90, 120], true)) {
            $duration = max(60, count($slots) * 60);
        }
        $slots = [];
        $sm = slot_to_minutes($startSlot);
        for ($m = $sm; $m < $sm + $duration; $m += 60) {
            $slots[] = sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60);
        }

        $name = in_str('customerName');
        $phone = preg_replace('/[^\d+]/', '', in_str('customerPhone'));
        $email = trim(in_str('customerEmail'));
        if (mb_strlen($name) < 2) fail('Vui lòng nhập tên khách.');
        if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email khách hàng không hợp lệ.');

        $fieldTypes = !empty($court['fieldTypes']) ? $court['fieldTypes'] : ($court['sport'] === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
        $fieldType = in_str('fieldType') ?: ($fieldTypes[0] ?? '');
        $spaceType = $court['sport'] === 'badminton' ? 'indoor' : (in_str('spaceType') === 'indoor' ? 'indoor' : 'outdoor');
        $bookingType = in_str('bookingType') === 'recurring' ? 'recurring' : 'single';
        $subList = !empty($court['subCourts']) && is_array($court['subCourts']) ? $court['subCourts'] : ['Sân 1', 'Sân 2', 'Sân 3'];
        $reqSub = in_str('subCourt');
        $subCourt = ($reqSub !== '' && in_array($reqSub, $subList, true)) ? $reqSub : $subList[0];

        $clash = slots_conflict($court['id'], $date, $startSlot, $duration, '', $fieldType, $spaceType, $subCourt);
        if ($clash) fail("Khung giờ {$subCourt} " . implode(', ', $clash) . ' đã có người đặt hoặc đang khóa.');

        $parsedExtras = resolve_booking_extras(in_arr('extras'));
        $extrasTotal = $parsedExtras['total'];
        $courtFee = court_price_calc($court, $startSlot, $duration, $fieldType, $spaceType, $bookingType, 1);
        $baseTotal = $courtFee + $extrasTotal;

        $discount = 0;
        $promoCode = null;
        $rawPromoCodes = in_arr('promoCodes');
        if (empty($rawPromoCodes)) {
            $rawPromoCodes = parse_promo_codes(in_str('promoCode'));
        } else {
            $rawPromoCodes = parse_promo_codes($rawPromoCodes);
        }
        if (!empty($rawPromoCodes)) {
            $remainingDiscBase = max(0, $baseTotal);
            $appliedCodes = [];
            $custUser = null;
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $custUser = q_one('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [$email]);
            }
            $phoneDigits = preg_replace('/[^\d+]/', '', $phone);
            if (!$custUser && strlen($phoneDigits) >= 9) {
                $custUser = q_one("SELECT id FROM users WHERE REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '.', '') = ? LIMIT 1", [$phoneDigits]);
            }
            foreach ($rawPromoCodes as $pCode) {
                $pRow = q_one("SELECT * FROM promotions WHERE UPPER(code) = ? AND status = 'active'", [$pCode]);
                $promo = $pRow ? map_promotion($pRow) : null;
                if (!$promo && $custUser) {
                    $uv = q_one("SELECT * FROM user_vouchers WHERE user_id = ? AND UPPER(code) = ? AND status = 'available' AND (expires_at IS NULL OR expires_at >= NOW())", [$custUser['id'], $pCode]);
                    if ($uv) {
                        $promo = [
                            'id' => $uv['id'],
                            'ownerId' => null,
                            'ownerName' => 'Ví khách hàng',
                            'code' => strtoupper($uv['code']),
                            'title' => $uv['title'],
                            'description' => $uv['description'],
                            'discountType' => $uv['discount_type'],
                            'discountValue' => (int) $uv['discount_value'],
                            'maxDiscount' => null,
                            'minOrder' => (int) $uv['min_order'],
                            'startDate' => substr($uv['created_at'], 0, 10),
                            'endDate' => $uv['expires_at'] ? substr($uv['expires_at'], 0, 10) : '2099-12-31',
                            'weekdays' => [],
                            'startTime' => '',
                            'endTime' => '',
                            'usageLimit' => 1,
                            'status' => 'active',
                            'isUserVoucher' => true,
                        ];
                    }
                }
                if (!$promo) fail("Mã giảm giá {$pCode} không tồn tại hoặc đã ngừng áp dụng.");
                if ($promo['ownerId'] && $court['ownerId'] && (int) $promo['ownerId'] !== (int) $court['ownerId']) {
                    fail("Mã {$pCode} chỉ áp dụng cho sân của " . ($promo['ownerName'] ?: 'cơ sở khác') . '.');
                }
                $pErr = promo_check($promo, $date, $startSlot, $baseTotal);
                if ($pErr) fail("Mã {$pCode}: {$pErr}");
                if ($remainingDiscBase <= 0) {
                    fail('Đơn hàng đã đạt mức giảm tối đa, không thể áp thêm mã.');
                }
                $actual = min(promo_discount($promo, $baseTotal), $remainingDiscBase);
                if ($actual > 0) {
                    $discount += $actual;
                    $remainingDiscBase -= $actual;
                    $appliedCodes[] = $promo['code'];
                }
            }
            $promoCode = !empty($appliedCodes) ? implode(', ', $appliedCodes) : null;
        }
        $total = max(0, $baseTotal - $discount);

        $paid = in_str('payment');
        $method = in_array(in_str('method'), ['cash', 'vietqr', 'transfer'], true) ? in_str('method') : 'cash';
        $deposit = $paid === 'deposit' ? min($total, max(0, in_int('deposit'))) : ($paid === 'paid' ? $total : 0);
        $status = $paid === 'paid' ? 'paid' : ($deposit > 0 ? 'deposit_paid' : 'unpaid');
        $label = $paid === 'paid' ? 'Đã thu đủ · ' . payment_method_label($method) : ($deposit > 0 ? 'Đã cọc ' . number_format($deposit, 0, ',', '.') . 'đ · ' . payment_method_label($method) : 'Thanh toán tại sân');

        $code = 'BMT' . date('Ymd') . '-' . random_int(1000, 9999);
        while (q_val('SELECT id FROM bookings WHERE code = ?', [$code])) $code = 'BMT' . date('Ymd') . '-' . random_int(1000, 9999);
        $id = uid('ob-');

        $spaceLabel = $court['sport'] === 'badminton' ? 'Trong nhà' : ($spaceType === 'indoor' ? 'Có mái che' : 'Ngoài trời');
        $bookingLabel = $bookingType === 'recurring' ? 'Lịch cố định (-10%)' : 'Theo buổi';
        $courtNameWithAttrs = $fieldType ? "{$court['name']} ({$subCourt} - {$fieldType} - {$spaceLabel} - {$bookingLabel})" : "{$court['name']} ({$subCourt})";

        $actorName = owner_actor_label();
        $note = mb_substr(in_str('note'), 0, 500);
        $tag = "[Tạo tại quầy bởi {$actorName} vào " . date('H:i d/m/Y') . "]";
        $fullNote = $note ? ($note . "\n" . $tag) : $tag;
        $promoLogPart = $promoCode ? " · Mã {$promoCode} (-" . number_format($discount, 0, ',', '.') . 'đ)' : '';
        $initLog = append_booking_log('[]', $actorName, 'Tạo đơn tại quầy', "{$duration} phút · {$subCourt} · {$fieldType} · {$spaceLabel} · {$label}{$promoLogPart}");

        q('INSERT INTO bookings (id, code, source, court_id, court_name, sub_court, sport, area, image, customer_name, customer_phone, customer_email, booking_date, start_slot, duration_minutes, slots,
             unit_price, base_total, discount_amount, promo_code, total_price, deposit_amount, extras, payment_method, payment_status, payment_label, status, approved_at, note, action_log)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),?,?)', [
            $id, $code, 'owner', $court['id'], $courtNameWithAttrs, $subCourt, $court['sport'], $court['area'], $court['image'], $name, $phone, $email ?: null, $date, $startSlot, $duration, j($slots),
            $court['pricePerHour'], $baseTotal, $discount, $promoCode, $total, $deposit, j($parsedExtras['items']), $method, $status, $label, 'confirmed', $fullNote, $initLog,
        ]);

        // Trừ tồn kho dịch vụ thêm đã chọn
        foreach ($parsedExtras['items'] as $it) {
            $qty = (int) ($it['quantity'] ?? 1);
            if (!empty($it['variantId'])) {
                q('UPDATE service_variants SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['variantId']]);
                q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
            } elseif (!empty($it['id'])) {
                q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
            }
        }

        $created = q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$id]);
        if ($created) {
            $custUid = resolve_booking_customer_id($created);
            if ($custUid > 0) {
                push_notification(
                    $custUid,
                    'Chủ sân đã tạo vé tại quầy #' . $code,
                    "{$court['name']} · " . date('d/m/Y', strtotime($date)) . " ({$startSlot}) · Tổng " . money($total) . '.',
                    'booking',
                    '/don-dat-san/' . $code . '?ve=1',
                    'cust_counter:' . $code,
                    'customer',
                    ['bookingId' => $id, 'bookingCode' => $code]
                );
            }
        }
        owner_log_activity(
            'bookings',
            'Tạo đơn tại quầy',
            '#' . $code . ' · ' . $name,
            "{$court['name']} · {$date} ({$startSlot}) · Tổng " . money($total),
            'success',
            $id
        );
        ws_emit_booking($court['id'], $date, $code, 'confirmed', $status, 'booking_created');
        if ($created && $email) @send_booking_ticket_email($created);
        return map_booking($created);
    },

    'checkin' => function () {
        staff_need('bookings');
        $rawPart = explode('|', in_str('code'))[0];
        $code = preg_replace('/\s+/', '', strtoupper(trim($rawPart)));
        $id = in_str('id');
        $matchesCode = static function (string $bookingCode, string $inputCode): bool {
            $target = strtoupper(trim($bookingCode));
            $cand = strtoupper(trim($inputCode));
            if ($target === '' || $cand === '') return false;
            if ($target === $cand) return true;
            if (strlen($cand) === 4) {
                $tail = str_contains($target, '-')
                    ? substr($target, strrpos($target, '-') + 1)
                    : substr($target, -4);
                return strlen($tail) >= 4 && substr($tail, -4) === $cand;
            }
            return false;
        };

        if ($id !== '') {
            $b = my_booking($id);
            if (!in_array($b['status'], ['confirmed', 'completed'], true)) fail('Đơn chưa được xác nhận nên chưa thể nhận sân.');
            if ($b['checked_in_at']) fail('Vé này đã được check-in lúc ' . date('H:i d/m/Y', strtotime($b['checked_in_at'])) . '.');
            if ($code === '') fail('Vui lòng nhập mã check-in (đủ mã vé hoặc 4 số cuối) hoặc quét QR để xác thực.');
            if (!$matchesCode((string) $b['code'], $code)) {
                fail("Mã check-in \"{$code}\" không khớp với đơn {$b['code']}. Vui lòng kiểm tra lại.");
            }
        } else {
            if ($code === '') fail('Vui lòng nhập mã vé hoặc 4 số cuối.');
            $ids = my_court_ids();
            if (!$ids) fail('Cơ sở chưa có sân để check-in.');
            $in = in_list($ids);
            $row = q_one("SELECT id FROM bookings WHERE UPPER(code) = ? AND court_id IN ({$in}) LIMIT 1", array_merge([$code], $ids));
            if ($row) {
                $id = $row['id'];
            } elseif (strlen($code) === 4) {
                $suffixRows = q_all(
                    "SELECT id, code, status, checked_in_at, booking_date FROM bookings WHERE court_id IN ({$in}) AND (UPPER(code) LIKE ? OR RIGHT(UPPER(code), 4) = ?) ORDER BY booking_date DESC, created_at DESC",
                    array_merge($ids, ['%-' . $code, $code])
                );
                $matched = array_values(array_filter($suffixRows, fn($r) => $matchesCode((string) $r['code'], $code)));
                $openMatched = array_values(array_filter($matched, fn($r) => in_array($r['status'], ['confirmed', 'completed'], true) && empty($r['checked_in_at'])));
                if (count($openMatched) > 1) {
                    fail("Có " . count($openMatched) . " đơn chưa nhận sân trùng 4 số cuối ({$code}). Vui lòng nhập đầy đủ mã vé hoặc chọn đúng đơn trong danh sách.");
                }
                if (count($openMatched) === 1) {
                    $id = $openMatched[0]['id'];
                } elseif (count($matched) >= 1) {
                    $id = $matched[0]['id'];
                }
            }
            if (!$id) fail("Không tìm thấy vé khớp mã \"{$code}\" tại cơ sở của bạn.");
            $b = my_booking($id);
            if (!in_array($b['status'], ['confirmed', 'completed'], true)) fail('Đơn chưa được xác nhận nên chưa thể nhận sân.');
            if ($b['checked_in_at']) fail('Vé này đã được check-in lúc ' . date('H:i d/m/Y', strtotime($b['checked_in_at'])) . '.');
        }

        $ckState = booking_checkin_state($b);
        if ($ckState['state'] === 'too_early') {
            $win = $ckState['window'];
            fail("Chưa đến giờ check-in. Đơn {$b['code']} chỉ cho phép check-in từ {$win['openClock']} đến {$win['closeClock']} ngày {$win['dateLabel']} (trước giờ chơi 30 phút, muộn tối đa 30 phút).");
        }
        if ($ckState['state'] === 'expired') {
            $win = $ckState['window'];
            $fullRow = q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]) ?: $b;
            cancel_single_missed_checkin($fullRow, $win);
            fail("Đã quá thời hạn check-in 30 phút (hạn cuối {$win['closeClock']} ngày {$win['dateLabel']}). Đơn {$b['code']} đã được tự động chuyển sang Đã hủy và mở lại khung giờ trống.");
        }

        $actorName = owner_actor_label();
        $checkinNote = $b['note'] ?: '';
        if (is_staff()) {
            $checkinNote = trim($checkinNote . "\n[Check-in bởi {$actorName} lúc " . date('H:i d/m') . ']');
        }
        $timingText = '';
        if ($ckState['state'] === 'open' && !empty($ckState['window'])) {
            $diffMins = (int) round((time() - $ckState['window']['startTs']) / 60);
            if ($diffMins < 0) $timingText = ' · sớm ' . abs($diffMins) . ' phút';
            elseif ($diffMins > 0) $timingText = ' · muộn ' . $diffMins . ' phút';
            else $timingText = ' · đúng giờ';
        }
        $verifyDetail = (strlen($code) === 4
            ? "Xác thực 4 số cuối ({$code}) tại quầy"
            : "Xác thực mã vé / QR ({$code}) tại quầy") . $timingText;
        $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, 'Check-in nhận sân', $verifyDetail);
        q('UPDATE bookings SET checked_in_at = NOW(), note = ?, action_log = ? WHERE id = ?', [$checkinNote, $newLog, $b['id']]);
        $updatedRow = q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]);
        if ($updatedRow && function_exists('push_notification')) {
            $cid = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($updatedRow) : (int) ($updatedRow['customer_id'] ?? 0);
            if ($cid > 0) {
                push_notification(
                    $cid,
                    'Check-in thành công đơn #' . $updatedRow['code'],
                    'Bạn đã nhận sân ' . ($updatedRow['court_name'] ?: 'thể thao') . ' lúc ' . date('H:i d/m/Y') . '. Chúc bạn có trận đấu vui vẻ!',
                    'booking',
                    '/don-dat-san/' . $updatedRow['code'],
                    'checked_in:' . $updatedRow['code'],
                    'customer',
                    ['kind' => 'checked_in', 'bookingId' => $updatedRow['id'], 'bookingCode' => $updatedRow['code']]
                );
            }
        }
        owner_log_activity(
            'bookings',
            'Check-in nhận sân',
            '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'),
            trim(($b['court_name'] ? $b['court_name'] . ' — ' : '') . $verifyDetail),
            'success',
            $b['id']
        );
        if (!empty(input()['collectPayment']) && $b['payment_status'] !== 'paid') {
            $payMethod = in_array(in_str('method'), ['cash', 'vietqr', 'transfer'], true) ? in_str('method') : 'cash';
            return owner_apply_booking_payment($updatedRow ?: $b, 'paid', $payMethod, 'Thu đủ tiền khi check-in');
        }
        return map_booking($updatedRow);
    },

    // ---------------- Sân ----------------
    'court_save' => function () {
        global $OWNER;
        staff_need('courts');
        $d = input();
        $id = in_str('id');
        $name = in_str('name');
        if (mb_strlen($name) < 3) fail('Tên sân cần ít nhất 3 ký tự.');
        $sport = in_str('sport') === 'badminton' ? 'badminton' : 'football';
        $price = in_int('pricePerHour');
        $peak = in_int('peakPrice') ?: $price;
        if ($price <= 0) fail('Vui lòng nhập giá thuê mỗi giờ.');
        $open = in_str('openTime') ?: '05:00';
        $close = in_str('closeTime') ?: '23:00';
        if ($close <= $open) fail('Giờ đóng cửa phải sau giờ mở cửa.');
        $images = save_court_images([], $d['images'] ?? []);
        $bands = [];
        $rawBands = $d['priceBands'] ?? [];
        if (!empty($rawBands) && is_array($rawBands)) {
            foreach ($rawBands as $idx => $b) {
                $bStart = trim((string) ($b['start'] ?? ''));
                $bEnd = trim((string) ($b['end'] ?? ''));
                $bPrice = max(0, (int) ($b['price'] ?? 0));
                $bLabel = trim((string) ($b['label'] ?? ''));
                $bShort = trim((string) ($b['shortLabel'] ?? $bLabel));
                $bPeak = !empty($b['peak']);
                if ($bStart && $bEnd && $bStart < $bEnd && $bPrice > 0) {
                    $bands[] = [
                        'id' => $b['id'] ?? ('band_' . ($idx + 1)),
                        'label' => $bLabel ?: ($bStart . ' - ' . $bEnd),
                        'shortLabel' => $bShort ?: ($bStart . ' - ' . $bEnd),
                        'start' => $bStart,
                        'end' => $bEnd,
                        'price' => $bPrice,
                        'peak' => $bPeak,
                    ];
                }
            }
            if ($bands) {
                usort($bands, fn($x, $y) => strcmp($x['start'], $y['start']));
                $prices = array_column($bands, 'price');
                $price = min($prices);
                $peak = max($prices);
            }
        }
        if (empty($bands)) {
            $peakStart = in_str('peakStart') ?: '17:00';
            if ($peak > $price && $peakStart > $open && $peakStart < $close) {
                $bands = [
                    ['id' => 'morning', 'label' => 'Buổi sáng và chiều', 'shortLabel' => 'Sáng – chiều', 'start' => $open, 'end' => $peakStart, 'price' => $price],
                    ['id' => 'evening', 'label' => 'Buổi tối', 'shortLabel' => 'Tối', 'start' => $peakStart, 'end' => $close, 'price' => $peak, 'peak' => true],
                ];
            } else {
                $bands = [['id' => 'all', 'label' => 'Cả ngày', 'shortLabel' => 'Cả ngày', 'start' => $open, 'end' => $close, 'price' => $price]];
            }
        }
        $area = in_str('area');
        $rawSubDetails = is_array($d['subCourtDetails'] ?? null) ? $d['subCourtDetails'] : [];
        $subNames = [];
        $subDetails = [];
        $seenSub = [];
        foreach ($rawSubDetails as $item) {
            if (!is_array($item)) continue;
            $sName = trim((string) ($item['name'] ?? ''));
            if ($sName === '') continue;
            $sName = mb_substr($sName, 0, 80);
            $key = mb_strtolower($sName);
            if (isset($seenSub[$key])) continue;
            $seenSub[$key] = true;
            $subNames[] = $sName;
            $subDetails[] = [
                'name' => $sName,
                'area' => mb_substr(trim((string) ($item['area'] ?? '')), 0, 120),
                'fieldType' => mb_substr(trim((string) ($item['fieldType'] ?? '')), 0, 120),
            ];
        }
        if (!$subNames) {
            foreach (clean_list($d['subCourts'] ?? []) as $sName) {
                $sName = mb_substr($sName, 0, 80);
                $key = mb_strtolower($sName);
                if (isset($seenSub[$key])) continue;
                $seenSub[$key] = true;
                $subNames[] = $sName;
                $subDetails[] = ['name' => $sName, 'area' => $area, 'fieldType' => ''];
            }
        }
        if (!$subNames) {
            $subNames = ['Sân 1'];
            $subDetails = [['name' => 'Sân 1', 'area' => $area, 'fieldType' => '']];
        }

        $fields = [
            'name' => $name, 'sport' => $sport, 'sport_label' => sport_label($sport), 'area' => $area, 'address' => in_str('address'),
            'price_per_hour' => $price, 'peak_price' => $peak, 'price_bands' => j($bands),
            'price_note' => in_str('priceNote'), 'description' => in_str('description'),
            'highlights' => j(clean_list($d['highlights'] ?? [])), 'facilities' => j(clean_list($d['facilities'] ?? [])),
            'images' => j($images), 'open_time' => $open, 'close_time' => $close,
            'weekly_hours' => !empty($d['weeklyHours']) && is_array($d['weeklyHours']) ? j($d['weeklyHours']) : null,
            'field_types' => j(clean_list($d['fieldTypes'] ?? [])), 'sub_courts' => j($subNames), 'sub_court_details' => j($subDetails), 'status' => in_array(in_str('status'), ['active', 'maintenance', 'paused'], true) ? in_str('status') : 'active',
            'note' => in_str('note'), 'map_query' => in_str('address'),
        ];
        if ($id) {
            my_court($id);
            $sets = implode(', ', array_map(fn($k) => "`$k` = ?", array_keys($fields)));
            q("UPDATE courts SET $sets WHERE id = ?", array_merge(array_values($fields), [$id]));
        } else {
            $id = 'oc-' . bin2hex(random_bytes(4));
            $slug = slugify($name) ?: $id;
            while (q_val('SELECT id FROM courts WHERE slug = ?', [$slug])) $slug .= '-' . random_int(2, 99);
            $fields += ['id' => $id, 'slug' => $slug, 'owner_id' => $OWNER['id'], 'rating' => 5, 'review_count' => 0];
            $cols = implode(', ', array_map(fn($k) => "`$k`", array_keys($fields)));
            q("INSERT INTO courts ($cols) VALUES (" . in_list($fields) . ')', array_values($fields));
            notify_admins(
                'Sân mới vừa được thêm: ' . $name,
                owner_actor_label() . " vừa đăng ký sân mới tại {$area}.",
                'system',
                '/quan-tri?tab=courts',
                'adm_court_new:' . $id,
                ['kind' => 'court_new', 'courtId' => $id],
                'courts'
            );
        }
        owner_log_activity(
            'courts',
            in_str('id') ? 'Cập nhật thông tin sân' : 'Thêm sân mới',
            $name,
            trim("{$area} · " . money($price) . '/h'),
            in_str('id') ? 'info' : 'success',
            $id
        );
        return map_court(q_one('SELECT * FROM courts WHERE id = ?', [$id]));
    },

    'court_upload_images' => function () {
        staff_need('courts');
        $files = $_FILES['images'] ?? ($_FILES['court_images'] ?? []);
        $saved = save_court_images($files, []);
        if (!$saved) {
            fail('Vui lòng chọn ít nhất 1 file ảnh hợp lệ (JPG, PNG, WEBP, GIF dưới 8MB).');
        }
        return [
            'paths' => $saved,
            'urls' => array_map('court_public_image_url', $saved),
        ];
    },

    'court_status' => function () {
        staff_need('courts');
        $c = my_court(in_str('id'));
        $status = in_str('status');
        if (!in_array($status, ['active', 'maintenance', 'paused'], true)) fail('Trạng thái không hợp lệ.');
        q('UPDATE courts SET status = ? WHERE id = ?', [$status, $c['id']]);
        $stMap = ['active' => 'Hoạt động', 'maintenance' => 'Bảo trì', 'paused' => 'Tạm ngưng'];
        owner_log_activity('courts', 'Đổi trạng thái sân', $c['name'], 'Trạng thái mới: ' . ($stMap[$status] ?? $status), $status === 'active' ? 'success' : 'warning', $c['id']);
        return true;
    },

    'court_trash' => function () {
        staff_need('courts');
        $c = my_court(in_str('id'));
        q("UPDATE courts SET deleted_at = NOW(), status = 'paused' WHERE id = ?", [$c['id']]);
        q('DELETE FROM blocked_slots WHERE court_id = ?', [$c['id']]);
        owner_log_activity('courts', 'Đưa sân vào thùng rác', $c['name'], 'Ẩn sân và mở khóa toàn bộ slot bảo trì cũ', 'warning', $c['id']);
        return true;
    },

    'court_restore' => function () {
        staff_need('courts');
        $c = my_court(in_str('id'));
        q("UPDATE courts SET deleted_at = NULL, status = 'paused' WHERE id = ?", [$c['id']]);
        owner_log_activity('courts', 'Khôi phục sân từ thùng rác', $c['name'], 'Trạng thái sau khôi phục: Tạm ngưng', 'info', $c['id']);
        return true;
    },

    'court_purge' => function () {
        if (is_staff()) fail('Tài khoản nhân viên không có quyền xóa vĩnh viễn sân.');
        $c = my_court(in_str('id'));
        if (!$c['deleted_at']) fail('Chỉ xóa vĩnh viễn được sân đang ở thùng rác.');
        q('DELETE FROM courts WHERE id = ?', [$c['id']]);
        owner_log_activity('courts', 'Xóa vĩnh viễn sân', $c['name'], 'Đã xóa vĩnh viễn khỏi cơ sở', 'danger', $c['id']);
        return true;
    },

    // ---------------- Khóa khung giờ & Bảo trì ----------------
    'block_slots' => function () {
        global $OWNER;
        staff_need('courts');
        $ids = my_court_ids();
        $rawCourtId = in_str('courtId');
        $targetCourts = [];
        if ($rawCourtId === 'all') {
            $targetCourts = $ids ? q_all('SELECT * FROM courts WHERE owner_id = ? AND deleted_at IS NULL AND id IN (' . in_list($ids) . ')', array_merge([$OWNER['id']], $ids)) : [];
        } else {
            $targetCourts = [my_court($rawCourtId)];
        }
        if (!$targetCourts) fail('Không tìm thấy sân hợp lệ.');

        $date = in_str('date');
        $fromDate = in_str('fromDate') ?: $date;
        $toDate = in_str('toDate') ?: $date;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fromDate) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $toDate)) {
            fail('Ngày không hợp lệ.');
        }
        if ($fromDate > $toDate) {
            [$fromDate, $toDate] = [$toDate, $fromDate];
        }

        $rawSlots = clean_list(input()['slots'] ?? []);
        $isLock = (bool) (input()['blocked'] ?? false);
        $lockAllDay = empty($rawSlots) || in_array('all', $rawSlots, true);

        $cur = new DateTime($fromDate);
        $end = new DateTime($toDate);
        $daysCount = 0;

        while ($cur <= $end && $daysCount < 60) {
            $dStr = $cur->format('Y-m-d');
            foreach ($targetCourts as $c) {
                $cMapped = map_court($c);
                $slotsToApply = $rawSlots;
                if ($lockAllDay) {
                    $h = owner_hours_for_date($cMapped, $dStr);
                    $slotsToApply = [];
                    if (!$h['closed']) {
                        for ($t = owner_to_minutes($h['open']); $t + 60 <= owner_to_minutes($h['close']); $t += 60) {
                            $slotsToApply[] = owner_minutes_to_time($t);
                        }
                    }
                }
                foreach ($slotsToApply as $s) {
                    if ($isLock) {
                        q('INSERT IGNORE INTO blocked_slots (court_id, block_date, slot) VALUES (?,?,?)', [$c['id'], $dStr, $s]);
                    } else {
                        q('DELETE FROM blocked_slots WHERE court_id = ? AND block_date = ? AND slot = ?', [$c['id'], $dStr, $s]);
                    }
                }
            }
            $cur->modify('+1 day');
            $daysCount++;
        }

        $updatedMap = $ids ? blocked_slots_map($date ?: null, $ids) : [];
        $courtLabel = $rawCourtId === 'all' ? 'Tất cả sân' : ($targetCourts[0]['name'] ?? $rawCourtId);
        $rangeLabel = $fromDate === $toDate ? $fromDate : "{$fromDate} → {$toDate}";
        owner_log_activity(
            'courts',
            $isLock ? 'Khóa khung giờ sân' : 'Mở khóa khung giờ sân',
            $courtLabel,
            "{$rangeLabel} · " . implode(', ', $slotsToApply),
            $isLock ? 'warning' : 'info',
            $rawCourtId !== 'all' ? $rawCourtId : null
        );
        foreach (array_keys($updatedMap) as $pairKey) {
            [$emitCid, $emitDate] = explode(':', (string) $pairKey, 2) + ['', ''];
            if ($emitDate) ws_emit_slots($emitDate, $emitCid, 'blocked_updated');
        }
        if ($date && empty($updatedMap)) {
            ws_emit_slots($date, $rawCourtId !== 'all' ? $rawCourtId : '', 'blocked_updated');
        }
        return [
            'blocked' => (object) $updatedMap,
            'list' => owner_blocked_list($ids),
            'courtBlocked' => $rawCourtId !== 'all' ? ($updatedMap[$rawCourtId . ':' . ($date ?: $fromDate)] ?? []) : [],
        ];
    },

    'blocked_list' => function () {
        staff_need('courts');
        return owner_blocked_list(my_court_ids());
    },

    // ---------------- Đánh giá ----------------
    'reviews' => function () {
        $ids = my_court_ids();
        if (!$ids) return [];
        $rows = q_all(REVIEW_SELECT . " WHERE r.court_id IN (" . in_list($ids) . ") AND r.moderation_status <> 'hidden' ORDER BY r.created_at DESC", $ids);
        $reviewIds = array_column($rows, 'id');
        $reportsMap = [];
        if ($reviewIds) {
            $rps = q_all("SELECT target_id, status, reason, resolution_note FROM reports WHERE target_type = 'review' AND target_id IN (" . in_list($reviewIds) . ")", $reviewIds);
            foreach ($rps as $rp) {
                $reportsMap[$rp['target_id']] = $rp;
            }
        }
        return array_map(function ($r) use ($reportsMap) {
            $item = map_review($r);
            $item['report'] = $reportsMap[$r['id']] ?? null;
            return $item;
        }, $rows);
    },

    'review_reply' => function () {
        staff_need('customers');
        $ids = my_court_ids();
        $r = $ids ? q_one('SELECT r.id, r.booking_id, c.name AS court_name, c.slug AS court_slug FROM reviews r JOIN courts c ON c.id = r.court_id WHERE r.id = ? AND r.court_id IN (' . in_list($ids) . ')', array_merge([in_str('id')], $ids)) : null;
        if (!$r) fail('Không tìm thấy đánh giá này. Bạn tải lại trang rồi thử lại nhé.');
        $text = mb_substr(in_str('reply'), 0, 500);
        if ($text !== '' && mb_strlen($text) < 5) fail('Phản hồi cần ít nhất 5 ký tự để khách hiểu rõ nội dung.');
        q('UPDATE reviews SET owner_reply = ?, owner_replied_at = ? WHERE id = ?', [$text ?: null, $text ? now_sql() : null, $r['id']]);
        if ($text !== '' && !empty($r['booking_id'])) {
            $bRow = q_one('SELECT customer_id, customer_phone FROM bookings WHERE id = ?', [$r['booking_id']]);
            if ($bRow) {
                $custUid = resolve_booking_customer_id($bRow);
                if ($custUid > 0) {
                    push_notification(
                        $custUid,
                        'Chủ sân đã phản hồi đánh giá tại ' . $r['court_name'],
                        mb_substr($text, 0, 140),
                        'review',
                        '/san/' . $r['court_slug'] . '#reviews',
                        null,
                        'customer',
                        ['reviewId' => $r['id']]
                    );
                }
            }
        }
        owner_log_activity('customers', $text !== '' ? 'Phản hồi đánh giá khách hàng' : 'Xóa phản hồi đánh giá', $r['court_name'], mb_substr($text ?: 'Gỡ nội dung phản hồi', 0, 200), 'info', $r['id']);
        return map_review(q_one(REVIEW_SELECT . ' WHERE r.id = ?', [$r['id']]));
    },

    'review_report' => function () {
        global $OWNER;
        $ids = my_court_ids();
        $r = $ids ? q_one(REVIEW_SELECT . ' WHERE r.id = ? AND r.court_id IN (' . in_list($ids) . ')', array_merge([in_str('id')], $ids)) : null;
        if (!$r) fail('Không tìm thấy đánh giá này.');
        $reason = trim(in_str('reason'));
        $detail = trim(in_str('detail'));
        if (mb_strlen($reason) < 3) fail('Vui lòng chọn hoặc nhập lý do khiếu nại.');

        $existing = q_one("SELECT id, status FROM reports WHERE target_type = 'review' AND target_id = ? AND status IN ('open', 'reviewing')", [$r['id']]);
        if ($existing) fail('Bạn đã gửi khiếu nại cho đánh giá này rồi. Quản trị viên đang xem xét.');

        $rpId = uid('rp-');
        $ownerName = 'Chủ sân ' . ($r['court_name'] ?: ($OWNER['business_name'] ?: $OWNER['full_name']));
        $contact = $OWNER['phone'] ?: $OWNER['email'];
        q("INSERT INTO reports (id, target_type, target_id, target_label, reporter_name, reporter_contact, reason, detail, severity, status) 
           VALUES (?, 'review', ?, ?, ?, ?, ?, ?, 'high', 'open')",
           [$rpId, $r['id'], "Đánh giá của {$r['customer_name']} – {$r['court_name']}", $ownerName, $contact, $reason, $detail]);

        audit('owners', 'Khiếu nại đánh giá', $r['court_name'], "Chủ sân khiếu nại đánh giá ID {$r['id']}: $reason", 'warning');
        owner_log_activity('customers', 'Gửi khiếu nại đánh giá', $r['court_name'], $reason, 'warning', $r['id']);
        return ['ok' => true, 'id' => $rpId, 'status' => 'open', 'reason' => $reason];
    },

    // ---------------- Hóa đơn & cọc ----------------
    'invoices' => function () {
        $ids = my_court_ids();
        return $ids ? invoices_where('b.court_id IN (' . in_list($ids) . ')', $ids) : [];
    },

    'booking_payment' => function () {
        if (!staff_can('bookings') && !staff_can('payments')) {
            fail('Tài khoản nhân viên chưa được cấp quyền cập nhật thanh toán.', 403);
        }
        auto_cancel_expired_holds();
        $b = my_booking(in_str('id'));
        $target = in_str('paymentStatus') ?: 'paid';
        $method = in_array(in_str('method'), ['cash', 'vietqr', 'transfer'], true) ? in_str('method') : 'cash';
        return owner_apply_booking_payment($b, $target, $method);
    },

    'mark_paid' => function () {
        staff_need('payments');
        $b = my_booking(in_str('id'));
        $method = in_array(in_str('method'), ['cash', 'vietqr', 'transfer'], true) ? in_str('method') : 'cash';
        return owner_apply_booking_payment($b, 'paid', $method);
    },

    'refunds' => function () {
        global $OWNER;
        return array_map(fn($r) => [
            'id' => $r['id'], 'bookingCode' => $r['booking_code'], 'customerName' => $r['customer_name'], 'courtName' => $r['court_name'],
            'amount' => (int) $r['amount'], 'method' => $r['method'], 'qrImage' => (string) ($r['qr_image'] ?? ''), 'note' => $r['note'], 'createdAt' => iso($r['created_at']),
        ], q_all('SELECT * FROM refunds WHERE owner_id = ? ORDER BY created_at DESC', [$OWNER['id']]));
    },

    'refund_add' => function () {
        global $OWNER;
        staff_need('payments');
        $b = my_booking(in_str('bookingId'));
        $amount = in_int('amount');
        if ($amount <= 0) fail('Số tiền hoàn phải lớn hơn 0.');
        $method = in_array(in_str('method'), ['cash', 'transfer', 'vietqr'], true) ? in_str('method') : 'transfer';
        $note = mb_substr(in_str('note'), 0, 250);
        $rfBin = preg_replace('/\D/', '', in_str('bankBin'));
        $rfBank = in_str('bankName');
        $rfAcc = preg_replace('/\s+/', '', in_str('bankAccount'));
        $rfHolder = mb_strtoupper(in_str('bankHolder'));
        $rfQrImage = save_refund_qr_image(in_str('qrImage'));
        $prevRi = jd($b['refund_info'] ?? '');
        if ($rfQrImage === '' && is_array($prevRi) && !empty($prevRi['qrImage'])) {
            $rfQrImage = save_refund_qr_image((string) $prevRi['qrImage']);
        }

        q("DELETE FROM refunds WHERE booking_code = ? AND owner_id = ? AND id LIKE 'ref-%'", [$b['code'], $OWNER['id']]);
        $existing = q_one('SELECT * FROM refunds WHERE booking_code = ? AND owner_id = ? ORDER BY created_at DESC LIMIT 1', [$b['code'], $OWNER['id']]);
        if ($existing) {
            if (($existing['status'] ?? 'completed') === 'completed' && $b['payment_status'] === 'refunded') {
                fail('Đơn này đã được xác nhận hoàn cọc trước đó.');
            }
            $mergedNote = $note ?: ($existing['note'] ?: 'Đã chuyển hoàn cọc cho khách');
            q("UPDATE refunds SET amount = ?, method = ?, status = 'completed', bank_bin = COALESCE(NULLIF(?, ''), bank_bin), bank_name = COALESCE(NULLIF(?, ''), bank_name), bank_account = COALESCE(NULLIF(?, ''), bank_account), bank_holder = COALESCE(NULLIF(?, ''), bank_holder), qr_image = COALESCE(NULLIF(?, ''), qr_image), note = ?, completed_at = NOW() WHERE id = ?",
                [$amount, $method, $rfBin, $rfBank, $rfAcc, $rfHolder, $rfQrImage, $mergedNote, $existing['id']]);
        } else {
            q("INSERT INTO refunds (id, owner_id, booking_code, customer_name, court_name, amount, method, status, bank_bin, bank_name, bank_account, bank_holder, qr_image, note, completed_at, created_at) VALUES (?,?,?,?,?,?,?,'completed',?,?,?,?,?,?,NOW(),NOW())",
                [uid('rf-'), $OWNER['id'], $b['code'], $rfHolder ?: $b['customer_name'], $b['court_name'], $amount, $method, $rfBin ?: null, $rfBank ?: null, $rfAcc ?: null, $rfHolder ?: null, $rfQrImage ?: null, $note]);
        }

        $mergedRi = is_array($prevRi) ? $prevRi : [];
        $mergedRi['bankBin'] = $rfBin ?: ($mergedRi['bankBin'] ?? '');
        $mergedRi['bankName'] = $rfBank ?: ($mergedRi['bankName'] ?? '');
        $mergedRi['bankAccount'] = $rfAcc ?: ($mergedRi['bankAccount'] ?? '');
        $mergedRi['bankHolder'] = $rfHolder ?: ($mergedRi['bankHolder'] ?? '');
        $mergedRi['qrImage'] = $rfQrImage ?: ($mergedRi['qrImage'] ?? '');
        $mergedRi['amount'] = $amount;
        $mergedRi['method'] = $method;
        $mergedRi['status'] = 'completed';
        $mergedRi['note'] = $note ?: ($mergedRi['note'] ?? '');

        $actorName = owner_actor_label();
        $methodLabel = ['cash' => 'Tiền mặt', 'transfer' => 'Chuyển khoản', 'vietqr' => 'VietQR'][$method] ?? $method;
        $logDetail = 'Đã hoàn cọc ' . number_format($amount, 0, ',', '.') . 'đ (' . $methodLabel . ')' . ($note ? " — {$note}" : '');
        $newLog = append_booking_log($b['action_log'] ?? '[]', $actorName, 'Hoàn cọc thủ công cho khách', $logDetail);
        q("UPDATE bookings SET payment_status = 'refunded', refund_info = ?, action_log = ? WHERE id = ?", [j($mergedRi), $newLog, $b['id']]);

        $targetUserId = resolve_booking_customer_id($b);
        if ($targetUserId > 0) {
            push_notification(
                $targetUserId,
                'Đã hoàn tiền cọc đơn #' . $b['code'],
                'Chủ sân đã hoàn số tiền cọc ' . number_format($amount, 0, ',', '.') . 'đ cho bạn.',
                'payment',
                '/don-dat-san/' . $b['code'],
                'refund_cust:' . $b['code'],
                'customer',
                ['bookingId' => $b['id'], 'bookingCode' => $b['code'], 'amount' => $amount]
            );
        }
        @send_booking_refund_email($b, $amount, $methodLabel, $note);
        owner_log_activity('payments', 'Xác nhận hoàn cọc cho khách', '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'), $logDetail, 'warning', $b['id']);

        return map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
    },

    'refund_remove' => function () {
        global $OWNER;
        staff_need('payments');
        $rf = q_one('SELECT id, booking_code, amount FROM refunds WHERE id = ? AND owner_id = ?', [in_str('id'), $OWNER['id']]);
        if ($rf) {
            q('DELETE FROM refunds WHERE id = ? AND owner_id = ?', [$rf['id'], $OWNER['id']]);
            q("UPDATE bookings SET payment_status = 'refund_pending' WHERE code = ? AND status = 'cancelled' AND payment_status = 'refunded'", [$rf['booking_code']]);
            owner_log_activity('payments', 'Hủy phiếu hoàn cọc', '#' . $rf['booking_code'], 'Đưa lại trạng thái chờ hoàn tiền (' . money((int) ($rf['amount'] ?? 0)) . ')', 'danger', $rf['id']);
        }
        return true;
    },

    // ---------------- Dịch vụ bán kèm & Đa thuộc tính ----------------
    'services' => function () {
        global $OWNER;
        ensure_sitemap_schema();
        return owner_services_list((int) $OWNER['id']);
    },

    'service_save' => function () {
        global $OWNER;
        staff_need('services');
        ensure_sitemap_schema();
        $in = input();
        $name = in_str('name');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập tên dịch vụ.');
        $cat = in_array(in_str('category'), ['drink', 'rental', 'food', 'other'], true) ? in_str('category') : 'drink';
        $sport = in_array(in_str('sport'), ['football', 'badminton', 'all'], true) ? in_str('sport') : 'all';
        $courtIds = array_values(array_intersect(array_map('strval', in_arr('courtIds')), my_court_ids()));
        $unit = in_str('unit') ?: 'cái';
        $price = max(0, in_int('price'));
        $stock = max(0, in_int('stock'));
        $active = ($in['active'] ?? true) ? 1 : 0;
        $showOnBooking = (!isset($in['showOnBooking']) || !empty($in['showOnBooking'])) ? 1 : 0;
        $hasVariants = !empty($in['hasVariants']) ? 1 : 0;
        $attributesSchema = in_arr('attributesSchema');
        $rawVariants = in_arr('variants');

        if ($hasVariants && $rawVariants) {
            $varPrices = array_column($rawVariants, 'price');
            $price = $varPrices ? min(array_map('intval', $varPrices)) : $price;
            $stock = array_sum(array_map(fn($v) => max(0, (int) ($v['stock'] ?? 0)), $rawVariants));
            if (empty($attributesSchema)) {
                $axisOrder = [];
                $axisOptions = [];
                foreach ($rawVariants as $rv) {
                    $attrs = is_array($rv['attributes'] ?? null) ? $rv['attributes'] : [];
                    foreach ($attrs as $ak => $av) {
                        $akStr = trim((string) $ak);
                        $avStr = trim((string) $av);
                        if ($akStr === '' || $avStr === '') continue;
                        if (!isset($axisOptions[$akStr])) {
                            $axisOrder[] = $akStr;
                            $axisOptions[$akStr] = [];
                        }
                        if (!in_array($avStr, $axisOptions[$akStr], true)) {
                            $axisOptions[$akStr][] = $avStr;
                        }
                    }
                }
                foreach ($axisOrder as $akStr) {
                    $attributesSchema[] = ['name' => $akStr, 'options' => $axisOptions[$akStr]];
                }
            }
        }

        $id = in_str('id');
        $svcOwnerId = (int) $OWNER['id'];
        $cloneFromShared = !empty($in['cloneFromShared']);
        $clonedFromId = '';
        if ($id) {
            $exists = q_one('SELECT id, owner_id, is_shared FROM owner_services WHERE id = ? AND (owner_id = ? OR is_shared = 1)', [$id, $OWNER['id']]);
            if (!$exists) fail('Không tìm thấy dịch vụ để cập nhật.');
            $ownedByOther = !empty($exists['is_shared']) && (int) $exists['owner_id'] !== (int) $OWNER['id'];
            if ($ownedByOther || $cloneFromShared) {
                // Nhân bản thành dịch vụ riêng của chủ sân hiện tại & ẩn mẫu chung khỏi danh sách của chủ sân này
                $clonedFromId = (string) $exists['id'];
                $id = uid('sv-');
                $isShared = 0;
                q('INSERT INTO owner_services (id, owner_id, name, category, sport, court_ids, unit, price, stock, has_variants, attributes_schema, active, show_on_booking, is_shared, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,999)',
                    [$id, $OWNER['id'], $name, $cat, $sport, j($courtIds), $unit, $price, $stock, $hasVariants, j($attributesSchema), $active, $showOnBooking, $isShared]);
                if (!empty($exists['is_shared'])) {
                    $curCfg = owner_service_settings((int) $OWNER['id']);
                    $hidden = $curCfg['hiddenSharedServices'] ?? [];
                    if (!in_array($clonedFromId, $hidden, true)) {
                        $hidden[] = $clonedFromId;
                        q('INSERT INTO owner_settings (owner_id, hidden_shared_services) VALUES (?, ?) ON DUPLICATE KEY UPDATE hidden_shared_services = VALUES(hidden_shared_services)',
                            [$OWNER['id'], j($hidden)]);
                    }
                }
            } else {
                $svcOwnerId = (int) $exists['owner_id'];
                $isShared = !empty($in['isShared']) ? 1 : 0;
                q('UPDATE owner_services SET name = ?, category = ?, sport = ?, court_ids = ?, unit = ?, price = ?, stock = ?, has_variants = ?, attributes_schema = ?, active = ?, show_on_booking = ?, is_shared = ? WHERE id = ?',
                    [$name, $cat, $sport, j($courtIds), $unit, $price, $stock, $hasVariants, j($attributesSchema), $active, $showOnBooking, $isShared, $id]);
            }
        } else {
            $id = uid('sv-');
            $isShared = !empty($in['isShared']) ? 1 : 0;
            q('INSERT INTO owner_services (id, owner_id, name, category, sport, court_ids, unit, price, stock, has_variants, attributes_schema, active, show_on_booking, is_shared, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,999)',
                [$id, $OWNER['id'], $name, $cat, $sport, j($courtIds), $unit, $price, $stock, $hasVariants, j($attributesSchema), $active, $showOnBooking, $isShared]);
        }

        if ($hasVariants && $rawVariants) {
            $keptVarIds = [];
            foreach ($rawVariants as $idx => $v) {
                $vid = (!$clonedFromId && !empty($v['id'])) ? $v['id'] : uid('svvar-');
                $vname = trim($v['name'] ?? '');
                if (!$vname) continue;
                $vsku = trim($v['sku'] ?? '');
                $vprice = max(0, (int) ($v['price'] ?? $price));
                $vstock = max(0, (int) ($v['stock'] ?? 0));
                $vactive = isset($v['active']) ? ($v['active'] ? 1 : 0) : 1;
                $vattrs = is_array($v['attributes'] ?? null) ? $v['attributes'] : [];
                $keptVarIds[] = $vid;

                q('INSERT INTO service_variants (id, service_id, owner_id, sku, name, attributes, price, stock, active, sort_order)
                   VALUES (?,?,?,?,?,?,?,?,?,?)
                   ON DUPLICATE KEY UPDATE sku = VALUES(sku), name = VALUES(name), attributes = VALUES(attributes), price = VALUES(price), stock = VALUES(stock), active = VALUES(active), sort_order = VALUES(sort_order)',
                   [$vid, $id, $svcOwnerId, $vsku, $vname, j($vattrs), $vprice, $vstock, $vactive, $idx + 1]);
            }
            if ($keptVarIds) {
                q('DELETE FROM service_variants WHERE service_id = ? AND id NOT IN (' . in_list($keptVarIds) . ')', array_merge([$id], $keptVarIds));
            }
        } else {
            q('DELETE FROM service_variants WHERE service_id = ?', [$id]);
        }
        owner_log_activity('services', in_str('id') ? 'Cập nhật dịch vụ' : 'Thêm dịch vụ mới', $name, money($price) . ' · Tồn: ' . $stock, 'info', $id);
        return ['id' => $id, 'clonedFromId' => $clonedFromId];
    },

    'service_settings_save' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền thay đổi cài đặt hiển thị dịch vụ toàn cơ sở.');
        ensure_sitemap_schema();
        $in = input();
        $cur = owner_service_settings((int) $OWNER['id']);
        $showServicesOnBooking = isset($in['showServicesOnBooking']) ? ((int) (bool) $in['showServicesOnBooking']) : (int) $cur['showServicesOnBooking'];
        $allowServiceVariants = isset($in['allowServiceVariants']) ? ((int) (bool) $in['allowServiceVariants']) : (int) $cur['allowServiceVariants'];
        $useSharedServices = isset($in['useSharedServices']) ? ((int) (bool) $in['useSharedServices']) : (int) $cur['useSharedServices'];
        $hiddenShared = isset($in['hiddenSharedServices']) && is_array($in['hiddenSharedServices'])
            ? array_values(array_unique(array_filter(array_map('strval', $in['hiddenSharedServices']))))
            : $cur['hiddenSharedServices'];
        q('INSERT INTO owner_settings (owner_id, show_services_on_booking, allow_service_variants, use_shared_services, hidden_shared_services)
           VALUES (?,?,?,?,?)
           ON DUPLICATE KEY UPDATE show_services_on_booking=VALUES(show_services_on_booking), allow_service_variants=VALUES(allow_service_variants), use_shared_services=VALUES(use_shared_services), hidden_shared_services=VALUES(hidden_shared_services)',
           [$OWNER['id'], $showServicesOnBooking, $allowServiceVariants, $useSharedServices, j($hiddenShared)]);
        return owner_service_settings((int) $OWNER['id']);
    },

    'service_toggle_shared' => function () {
        global $OWNER;
        staff_need('services');
        ensure_sitemap_schema();
        $id = in_str('id');
        if (!$id) fail('Thiếu mã dịch vụ.');
        $cur = owner_service_settings((int) $OWNER['id']);
        $hidden = $cur['hiddenSharedServices'] ?? [];
        $hide = !empty(input()['hide']);
        if ($hide) {
            if (!in_array($id, $hidden, true)) $hidden[] = $id;
        } else {
            $hidden = array_values(array_filter($hidden, fn($x) => $x !== $id));
        }
        q('INSERT INTO owner_settings (owner_id, hidden_shared_services) VALUES (?, ?) ON DUPLICATE KEY UPDATE hidden_shared_services = VALUES(hidden_shared_services)',
            [$OWNER['id'], j($hidden)]);
        return owner_service_settings((int) $OWNER['id']);
    },

    'service_delete' => function () {
        global $OWNER;
        staff_need('services');
        $id = in_str('id');
        $exists = q_one('SELECT id, owner_id, is_shared FROM owner_services WHERE id = ?', [$id]);
        if ($exists && !empty($exists['is_shared']) && (int) $exists['owner_id'] !== (int) $OWNER['id']) {
            fail('Dịch vụ dùng chung hệ thống do Quản trị viên quản lý, bạn chỉ có thể chỉnh sửa hoặc tạm ngưng.');
        }
        q('DELETE FROM service_variants WHERE service_id = ? AND owner_id = ?', [$id, $OWNER['id']]);
        q('DELETE FROM owner_services WHERE id = ? AND owner_id = ?', [$id, $OWNER['id']]);
        owner_log_activity('services', 'Xóa dịch vụ', $id, 'Xóa khỏi danh mục dịch vụ cơ sở', 'danger', $id);
        return true;
    },

    // ---------------- Khuyến mãi ----------------
    'promotions' => function () {
        global $OWNER;
        ensure_sitemap_schema();
        $promos = q_all('SELECT * FROM promotions WHERE owner_id = ? ORDER BY updated_at DESC', [$OWNER['id']]);
        $list = array_map('map_promotion', $promos);

        // Thống kê số lượng khách hàng đã lưu từng mã và trạng thái đếm ngược
        $savedStats = q_all("SELECT UPPER(code) as code, COUNT(*) as saved_count,
                                    SUM(CASE WHEN expires_at >= NOW() AND status = 'available' THEN 1 ELSE 0 END) as active_saved_count,
                                    MIN(CASE WHEN expires_at >= NOW() AND status = 'available' THEN expires_at ELSE NULL END) as next_expiry,
                                    MAX(created_at) as last_saved_at
                             FROM user_vouchers GROUP BY UPPER(code)");
        $savedMap = [];
        foreach ($savedStats as $st) {
            $savedMap[$st['code']] = [
                'savedCount' => (int) $st['saved_count'],
                'activeSavedCount' => (int) $st['active_saved_count'],
                'nextExpiry' => $st['next_expiry'] ? iso($st['next_expiry']) : null,
                'lastSavedAt' => $st['last_saved_at'] ? iso($st['last_saved_at']) : null,
            ];
        }

        foreach ($list as &$item) {
            $c = strtoupper($item['code']);
            $s = $savedMap[$c] ?? ['savedCount' => 0, 'activeSavedCount' => 0, 'nextExpiry' => null, 'lastSavedAt' => null];
            $item['savedCount'] = $s['savedCount'];
            $item['activeSavedCount'] = $s['activeSavedCount'];
            $item['nextExpiry'] = $s['nextExpiry'];
            $item['lastSavedAt'] = $s['lastSavedAt'];
            $claimed = promo_claimed_count($c);
            $item['claimedCount'] = $claimed;
            $item['remainingCount'] = $item['usageLimit'] ? max(0, $item['usageLimit'] - $claimed) : null;
        }
        unset($item);

        $ids = my_court_ids();
        $uses = $ids ? q_all("SELECT b.code, b.promo_code, b.discount_amount, b.total_price, b.base_total, b.customer_name, b.court_name, b.booking_date, b.status, b.created_at
                              FROM bookings b WHERE b.promo_code IS NOT NULL AND b.court_id IN (" . in_list($ids) . ') ORDER BY b.created_at DESC', $ids) : [];
        return ['promotions' => $list, 'redemptions' => array_map(fn($r) => [
            'bookingCode' => $r['code'], 'code' => $r['promo_code'], 'discount' => (int) $r['discount_amount'], 'paidTotal' => (int) $r['total_price'],
            'baseTotal' => (int) $r['base_total'], 'customerName' => $r['customer_name'], 'courtName' => $r['court_name'],
            'bookingDate' => $r['booking_date'], 'status' => $r['status'], 'createdAt' => iso($r['created_at']),
        ], $uses)];
    },

    'promotion_save' => function () {
        global $OWNER;
        staff_need('promotions');
        ensure_sitemap_schema();
        $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', in_str('code')));
        if (strlen($code) < 3 || strlen($code) > 16) fail('Mã giảm giá cần 3–16 ký tự chữ hoặc số.');
        $title = in_str('title');
        if (mb_strlen($title) < 3) fail('Vui lòng nhập tên chương trình.');
        $type = in_str('discountType') === 'amount' ? 'amount' : 'percent';
        $value = in_int('discountValue');
        if ($value <= 0 || ($type === 'percent' && $value > 100)) fail('Mức giảm không hợp lệ.');
        $start = in_str('startDate');
        $end = in_str('endDate');
        if (!$start || !$end || $end < $start) fail('Ngày kết thúc phải sau ngày bắt đầu.');
        $id = in_str('id');
        $dup = q_val('SELECT id FROM promotions WHERE code = ? AND id <> ?', [$code, $id]);
        if ($dup) fail('Mã ' . $code . ' đã tồn tại, vui lòng chọn mã khác.');
        $weekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('weekdays')), fn($d) => $d >= 1 && $d <= 7)));
        sort($weekdays);
        $countdownHours = max(1, in_int('countdownHours') ?: 24);
        $vals = [$OWNER['business_name'] ?: $OWNER['full_name'], $code, $title, in_str('description'), $type, $value,
            ($m = in_int('maxDiscount')) > 0 ? $m : null, max(0, in_int('minOrder')), $start, $end, j($weekdays),
            in_str('startTime'), in_str('endTime'), ($l = in_int('usageLimit')) > 0 ? $l : null, $countdownHours, in_str('status') === 'paused' ? 'paused' : 'active'];
        if ($id) {
            if (!q_val('SELECT id FROM promotions WHERE id = ? AND owner_id = ?', [$id, $OWNER['id']])) fail('Không tìm thấy mã của bạn.');
            q('UPDATE promotions SET owner_name=?, code=?, title=?, description=?, discount_type=?, discount_value=?, max_discount=?, min_order=?, start_date=?, end_date=?, weekdays=?, start_time=?, end_time=?, usage_limit=?, countdown_hours=?, status=? WHERE id = ?', array_merge($vals, [$id]));
            owner_log_activity('promotions', 'Cập nhật khuyến mãi', $code . ' · ' . $title, "{$start} → {$end}", 'info', $id);
        } else {
            $newPromoId = uid('promo-');
            q('INSERT INTO promotions (owner_name, code, title, description, discount_type, discount_value, max_discount, min_order, start_date, end_date, weekdays, start_time, end_time, usage_limit, countdown_hours, status, id, owner_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', array_merge($vals, [$newPromoId, $OWNER['id']]));
            owner_log_activity('promotions', 'Tạo mã khuyến mãi mới', $code . ' · ' . $title, "{$start} → {$end}", 'success', $newPromoId);
        }
        return true;
    },

    'promotion_status' => function () {
        global $OWNER;
        staff_need('promotions');
        $stVal = in_str('status') === 'paused' ? 'paused' : 'active';
        $pId = in_str('id');
        q('UPDATE promotions SET status = ? WHERE id = ? AND owner_id = ?', [$stVal, $pId, $OWNER['id']]);
        owner_log_activity('promotions', $stVal === 'paused' ? 'Tạm dừng khuyến mãi' : 'Kích hoạt khuyến mãi', $pId, '', $stVal === 'paused' ? 'warning' : 'success', $pId);
        return true;
    },

    'promotion_delete' => function () {
        global $OWNER;
        staff_need('promotions');
        $pId = in_str('id');
        $pCode = q_val('SELECT code FROM promotions WHERE id = ? AND owner_id = ?', [$pId, $OWNER['id']]) ?: $pId;
        q('DELETE FROM promotions WHERE id = ? AND owner_id = ?', [$pId, $OWNER['id']]);
        owner_log_activity('promotions', 'Xóa mã khuyến mãi', (string) $pCode, '', 'danger', $pId);
        return true;
    },

    'promotion_extend' => function () {
        global $OWNER;
        staff_need('promotions');
        $pId = in_str('id');
        $p = q_one('SELECT * FROM promotions WHERE id = ? AND owner_id = ?', [$pId, $OWNER['id']]) ?: fail('Không tìm thấy mã khuyến mãi.');
        $today = date('Y-m-d');
        $endDate = trim(in_str('endDate'));
        $days = in_int('days', 0);
        if ($days > 0) {
            $base = (!empty($p['end_date']) && $p['end_date'] >= $today) ? $p['end_date'] : $today;
            $endDate = date('Y-m-d', strtotime($base . " + {$days} days"));
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate) || $endDate < $today) {
            fail('Ngày kết thúc mới phải từ hôm nay trở đi.');
        }
        q("UPDATE promotions SET end_date = ?, status = 'active' WHERE id = ? AND owner_id = ?", [$endDate, $pId, $OWNER['id']]);
        owner_log_activity('promotions', 'Mở thêm ngày mã khuyến mãi', $p['code'], "Gia hạn đến {$endDate}", 'success', $pId);
        return ['ok' => true, 'endDate' => $endDate];
    },

    // ---------------- Lịch cố định ----------------
    'recurring_list' => function () {
        return my_recurring(my_court_ids());
    },

    'recurring_save' => function () {
        global $OWNER;
        staff_need('bookings');
        $court = map_court(my_court(in_str('courtId')));
        $name = in_str('customerName');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập tên khách hàng / đội bóng.');
        $weekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('weekdays')), fn($d) => $d >= 1 && $d <= 7)));
        sort($weekdays);
        if (!$weekdays) fail('Vui lòng chọn ít nhất 1 thứ trong tuần.');
        $startSlot = in_str('startSlot') ?: '18:00';
        $duration = in_int('durationMinutes', 60);
        $startDate = in_str('startDate') ?: date('Y-m-d');
        $endDate = in_str('endDate') ?: date('Y-m-d', strtotime('+30 days'));
        $price = in_int('pricePerSession') ?: (int) round($court['pricePerHour'] * ($duration / 60));
        $subList = !empty($court['subCourts']) && is_array($court['subCourts']) ? $court['subCourts'] : ['Sân 1'];
        $reqSub = in_str('subCourt');
        $subCourt = ($reqSub !== '' && in_array($reqSub, $subList, true)) ? $reqSub : $subList[0];
        $id = in_str('id');
        if ($id) {
            q('UPDATE recurring_bookings SET court_id=?, court_name=?, sub_court=?, customer_name=?, customer_phone=?, weekdays=?, start_slot=?, duration_minutes=?, start_date=?, end_date=?, price_per_session=?, note=? WHERE id=? AND owner_id=?',
                [$court['id'], $court['name'], $subCourt, $name, in_str('customerPhone'), j($weekdays), $startSlot, $duration, $startDate, $endDate, $price, in_str('note'), $id, $OWNER['id']]);
        } else {
            q('INSERT INTO recurring_bookings (id, court_id, court_name, sub_court, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note) VALUES (?,?,?,?,?,NULL,?,?,?,?,?,?,?,?,?,?)',
                [uid('rec-'), $court['id'], $court['name'], $subCourt, $OWNER['id'], $name, in_str('customerPhone'), j($weekdays), $startSlot, $duration, $startDate, $endDate, $price, 'active', in_str('note')]);
        }
        ws_emit_slots($startDate, (string) $court['id'], 'recurring_updated');
        return true;
    },

    'recurring_status' => function () {
        staff_need('bookings');
        $ids = my_court_ids();
        if (!$ids) fail('Bạn chưa có sân nào để quản lý lịch cố định.');
        $status = in_str('status');
        if (!in_array($status, ['active', 'paused', 'cancelled'], true)) fail('Trạng thái không hợp lệ.');
        $row = q_one('SELECT id, court_id, start_date FROM recurring_bookings WHERE id = ? AND court_id IN (' . in_list($ids) . ')', array_merge([in_str('id')], $ids));
        if (!$row) fail('Không tìm thấy lịch cố định thuộc sân của bạn.');
        q('UPDATE recurring_bookings SET status = ? WHERE id = ?', [$status, $row['id']]);
        ws_emit_slots((string) ($row['start_date'] ?: date('Y-m-d')), (string) $row['court_id'], 'recurring_updated');
        return true;
    },

    // ---------------- Nhập kho & Tồn kho ----------------
    'inventory_logs' => function () {
        global $OWNER;
        $rows = q_all('SELECT * FROM inventory_logs WHERE owner_id = ? ORDER BY created_at DESC LIMIT 80', [$OWNER['id']]);
        return array_map(fn($r) => [
            'id' => $r['id'], 'serviceId' => $r['service_id'], 'serviceName' => $r['service_name'],
            'type' => $r['type'], 'quantity' => (int) $r['quantity'], 'unitCost' => (int) $r['unit_cost'],
            'note' => $r['note'], 'createdAt' => iso($r['created_at']),
        ], $rows);
    },

    'inventory_adjust' => function () {
        global $OWNER;
        staff_need('services');
        $svcId = in_str('serviceId');
        $varId = in_str('variantId');
        $svc = q_one('SELECT * FROM owner_services WHERE id = ? AND (owner_id = ? OR is_shared = 1)', [$svcId, $OWNER['id']]) ?: fail('Không tìm thấy dịch vụ.');
        $type = in_array(in_str('type'), ['import', 'export', 'adjust'], true) ? in_str('type') : 'import';
        $qty = max(1, in_int('quantity'));
        $cost = max(0, in_int('unitCost'));

        $varName = '';
        if ($varId) {
            $var = q_one('SELECT * FROM service_variants WHERE id = ? AND service_id = ?', [$varId, $svcId]);
            if ($var) {
                $newVarStock = $type === 'import' ? ((int) $var['stock'] + $qty) : ($type === 'export' ? max(0, (int) $var['stock'] - $qty) : $qty);
                q('UPDATE service_variants SET stock = ? WHERE id = ?', [$newVarStock, $var['id']]);
                $varName = ' (' . $var['name'] . ')';
                $tot = (int) q_val('SELECT SUM(stock) FROM service_variants WHERE service_id = ?', [$svcId]);
                q('UPDATE owner_services SET stock = ? WHERE id = ?', [$tot, $svcId]);
                $newStock = $tot;
            }
        }
        if (!$varName) {
            $newStock = $type === 'import' ? ((int) $svc['stock'] + $qty) : ($type === 'export' ? max(0, (int) $svc['stock'] - $qty) : $qty);
            q('UPDATE owner_services SET stock = ? WHERE id = ?', [$newStock, $svc['id']]);
        }

        $logLabel = $svc['name'] . $varName;
        $invNote = mb_substr(in_str('note'), 0, 250);
        q('INSERT INTO inventory_logs (id, owner_id, service_id, service_name, type, quantity, unit_cost, note) VALUES (?,?,?,?,?,?,?,?)',
            [uid('inv-'), $OWNER['id'], $svc['id'], $logLabel, $type, $qty, $cost, $invNote]);
        $invVerb = ['import' => 'Nhập kho', 'export' => 'Xuất kho', 'adjust' => 'Kiểm kê kho'][$type] ?? 'Điều chỉnh kho';
        owner_log_activity('services', "{$invVerb} dịch vụ", $logLabel, "SL: {$qty} · Tồn sau: {$newStock}" . ($invNote ? " · {$invNote}" : ''), $type === 'export' ? 'warning' : 'info', $svc['id']);
        return ['stock' => $newStock];
    },

    // ---------------- Khiếu nại (chỉ thuộc sân / đơn của chủ sân đang đăng nhập) ----------------
    'complaints' => function () {
        $ids = my_court_ids();
        if (!$ids) return [];
        $courts = array_column(q_all('SELECT name FROM courts WHERE id IN (' . in_list($ids) . ')', $ids), 'name');
        $bookingRefs = q_all('SELECT id, code FROM bookings WHERE court_id IN (' . in_list($ids) . ')', $ids);
        $bIds = array_column($bookingRefs, 'id');
        $bCodes = array_column($bookingRefs, 'code');
        $rows = q_all('SELECT * FROM reports ORDER BY created_at DESC LIMIT 80');
        $filtered = array_filter($rows, function ($r) use ($ids, $courts, $bIds, $bCodes) {
            if (in_array($r['target_id'], $ids, true) || in_array($r['target_id'], $bIds, true) || in_array($r['target_id'], $bCodes, true)) return true;
            foreach ($courts as $cn) {
                if ($cn && stripos($r['target_label'], $cn) !== false) return true;
            }
            return false;
        });
        return array_values(array_map(fn($r) => [
            'id' => $r['id'], 'targetType' => $r['target_type'], 'targetLabel' => $r['target_label'],
            'reporterName' => $r['reporter_name'], 'reporterContact' => $r['reporter_contact'],
            'reason' => $r['reason'], 'detail' => (string) $r['detail'], 'severity' => $r['severity'],
            'status' => $r['status'], 'resolutionNote' => $r['resolution_note'], 'createdAt' => iso($r['created_at']),
        ], $filtered));
    },

    'complaint_reply' => function () {
        staff_need('customers');
        $ids = my_court_ids();
        if (!$ids) fail('Bạn chưa có sân nào để xử lý khiếu nại.');
        $id = in_str('id');
        $r = q_one('SELECT * FROM reports WHERE id = ?', [$id]) ?: fail('Không tìm thấy khiếu nại.');
        $courts = array_column(q_all('SELECT name FROM courts WHERE id IN (' . in_list($ids) . ')', $ids), 'name');
        $bookingRefs = q_all('SELECT id, code FROM bookings WHERE court_id IN (' . in_list($ids) . ')', $ids);
        $allowed = in_array($r['target_id'], $ids, true)
            || in_array($r['target_id'], array_column($bookingRefs, 'id'), true)
            || in_array($r['target_id'], array_column($bookingRefs, 'code'), true);
        if (!$allowed) {
            foreach ($courts as $cn) if ($cn && stripos($r['target_label'], $cn) !== false) { $allowed = true; break; }
        }
        if (!$allowed) fail('Khiếu nại này không thuộc sân bạn quản lý.');
        $note = trim(in_str('note'));
        if (mb_strlen($note) < 3) fail('Vui lòng nhập nội dung phản hồi xử lý.');
        q("UPDATE reports SET status = 'reviewing', resolution_note = ? WHERE id = ?", [mb_substr($note, 0, 500), $id]);
        notify_admins(
            'Chủ sân phản hồi khiếu nại: ' . $r['target_label'],
            owner_actor_label() . ': ' . mb_substr($note, 0, 140),
            'system',
            '/quan-tri?tab=moderation',
            null,
            ['kind' => 'report_reply', 'reportId' => $id],
            'moderation'
        );
        return true;
    },

    // ---------------- Cài đặt, Nhân viên & Tài khoản nhận tiền ----------------
    'settings_get' => function () {
        global $OWNER;
        if (is_staff()) fail('Tài khoản nhân viên không có quyền truy cập cài đặt cơ sở.');
        $row = q_one('SELECT * FROM owner_settings WHERE owner_id = ?', [$OWNER['id']]);
        return [
            'depositRate' => (int) ($row['deposit_rate'] ?? 30),
            'cancelCutoffHours' => (int) ($row['cancel_cutoff_hours'] ?? 4),
            'holdMinutes' => (int) ($row['hold_minutes'] ?? HOLD_MINUTES),
            'autoApprove' => (bool) ($row['auto_approve'] ?? 0),
            'policyNote' => (string) ($row['policy_note'] ?? ''),
            'notifyNewBooking' => (bool) ($row['notify_new_booking'] ?? 1),
            'notifyCancel' => (bool) ($row['notify_cancel'] ?? 1),
            'notifyReview' => (bool) ($row['notify_review'] ?? 1),
            'bankName' => (string) ($row['bank_name'] ?? ''),
            'bankAccount' => (string) ($row['bank_account'] ?? ''),
            'bankHolder' => (string) ($row['bank_holder'] ?? ''),
        ];
    },

    'settings_save' => function () {
        global $OWNER;
        if (is_staff()) fail('Tài khoản nhân viên không có quyền thay đổi cài đặt cơ sở.');
        $cur = q_one('SELECT * FROM owner_settings WHERE owner_id = ?', [$OWNER['id']]) ?: [];
        $in = input();
        $vals = [
            $OWNER['id'],
            isset($in['depositRate']) ? max(0, min(100, (int) $in['depositRate'])) : (int) ($cur['deposit_rate'] ?? 30),
            isset($in['cancelCutoffHours']) ? max(1, min(72, (int) $in['cancelCutoffHours'])) : (int) ($cur['cancel_cutoff_hours'] ?? 4),
            isset($in['holdMinutes']) ? max(1, min(60, (int) $in['holdMinutes'])) : (int) ($cur['hold_minutes'] ?? HOLD_MINUTES),
            isset($in['autoApprove']) ? ((int) (bool) $in['autoApprove']) : (int) ($cur['auto_approve'] ?? 0),
            isset($in['policyNote']) ? (string) $in['policyNote'] : (string) ($cur['policy_note'] ?? ''),
            isset($in['notifyNewBooking']) ? ((int) (bool) $in['notifyNewBooking']) : (int) ($cur['notify_new_booking'] ?? 1),
            isset($in['notifyCancel']) ? ((int) (bool) $in['notifyCancel']) : (int) ($cur['notify_cancel'] ?? 1),
            isset($in['notifyReview']) ? ((int) (bool) $in['notifyReview']) : (int) ($cur['notify_review'] ?? 1),
            isset($in['bankName']) ? trim((string) $in['bankName']) : (string) ($cur['bank_name'] ?? ''),
            isset($in['bankAccount']) ? trim((string) $in['bankAccount']) : (string) ($cur['bank_account'] ?? ''),
            isset($in['bankHolder']) ? strtoupper(trim((string) $in['bankHolder'])) : (string) ($cur['bank_holder'] ?? ''),
        ];
        q('INSERT INTO owner_settings (owner_id, deposit_rate, cancel_cutoff_hours, hold_minutes, auto_approve, policy_note, notify_new_booking, notify_cancel, notify_review, bank_name, bank_account, bank_holder)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
           ON DUPLICATE KEY UPDATE deposit_rate=VALUES(deposit_rate), cancel_cutoff_hours=VALUES(cancel_cutoff_hours), hold_minutes=VALUES(hold_minutes), auto_approve=VALUES(auto_approve), policy_note=VALUES(policy_note), notify_new_booking=VALUES(notify_new_booking), notify_cancel=VALUES(notify_cancel), notify_review=VALUES(notify_review), bank_name=VALUES(bank_name), bank_account=VALUES(bank_account), bank_holder=VALUES(bank_holder)', $vals);
        owner_log_activity('settings', 'Cập nhật cài đặt cơ sở', $OWNER['business_name'] ?: 'Cơ sở', "Tỷ lệ cọc {$vals[1]}% · Giữ chỗ {$vals[3]}p · Hủy trước {$vals[2]}h", 'info');
        return true;
    },

    'staff_list' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền xem danh sách nhân viên.');
        $courts = q_all('SELECT id, name FROM courts WHERE owner_id = ? AND deleted_at IS NULL', [$OWNER['id']]);
        $courtMap = array_column($courts, 'name', 'id');
        return array_map(fn($r) => [
            'id' => $r['id'],
            'courtId' => $r['court_id'] ?: '',
            'courtName' => $r['court_id'] ? ($courtMap[$r['court_id']] ?? 'Sân đã xóa') : 'Tất cả các sân của cơ sở',
            'fullName' => $r['full_name'],
            'phone' => $r['phone'],
            'email' => $r['email'],
            'roleName' => $r['role_name'],
            'permissions' => jd($r['permissions']),
            'status' => $r['status'],
            'createdAt' => iso($r['created_at']),
            'hasPassword' => !empty($r['password_hash']),
        ], q_all('SELECT * FROM owner_staff WHERE owner_id = ? ORDER BY created_at DESC', [$OWNER['id']]));
    },

    'staff_save' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền quản lý nhân viên.');
        $name = in_str('fullName');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập họ tên nhân viên.');
        $email = mb_strtolower(trim(in_str('email')));
        if ($email && !valid_email($email)) fail('Email nhân viên chưa đúng định dạng.');
        $phone = trim(in_str('phone'));
        $roleName = in_str('roleName') ?: 'Nhân viên lễ tân';
        $courtId = in_str('courtId') ?: null;
        if ($courtId) {
            $courtValid = q_val('SELECT id FROM courts WHERE id = ? AND owner_id = ?', [$courtId, $OWNER['id']]);
            if (!$courtValid) fail('Sân phụ trách không hợp lệ hoặc không thuộc cơ sở của bạn.');
        }
        $perms = array_values(array_intersect(in_arr('permissions'), ['overview', 'bookings', 'courts', 'services', 'payments', 'customers', 'promotions']));
        if (!$perms) $perms = ['bookings'];
        $status = in_str('status') === 'inactive' ? 'inactive' : 'active';
        $password = (string) (input()['password'] ?? '');
        $id = in_str('id');

        if ($id) {
            $existing = q_one('SELECT * FROM owner_staff WHERE id = ? AND owner_id = ?', [$id, $OWNER['id']]);
            if (!$existing) fail('Không tìm thấy nhân viên.');
            if ($email && $email !== $existing['email']) {
                if (q_val('SELECT id FROM owner_staff WHERE email = ? AND id != ?', [$email, $id]) || q_val('SELECT id FROM users WHERE email = ?', [$email])) {
                    fail('Email này đã được sử dụng bởi tài khoản khác trong hệ thống.');
                }
            }
            if ($password !== '') {
                if (strlen($password) < 6) fail('Mật khẩu nhân viên cần ít nhất 6 ký tự.');
                $pwdHash = password_hash($password, PASSWORD_DEFAULT);
                q('UPDATE owner_staff SET court_id=?, full_name=?, phone=?, email=?, password_hash=?, role_name=?, permissions=?, status=? WHERE id=? AND owner_id=?',
                    [$courtId, $name, $phone, $email, $pwdHash, $roleName, j($perms), $status, $id, $OWNER['id']]);
            } else {
                q('UPDATE owner_staff SET court_id=?, full_name=?, phone=?, email=?, role_name=?, permissions=?, status=? WHERE id=? AND owner_id=?',
                    [$courtId, $name, $phone, $email, $roleName, j($perms), $status, $id, $OWNER['id']]);
            }
            owner_log_activity('staff', 'Cập nhật tài khoản nhân viên', "{$name} ({$roleName})", 'Quyền: ' . implode(', ', $perms) . ($status === 'inactive' ? ' · Đã tạm khóa' : ''), $status === 'inactive' ? 'warning' : 'info', $id);
        } else {
            if (!$email) fail('Vui lòng nhập email đăng nhập cho nhân viên.');
            if (strlen($password) < 6) fail('Vui lòng nhập mật khẩu khởi tạo cho nhân viên (tối thiểu 6 ký tự).');
            if (q_val('SELECT id FROM owner_staff WHERE email = ?', [$email]) || q_val('SELECT id FROM users WHERE email = ?', [$email])) {
                fail('Email này đã được sử dụng trong hệ thống.');
            }
            $pwdHash = password_hash($password, PASSWORD_DEFAULT);
            $newId = uid('st-');
            q('INSERT INTO owner_staff (id, owner_id, court_id, full_name, phone, email, password_hash, role_name, permissions, status) VALUES (?,?,?,?,?,?,?,?,?,?)',
                [$newId, $OWNER['id'], $courtId, $name, $phone, $email, $pwdHash, $roleName, j($perms), $status]);
            owner_log_activity('staff', 'Thêm tài khoản nhân viên', "{$name} ({$roleName})", "Email: {$email} · Quyền: " . implode(', ', $perms), 'success', $newId);
        }
        return true;
    },

    'staff_delete' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền xóa nhân viên.');
        $stId = in_str('id');
        $stRow = q_one('SELECT full_name, role_name FROM owner_staff WHERE id = ? AND owner_id = ?', [$stId, $OWNER['id']]);
        q('DELETE FROM owner_staff WHERE id = ? AND owner_id = ?', [$stId, $OWNER['id']]);
        if ($stRow) {
            owner_log_activity('staff', 'Xóa tài khoản nhân viên', $stRow['full_name'] . ' (' . $stRow['role_name'] . ')', 'Gỡ bỏ quyền truy cập kênh cơ sở', 'danger', $stId);
        }
        return true;
    },

    'staff_detail' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền xem chi tiết nhân viên.');
        $st = q_one('SELECT * FROM owner_staff WHERE id = ? AND owner_id = ?', [in_str('id'), $OWNER['id']]);
        if (!$st) fail('Không tìm thấy nhân viên.');

        $allCourts = q_all(
            'SELECT id, name, sport, area, address, status, price_per_hour FROM courts WHERE owner_id = ? AND deleted_at IS NULL ORDER BY name',
            [$OWNER['id']]
        );
        $assignedId = (string) ($st['court_id'] ?? '');
        $scopeCourts = $assignedId !== ''
            ? array_values(array_filter($allCourts, fn($c) => (string) $c['id'] === $assignedId))
            : $allCourts;
        $targetIds = $assignedId !== '' ? [$assignedId] : array_column($allCourts, 'id');

        $scopeBookingsCount = 0;
        $scopePendingCount = 0;
        $handledBookings = [];
        $handledActionsCount = 0;
        $recentLogs = [];
        $staffName = trim((string) ($st['full_name'] ?? ''));

        if ($targetIds) {
            $rows = q_all(
                'SELECT id, code, court_id, court_name, customer_name, total_price, status, created_at, cancelled_by, action_log FROM bookings WHERE court_id IN (' . in_list($targetIds) . ') ORDER BY created_at DESC LIMIT 300',
                $targetIds
            );
            $scopeBookingsCount = count($rows);
            foreach ($rows as $r) {
                if (($r['status'] ?? '') === 'pending') $scopePendingCount++;
                $logs = jd($r['action_log'] ?? '[]');
                $matched = false;
                if (is_array($logs)) {
                    foreach ($logs as $entry) {
                        $actor = (string) ($entry['actor'] ?? '');
                        if ($staffName !== '' && $actor !== '' && mb_stripos($actor, $staffName) !== false) {
                            $matched = true;
                            $handledActionsCount++;
                            $recentLogs[] = [
                                'bookingId' => $r['id'],
                                'bookingCode' => $r['code'],
                                'courtName' => $r['court_name'],
                                'customerName' => $r['customer_name'],
                                'status' => $r['status'],
                                'at' => (string) ($entry['at'] ?? ''),
                                'action' => (string) ($entry['action'] ?? ''),
                                'detail' => (string) ($entry['detail'] ?? ''),
                            ];
                        }
                    }
                }
                if (!$matched && $staffName !== '' && ($r['cancelled_by'] ?? '') === ('staff:' . $staffName)) {
                    $matched = true;
                }
                if ($matched) {
                    $handledBookings[$r['id']] = true;
                }
            }
            usort($recentLogs, fn($a, $b) => strcmp($b['at'], $a['at']));
        }

        $courtName = $assignedId !== ''
            ? ($scopeCourts[0]['name'] ?? 'Sân đã xóa')
            : 'Tất cả các sân của cơ sở';

        return [
            'id' => $st['id'],
            'courtId' => $assignedId,
            'courtName' => $courtName,
            'fullName' => $st['full_name'],
            'phone' => $st['phone'],
            'email' => $st['email'],
            'roleName' => $st['role_name'],
            'permissions' => jd($st['permissions']),
            'status' => $st['status'],
            'createdAt' => iso($st['created_at']),
            'hasPassword' => !empty($st['password_hash']),
            'courts' => array_map(fn($c) => [
                'id' => $c['id'],
                'name' => $c['name'],
                'sport' => $c['sport'],
                'sportLabel' => $c['sport'] === 'football' ? 'Bóng đá' : ($c['sport'] === 'badminton' ? 'Cầu lông' : (string) $c['sport']),
                'area' => $c['area'],
                'address' => $c['address'],
                'status' => $c['status'],
                'pricePerHour' => (int) $c['price_per_hour'],
            ], $scopeCourts),
            'stats' => [
                'scopeCourtsCount' => count($scopeCourts),
                'scopeBookingsCount' => $scopeBookingsCount,
                'scopePendingCount' => $scopePendingCount,
                'handledBookingsCount' => count($handledBookings),
                'handledActionsCount' => $handledActionsCount,
            ],
            'recentLogs' => array_slice($recentLogs, 0, 10),
        ];
    },

    // ---------------- Nhật ký hoạt động cơ sở ----------------
    'activity_logs' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền xem Nhật ký hoạt động cơ sở.', 403);
        ensure_sitemap_schema();

        $rows = q_all(
            'SELECT * FROM owner_activity_logs WHERE owner_id = ? ORDER BY created_at DESC LIMIT 500',
            [(int) $OWNER['id']]
        );

        $items = [];
        $dedup = [];
        foreach ($rows as $r) {
            $isoAt = iso($r['created_at']);
            $sig = ($r['target_id'] ?: $r['target_label']) . '|' . $r['action'] . '|' . substr((string) $isoAt, 0, 16);
            $dedup[$sig] = true;
            $items[] = [
                'id' => $r['id'],
                'source' => 'audit',
                'actorType' => $r['actor_type'],
                'actorId' => $r['actor_id'] ?: '',
                'actorName' => $r['actor_name'],
                'actorRole' => $r['actor_role'],
                'module' => $r['module'],
                'action' => $r['action'],
                'targetId' => $r['target_id'] ?: '',
                'targetLabel' => $r['target_label'],
                'detail' => $r['detail'],
                'level' => $r['level'],
                'ipAddress' => $r['ip_address'] ?: '',
                'createdAt' => $isoAt,
            ];
        }

        // Bổ sung lịch sử từ action_log của các đơn đặt sân & phiếu kho cũ để hiển thị đầy đủ ngay
        $courtIds = array_column(q_all('SELECT id FROM courts WHERE owner_id = ?', [(int) $OWNER['id']]), 'id');
        if ($courtIds) {
            $bkRows = q_all(
                'SELECT id, code, court_name, customer_name, action_log, created_at FROM bookings WHERE court_id IN (' . in_list($courtIds) . ') ORDER BY created_at DESC LIMIT 250',
                $courtIds
            );
            foreach ($bkRows as $b) {
                $entries = jd($b['action_log'] ?? '[]');
                if (!is_array($entries)) continue;
                foreach ($entries as $idx => $entry) {
                    $atRaw = (string) ($entry['at'] ?? $b['created_at'] ?? '');
                    $atTs = $atRaw ? strtotime($atRaw) : false;
                    $atIso = $atTs ? date('c', $atTs) : iso($b['created_at']);
                    $action = (string) ($entry['action'] ?? 'Thao tác đơn');
                    $sig = $b['id'] . '|' . $action . '|' . substr((string) $atIso, 0, 16);
                    if (isset($dedup[$sig])) continue;

                    $actorRaw = trim((string) ($entry['actor'] ?? 'Hệ thống'));
                    $actorLower = mb_strtolower($actorRaw);
                    $actorType = 'owner';
                    $actorRole = 'Chủ sân';
                    if (str_contains($actorLower, 'hệ thống') || str_contains($actorLower, 'webhook') || str_contains($actorLower, 'sepay')) {
                        $actorType = 'system';
                        $actorRole = 'Hệ thống tự động';
                    } elseif (str_contains($actorLower, 'khách') || $actorRaw === ($b['customer_name'] ?? '')) {
                        $actorType = 'customer';
                        $actorRole = 'Khách hàng';
                    } elseif (preg_match('/^(.+?)\s*\((.+)\)$/', $actorRaw, $m)) {
                        $actorType = 'staff';
                        $actorRole = trim($m[2]);
                    }

                    $actLower = mb_strtolower($action);
                    $mod = (str_contains($actLower, 'cọc') || str_contains($actLower, 'thu') || str_contains($actLower, 'hoàn') || str_contains($actLower, 'thanh toán'))
                        ? 'payments'
                        : 'bookings';
                    $lv = (str_contains($actLower, 'hủy') || str_contains($actLower, 'từ chối'))
                        ? 'danger'
                        : (str_contains($actLower, 'hoàn') || str_contains($actLower, 'đổi')
                            ? 'warning'
                            : (str_contains($actLower, 'duyệt') || str_contains($actLower, 'check-in') || str_contains($actLower, 'thu đủ') || str_contains($actLower, 'nhận cọc')
                                ? 'success'
                                : 'info'));

                    $items[] = [
                        'id' => 'bklog-' . $b['id'] . '-' . $idx,
                        'source' => 'booking_log',
                        'actorType' => $actorType,
                        'actorId' => '',
                        'actorName' => $actorRaw,
                        'actorRole' => $actorRole,
                        'module' => $mod,
                        'action' => $action,
                        'targetId' => $b['id'],
                        'targetLabel' => '#' . $b['code'] . ' · ' . ($b['customer_name'] ?: 'Khách hàng'),
                        'detail' => trim(($b['court_name'] ? $b['court_name'] . ' — ' : '') . (string) ($entry['detail'] ?? '')),
                        'level' => $lv,
                        'ipAddress' => '',
                        'createdAt' => $atIso,
                    ];
                }
            }
        }

        $invRows = q_all(
            'SELECT * FROM inventory_logs WHERE owner_id = ? ORDER BY created_at DESC LIMIT 80',
            [(int) $OWNER['id']]
        );
        foreach ($invRows as $iv) {
            $atIso = iso($iv['created_at']);
            $verb = ['import' => 'Nhập kho', 'export' => 'Xuất kho', 'adjust' => 'Kiểm kê kho'][$iv['type']] ?? 'Điều chỉnh kho';
            $actionLabel = "{$verb} dịch vụ";
            $sig = $iv['service_id'] . '|' . $actionLabel . '|' . substr((string) $atIso, 0, 16);
            if (isset($dedup[$sig])) continue;
            $items[] = [
                'id' => 'inv-' . $iv['id'],
                'source' => 'inventory_log',
                'actorType' => 'owner',
                'actorId' => (string) $OWNER['id'],
                'actorName' => $OWNER['full_name'] ?: 'Chủ sân',
                'actorRole' => 'Chủ sân',
                'module' => 'services',
                'action' => $actionLabel,
                'targetId' => $iv['service_id'],
                'targetLabel' => $iv['service_name'],
                'detail' => 'SL: ' . (int) $iv['quantity'] . ($iv['note'] ? ' · ' . $iv['note'] : ''),
                'level' => $iv['type'] === 'export' ? 'warning' : 'info',
                'ipAddress' => '',
                'createdAt' => $atIso,
            ];
        }

        usort($items, fn($a, $b) => strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? '')));
        $items = array_slice($items, 0, 500);

        $todayStr = date('Y-m-d');
        $todayCount = 0;
        $staffCount = 0;
        $alertCount = 0;
        $actorMap = [];
        foreach ($items as $it) {
            if (substr((string) ($it['createdAt'] ?? ''), 0, 10) === $todayStr) $todayCount++;
            if (($it['actorType'] ?? '') === 'staff') $staffCount++;
            if (in_array($it['level'] ?? 'info', ['warning', 'danger'], true)) $alertCount++;
            $an = trim((string) ($it['actorName'] ?? ''));
            if ($an !== '') $actorMap[$an] = true;
        }
        $actors = array_keys($actorMap);
        sort($actors);

        return [
            'items' => $items,
            'actors' => $actors,
            'stats' => [
                'total' => count($items),
                'todayCount' => $todayCount,
                'staffCount' => $staffCount,
                'alertCount' => $alertCount,
            ],
        ];
    },

    'activity_logs_clear' => function () {
        global $OWNER;
        if (is_staff()) fail('Chỉ chủ sân mới có quyền dọn dẹp nhật ký.', 403);
        ensure_sitemap_schema();
        $days = in_int('olderThanDays');
        if ($days <= 0) $days = 90;
        $cutoff = date('Y-m-d H:i:s', time() - $days * 86400);
        $cnt = (int) q_val('SELECT COUNT(*) FROM owner_activity_logs WHERE owner_id = ? AND created_at < ?', [(int) $OWNER['id'], $cutoff]);
        q('DELETE FROM owner_activity_logs WHERE owner_id = ? AND created_at < ?', [(int) $OWNER['id'], $cutoff]);
        owner_log_activity('logs', 'Dọn nhật ký hoạt động cũ', "Dữ liệu trước {$days} ngày", "Đã xóa {$cnt} bản ghi lưu trữ cũ hơn {$days} ngày", 'warning');
        return ['deleted' => $cnt, 'olderThanDays' => $days];
    },

    // Thống kê & Báo cáo chuyên sâu (theo đúng phạm vi sân được phép quản lý)
    'reports_analytics' => function () {
        $ids = my_court_ids();
        $courtId = in_str('courtId');
        if ($courtId !== '' && !in_array($courtId, $ids, true)) {
            fail('Bạn không có quyền xem thống kê của sân này.');
        }
        return stats_compute([
            'allowedCourtIds' => $ids,
            'courtId' => $courtId,
            'sport' => in_str('sport') ?: 'all',
            'preset' => in_str('preset') ?: '30d',
            'from' => in_str('from'),
            'to' => in_str('to'),
        ]);
    },
]);
