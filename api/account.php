<?php
/*
 * Module: API Quản lý Tài khoản & Đơn hàng (Mã Minh Hoan - PK04409)
 * - Phân quyền truy xuất đơn theo tài khoản đăng nhập hoặc mã vé trên thiết bị
 * - Xử lý tra cứu đơn, hủy đơn (ràng buộc mốc 4 giờ), xuất hóa đơn, lưu sân yêu thích
 * - Cập nhật thông tin hồ sơ cá nhân và đổi mật khẩu bảo mật
 */
/**
 * API tài khoản khách hàng: đơn của tôi, tra cứu đơn, hủy đơn, hóa đơn, sân yêu thích, hồ sơ, đổi mật khẩu.
 * Khách vãng lai vẫn xem được đơn qua danh sách mã vé lưu trên thiết bị (localStorage).
 */
require_once __DIR__ . '/../includes/bootstrap.php';

/** Điều kiện SQL lấy các đơn "của tôi": tách biệt theo từng tài khoản, không trộn đơn của tài khoản khác trên cùng trình duyệt. */
function my_scope(array $codes): array
{
    $codes = array_values(array_unique(array_filter(array_map(fn($c) => strtoupper(trim((string) $c)), $codes))));
    $u = current_user();
    $where = [];
    $params = [];

    if ($u) {
        $where[] = 'b.customer_id = ?';
        $params[] = (int) $u['id'];

        $phone = preg_replace('/\D/', '', (string) ($u['phone'] ?? ''));
        if ($phone) {
            // Chỉ gộp đơn đặt vãng lai (chưa gắn tài khoản) trùng SĐT, không bao giờ lấy đơn của tài khoản khác
            $where[] = "(b.customer_id IS NULL AND REPLACE(b.customer_phone, ' ', '') = ?)";
            $params[] = $phone;
        }
        if ($codes) {
            // Chỉ gộp mã vé vãng lai lưu trên trình duyệt (chưa thuộc tài khoản nào)
            $where[] = '(b.customer_id IS NULL AND b.code IN (' . in_list($codes) . '))';
            $params = array_merge($params, $codes);
        }
    } elseif ($codes) {
        // Khách vãng lai: chỉ xem được các đơn vãng lai (chưa gắn tài khoản) theo mã lưu trên thiết bị
        $where[] = '(b.customer_id IS NULL AND b.code IN (' . in_list($codes) . '))';
        $params = $codes;
    }

    return [$where ? '(' . implode(' OR ', $where) . ')' : '0', $params];
}

function owns_booking(array $b, array $codes): bool
{
    $u = current_user();
    $upperCodes = array_map('strtoupper', $codes);
    $bookingOwnerId = !empty($b['customer_id']) ? (int) $b['customer_id'] : 0;

    if ($bookingOwnerId > 0) {
        // Đơn đã gắn tài khoản cụ thể -> chỉ đúng tài khoản đó mới có quyền thao tác
        return $u && (int) $u['id'] === $bookingOwnerId;
    }

    // Đơn vãng lai (customer_id IS NULL)
    if (in_array(strtoupper((string) ($b['code'] ?? '')), $upperCodes, true)) return true;
    if (!$u) return false;
    $uPhone = preg_replace('/\D/', '', (string) ($u['phone'] ?? ''));
    $bPhone = preg_replace('/\D/', '', (string) ($b['customer_phone'] ?? ''));
    return $uPhone !== '' && $bPhone !== '' && $bPhone === $uPhone;
}

run_api([
    'bookings' => function () {
        auto_cancel_expired_holds();
        auto_complete_bookings();
        [$where, $params] = my_scope(in_arr('codes'));
        $rows = q_all(BOOKING_SELECT . " WHERE b.source = 'online' AND $where ORDER BY b.booking_date DESC, b.created_at DESC", $params);
        $list = array_map('map_booking', $rows);
        $codes = array_column($list, 'code');
        $reviewed = $codes ? array_column(q_all('SELECT booking_code FROM reviews WHERE booking_id IS NOT NULL AND booking_code IN (' . in_list($codes) . ')', $codes), 'booking_code') : [];
        return ['bookings' => $list, 'reviewed' => $reviewed];
    },

    'lookup' => function () {
        $code = strtoupper(in_str('code'));
        $phone = preg_replace('/\s/', '', in_str('phone'));
        $row = q_one(BOOKING_SELECT . ' WHERE b.code = ?', [$code]);
        if (!$row) fail('Không tìm thấy đơn với mã này. Bạn kiểm tra lại mã in trên vé điện tử nhé.');
        if (preg_replace('/\s/', '', $row['customer_phone']) !== $phone) fail('Số điện thoại không khớp với đơn đặt sân này. Vui lòng thử lại.');
        return map_booking($row);
    },

    'cancel' => function () {
        $row = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]);
        if (!$row || !owns_booking($row, in_arr('codes'))) fail('Không tìm thấy đơn của bạn.');
        if (!in_array($row['status'], ['pending', 'confirmed'], true)) fail('Đơn này không còn hiệu lực để hủy.');
        $start = strtotime($row['booking_date'] . ' ' . $row['start_slot']);
        if ($start - time() < CANCEL_CUTOFF_HOURS * 3600) {
            fail('Đã qua mốc hủy ' . CANCEL_CUTOFF_HOURS . ' giờ — vui lòng gọi ' . HOTLINE . ' để chủ sân hỗ trợ.');
        }
        $reason = mb_substr(in_str('reason'), 0, 250) ?: 'Khách hàng đã hủy đơn';
        ensure_sitemap_schema();
        restore_booking_extras_stock($row['id']);
        $newLog = append_booking_log($row['action_log'] ?? '[]', $row['customer_name'] ?: 'Khách hàng', 'Khách tự hủy đơn', $reason);
        q("UPDATE bookings SET status = 'cancelled', cancel_reason = ?, cancelled_by = 'customer', action_log = ? WHERE id = ?", [$reason, $newLog, $row['id']]);
        q("UPDATE recurring_bookings SET status = 'cancelled' WHERE note LIKE ?", ['%Đơn gốc: ' . $row['code'] . '%']);

        $court = q_one('SELECT owner_id, name FROM courts WHERE id = ?', [$row['court_id']]);
        $ownerId = (int) ($court['owner_id'] ?? 1);
        if ($ownerId > 0) {
            push_notification(
                $ownerId,
                'Khách hủy đơn #' . $row['code'],
                ($row['customer_name'] ?: 'Khách') . ' đã hủy đơn ngày ' . date('d/m/Y', strtotime($row['booking_date'])) . '. Lý do: ' . $reason,
                'booking',
                '/chu-san?tab=bookings',
                'ow_cancel:' . $row['code'],
                'owner',
                ['ownerPref' => 'cancel', 'bookingId' => $row['id'], 'bookingCode' => $row['code']]
            );
        }
        notify_admins(
            'Khách hủy đơn #' . $row['code'],
            ($row['customer_name'] ?: 'Khách') . ' đã hủy đơn tại ' . ($row['court_name'] ?: 'sân') . '. Lý do: ' . $reason,
            'booking',
            '/quan-tri?tab=bookings',
            'adm_cancel:' . $row['code'],
            ['bookingId' => $row['id'], 'bookingCode' => $row['code']],
            'bookings'
        );

        // Nếu đơn đã cọc hoặc thanh toán -> tự động tạo bản ghi hoàn cọc vào bảng refunds
        if (in_array($row['payment_status'], ['paid', 'deposit_paid'], true)) {
            $refundAmount = $row['payment_status'] === 'paid' ? (int) $row['total_price'] : (int) $row['deposit_amount'];
            $bank = in_str('refundBank');
            $acc = in_str('refundAccount');
            $accName = in_str('refundName');
            $bankInfo = trim($bank . ' ' . $acc . ' (' . $accName . ')');
            $refNote = 'Hoàn cọc hủy trước ' . CANCEL_CUTOFF_HOURS . 'h' . ($bankInfo ? ": $bankInfo" : '');
            $refId = uid('ref-');
            q('INSERT INTO refunds (id, owner_id, booking_code, customer_name, court_name, amount, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())', [
                $refId,
                $ownerId,
                $row['code'],
                $accName ?: ($row['customer_name'] ?: 'Khách hàng'),
                $row['court_name'],
                $refundAmount,
                'transfer',
                $refNote,
            ]);

            if ($ownerId > 0) {
                push_notification(
                    $ownerId,
                    'Yêu cầu hoàn cọc đơn #' . $row['code'],
                    'Khách hàng ' . ($row['customer_name'] ?: 'Khách') . ' đã hủy đơn trước giờ chơi. Cần hoàn ' . number_format($refundAmount, 0, ',', '.') . 'đ qua STK: ' . ($bankInfo ?: 'Chưa nhập STK'),
                    'payment',
                    '/chu-san?tab=payments',
                    'ow_ref:' . $refId,
                    'owner',
                    ['bookingId' => $row['id'], 'bookingCode' => $row['code'], 'amount' => $refundAmount]
                );
            }
            notify_admins(
                'Yêu cầu hoàn cọc đơn #' . $row['code'],
                ($row['customer_name'] ?: 'Khách hàng') . ' hủy đơn tại ' . ($row['court_name'] ?: 'sân') . ', cần hoàn ' . number_format($refundAmount, 0, ',', '.') . 'đ.',
                'payment',
                '/quan-tri?tab=payments',
                'adm_ref:' . $refId,
                ['bookingCode' => $row['code'], 'amount' => $refundAmount],
                'payments'
            );
        }

        $mapped = map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$row['id']]));
        require_once __DIR__ . '/../includes/mailer.php';
        @send_booking_status_email($mapped, 'cancelled', $reason, 'customer');

        return $mapped;
    },

    'invoices' => function () {
        [$where, $params] = my_scope(in_arr('codes'));
        return invoices_where("b.source = 'online' AND $where", $params);
    },

    'toggle_favorite' => function () {
        $u = api_require_login();
        $slug = in_str('slug');
        if (!find_court($slug)) fail('Không tìm thấy sân.');
        $fav = jd($u['favorites']);
        $added = !in_array($slug, $fav, true);
        $fav = $added ? array_merge($fav, [$slug]) : array_values(array_diff($fav, [$slug]));
        q('UPDATE users SET favorites = ? WHERE id = ?', [j(array_values($fav)), $u['id']]);
        return ['favorites' => array_values($fav), 'added' => $added];
    },

    'update_profile' => function () {
        if (impersonating_admin()) fail('Đang trong chế độ Ghost Login: Không thể sửa đổi thông tin của người dùng.');
        $u = api_require_login();
        $name = in_str('name');
        $phone = preg_replace('/[^\d+]/', '', in_str('phone'));
        $email = mb_strtolower(in_str('email'));
        $address = in_str('address');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập họ tên đầy đủ.');
        if (!preg_match('/^0\d{9,10}$/', $phone) && !preg_match('/^\+84\d{9,10}$/', $phone)) fail('Số điện thoại chưa đúng. Ví dụ: 0912345678.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email chưa đúng định dạng.');
        if (q_val('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, $u['id']])) fail('Email này đã được tài khoản khác sử dụng.');
        q('UPDATE users SET full_name = ?, phone = ?, email = ?, address = ?, business_name = ? WHERE id = ?',
            [$name, $phone, $email, $address, $u['role'] === 'owner' ? (in_str('businessName') ?: $u['business_name']) : $u['business_name'], $u['id']]);
        return public_profile(q_one('SELECT * FROM users WHERE id = ?', [$u['id']]));
    },

    // Khách hàng đã có tài khoản gửi yêu cầu trở thành chủ sân
    'owner_request' => function () {
        $u = api_require_login();
        if ($u['role'] !== 'customer') fail('Tài khoản của bạn không cần gửi yêu cầu này.');
        return create_owner_request($u, input());
    },

    'change_password' => function () {
        if (impersonating_admin()) fail('Đang trong chế độ Ghost Login: Không thể thay đổi mật khẩu của người dùng.');
        if (is_staff()) {
            $st = current_staff();
            $hash = q_val('SELECT password_hash FROM owner_staff WHERE id = ?', [$st['id']]);
            if (!password_verify((string) (input()['current'] ?? ''), $hash)) fail('Mật khẩu hiện tại chưa đúng.');
            $new = (string) (input()['password'] ?? '');
            if (strlen($new) < 6) fail('Mật khẩu mới cần ít nhất 6 ký tự.');
            q('UPDATE owner_staff SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $st['id']]);
            return true;
        }
        $u = api_require_login();
        $hash = q_val('SELECT password_hash FROM users WHERE id = ?', [$u['id']]);
        if (!password_verify((string) (input()['current'] ?? ''), $hash)) fail('Mật khẩu hiện tại chưa đúng.');
        $new = (string) (input()['password'] ?? '');
        if (strlen($new) < 6) fail('Mật khẩu mới cần ít nhất 6 ký tự.');
        q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $u['id']]);
        return true;
    },

    // ---------------- Lịch cố định của tôi ----------------
    'recurring_list' => function () {
        $u = current_user();
        if (!$u) return [];
        $phone = preg_replace('/\D/', '', $u['phone']);
        $rows = $phone
            ? q_all("SELECT * FROM recurring_bookings WHERE customer_id = ? OR (customer_id IS NULL AND REPLACE(customer_phone, ' ', '') = ?) ORDER BY created_at DESC", [$u['id'], $phone])
            : q_all('SELECT * FROM recurring_bookings WHERE customer_id = ? ORDER BY created_at DESC', [$u['id']]);
        return array_map(fn($r) => [
            'id' => $r['id'], 'courtId' => $r['court_id'], 'courtName' => $r['court_name'],
            'weekdays' => jd($r['weekdays']), 'startSlot' => $r['start_slot'],
            'durationMinutes' => (int) $r['duration_minutes'], 'startDate' => $r['start_date'],
            'endDate' => $r['end_date'], 'pricePerSession' => (int) $r['price_per_session'],
            'status' => $r['status'], 'note' => $r['note'], 'createdAt' => iso($r['created_at']),
        ], $rows);
    },

    'recurring_create' => function () {
        $u = api_require_login();
        $court = find_court(in_str('courtId')) ?: fail('Vui lòng chọn sân hợp lệ.');
        $weekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('weekdays')), fn($d) => $d >= 1 && $d <= 7)));
        sort($weekdays);
        if (!$weekdays) fail('Vui lòng chọn ít nhất 1 ngày trong tuần.');
        $startSlot = in_str('startSlot') ?: '18:00';
        if (!preg_match('/^\d{2}:\d{2}$/', $startSlot)) fail('Khung giờ bắt đầu không hợp lệ.');
        $duration = in_int('durationMinutes', 60);
        if (!in_array($duration, [60, 90, 120], true)) $duration = 60;
        $startDate = in_str('startDate') ?: date('Y-m-d');
        $endDate = in_str('endDate') ?: date('Y-m-d', strtotime('+30 days'));
        if ($endDate < $startDate) fail('Ngày kết thúc phải từ ngày bắt đầu trở đi.');

        // Kiểm tra trùng lịch trên toàn bộ chu kỳ ngày cố định
        $rangeEndExclusive = date('Y-m-d', strtotime($endDate . ' +1 day'));
        $rangeAvail = recurring_range_availability($startDate, $rangeEndExclusive, $weekdays);
        $candStart = slot_to_minutes($startSlot);
        $candEnd = $candStart + $duration;
        $occItems = $rangeAvail['occupiedDetails'][$court['id']] ?? [];
        foreach ($occItems as $it) {
            $iStart = isset($it['startMin']) ? (int) $it['startMin'] : slot_to_minutes((string) $it['slot']);
            $iEnd = isset($it['endMin']) ? (int) $it['endMin'] : ($iStart + 60);
            if ($candStart < $iEnd && $candEnd > $iStart) {
                fail('Khung giờ ' . $startSlot . ' bị trùng lịch vào một số ngày trong chu kỳ bạn chọn. Vui lòng chọn khung giờ khác.');
            }
        }
        $blkItems = $rangeAvail['blockedDetails'][$court['id']] ?? [];
        foreach ($blkItems as $bItem) {
            $bStart = slot_to_minutes((string) ($bItem['slot'] ?? $bItem));
            $bEnd = $bStart + 60;
            if ($candStart < $bEnd && $candEnd > $bStart) {
                fail('Khung giờ ' . $startSlot . ' có ngày đang bị chủ sân khóa trong chu kỳ bạn chọn.');
            }
        }

        $spaceType = $court['sport'] === 'badminton' ? 'indoor' : 'outdoor';
        $price = court_price_calc($court, $startSlot, $duration, '', $spaceType, 'recurring', 1);
        $id = uid('rec-');
        q('INSERT INTO recurring_bookings (id, court_id, court_name, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [$id, $court['id'], $court['name'], $court['ownerId'], $u['id'], $u['full_name'] ?: $u['email'], $u['phone'], j($weekdays), $startSlot, $duration, $startDate, $endDate, $price, 'active', mb_substr(in_str('note'), 0, 400)]);
        if ($court['ownerId']) {
            push_notification(
                (int) $court['ownerId'],
                'Yêu cầu lịch cố định mới',
                ($u['full_name'] ?: $u['email']) . ' đăng ký lịch cố định tại ' . $court['name'] . ' lúc ' . $startSlot,
                'booking',
                '/chu-san?tab=bookings',
                'ow_rec:' . $id,
                'owner',
                ['ownerPref' => 'new_booking', 'recurringId' => $id]
            );
        }
        push_notification(
            (int) $u['id'],
            'Đã tạo lịch cố định thành công',
            'Lịch cố định tại ' . $court['name'] . ' (' . $startSlot . ') đã được lưu và gửi tới chủ sân.',
            'booking',
            '/tai-khoan?tab=recurring',
            'cust_rec:' . $id,
            'customer'
        );
        return ['id' => $id];
    },

    'recurring_status' => function () {
        $u = api_require_login();
        $id = in_str('id');
        $status = in_str('status');
        if (!in_array($status, ['active', 'paused', 'cancelled'], true)) fail('Trạng thái không hợp lệ.');
        $row = q_one('SELECT * FROM recurring_bookings WHERE id = ? AND customer_id = ?', [$id, $u['id']]) ?: fail('Không tìm thấy lịch cố định.');
        q('UPDATE recurring_bookings SET status = ? WHERE id = ?', [$status, $row['id']]);
        return true;
    },

    // ---------------- Ví voucher ----------------
    'vouchers' => function () {
        $u = current_user();
        if (!$u) return [];
        $rows = q_all('SELECT * FROM user_vouchers WHERE user_id = ? ORDER BY created_at DESC', [$u['id']]);
        return array_map(fn($r) => [
            'id' => $r['id'], 'code' => $r['code'], 'title' => $r['title'], 'description' => $r['description'],
            'discountType' => $r['discount_type'], 'discountValue' => (int) $r['discount_value'],
            'minOrder' => (int) $r['min_order'], 'source' => $r['source'], 'status' => $r['status'],
            'expiresAt' => $r['expires_at'] ? iso($r['expires_at']) : null, 'createdAt' => iso($r['created_at']),
        ], $rows);
    },

    'voucher_save' => function () {
        $u = api_require_login();
        ensure_sitemap_schema();
        $code = strtoupper(trim(in_str('code')));
        if (!$code) fail('Mã voucher không hợp lệ.');
        $title = in_str('title') ?: ('Mã ưu đãi ' . $code);
        $desc = mb_substr(in_str('description'), 0, 290);
        $dtype = in_array(in_str('discountType'), ['percent', 'amount', 'gift'], true) ? in_str('discountType') : 'percent';
        $dval = in_int('discountValue');
        $minOrder = in_int('minOrder');
        $source = in_array(in_str('source'), ['promo', 'wheel', 'system'], true) ? in_str('source') : 'promo';

        // Bắt đầu đếm ngược thời hạn và số lượng sử dụng ngay khi người dùng bấm lưu mã
        $promo = q_one('SELECT * FROM promotions WHERE UPPER(code) = ?', [$code]);
        if ($promo && !empty($promo['usage_limit'])) {
            $limit = (int) $promo['usage_limit'];
            $claimed = promo_claimed_count($code);
            $alreadySaved = (bool) q_val("SELECT COUNT(*) FROM user_vouchers WHERE user_id = ? AND UPPER(code) = ?", [$u['id'], $code]);
            if (!$alreadySaved && $claimed >= $limit) {
                fail('Mã ưu đãi này đã hết số lượng phát hành (giới hạn ' . $limit . ' lượt).');
            }
        }
        $cdHours = $promo && !empty($promo['countdown_hours']) ? (int) $promo['countdown_hours'] : 24;

        $now = time();
        $expireTs = $now + $cdHours * 3600;

        // Nếu chương trình khuyến mãi có ngày kết thúc sớm hơn thì dùng thời điểm 23:59:59 của ngày đó
        if ($promo && !empty($promo['end_date'])) {
            $campaignEndTs = strtotime($promo['end_date'] . ' 23:59:59');
            if ($campaignEndTs > $now && $campaignEndTs < $expireTs) {
                $expireTs = $campaignEndTs;
            }
        }

        $expires = date('Y-m-d H:i:s', $expireTs);

        q('INSERT INTO user_vouchers (id, user_id, code, title, description, discount_type, discount_value, min_order, source, status, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
           ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), expires_at = VALUES(expires_at), status = "available"',
            [uid('uv-'), $u['id'], $code, $title, $desc, $dtype, $dval, $minOrder, $source, 'available', $expires]);

        $newClaimed = promo_claimed_count($code);
        $savedCount = (int) q_val("SELECT COUNT(*) FROM user_vouchers WHERE UPPER(code) = ?", [$code]);
        $remaining = $promo && !empty($promo['usage_limit']) ? max(0, (int) $promo['usage_limit'] - $newClaimed) : null;

        return [
            'ok' => true,
            'code' => $code,
            'expiresAt' => iso($expires),
            'countdownHours' => $cdHours,
            'countdownSeconds' => max(0, $expireTs - $now),
            'savedCount' => $savedCount,
            'claimedCount' => $newClaimed,
            'remainingCount' => $remaining,
            'usageLimit' => $promo && !empty($promo['usage_limit']) ? (int) $promo['usage_limit'] : null,
        ];
    },

    'wheel_spin' => function () {
        $u = api_require_login();
        $cooldownHours = defined('WHEEL_COOLDOWN_HOURS') ? (int) WHEEL_COOLDOWN_HOURS : 168;
        $cooldown = $cooldownHours * 3600;
        $last = q_one('SELECT * FROM wheel_spins WHERE user_id = ? ORDER BY spun_at DESC LIMIT 1', [$u['id']]);
        if ($last) {
            $nextTs = strtotime($last['spun_at']) + $cooldown;
            if ($nextTs > time()) {
                $rem = $nextTs - time();
                $d = floor($rem / 86400);
                $h = floor(($rem % 86400) / 3600);
                $m = floor(($rem % 3600) / 60);
                $waitText = $d > 0 ? "{$d} ngày {$h} giờ {$m} phút" : "{$h} giờ {$m} phút";
                json_error(
                    "Bạn vừa quay lượt trong tuần này. Vui lòng quay lại sau {$waitText}.",
                    429,
                    ['nextSpinAt' => $nextTs * 1000, 'remainingSec' => $rem]
                );
            }
        }
        $code = strtoupper(trim(in_str('code')));
        if (!$code) fail('Mã phần thưởng không hợp lệ.');
        $title = in_str('title') ?: ('Mã ưu đãi ' . $code);
        $desc = mb_substr(in_str('description'), 0, 290);
        $dtype = in_array(in_str('discountType'), ['percent', 'amount', 'gift'], true) ? in_str('discountType') : 'percent';
        $dval = in_int('discountValue');
        $expires = date('Y-m-d H:i:s', time() + 48 * 3600);
        q('INSERT INTO wheel_spins (id, user_id, prize_code, prize_title, prize_desc) VALUES (?,?,?,?,?)',
            [uid('ws-'), $u['id'], $code, $title, $desc]);
        q('INSERT INTO user_vouchers (id, user_id, code, title, description, discount_type, discount_value, min_order, source, status, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
           ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), expires_at = VALUES(expires_at), status = "available"',
            [uid('uv-'), $u['id'], $code, $title, $desc, $dtype, $dval, 0, 'wheel', 'available', $expires]);
        push_notification(
            (int) $u['id'],
            "Chúc mừng trúng {$title} ({$code})!",
            'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.',
            'promo',
            '/tai-khoan?tab=vouchers',
            null,
            'customer',
            ['voucherCode' => $code]
        );
        return [
            'nextSpinAt' => (time() + $cooldown) * 1000,
            'remainingSec' => $cooldown,
            'cooldownHours' => $cooldownHours,
            'code' => $code,
            'title' => $title,
            'desc' => $desc,
            'expiresAt' => iso($expires),
        ];
    },

    // ---------------- Thông báo 3 vai trò ----------------
    'notifications' => function () {
        $u = current_user();
        if (!$u) return ['items' => [], 'unreadCount' => 0, 'scopeCounts' => ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0], 'prefs' => default_notify_prefs()];
        $scope = in_str('scope') ?: 'all';
        $limit = max(1, min(100, in_int('limit', 60)));
        return fetch_user_notifications($u, $scope, $limit, true);
    },

    'notifications_poll' => function () {
        $u = current_user();
        if (!$u) return ['items' => [], 'unreadCount' => 0, 'scopeCounts' => ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0], 'prefs' => default_notify_prefs()];
        $scope = in_str('scope') ?: 'all';
        $res = fetch_user_notifications($u, $scope, 25, false);
        if (session_status() === PHP_SESSION_ACTIVE) @session_write_close();
        return $res;
    },

    'notification_read' => function () {
        $u = api_require_login();
        $id = in_str('id');
        $scope = in_str('scope');
        if ($id === 'all') {
            if ($scope === 'owner' || $scope === 'admin') {
                $prefix = $scope === 'owner' ? '/chu-san%' : '/quan-tri%';
                q("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND (role_scope = ? OR (role_scope = 'all' AND link LIKE ?))", [$u['id'], $scope, $prefix]);
            } elseif ($scope === 'customer') {
                q("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND (role_scope = 'customer' OR (role_scope = 'all' AND link NOT LIKE '/chu-san%' AND link NOT LIKE '/quan-tri%'))", [$u['id']]);
            } else {
                q('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [$u['id']]);
            }
        } else {
            q('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [$id, $u['id']]);
        }
        $res = fetch_user_notifications($u, $scope ?: 'all', 1, false);
        return ['ok' => true, 'unreadCount' => $res['unreadCount'], 'scopeCounts' => $res['scopeCounts']];
    },

    'notification_clear_read' => function () {
        $u = api_require_login();
        $scope = in_str('scope') ?: 'all';
        if ($scope === 'owner' || $scope === 'admin') {
            $prefix = $scope === 'owner' ? '/chu-san%' : '/quan-tri%';
            q("DELETE FROM notifications WHERE user_id = ? AND is_read = 1 AND (role_scope = ? OR (role_scope = 'all' AND link LIKE ?))", [$u['id'], $scope, $prefix]);
        } elseif ($scope === 'customer') {
            q("DELETE FROM notifications WHERE user_id = ? AND is_read = 1 AND (role_scope = 'customer' OR (role_scope = 'all' AND link NOT LIKE '/chu-san%' AND link NOT LIKE '/quan-tri%'))", [$u['id']]);
        } else {
            q('DELETE FROM notifications WHERE user_id = ? AND is_read = 1', [$u['id']]);
        }
        return fetch_user_notifications($u, $scope, 60, false);
    },

    'notification_prefs_save' => function () {
        $u = api_require_login();
        return save_user_notify_prefs((int) $u['id'], input());
    },
]);