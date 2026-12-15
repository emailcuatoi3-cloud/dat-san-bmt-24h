<?php
/**
 * API đánh giá sân: xem đánh giá công khai, gửi đánh giá, chủ sân phản hồi.
 */
require_once __DIR__ . '/../includes/bootstrap.php';

/** Cập nhật điểm trung bình + số lượt đánh giá của sân sau khi có đánh giá mới. */
function refresh_court_rating(string $courtId): void
{ 
    $row = q_one("SELECT COUNT(*) n, AVG(rating) avg FROM reviews WHERE court_id = ? AND moderation_status <> 'hidden'", [$courtId]);
    if ($row && (int) $row['n'] > 0) {
        // Giữ số lượt đánh giá gốc (dữ liệu cũ) cộng thêm số lượt mới trên hệ thống
        q('UPDATE courts SET rating = ? WHERE id = ?', [round((float) $row['avg'], 1), $courtId]);
    }
}

function review_clean_phone(?string $phone): string
{
    return preg_replace('/\D/', '', (string) $phone);
}

/** Kiểm tra đơn đặt sân có thuộc về người đang thao tác (tài khoản, mã đơn trên thiết bị hoặc chữ ký email mời đánh giá) hay không. */
function viewer_owns_booking(array $b, ?array $u, array $codes, string $reviewSig = ''): bool
{
    if ($reviewSig !== '' && function_exists('booking_review_token')) {
        $expected = booking_review_token($b);
        if ($expected !== '' && hash_equals($expected, $reviewSig)) {
            return true;
        }
    }
    $code = strtoupper(trim((string) ($b['code'] ?? '')));
    $codes = array_map(fn($c) => strtoupper(trim((string) $c)), $codes);
    if ($u) {
        if ($b['customer_id'] !== null && (int) $b['customer_id'] === (int) $u['id']) return true;
        $uPhone = review_clean_phone($u['phone'] ?? '');
        $bPhone = review_clean_phone($b['customer_phone'] ?? '');
        if ($uPhone !== '' && $bPhone !== '' && $uPhone === $bPhone) return true;
        $uEmail = mb_strtolower(trim((string) ($u['email'] ?? '')));
        $bEmail = mb_strtolower(trim((string) ($b['customer_email'] ?? '')));
        if ($uEmail !== '' && $bEmail !== '' && $uEmail === $bEmail) return true;
    }
    if ($b['customer_id'] === null && $code !== '' && in_array($code, $codes, true)) {
        return true;
    }
    return false;
}

run_api([
    // Đánh giá công khai của một sân (ẩn các đánh giá bị kiểm duyệt)
    'list' => function () {
        $slug = $_GET['slug'] ?? '';
        $rows = q_all(REVIEW_SELECT . " WHERE c.slug = ? AND r.moderation_status <> 'hidden' ORDER BY r.created_at DESC", [$slug]);
        return array_map('map_review', $rows);
    },

    // Kiểm tra người dùng hiện tại đã trải nghiệm sân (có đơn đã hoàn thành chưa đánh giá) hay chưa
    'eligibility' => function () {
        auto_complete_bookings();
        $slug = trim((string) ($_GET['slug'] ?? in_str('slug')));
        $court = find_court($slug);
        if (!$court) fail('Không tìm thấy sân.');

        $u = current_user();
        $codes = array_values(array_unique(array_filter(array_map(
            fn($c) => strtoupper(trim((string) $c)),
            in_arr('codes')
        ))));

        $where = [];
        $params = [$court['id']];
        if ($u) {
            $sub = ['b.customer_id = ?'];
            $params[] = (int) $u['id'];
            $phone = review_clean_phone($u['phone'] ?? '');
            if ($phone !== '') {
                $sub[] = "REPLACE(REPLACE(REPLACE(b.customer_phone, ' ', ''), '-', ''), '.', '') = ?";
                $params[] = $phone;
            }
            if (!empty($u['email'])) {
                $sub[] = 'LOWER(b.customer_email) = ?';
                $params[] = mb_strtolower($u['email']);
            }
            $where[] = '(' . implode(' OR ', $sub) . ')';
        }
        if ($codes) {
            $where[] = '(b.customer_id IS NULL AND b.code IN (' . in_list($codes) . '))';
            $params = array_merge($params, $codes);
        }

        $eligible = [];
        $reviewedCount = 0;
        $upcomingCount = 0;

        if ($where) {
            $sql = "SELECT b.*, r.id AS review_id
                    FROM bookings b
                    LEFT JOIN reviews r ON r.booking_id = b.id
                    WHERE b.court_id = ? AND b.status <> 'cancelled' AND (" . implode(' OR ', $where) . ')
                    ORDER BY b.booking_date DESC, b.start_slot DESC';
            $rows = q_all($sql, $params);
            foreach ($rows as $b) {
                $slots = jd($b['slots']);
                $finished = $b['status'] === 'completed' || ($b['status'] === 'confirmed' && session_ended($b['booking_date'], $slots, $b['start_slot'] ?? null, (int) ($b['duration_minutes'] ?? 0)));
                if ($finished) {
                    if (!empty($b['review_id'])) {
                        $reviewedCount++;
                    } else {
                        $slotLabel = $slots ? ($slots[0] . ' - ' . slot_end(end($slots))) : $b['start_slot'];
                        $dateLabel = date('d/m/Y', strtotime($b['booking_date']));
                        $eligible[] = [
                            'code' => $b['code'],
                            'date' => $b['booking_date'],
                            'dateLabel' => $dateLabel,
                            'slotLabel' => $slotLabel,
                            'label' => "{$b['code']} · {$dateLabel} ({$slotLabel})",
                        ];
                    }
                } elseif (in_array($b['status'], ['pending', 'confirmed'], true) && !is_expired_hold($b)) {
                    $upcomingCount++;
                }
            }
        }

        return [
            'canReview' => count($eligible) > 0,
            'eligibleBookings' => $eligible,
            'alreadyReviewed' => count($eligible) === 0 && $reviewedCount > 0,
            'hasUpcoming' => $upcomingCount > 0,
            'loggedIn' => (bool) $u,
        ];
    },

    'submit' => function () {
        auto_complete_bookings();
        $code = strtoupper(in_str('bookingCode'));
        $slug = in_str('courtSlug');
        $rating = in_int('rating');
        $comment = mb_substr(in_str('comment'), 0, 500);
        $tags = array_values(array_slice(array_filter(in_arr('tags'), 'is_string'), 0, 4));
        $codes = array_values(array_filter(in_arr('codes'), 'is_string'));

        if ($rating < 1 || $rating > 5) fail('Hãy chọn số sao cho lượt chơi này (từ 1 đến 5 sao).');
        if (mb_strlen($comment) < 5) fail('Vui lòng chia sẻ thêm vài dòng cảm nhận (ít nhất 5 ký tự).');
        if (!$code) fail('Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi tại sân mới có thể đánh giá.');

        $b = q_one('SELECT * FROM bookings WHERE code = ?', [$code]);
        if (!$b) fail('Không tìm thấy đơn đặt sân hợp lệ để đánh giá.');

        if ($slug) {
            $court = find_court($slug);
            if (!$court || $b['court_id'] !== $court['id']) {
                fail('Đơn đặt sân này không thuộc sân bạn đang xem.');
            }
        }

        $u = current_user();
        $reviewSig = trim(in_str('reviewSig'));
        if (!viewer_owns_booking($b, $u, $codes, $reviewSig)) {
            if ($b['customer_id'] !== null && !$u) {
                fail('Vui lòng đăng nhập đúng tài khoản đã đặt sân để gửi đánh giá.');
            }
            fail('Bạn không có quyền đánh giá cho đơn đặt sân này.');
        }

        $slots = jd($b['slots']);
        if ($b['status'] === 'cancelled' || is_expired_hold($b)) {
            fail('Đơn này đã bị hủy nên không thể đánh giá. Bạn đặt lượt chơi mới để chia sẻ cảm nhận nhé.');
        }
        $finished = $b['status'] === 'completed' || ($b['status'] === 'confirmed' && session_ended($b['booking_date'], $slots, $b['start_slot'] ?? null, (int) ($b['duration_minutes'] ?? 0)));
        if (!$finished) {
            fail('Bạn chỉ có thể đánh giá sau khi đã trải nghiệm (lượt chơi kết thúc). Hãy quay lại sau giờ chơi nhé.');
        }
        if (q_val('SELECT id FROM reviews WHERE booking_id = ?', [$b['id']])) {
            fail('Đơn này đã được đánh giá rồi. Cảm ơn bạn đã chia sẻ cùng cộng đồng.');
        }

        $id = uid('rv-');
        $label = $slots ? $slots[0] . ' - ' . slot_end(end($slots)) . ' · ' . count($slots) . ' giờ' : 'Lượt chơi đã hoàn thành';
        $reviewerName = $b['customer_name'] ?: 'Khách chơi';
        q('INSERT INTO reviews (id, booking_id, booking_code, court_id, customer_name, booking_label, rating, comment, tags) VALUES (?,?,?,?,?,?,?,?,?)',
            [$id, $b['id'], $b['code'], $b['court_id'], $reviewerName, $label, $rating, $comment, j($tags)]);
        refresh_court_rating($b['court_id']);

        $courtRow = q_one('SELECT id, owner_id, name, slug FROM courts WHERE id = ?', [$b['court_id']]);
        if (!empty($courtRow['owner_id'])) {
            push_notification(
                (int) $courtRow['owner_id'],
                "Đánh giá mới {$rating}★ tại {$courtRow['name']}",
                "{$reviewerName}: \"" . mb_substr($comment, 0, 120) . '"',
                'review',
                '/chu-san?tab=customers&sub=reviews',
                'ow_rev:' . $id,
                'owner',
                ['ownerPref' => 'review', 'reviewId' => $id, 'courtId' => $courtRow['id'], 'rating' => $rating]
            );
        }
        if (!empty($courtRow)) {
            notify_admins(
                "Đánh giá mới {$rating}★ cần kiểm duyệt",
                "{$reviewerName} vừa đánh giá {$courtRow['name']}: \"" . mb_substr($comment, 0, 120) . '"',
                'review',
                '/quan-tri?tab=moderation',
                'adm_rev:' . $id,
                ['reviewId' => $id, 'courtId' => $courtRow['id'], 'rating' => $rating],
                'moderation'
            );
        }

        $savedReviewRow = q_one(REVIEW_SELECT . ' WHERE r.id = ?', [$id]);
        require_once __DIR__ . '/../includes/mailer.php';
        @send_review_submitted_emails(
            $savedReviewRow ?: [
                'id' => $id,
                'customer_name' => $reviewerName,
                'booking_label' => $label,
                'rating' => $rating,
                'comment' => $comment,
                'tags' => $tags,
            ],
            $b,
            $courtRow ?: []
        );

        return map_review($savedReviewRow);
    },

    // Mã đơn (trong danh sách) đã được đánh giá — để ẩn nút đánh giá lần 2
    'reviewed_codes' => function () {
        $codes = array_values(array_filter(in_arr('codes'), 'is_string'));
        if (!$codes) return [];
        return array_column(q_all('SELECT booking_code FROM reviews WHERE booking_id IS NOT NULL AND booking_code IN (' . in_list($codes) . ')', $codes), 'booking_code');
    },

    // Gửi báo cáo / khiếu nại (User & Chủ sân)
    'report_submit' => function () {
        $u = current_user();
        $targetType = in_str('targetType', 'review');
        if (!in_array($targetType, ['review', 'court', 'account', 'booking'], true)) {
            fail('Loại đối tượng khiếu nại chưa đúng.');
        }
        $targetId = trim(in_str('targetId'));
        $targetLabel = mb_substr(trim(in_str('targetLabel')), 0, 200);
        $reason = mb_substr(trim(in_str('reason')), 0, 255);
        $detail = trim(in_str('detail'));
        $severity = in_array(in_str('severity'), ['low', 'medium', 'high'], true) ? in_str('severity') : 'medium';
        $name = mb_substr(trim(in_str('reporterName')), 0, 120);
        $contact = mb_substr(trim(in_str('reporterContact')), 0, 160);

        if ($u) {
            if (!$name) $name = $u['full_name'] ?: $u['email'];
            if (!$contact) $contact = $u['phone'] ?: $u['email'];
        }

        if (mb_strlen($reason) < 3) fail('Vui lòng chọn hoặc nhập lý do khiếu nại.');
        if (!$contact) fail('Vui lòng nhập số điện thoại hoặc email liên hệ để nhận phản hồi từ quản trị viên.');

        // Kiểm tra trùng lặp gần đây
        if ($targetId) {
            $dup = q_val("SELECT id FROM reports WHERE target_type = ? AND target_id = ? AND reporter_contact = ? AND status IN ('open','reviewing') AND created_at > NOW() - INTERVAL 10 MINUTE", [$targetType, $targetId, $contact]);
            if ($dup) fail('Bạn vừa gửi khiếu nại cho nội dung này rồi. Ban Quản trị đang xem xét.');
        }

        $id = uid('rp-');
        if ($targetLabel === '') $targetLabel = 'Khiếu nại chung';
        q("INSERT INTO reports (id, target_type, target_id, target_label, reporter_name, reporter_contact, reason, detail, severity, status) VALUES (?,?,?,?,?,?,?,?,?,'open')",
            [$id, $targetType, $targetId, $targetLabel, $name ?: 'Khách hàng', $contact, $reason, $detail, $severity]);

        if (function_exists('notify_admins')) {
            notify_admins(
                'Khiếu nại mới: ' . $reason,
                ($name ?: 'Khách hàng') . ' · ' . $targetLabel . ($detail ? ': ' . mb_substr($detail, 0, 120) : ''),
                'system',
                '/quan-tri?tab=moderation&sub=reports',
                null,
                ['kind' => 'report', 'reportId' => $id],
                'moderation'
            );
        }

        return ['ok' => true, 'id' => $id];
    },
]);
