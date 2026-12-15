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

/** Điều kiện SQL lấy các đơn "của tôi": theo tài khoản / số điện thoại / mã vé trên thiết bị. */
function my_scope(array $codes): array
{
    $codes = array_values(array_unique(array_filter(array_map(fn($c) => strtoupper(trim((string) $c)), $codes))));
    $where = [];
    $params = [];
    if ($codes) {
        $where[] = 'b.code IN (' . in_list($codes) . ')';
        $params = $codes;
    }
    if ($u = current_user()) {
        $where[] = 'b.customer_id = ?';
        $params[] = $u['id'];
        $phone = preg_replace('/\D/', '', $u['phone']);
        if ($phone) {
            $where[] = "REPLACE(b.customer_phone, ' ', '') = ?";
            $params[] = $phone;
        }
    }
    return [$where ? '(' . implode(' OR ', $where) . ')' : '0', $params];
}

function owns_booking(array $b, array $codes): bool
{
    $u = current_user();
    if (in_array($b['code'], array_map('strtoupper', $codes), true)) return true;
    if (!$u) return false;
    return (int) $b['customer_id'] === (int) $u['id'] || preg_replace('/\D/', '', $b['customer_phone']) === preg_replace('/\D/', '', $u['phone']);
}

run_api([
    'bookings' => function () {
        auto_cancel_expired_holds();
        auto_complete_bookings();
        [$where, $params] = my_scope(in_arr('codes'));
        $rows = q_all(BOOKING_SELECT . " WHERE b.source = 'online' AND $where ORDER BY b.created_at DESC, b.booking_date DESC", $params);
        $list = array_map('map_booking', $rows);
        $codes = array_column($list, 'code');
        $reviewed = $codes ? array_column(q_all('SELECT booking_code FROM reviews WHERE booking_id IS NOT NULL AND booking_code IN (' . in_list($codes) . ')', $codes), 'booking_code') : [];
        $reportsMap = [];
        if ($codes) {
            $rps = q_all("SELECT target_id, status, reason, resolution_note, resolved_at FROM reports WHERE target_type = 'booking' AND target_id IN (" . in_list($codes) . ")", $codes);
            foreach ($rps as $rp) {
                $reportsMap[$rp['target_id']] = $rp;
            }
        }
        return ['bookings' => $list, 'reviewed' => $reviewed, 'reports' => $reportsMap];
    },

    'lookup' => function () {
        $code = strtoupper(in_str('code'));
        $phone = preg_replace('/\s/', '', in_str('phone'));
        $row = q_one(BOOKING_SELECT . ' WHERE b.code = ?', [$code]);
        if (!$row) fail('Không tìm thấy đơn với mã này. Bạn kiểm tra lại mã in trên vé điện tử nhé.');
        if (preg_replace('/\s/', '', $row['customer_phone']) !== $phone) fail('Số điện thoại không khớp với đơn đặt sân này. Vui lòng thử lại.');
        $res = map_booking($row);
        $res['report'] = q_one("SELECT id, status, reason, resolution_note, resolved_at FROM reports WHERE target_type = 'booking' AND target_id = ? ORDER BY created_at DESC LIMIT 1", [$code]);
        return $res;
    },

    'cancel' => function () {
        $row = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]);
        if (!$row || !owns_booking($row, in_arr('codes'))) fail('Không tìm thấy đơn của bạn.');
        if (!in_array($row['status'], ['pending', 'confirmed'], true)) fail('Đơn này không còn hiệu lực để hủy.');
        if (!empty($row['checked_in_at'])) fail('Bạn đã check-in nhận sân nên không thể hủy đơn này.');
        $start = strtotime($row['booking_date'] . ' ' . $row['start_slot']);
        if ($start - time() < CANCEL_CUTOFF_HOURS * 3600) {
            fail('Đã qua mốc hủy ' . CANCEL_CUTOFF_HOURS . ' giờ — vui lòng gọi ' . HOTLINE . ' để chủ sân hỗ trợ.');
        }
        $reason = mb_substr(in_str('reason'), 0, 250) ?: 'Khách hàng đã hủy đơn';
        ensure_sitemap_schema();
        restore_booking_extras_stock($row['id']);

        $hasDeposit = in_array($row['payment_status'], ['paid', 'deposit_paid', 'deposit_claimed'], true);
        $refundAmount = 0;
        $refundInfoJson = null;
        $bankInfo = '';
        $nextPaymentStatus = $row['payment_status'];

        if ($hasDeposit) {
            $refundAmount = $row['payment_status'] === 'paid'
                ? (int) $row['total_price']
                : ((int) $row['deposit_amount'] ?: calc_deposit((int) $row['total_price']));
            $bankBin = preg_replace('/\D/', '', in_str('refundBankBin'));
            $bank = mb_substr(in_str('refundBank'), 0, 80);
            $acc = preg_replace('/\s+/', '', mb_substr(in_str('refundAccount'), 0, 60));
            $accName = mb_strtoupper(mb_substr(in_str('refundName'), 0, 120));
            $qrImage = save_refund_qr_image(in_str('refundQrImage'));
            $bankInfo = trim($bank . ' ' . $acc . ($accName ? " ({$accName})" : ''));
            if ($bankInfo === '' && $qrImage !== '') {
                $bankInfo = 'đã gửi ảnh mã QR nhận hoàn';
            } elseif ($qrImage !== '') {
                $bankInfo .= ' + ảnh mã QR';
            }
            $nextPaymentStatus = 'refund_pending';
            $refundInfoJson = j([
                'bankBin' => $bankBin,
                'bankName' => $bank,
                'bankAccount' => $acc,
                'bankHolder' => $accName ?: ($row['customer_name'] ?: 'Khách hàng'),
                'qrImage' => $qrImage,
                'amount' => $refundAmount,
                'status' => 'pending',
                'requestedAt' => date('c'),
            ]);
        }

        $logDetail = $hasDeposit
            ? ($reason . ' — Chờ chủ sân hoàn tiền cọc thủ công: ' . number_format($refundAmount, 0, ',', '.') . 'đ' . ($bankInfo ? " ({$bankInfo})" : ''))
            : $reason;
        $newLog = append_booking_log($row['action_log'] ?? '[]', $row['customer_name'] ?: 'Khách hàng', 'Khách tự hủy đơn', $logDetail);
        q(
            "UPDATE bookings SET status = 'cancelled', payment_status = ?, refund_info = COALESCE(?, refund_info), cancel_reason = ?, cancelled_by = 'customer', action_log = ? WHERE id = ?",
            [$nextPaymentStatus, $refundInfoJson, $reason, $newLog, $row['id']]
        );
        q("UPDATE recurring_bookings SET status = 'cancelled' WHERE note LIKE ?", ['%Đơn gốc: ' . $row['code'] . '%']);

        $custUid = resolve_booking_customer_id($row);
        if (!$custUid && ($cu = current_user())) {
            $custUid = (int) $cu['id'];
        }
        if ($custUid > 0) {
            push_notification(
                $custUid,
                $hasDeposit ? ('Đã hủy đơn #' . $row['code'] . ' — Chờ hoàn cọc') : ('Đã hủy đơn đặt sân #' . $row['code']),
                $hasDeposit
                    ? ('Đơn tại ' . ($row['court_name'] ?: 'sân thể thao') . ' đã hủy. Chủ sân sẽ hoàn cọc ' . number_format($refundAmount, 0, ',', '.') . 'đ cho bạn.')
                    : ('Đơn tại ' . ($row['court_name'] ?: 'sân thể thao') . ' ngày ' . date('d/m/Y', strtotime($row['booking_date'])) . ' đã được hủy thành công.'),
                $hasDeposit ? 'payment' : 'booking',
                '/don-dat-san/' . $row['code'],
                'cust_cancel:' . $row['code'],
                'customer',
                ['kind' => 'booking_cancelled', 'bookingId' => $row['id'], 'bookingCode' => $row['code'], 'amount' => $refundAmount]
            );
        }

        $court = q_one('SELECT owner_id, name FROM courts WHERE id = ?', [$row['court_id']]);
        $ownerId = (int) ($court['owner_id'] ?? 0);
        if ($ownerId > 0) {
            push_notification(
                $ownerId,
                $hasDeposit ? ('Khách hủy sân — Chờ hoàn cọc #' . $row['code']) : ('Khách hủy đơn #' . $row['code']),
                $hasDeposit
                    ? (($row['customer_name'] ?: 'Khách') . ' đã hủy đơn ngày ' . date('d/m/Y', strtotime($row['booking_date'])) . '. Vui lòng hoàn cọc thủ công ' . number_format($refundAmount, 0, ',', '.') . 'đ' . ($bankInfo ? " về {$bankInfo}" : '') . '.')
                    : (($row['customer_name'] ?: 'Khách') . ' đã hủy đơn ngày ' . date('d/m/Y', strtotime($row['booking_date'])) . '. Lý do: ' . $reason),
                $hasDeposit ? 'payment' : 'booking',
                '/chu-san?tab=bookings',
                'ow_cancel:' . $row['code'],
                'owner',
                ['ownerPref' => 'cancel', 'kind' => 'booking_cancelled', 'bookingId' => $row['id'], 'bookingCode' => $row['code'], 'courtId' => $row['court_id'], 'amount' => $refundAmount]
            );
        }
        if ($hasDeposit) {
            notify_admins(
                'Yêu cầu hoàn cọc mới #' . $row['code'],
                ($row['customer_name'] ?: 'Khách') . ' hủy đơn tại ' . ($row['court_name'] ?: 'sân') . ' — Chờ hoàn cọc ' . number_format($refundAmount, 0, ',', '.') . 'đ.',
                'payment',
                '/quan-tri?tab=payments&sub=refunds',
                'adm_refund:' . $row['code'],
                ['kind' => 'refund_pending', 'bookingId' => $row['id'], 'bookingCode' => $row['code'], 'amount' => $refundAmount],
                'payments'
            );
        }

        // Không tự động tạo phiếu đã hoàn cọc — chuyển sang trạng thái chờ chủ sân hoàn tiền cọc thủ công.

        ws_emit_booking((string) $row['court_id'], (string) $row['booking_date'], (string) $row['code'], 'cancelled', $nextPaymentStatus, 'booking_cancelled');
        $mapped = map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$row['id']]));
        require_once __DIR__ . '/../includes/mailer.php';
        @send_booking_status_email($mapped, 'cancelled', $reason, 'customer');
        @send_owner_booking_email($mapped, 'cancelled', $reason);

        return $mapped;
    },

    'invoices' => function () {
        [$where, $params] = my_scope(in_arr('codes'));
        return invoices_where("b.source = 'online' AND $where", $params);
    },

    'favorites' => function () {
        $u = api_require_login();
        return favorite_courts_for(jd($u['favorites']));
    },

    'toggle_favorite' => function () {
        $u = api_require_login();
        $slug = in_str('slug');
        if (!find_court($slug)) fail('Không tìm thấy sân.');
        $fav = jd($u['favorites']);
        $added = !in_array($slug, $fav, true);
        $fav = $added ? array_merge($fav, [$slug]) : array_values(array_diff($fav, [$slug]));
        $fav = array_values($fav);
        q('UPDATE users SET favorites = ? WHERE id = ?', [j($fav), $u['id']]);
        return ['favorites' => $fav, 'added' => $added, 'favoriteCourts' => favorite_courts_for($fav)];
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
            ? q_all("SELECT * FROM recurring_bookings WHERE customer_id = ? OR REPLACE(customer_phone, ' ', '') = ? ORDER BY created_at DESC", [$u['id'], $phone])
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

        $subList = !empty($court['subCourts']) && is_array($court['subCourts']) ? $court['subCourts'] : ['Sân 1', 'Sân 2', 'Sân 3'];
        $reqSub = in_str('subCourt');
        $subCourt = ($reqSub !== '' && in_array($reqSub, $subList, true)) ? $reqSub : $subList[0];
        $defaultSub = $subList[0];

        // Kiểm tra trùng lịch trên toàn bộ chu kỳ ngày cố định
        $rangeEndExclusive = date('Y-m-d', strtotime($endDate . ' +1 day'));
        $rangeAvail = recurring_range_availability($startDate, $rangeEndExclusive, $weekdays);
        $candStart = slot_to_minutes($startSlot);
        $candEnd = $candStart + $duration;
        $occItems = $rangeAvail['occupiedDetails'][$court['id']] ?? [];
        foreach ($occItems as $it) {
            $itSub = !empty($it['subCourt']) ? $it['subCourt'] : $defaultSub;
            if ($itSub !== $subCourt) continue;
            $iStart = isset($it['startMin']) ? (int) $it['startMin'] : slot_to_minutes((string) $it['slot']);
            $iEnd = isset($it['endMin']) ? (int) $it['endMin'] : ($iStart + 60);
            if ($candStart < $iEnd && $candEnd > $iStart) {
                fail("Khung giờ {$startSlot} ({$subCourt}) bị trùng lịch vào một số ngày trong chu kỳ bạn chọn. Vui lòng chọn sân hoặc khung giờ khác.");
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
        q('INSERT INTO recurring_bookings (id, court_id, court_name, sub_court, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [$id, $court['id'], "{$court['name']} ({$subCourt})", $subCourt, $court['ownerId'], $u['id'], $u['full_name'] ?: $u['email'], $u['phone'], j($weekdays), $startSlot, $duration, $startDate, $endDate, $price, 'active', mb_substr(in_str('note'), 0, 400)]);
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
        ws_emit_slots($startDate, (string) $court['id'], 'recurring_created');
        return ['id' => $id];
    },

    'recurring_status' => function () {
        $u = api_require_login();
        $id = in_str('id');
        $status = in_str('status');
        if (!in_array($status, ['active', 'paused', 'cancelled'], true)) fail('Trạng thái không hợp lệ.');
        $row = q_one('SELECT * FROM recurring_bookings WHERE id = ? AND customer_id = ?', [$id, $u['id']]) ?: fail('Không tìm thấy lịch cố định.');
        q('UPDATE recurring_bookings SET status = ? WHERE id = ?', [$status, $row['id']]);
        ws_emit_slots((string) ($row['start_date'] ?: date('Y-m-d')), (string) $row['court_id'], 'recurring_updated');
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

    'voucher_delete' => function () {
        $u = api_require_login();
        $id = in_str('id');
        if (!$id) fail('Thiếu mã voucher cần xóa.');
        $row = q_one('SELECT * FROM user_vouchers WHERE id = ? AND user_id = ?', [$id, $u['id']]) ?: fail('Không tìm thấy voucher trong ví.');
        if (empty($row['expires_at']) || strtotime($row['expires_at']) > time()) {
            fail('Chỉ có thể xóa voucher đã hết hạn.');
        }
        q('DELETE FROM user_vouchers WHERE id = ? AND user_id = ?', [$id, $u['id']]);
        return true;
    },

    'voucher_clear_expired' => function () {
        $u = api_require_login();
        q('DELETE FROM user_vouchers WHERE user_id = ? AND expires_at IS NOT NULL AND expires_at <= NOW()', [$u['id']]);
        return true;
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
           ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), discount_type = VALUES(discount_type),
               discount_value = VALUES(discount_value), min_order = VALUES(min_order), expires_at = VALUES(expires_at), status = "available"',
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
        $config = wheel_config();
        if (!$config['enabled']) fail('Vòng quay ưu đãi đang tạm dừng.');
        $cooldownHours = $config['cooldownHours'];
        $cooldown = $cooldownHours * 3600;
        $available = array_values(array_filter($config['prizes'], fn($prize) => !empty($prize['active']) && (int) ($prize['weight'] ?? 0) > 0));
        $totalWeight = array_sum(array_map(fn($prize) => (int) $prize['weight'], $available));
        if ($totalWeight < 1) fail('Vòng quay hiện chưa có phần thưởng khả dụng.');
        $roll = random_int(1, $totalWeight);
        $prize = null;
        foreach ($available as $candidate) {
            $roll -= (int) $candidate['weight'];
            if ($roll <= 0) {
                $prize = $candidate;
                break;
            }
        }
        if (!$prize) fail('Không thể chọn phần thưởng. Vui lòng thử lại.');

        $code = $prize['code'];
        $title = $prize['title'];
        $desc = mb_substr($prize['desc'], 0, 290);
        $dtype = $prize['type'];
        $dval = (int) $prize['value'];
        $minOrder = (int) $prize['minOrder'];
        $spinId = uid('ws-');
        $expires = date('Y-m-d H:i:s', time() + 48 * 3600);
        $pdo = db();
        $pdo->beginTransaction();
        try {
            q_val('SELECT id FROM users WHERE id = ? FOR UPDATE', [$u['id']]);
            $last = q_one('SELECT * FROM wheel_spins WHERE user_id = ? ORDER BY spun_at DESC LIMIT 1', [$u['id']]);
            if ($last) {
                $nextTs = strtotime($last['spun_at']) + $cooldown;
                if ($nextTs > time()) {
                    $rem = $nextTs - time();
                    $d = floor($rem / 86400);
                    $h = floor(($rem % 86400) / 3600);
                    $m = floor(($rem % 3600) / 60);
                    $waitText = $d > 0 ? "{$d} ngày {$h} giờ {$m} phút" : "{$h} giờ {$m} phút";
                    $pdo->rollBack();
                    json_error(
                        "Bạn vừa quay lượt. Vui lòng quay lại sau {$waitText}.",
                        429,
                        ['nextSpinAt' => $nextTs * 1000, 'remainingSec' => $rem]
                    );
                }
            }
            q('INSERT INTO wheel_spins (id, user_id, prize_code, prize_title, prize_desc) VALUES (?,?,?,?,?)',
                [$spinId, $u['id'], $code, $title, $desc]);
            q('INSERT INTO user_vouchers (id, user_id, code, title, description, discount_type, discount_value, min_order, source, status, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
               ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), expires_at = VALUES(expires_at), status = "available"',
                [uid('uv-'), $u['id'], $code, $title, $desc, $dtype, $dval, $minOrder, 'wheel', 'available', $expires]);
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
        if (in_int('deferNotify', 0) !== 1) {
            push_notification(
                (int) $u['id'],
                "Chúc mừng trúng {$title} ({$code})!",
                'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.',
                'promo',
                '/tai-khoan?tab=vouchers',
                'wheel_spin:' . $spinId,
                'customer',
                ['voucherCode' => $code]
            );
        }
        return [
            'spinId' => $spinId,
            'nextSpinAt' => (time() + $cooldown) * 1000,
            'remainingSec' => $cooldown,
            'cooldownHours' => $cooldownHours,
            'code' => $code,
            'title' => $title,
            'desc' => $desc,
            'type' => $dtype,
            'value' => $dval,
            'minOrder' => $minOrder,
            'expiresAt' => iso($expires),
        ];
    },

    // Đẩy thông báo trúng thưởng sau khi vòng quay đã dừng hẳn trên giao diện
    'wheel_notify' => function () {
        $u = api_require_login();
        $spinId = trim(in_str('spinId'));
        $spin = $spinId !== ''
            ? q_one('SELECT * FROM wheel_spins WHERE id = ? AND user_id = ?', [$spinId, $u['id']])
            : q_one('SELECT * FROM wheel_spins WHERE user_id = ? ORDER BY spun_at DESC LIMIT 1', [$u['id']]);
        if (!$spin) return ['notified' => false];

        $code = strtoupper((string) $spin['prize_code']);
        $title = (string) ($spin['prize_title'] ?: ('Mã ưu đãi ' . $code));
        $pushed = push_notification(
            (int) $u['id'],
            "Chúc mừng trúng {$title} ({$code})!",
            'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.',
            'promo',
            '/tai-khoan?tab=vouchers',
            'wheel_spin:' . $spin['id'],
            'customer',
            ['voucherCode' => $code]
        );
        return ['notified' => $pushed, 'spinId' => $spin['id']];
    },

    // ---------------- Thông báo 3 vai trò ----------------
    'notifications' => function () {
        $u = current_user();
        if (!$u) {
            if (session_status() === PHP_SESSION_ACTIVE) @session_write_close();
            return ['items' => [], 'unreadCount' => 0, 'scopeCounts' => ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0], 'prefs' => default_notify_prefs()];
        }
        $uid = (int) ($u['id'] ?? 0);
        $sessKey = 'nt_sync_at_' . $uid;
        $lastTs = (int) ($_SESSION[$sessKey] ?? 0);
        $needsSync = (time() - $lastTs) >= 30;
        if ($needsSync) {
            $_SESSION[$sessKey] = time();
        }
        if (session_status() === PHP_SESSION_ACTIVE) @session_write_close();
        $scope = in_str('scope') ?: 'all';
        $limit = max(1, min(100, in_int('limit', 60)));
        return fetch_user_notifications($u, $scope, $limit, $needsSync, !$needsSync);
    },

    'notifications_poll' => function () {
        $u = current_user();
        if (!$u) {
            if (session_status() === PHP_SESSION_ACTIVE) @session_write_close();
            return ['items' => [], 'unreadCount' => 0, 'scopeCounts' => ['all' => 0, 'customer' => 0, 'owner' => 0, 'admin' => 0], 'prefs' => default_notify_prefs()];
        }
        $uid = (int) ($u['id'] ?? 0);
        $sessKey = 'nt_sync_at_' . $uid;
        $lastTs = (int) ($_SESSION[$sessKey] ?? 0);
        $needsSync = (time() - $lastTs) >= 60;
        if ($needsSync) {
            $_SESSION[$sessKey] = time();
        }
        if (session_status() === PHP_SESSION_ACTIVE) @session_write_close();
        $scope = in_str('scope') ?: 'all';
        return fetch_user_notifications($u, $scope, 25, $needsSync, !$needsSync);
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

    'my_reports' => function () {
        $u = current_user();
        $codes = array_values(array_unique(array_filter(array_map(fn($c) => strtoupper(trim((string) $c)), in_arr('codes')))));
        $reportIds = array_values(array_unique(array_filter(array_map(fn($id) => trim((string) $id), in_arr('reportIds')))));

        $where = [];
        $params = [];
        if ($codes) {
            $where[] = "(target_type = 'booking' AND target_id IN (" . in_list($codes) . "))";
            $params = array_merge($params, $codes);
        }
        if ($reportIds) {
            $where[] = 'id IN (' . in_list($reportIds) . ')';
            $params = array_merge($params, $reportIds);
        }
        if ($u) {
            $contacts = array_values(array_unique(array_filter([
                trim((string) ($u['phone'] ?? '')),
                trim((string) ($u['email'] ?? '')),
            ])));
            if ($contacts) {
                $where[] = 'reporter_contact IN (' . in_list($contacts) . ')';
                $params = array_merge($params, $contacts);
            }
            $uPhoneDigits = preg_replace('/\D/', '', (string) ($u['phone'] ?? ''));
            if ($uPhoneDigits !== '') {
                $where[] = "REPLACE(REPLACE(REPLACE(reporter_contact, ' ', ''), '-', ''), '.', '') = ?";
                $params[] = $uPhoneDigits;
            }
        }
        if (!$where) return [];

        $rows = q_all('SELECT id, target_type, target_id, target_label, reason, detail, status, resolution_note, resolved_at, created_at FROM reports WHERE ' . implode(' OR ', $where) . ' ORDER BY created_at DESC LIMIT 50', $params);
        return array_map(fn($r) => [
            'id' => $r['id'],
            'targetType' => $r['target_type'],
            'targetId' => $r['target_id'],
            'targetLabel' => $r['target_label'],
            'reason' => $r['reason'],
            'detail' => (string) $r['detail'],
            'status' => $r['status'],
            'resolutionNote' => (string) $r['resolution_note'],
            'resolvedAt' => $r['resolved_at'] ? iso($r['resolved_at']) : null,
            'createdAt' => iso($r['created_at']),
        ], $rows);
    },
]);