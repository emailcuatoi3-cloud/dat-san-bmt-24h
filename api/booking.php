<?php
/*
 * Module: API Xử lý nghiệp vụ Đặt sân (Mã Minh Hoan - PK04409)
 * - Kiểm tra lịch trống (availability), gợi ý sân tối nay và xác thực mã khuyến mãi
 * - Tính giá theo khung giờ, tạo đơn giữ chỗ 10 phút, chuyển chế độ cọc 30%/100%
 * - Ghi nhận báo chuyển khoản, đối soát tự động cấp vé và hủy giữ chỗ hết hạn
 */
/**
 * API đặt sân của khách: lịch trống, kiểm tra mã giảm giá, giữ sân, báo cọc, tự xác nhận cọc, xem vé.
 * Giá tiền luôn được TÍNH LẠI ở máy chủ, không tin số tiền trình duyệt gửi lên.
 */
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/mailer.php';
ensure_sitemap_schema(); 

function t2m(string $t): int
{
    [$h, $m] = array_map('intval', explode(':', $t) + [0, 0]);
    return $h * 60 + $m;
}

function m2t(int $m): string
{
    return sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60);
}

/** Các khung giờ (mỗi giờ) mà lượt chơi chiếm. */
function slots_in_range(string $start, int $duration): array
{
    $out = [];
    for ($c = t2m($start); $c < t2m($start) + $duration; $c += 60) $out[] = m2t($c);
    return $out;
}

/** Giá mỗi giờ tại một khung giờ theo bảng giá của sân. */
function price_at(array $court, string $slot): int
{
    $m = t2m($slot);
    foreach ($court['priceBands'] as $b) {
        if ($m >= t2m($b['start']) && $m < t2m($b['end'])) return (int) $b['price'];
    }
    return $court['pricePerHour'];
}

/** Tiền sân cho một lượt chơi (tính từng giờ, cộng/trừ theo ma trận đa thuộc tính Đắk Lắk, làm tròn nghìn) — đồng bộ client slotPrice */
function court_price(array $court, string $start, int $duration, string $fieldType = '', string $spaceType = 'outdoor', string $bookingType = 'single', int $sessions = 1): int
{
    $total = 0;
    $remain = $duration;
    $cursor = t2m($start);
    while ($remain > 0) {
        $chunk = min(30, $remain);
        $total += price_at($court, m2t($cursor)) * $chunk / 60;
        $remain -= $chunk;
        $cursor += $chunk;
    }

    // 1. Kích thước sân (Sân 5 người vs Sân 7 người)
    $types = (isset($court['fieldTypes']) && is_array($court['fieldTypes']) && count($court['fieldTypes']) > 0)
        ? $court['fieldTypes']
        : ($court['sport'] === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
    if ($fieldType && in_array($fieldType, $types, true)) {
        $idx = array_search($fieldType, $types, true);
        if ($idx > 0) {
            $step = isset($court['fieldPriceStep']) && is_numeric($court['fieldPriceStep'])
                ? (int) $court['fieldPriceStep']
                : ($court['sport'] === 'football' ? 140000 : 30000);
            $total += (int) (($step * ($duration / 60)) * $idx);
        }
    }

    // 2. Không gian sân (Có mái che: +30k/h tránh mưa dông Đắk Lắk - chỉ áp dụng cho bóng đá ngoài trời nâng cấp mái che)
    if ($spaceType === 'indoor' && ($court['sport'] ?? '') === 'football') {
        $total += (int) (30000 * ($duration / 60));
    }

    // 3. Hình thức đặt (Lịch cố định: giảm 10% tiền sân mỗi buổi)
    if ($bookingType === 'recurring') {
        $total = (int) (round(($total * 0.9) / 1000) * 1000);
    }

    $sessionPrice = (int) (round($total / 1000) * 1000);
    return $sessionPrice * max(1, $sessions);
}

function calc_deposit(int $total): int
{
    return (int) (round($total * DEPOSIT_RATE / 1000) * 1000);
}

if (!function_exists('taken_slots')) {
    /** Các khung giờ đang bận của 1 sân trong 1 ngày (đơn + khóa của chủ sân), có hỗ trợ lọc theo thuộc tính phân loại sân. */
    function taken_slots(string $courtId, string $date, string $excludeId = '', string $fieldType = '', string $spaceType = ''): array
    {
        $details = occupied_slots_details($date, $excludeId)[$courtId] ?? [];
        $occ = [];
        if (!empty($details)) {
            foreach ($details as $item) {
                $matchField = empty($item['fieldType']) || empty($fieldType) || $item['fieldType'] === $fieldType;
                $matchSpace = empty($item['spaceType']) || empty($spaceType) || $item['spaceType'] === $spaceType;
                if ($matchField && $matchSpace) {
                    $occ[] = $item['slot'];
                }
            }
            $occ = array_values(array_unique($occ));
        } else {
            $occ = occupied_slots($date, $excludeId)[$courtId] ?? [];
        }

        $blk = blocked_slots_map($date, [$courtId])[$courtId . ':' . $date] ?? [];
        return array_values(array_unique(array_merge($occ, $blk)));
    }
}

function find_active_promo(string $code): ?array
{
    $upperCode = strtoupper($code);
    $row = q_one("SELECT * FROM promotions WHERE code = ? AND status = 'active'", [$upperCode]);
    $u = current_user();
    $uv = $u ? q_one("SELECT * FROM user_vouchers WHERE user_id = ? AND UPPER(code) = ?", [$u['id'], $upperCode]) : null;

    if ($row) {
        $p = map_promotion($row);
        if ($uv) {
            if ($uv['status'] === 'used') {
                $p['status'] = 'used';
            }
            if ($uv['expires_at']) {
                $p['expiresAt'] = iso($uv['expires_at']);
            }
            $p['isUserVoucher'] = true;
        }
        return $p;
    }

    if ($uv) {
        return [
            'id' => $uv['id'],
            'ownerId' => null,
            'ownerName' => 'Ví cá nhân',
            'code' => strtoupper($uv['code']),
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
            'status' => $uv['status'] === 'used' ? 'used' : 'active',
            'isUserVoucher' => true,
        ];
    }
    return null;
}

function evaluate_booking_promos(array $rawCodes, array $court, string $date, string $start, int $subtotal): array
{
    $codes = parse_promo_codes($rawCodes);
    $applied = [];
    $errors = [];
    $totalDiscount = 0;
    $remaining = max(0, $subtotal);

    foreach ($codes as $code) {
        $promo = find_active_promo($code);
        if (!$promo) {
            $errors[$code] = 'Mã không tồn tại hoặc đã ngừng áp dụng.';
            continue;
        }
        if ($promo['ownerId'] && $court['ownerId'] && (int) $promo['ownerId'] !== (int) $court['ownerId']) {
            $errors[$code] = 'Mã này chỉ áp dụng cho sân của ' . ($promo['ownerName'] ?: 'cơ sở khác') . '.';
            continue;
        }
        $err = promo_check($promo, $date, $start, $subtotal);
        if ($err) {
            $errors[$code] = $err;
            continue;
        }
        if ($remaining <= 0) {
            $errors[$code] = 'Đơn hàng đã đạt mức giảm tối đa, không thể áp thêm mã.';
            continue;
        }
        $rawDiscount = promo_discount($promo, $subtotal);
        $actualDiscount = min($rawDiscount, $remaining);
        if ($actualDiscount <= 0) {
            $errors[$code] = 'Mã chưa giảm được giá trị nào cho đơn này.';
            continue;
        }
        $applied[] = [
            'promotion' => $promo,
            'discount' => $actualDiscount,
        ];
        $remaining -= $actualDiscount;
        $totalDiscount += $actualDiscount;
    }

    return [
        'applied' => $applied,
        'totalDiscount' => $totalDiscount,
        'errors' => $errors,
    ];
}

function booking_by_code(string $code): ?array
{
    $row = q_one(BOOKING_SELECT . ' WHERE b.code = ?', [$code]);
    return $row ? map_booking($row) : null;
}

run_api([
    // Khung giờ đã bị chiếm + khung giờ chủ sân khóa trong 1 ngày (hoặc cả chu kỳ cố định)
    'availability' => function () {
        $date = $_GET['date'] ?? date('Y-m-d');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Ngày không hợp lệ.');
        $res = [
            'occupied' => (object) occupied_slots($date),
            'occupiedDetails' => (object) occupied_slots_details($date),
            'blocked' => (object) blocked_slots_map($date),
        ];
        if (($_GET['bookingType'] ?? '') === 'recurring') {
            $rawWd = (string) ($_GET['weekdays'] ?? '');
            $weekdays = array_values(array_unique(array_filter(array_map('intval', explode(',', $rawWd)), fn($d) => $d >= 1 && $d <= 7)));
            if (empty($weekdays)) {
                $weekdays = [(int) date('N', strtotime($date))];
            }
            $weeks = (int) ($_GET['weeks'] ?? 4);
            if (!in_array($weeks, [4, 8, 12], true)) $weeks = 4;
            $endDate = date('Y-m-d', strtotime("$date + " . ($weeks * 7) . " days"));
            $recAvail = recurring_range_availability($date, $endDate, $weekdays);
            $res['recurringOccupiedDetails'] = (object) $recAvail['occupiedDetails'];
            $res['recurringBlockedDetails'] = (object) $recAvail['blockedDetails'];
        }
        return $res;
    },

    // Sân đang hoạt động + khung giờ tối nay còn trống (dùng cho trợ lý chat)
    'tonight' => function () {
        $date = date('Y-m-d');
        $out = [];
        foreach (public_courts() as $c) {
            if ($c['status'] !== 'active') continue;
            $taken = taken_slots($c['id'], $date);
            $free = array_values(array_filter(['17:00', '18:00', '19:00', '20:00', '21:00'], fn($s) => !in_array($s, $taken, true) && strtotime("$date $s") > time()));
            $out[] = ['id' => $c['id'], 'slug' => $c['slug'], 'name' => $c['name'], 'sport' => $c['sport'], 'area' => $c['area'],
                'image' => $c['image'], 'pricePerHour' => $c['pricePerHour'], 'freeSlots' => $free];
        }
        return $out;
    },

    // Danh sách toàn bộ mã giảm giá đang hoạt động trên hệ thống (và ví cá nhân nếu đăng nhập)
    'promotions' => function () {
        $promos = array_map(function ($r) {
            $p = map_promotion($r);
            $c = strtoupper($p['code']);
            $claimed = promo_claimed_count($c);
            $saved = (int) q_val("SELECT COUNT(*) FROM user_vouchers WHERE UPPER(code) = ?", [$c]);
            $p['savedCount'] = $saved;
            $p['claimedCount'] = $claimed;
            $p['remainingCount'] = $p['usageLimit'] ? max(0, $p['usageLimit'] - $claimed) : null;
            return $p;
        }, q_all("SELECT * FROM promotions WHERE status = 'active' AND end_date >= CURDATE() ORDER BY discount_value DESC, updated_at DESC"));
        $u = current_user();
        if ($u) {
            $uvRows = q_all("SELECT * FROM user_vouchers WHERE user_id = ?", [$u['id']]);
            $uvMap = [];
            foreach ($uvRows as $uv) {
                $uvMap[strtoupper($uv['code'])] = $uv;
            }
            $nowTs = time();
            $filteredPromos = [];
            $existingCodes = [];
            foreach ($promos as $p) {
                $c = strtoupper($p['code']);
                if (isset($uvMap[$c])) {
                    $uv = $uvMap[$c];
                    $isUvExpired = $uv['expires_at'] && strtotime($uv['expires_at']) <= $nowTs;
                    if ($uv['status'] !== 'available' || $isUvExpired) {
                        continue;
                    }
                    $p['expiresAt'] = $uv['expires_at'] ? iso($uv['expires_at']) : null;
                    $p['isUserVoucher'] = true;
                }
                $filteredPromos[] = $p;
                $existingCodes[] = $c;
            }
            $promos = $filteredPromos;

            foreach ($uvMap as $c => $uv) {
                $isUvExpired = $uv['expires_at'] && strtotime($uv['expires_at']) <= $nowTs;
                if ($uv['status'] !== 'available' || $isUvExpired) {
                    continue;
                }
                if (!in_array($c, $existingCodes, true)) {
                    $promos[] = [
                        'id' => $uv['id'],
                        'ownerId' => null,
                        'ownerName' => 'Hệ thống',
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
                        'status' => 'active',
                        'isUserVoucher' => true,
                    ];
                    $existingCodes[] = $c;
                }
            }
        }
        return $promos;
    },

    // Kiểm tra mã giảm giá cho đơn đang đặt (hỗ trợ cộng dồn nhiều mã)
    'check_promo' => function () {
        $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', in_str('code')));
        $existingCodes = parse_promo_codes(in_arr('existingCodes'));
        $court = find_court(in_str('courtSlug'));
        $date = in_str('date');
        $start = in_str('startSlot');
        $duration = in_int('duration', 60);
        $fieldType = in_str('fieldType');
        $spaceType = ($court['sport'] ?? '') === 'badminton' ? 'indoor' : (in_str('spaceType') === 'indoor' ? 'indoor' : 'outdoor');
        $bookingType = in_str('bookingType') === 'recurring' ? 'recurring' : 'single';
        $recurringWeekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('recurringWeekdays')), fn($d) => $d >= 1 && $d <= 7)));
        if ($bookingType === 'recurring' && empty($recurringWeekdays)) {
            $recurringWeekdays = [(int) date('N', strtotime($date))];
        }
        $recurringWeeks = in_int('recurringWeeks', 4);
        if (!in_array($recurringWeeks, [4, 8, 12], true)) $recurringWeeks = 4;
        $sessions = ($bookingType === 'recurring') ? (count($recurringWeekdays) * $recurringWeeks) : 1;

        if (!$code) fail('Vui lòng nhập mã giảm giá.');
        if (in_array($code, $existingCodes, true)) fail('Mã ' . $code . ' đã được áp dụng cho đơn này.');
        if (!$court || !$start) fail('Hãy chọn sân và khung giờ trước khi áp dụng mã.');
        $parsedExtras = resolve_booking_extras(in_arr('extras'), $court);
        $courtFee = court_price($court, $start, $duration, $fieldType, $spaceType, $bookingType, $sessions);
        $subtotal = $courtFee + $parsedExtras['total'];

        $res = evaluate_booking_promos(array_merge($existingCodes, [$code]), $court, $date, $start, $subtotal);
        if (isset($res['errors'][$code])) {
            fail($res['errors'][$code]);
        }
        $added = null;
        foreach ($res['applied'] as $item) {
            if (strtoupper($item['promotion']['code']) === $code) {
                $added = $item;
                break;
            }
        }
        if (!$added) fail('Mã không hợp lệ hoặc không thể áp dụng.');
        return [
            'promotion' => $added['promotion'],
            'discount' => $added['discount'],
            'applied' => $res['applied'],
            'totalDiscount' => $res['totalDiscount'],
        ];
    },

    // Kiểm tra lại danh sách nhiều mã giảm giá khi đơn thay đổi (sân / giờ / dịch vụ)
    'check_promos' => function () {
        $codes = parse_promo_codes(in_arr('codes'));
        $court = find_court(in_str('courtSlug'));
        $date = in_str('date');
        $start = in_str('startSlot');
        $duration = in_int('duration', 60);
        $fieldType = in_str('fieldType');
        $spaceType = ($court['sport'] ?? '') === 'badminton' ? 'indoor' : (in_str('spaceType') === 'indoor' ? 'indoor' : 'outdoor');
        $bookingType = in_str('bookingType') === 'recurring' ? 'recurring' : 'single';
        $recurringWeekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('recurringWeekdays')), fn($d) => $d >= 1 && $d <= 7)));
        if ($bookingType === 'recurring' && empty($recurringWeekdays)) {
            $recurringWeekdays = [(int) date('N', strtotime($date))];
        }
        $recurringWeeks = in_int('recurringWeeks', 4);
        if (!in_array($recurringWeeks, [4, 8, 12], true)) $recurringWeeks = 4;
        $sessions = ($bookingType === 'recurring') ? (count($recurringWeekdays) * $recurringWeeks) : 1;

        if (empty($codes) || !$court || !$start) {
            return ['applied' => [], 'totalDiscount' => 0, 'dropped' => (object) []];
        }
        $parsedExtras = resolve_booking_extras(in_arr('extras'), $court);
        $courtFee = court_price($court, $start, $duration, $fieldType, $spaceType, $bookingType, $sessions);
        $subtotal = $courtFee + $parsedExtras['total'];

        $res = evaluate_booking_promos($codes, $court, $date, $start, $subtotal);
        return [
            'applied' => $res['applied'],
            'totalDiscount' => $res['totalDiscount'],
            'dropped' => (object) $res['errors'],
        ];
    },

    // Tra cứu mã ưu đãi (dùng cho ô nhập mã ưu đãi mới trên trang /uu-dai)
    'lookup_promo' => function () {
        $raw = in_str('code');
        $code = strtoupper(trim(preg_replace('/[^A-Za-z0-9_-]/', '', $raw)));
        if (!$code) fail('Vui lòng nhập mã ưu đãi cần tra cứu.');

        $today = date('Y-m-d');

        // 1. Tìm trong bảng promotions
        $row = q_one('SELECT * FROM promotions WHERE UPPER(code) = ?', [$code]);
        if ($row) {
            $p = map_promotion($row);
            $claimedCount = promo_claimed_count($row['code']);
            $savedCount = (int) q_val("SELECT COUNT(*) FROM user_vouchers WHERE UPPER(code) = ?", [strtoupper($row['code'])]);
            $p['savedCount'] = $savedCount;
            $p['claimedCount'] = $claimedCount;
            $p['remainingCount'] = $p['usageLimit'] ? max(0, $p['usageLimit'] - $claimedCount) : null;
            $isLimitReached = $p['usageLimit'] && $p['usageLimit'] > 0 && $claimedCount >= $p['usageLimit'];

            if ($isLimitReached) {
                return [
                    'found' => true,
                    'promotion' => $p,
                    'state' => 'exhausted',
                    'message' => 'Mã ưu đãi này đã hết số lượng phát hành (tối đa ' . $p['usageLimit'] . ' lượt).',
                ];
            }

            $state = 'active';
            $msg = 'Mã ưu đãi hợp lệ và đang áp dụng!';
            if ($row['status'] === 'paused') {
                $state = 'paused';
                $msg = 'Mã ưu đãi này hiện đang tạm dừng áp dụng.';
            } elseif ($p['startDate'] > $today) {
                $state = 'upcoming';
                $msg = 'Mã ưu đãi sắp mở từ ngày ' . date('d/m/Y', strtotime($p['startDate'])) . '.';
            } elseif ($p['endDate'] < $today) {
                $state = 'expired';
                $msg = 'Mã ưu đãi này đã hết hạn từ ngày ' . date('d/m/Y', strtotime($p['endDate'])) . '.';
            }
            return [
                'found' => true,
                'promotion' => $p,
                'state' => $state,
                'message' => $msg,
            ];
        }

        // 2. Tìm trong ví voucher người dùng trước để giữ nguyên điều kiện lúc trúng quà
        $u = current_user();
        if ($u) {
            $uv = q_one('SELECT * FROM user_vouchers WHERE user_id = ? AND UPPER(code) = ?', [$u['id'], $code]);
            if ($uv) {
                $isExpired = $uv['expires_at'] && strtotime($uv['expires_at']) < time();
                $isUsed = $uv['status'] === 'used';
                $promo = [
                    'id' => $uv['id'],
                    'ownerId' => null,
                    'ownerName' => 'Ví voucher của bạn',
                    'code' => strtoupper($uv['code']),
                    'title' => $uv['title'],
                    'description' => $uv['description'],
                    'discountType' => $uv['discount_type'],
                    'discountValue' => (int) $uv['discount_value'],
                    'maxDiscount' => null,
                    'minOrder' => (int) $uv['min_order'],
                    'startDate' => substr($uv['created_at'], 0, 10),
                    'endDate' => $uv['expires_at'] ? substr($uv['expires_at'], 0, 10) : date('Y-m-d', strtotime('+30 days')),
                    'expiresAt' => $uv['expires_at'] ? iso($uv['expires_at']) : null,
                    'weekdays' => [],
                    'startTime' => '',
                    'endTime' => '',
                    'usageLimit' => 1,
                    'status' => $isUsed ? 'exhausted' : ($isExpired ? 'expired' : 'active'),
                    'isUserVoucher' => true,
                ];
                if ($isUsed) {
                    return [
                        'found' => true,
                        'promotion' => $promo,
                        'state' => 'exhausted',
                        'message' => 'Mã voucher này đã được sử dụng trước đó.',
                    ];
                }
                return [
                    'found' => true,
                    'promotion' => $promo,
                    'state' => $isExpired ? 'expired' : 'active',
                    'message' => $isExpired ? 'Mã ưu đãi trong ví của bạn đã hết hạn.' : 'Mã ưu đãi có trong Ví voucher của bạn và sẵn sàng sử dụng!',
                ];
            }
        }

        // 3. Tìm trong danh mục quà tặng vòng quay cho mã chưa lưu vào ví
        $wheelPrizes = [];
        foreach (wheel_config()['prizes'] as $wheelPrize) {
            $wheelPrizes[$wheelPrize['code']] = [
                'title' => $wheelPrize['title'],
                'discountType' => $wheelPrize['type'],
                'discountValue' => (int) $wheelPrize['value'],
                'minOrder' => (int) $wheelPrize['minOrder'],
                'desc' => $wheelPrize['desc'],
            ];
        }
        if (isset($wheelPrizes[$code])) {
            $wp = $wheelPrizes[$code];
            $promo = [
                'id' => 'wheel-' . strtolower($code),
                'ownerId' => null,
                'ownerName' => 'Vòng quay ưu đãi BMT 24H',
                'code' => $code,
                'title' => $wp['title'],
                'description' => $wp['desc'],
                'discountType' => $wp['discountType'],
                'discountValue' => $wp['discountValue'],
                'maxDiscount' => null,
                'minOrder' => $wp['minOrder'],
                'startDate' => $today,
                'endDate' => date('Y-m-d', strtotime('+30 days')),
                'weekdays' => [],
                'startTime' => '',
                'endTime' => '',
                'usageLimit' => 1,
                'status' => 'active',
                'isWheelPrize' => true,
            ];
            return [
                'found' => true,
                'promotion' => $promo,
                'state' => 'active',
                'message' => 'Mã ưu đãi từ Vòng quay may mắn hợp lệ và sẵn sàng sử dụng!',
            ];
        }

        fail('Mã ưu đãi không tồn tại hoặc đã được sử dụng.');
    },

    // Bước 2 → 3: tạo đơn và giữ sân trong HOLD_MINUTES phút
    'create' => function () {
        $court = find_court(in_str('courtSlug'));
        $date = in_str('date');
        $start = in_str('startSlot');
        $duration = in_int('duration', 60);
        $fieldType = in_str('fieldType');
        $spaceType = ($court['sport'] ?? '') === 'badminton' ? 'indoor' : (in_str('spaceType') === 'indoor' ? 'indoor' : 'outdoor');
        $bookingType = in_str('bookingType') === 'recurring' ? 'recurring' : 'single';
        $name = in_str('name');
        $phone = preg_replace('/\s/', '', in_str('phone'));
        $email = in_str('email');
        $note = mb_substr(in_str('note'), 0, 500);
        $mode = in_str('depositMode') === 'full' ? 'full' : 'deposit';

        if (!$court || $court['status'] !== 'active') fail('Vui lòng chọn sân đang hoạt động.');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || $date < date('Y-m-d')) fail('Ngày chơi không hợp lệ.');
        if (!in_array($duration, [60, 90, 120], true)) fail('Thời lượng không hợp lệ.');
        if (!preg_match('/^\d{2}:\d{2}$/', $start)) fail('Vui lòng chọn khung giờ còn trống trên lưới giờ.');
        if (strtotime("$date $start") <= time()) fail('Khung giờ này đã qua. Vui lòng chọn khung giờ khác.');
        if (t2m($start) < t2m($court['openTime']) || t2m($start) + $duration > t2m($court['closeTime'])) fail('Khung giờ nằm ngoài giờ mở cửa của sân.');
        $len = mb_strlen($name);
        if ($len < 2 || $len > 50) fail('Họ tên cần từ 2 đến 50 ký tự.');
        if (!preg_match('/^0\d{9}$/', $phone)) fail('Số điện thoại phải gồm 10 số và bắt đầu bằng 0.');
        if (!$email) fail('Vui lòng nhập email để nhận thông tin đặt sân.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email chưa đúng định dạng.');

        $types = (isset($court['fieldTypes']) && is_array($court['fieldTypes']) && count($court['fieldTypes']) > 0)
            ? $court['fieldTypes']
            : ($court['sport'] === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
        $actualFieldType = ($fieldType && in_array($fieldType, $types, true)) ? $fieldType : $types[0];
        $subList = !empty($court['subCourts']) && is_array($court['subCourts']) ? $court['subCourts'] : ['Sân 1', 'Sân 2', 'Sân 3'];
        $reqSub = in_str('subCourt');
        $subCourt = ($reqSub !== '' && in_array($reqSub, $subList, true)) ? $reqSub : $subList[0];
        if (($court['sport'] ?? '') === 'badminton') {
            $spaceType = 'indoor';
            $spaceLabel = 'Trong nhà';
        } else {
            $spaceLabel = $spaceType === 'indoor' ? 'Có mái che' : 'Ngoài trời';
        }

        $slots = slots_in_range($start, $duration);
        if ($bookingType !== 'recurring') {
            $clash = slots_conflict($court['id'], $date, $start, $duration, '', $actualFieldType, $spaceType, $subCourt);
            if ($clash) fail("Rất tiếc, {$subCourt} khung giờ " . implode(', ', $clash) . ' vừa có khách khác đặt trước. Vui lòng chọn sân hoặc khung giờ khác.');
        }

        $recurringWeekdays = array_values(array_unique(array_filter(array_map('intval', in_arr('recurringWeekdays')), fn($d) => $d >= 1 && $d <= 7)));
        if ($bookingType === 'recurring' && empty($recurringWeekdays)) {
            $recurringWeekdays = [(int) date('N', strtotime($date))];
        }
        sort($recurringWeekdays);
        $recurringWeeks = in_int('recurringWeeks', 4);
        if (!in_array($recurringWeeks, [4, 8, 12], true)) $recurringWeeks = 4;
        $sessions = ($bookingType === 'recurring') ? (count($recurringWeekdays) * $recurringWeeks) : 1;

        if ($bookingType === 'recurring') {
            $curTs = strtotime($date);
            $endTs = strtotime("$date + " . ($recurringWeeks * 7) . " days");
            $clashedDays = [];
            while ($curTs < $endTs) {
                $checkDate = date('Y-m-d', $curTs);
                $checkIsoDay = (int) date('N', $curTs);
                if (in_array($checkIsoDay, $recurringWeekdays, true)) {
                    $dayClash = slots_conflict($court['id'], $checkDate, $start, $duration, '', $actualFieldType, $spaceType, $subCourt);
                    if (!empty($dayClash)) {
                        $clashedDays[] = date('d/m/Y', $curTs) . " (" . implode(', ', $dayClash) . ")";
                        if (count($clashedDays) >= 3) break;
                    }
                }
                $curTs = strtotime('+1 day', $curTs);
            }
            if (!empty($clashedDays)) {
                fail("Lịch cố định {$subCourt} bị trùng khung giờ vào ngày: " . implode(', ', $clashedDays) . '. Vui lòng chọn sân, khung giờ hoặc thứ khác.');
            }
        }

        $daysMap = [1 => 'Thứ 2', 2 => 'Thứ 3', 3 => 'Thứ 4', 4 => 'Thứ 5', 5 => 'Thứ 6', 6 => 'Thứ 7', 7 => 'Chủ Nhật'];
        $daysLabel = implode(', ', array_map(fn($d) => $daysMap[$d] ?? "T$d", $recurringWeekdays));
        $bookingLabel = $bookingType === 'recurring' ? "Cố định {$daysLabel} ({$sessions} buổi)" : 'Theo buổi';
        $courtNameWithAttrs = "{$court['name']} ({$subCourt} - {$actualFieldType} - {$spaceLabel} - {$bookingLabel})";

        $parsedExtras = resolve_booking_extras(in_arr('extras'), $court);
        $extrasTotal = $parsedExtras['total'];
        $courtFee = court_price($court, $start, $duration, $actualFieldType, $spaceType, $bookingType, $sessions);
        $subtotal = $courtFee + $extrasTotal;
        $discount = 0;
        $promoCode = null;
        $rawPromoCodes = in_arr('promoCodes');
        if (empty($rawPromoCodes)) {
            $rawPromoCodes = parse_promo_codes(in_str('promoCode'));
        }
        if (!empty($rawPromoCodes)) {
            $promoRes = evaluate_booking_promos($rawPromoCodes, $court, $date, $start, $subtotal);
            $discount = $promoRes['totalDiscount'];
            $appliedCodes = array_map(fn($x) => $x['promotion']['code'], $promoRes['applied']);
            $promoCode = !empty($appliedCodes) ? implode(', ', $appliedCodes) : null;
        }
        $total = max(0, $subtotal - $discount);
        $deposit = $mode === 'full' ? $total : calc_deposit($total);
        $u = current_user();

        $id = uid('cb-');
        $bookingCode = 'BMT' . date('Ymd') . '-' . random_int(1000, 9999);
        while (q_val('SELECT id FROM bookings WHERE code = ?', [$bookingCode])) $bookingCode = 'BMT' . date('Ymd') . '-' . random_int(1000, 9999);

        $bookingNote = $note ?: '';
        if ($bookingType === 'recurring') {
            $endDate = date('Y-m-d', strtotime("$date + " . ($recurringWeeks * 7) . " days"));
            $recTag = "[Lịch cố định: {$daysLabel} ({$sessions} buổi / {$recurringWeeks} tuần) từ {$date} đến {$endDate} | {$actualFieldType} - {$spaceLabel}]";
            $bookingNote = trim(($bookingNote ? $bookingNote . ' | ' : '') . $recTag);
        }

        $initLog = append_booking_log('[]', $name ?: 'Khách hàng', 'Tạo yêu cầu đặt sân', "{$subCourt} · {$actualFieldType} · {$spaceLabel} · {$bookingLabel}");
        q('INSERT INTO bookings (id, code, source, court_id, court_name, sub_court, sport, area, image, customer_id, customer_name, customer_phone, customer_email,
             booking_date, start_slot, duration_minutes, slots, unit_price, base_total, discount_amount, promo_code, total_price, deposit_amount, extras,
             payment_method, payment_status, status, approved_at, hold_expires_at, note, action_log)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [
            $id, $bookingCode, 'online', $court['id'], $courtNameWithAttrs, $subCourt, $court['sport'], $court['area'], $court['image'], $u['id'] ?? null,
            $name, $phone, $email ?: null, $date, $start, $duration, j($slots), $court['pricePerHour'], $subtotal, $discount, $promoCode,
            $total, $deposit, j($parsedExtras['items']),
            $mode === 'full' ? 'vietqr-full' : 'vietqr-deposit', 'unpaid', 'pending', null, null, $bookingNote ?: null, $initLog,
        ]);

        if ($bookingType === 'recurring') {
            $recId = uid('rec-');
            $endDate = date('Y-m-d', strtotime("$date + " . ($recurringWeeks * 7) . " days"));
            $perSession = (int) round($courtFee / max(1, $sessions));
            $recNote = "Lịch cố định: {$daysLabel} ({$sessions} buổi / {$recurringWeeks} tuần) - {$subCourt} - Sân: {$actualFieldType} ({$spaceLabel}) - Đơn gốc: {$bookingCode}";
            q('INSERT INTO recurring_bookings (id, court_id, court_name, sub_court, owner_id, customer_id, customer_name, customer_phone, weekdays, start_slot, duration_minutes, start_date, end_date, price_per_session, status, note)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
                $recId, $court['id'], $courtNameWithAttrs, $subCourt, $court['ownerId'] ?? null, $u['id'] ?? null,
                $name, $phone, j($recurringWeekdays), $start, $duration, $date, $endDate, $perSession, 'active', $recNote,
            ]);
        }

        // Cập nhật tồn kho dịch vụ / biến thể đã chọn
        foreach ($parsedExtras['items'] as $it) {
            $qty = (int) ($it['quantity'] ?? 1);
            if (!empty($it['variantId'])) {
                q('UPDATE service_variants SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['variantId']]);
                q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
            } elseif (!empty($it['id'])) {
                q('UPDATE owner_services SET stock = GREATEST(0, stock - ?) WHERE id = ?', [$qty, $it['id']]);
            }
        }
        // Đánh dấu voucher trong ví cá nhân là đã sử dụng
        if ($u && !empty($appliedCodes)) {
            foreach ($appliedCodes as $usedCode) {
                q("UPDATE user_vouchers SET status = 'used' WHERE user_id = ? AND UPPER(code) = ? AND status = 'available'", [$u['id'], strtoupper($usedCode)]);
            }
        }
        $created = booking_by_code($bookingCode);
        if ($created) {
            if (!empty($court['ownerId'])) {
                push_notification(
                    (int) $court['ownerId'],
                    'Đơn đặt sân mới #' . $bookingCode . ' chờ duyệt',
                    "{$name} đặt {$court['name']} lúc {$start} ngày " . date('d/m/Y', strtotime($date)) . ' (' . money($total) . ').',
                    'booking',
                    '/chu-san?tab=bookings',
                    'ow_new:' . $bookingCode,
                    'owner',
                    ['ownerPref' => 'new_booking', 'kind' => 'new_booking', 'bookingId' => $id, 'bookingCode' => $bookingCode]
                );
            }
            $custUid = $u ? (int) $u['id'] : resolve_booking_customer_id($created);
            if ($custUid > 0) {
                push_notification(
                    $custUid,
                    'Đã gửi yêu cầu đặt sân #' . $bookingCode,
                    "Đơn tại {$court['name']} ngày " . date('d/m/Y', strtotime($date)) . " ({$start}) đang chờ chủ sân xác nhận.",
                    'booking',
                    '/don-dat-san/' . $bookingCode,
                    'cust_new:' . $bookingCode,
                    'customer',
                    ['kind' => 'booking_created', 'bookingId' => $id, 'bookingCode' => $bookingCode]
                );
            }
            notify_admins(
                'Đơn đặt sân mới #' . $bookingCode,
                "{$name} vừa đặt {$court['name']} lúc {$start} ngày " . date('d/m/Y', strtotime($date)) . ' (' . money($total) . ').',
                'booking',
                '/quan-tri?tab=bookings',
                'adm_new:' . $bookingCode,
                ['kind' => 'new_booking', 'bookingId' => $id, 'bookingCode' => $bookingCode],
                'bookings'
            );
            ws_emit_booking($court['id'], $date, $bookingCode, 'pending', 'unpaid', 'booking_created');
            @send_booking_request_email($created);
            @send_owner_booking_email($created, 'new_booking');
        } else {
            ws_emit_booking($court['id'], $date, $bookingCode, 'pending', 'unpaid', 'booking_created');
        }
        return $created;
    },

    // Đổi giữa "cọc 30%" và "trả đủ" ở bước 3
    'set_mode' => function () {
        $b = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]);
        if (!$b || $b['payment_status'] !== 'unpaid') fail('Không tìm thấy đơn đang giữ sân.');
        $full = in_str('mode') === 'full';
        q('UPDATE bookings SET deposit_amount = ?, payment_method = ? WHERE id = ?',
            [$full ? (int) $b['total_price'] : calc_deposit((int) $b['total_price']), $full ? 'vietqr-full' : 'vietqr-deposit', $b['id']]);
        ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], $b['status'], $b['payment_status'], 'booking_updated');
        return booking_by_code($b['code']);
    },

    // Khách bấm "Tôi đã chuyển khoản": kiểm tra đơn, thời gian giữ sân và trùng lịch rồi ghi nhận báo cọc
    'claim' => function () {
        auto_cancel_expired_holds();
        $b = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]);
        if (!$b) fail('Không tìm thấy đơn trong hệ thống nên chưa thể hiện vé. Vui lòng thử lại.');
        if ($b['status'] === 'cancelled') fail('Đơn này đã bị hủy nên không thể chuyển cọc. Vui lòng đặt lại khung giờ khác.');
        if (!$b['approved_at']) fail('Đơn đặt sân đang chờ chủ sân duyệt. Khi chủ sân duyệt xong, hệ thống mới mở cổng nhận cọc.');
        if ($b['payment_status'] === 'unpaid' && $b['hold_expires_at'] && strtotime($b['hold_expires_at']) <= time()) {
            $holdMins = max(1, (int) (system_setting('hold_minutes', (string) HOLD_MINUTES) ?: HOLD_MINUTES));
            fail("Đã hết thời gian {$holdMins} phút chuyển cọc. Đơn đã tự động hủy.");
        }
        $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '', $b['sub_court'] ?? '');
        $bSlots = jd($b['slots']) ?: [];
        $bStart = (string) ($b['start_slot'] ?: ($bSlots[0] ?? '00:00'));
        $bDur = (int) ($b['duration_minutes'] ?: (max(1, count($bSlots)) * 60));
        $clash = slots_conflict($b['court_id'], $b['booking_date'], $bStart, $bDur, $b['id'], $bAttrs['fieldType'], $bAttrs['spaceType'], $bAttrs['subCourt']);
        if ($clash) fail('Khung giờ ' . implode(', ', $clash) . ' vừa được người khác đặt. Vui lòng chọn khung giờ khác.');
        $u = current_user();
        if (!$b['customer_id'] && $u) {
            q("UPDATE bookings SET customer_id = ?, payment_status = 'deposit_claimed' WHERE id = ? AND payment_status = 'unpaid'", [$u['id'], $b['id']]);
        } else {
            q("UPDATE bookings SET payment_status = 'deposit_claimed' WHERE id = ? AND payment_status = 'unpaid'", [$b['id']]);
        }
        $courtClaim = q_one('SELECT owner_id, name FROM courts WHERE id = ?', [$b['court_id']]);
        if (!empty($courtClaim['owner_id'])) {
            push_notification(
                (int) $courtClaim['owner_id'],
                'Khách báo đã chuyển cọc #' . $b['code'],
                ($b['customer_name'] ?: 'Khách') . ' vừa xác nhận đã chuyển khoản cho ' . ($b['court_name'] ?: ($courtClaim['name'] ?? 'sân')) . '. Vui lòng đối chiếu tài khoản.',
                'payment',
                '/chu-san?tab=bookings',
                'ow_claim:' . $b['code'],
                'owner',
                ['kind' => 'deposit_claimed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
            );
        }
        notify_admins(
            'Khách báo chuyển cọc #' . $b['code'],
            ($b['customer_name'] ?: 'Khách') . ' báo đã chuyển khoản đơn tại ' . ($b['court_name'] ?: 'sân thể thao') . '.',
            'payment',
            '/quan-tri?tab=bookings',
            'adm_claim:' . $b['code'],
            ['kind' => 'deposit_claimed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']],
            'payments'
        );
        ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], $b['status'], 'deposit_claimed', 'payment_claimed');
        return ['autoConfirmSeconds' => AUTO_CONFIRM_SECONDS];
    },

    // Xác nhận tiền cọc: chỉ xác nhận khi đơn đã được đối soát qua SePay/Webhook thành công
    'auto_confirm' => function () {
        $b = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]);
        if (!$b) fail('Không tìm thấy đơn.');
        if (in_array($b['payment_status'], ['paid', 'deposit_paid'], true)) {
            return booking_by_code($b['code']);
        }
        fail('Hệ thống chưa nhận được tiền chuyển khoản từ tài khoản MBBank. Vui lòng chuyển tiền đúng nội dung đơn hàng rồi kiểm tra lại.');
    },

    // Khách hủy lượt giữ sân khi chưa chuyển khoản (cả lúc chờ duyệt lẫn lúc đã duyệt chờ cọc 15p)
    'cancel_hold' => function () {
        $id = in_str('id');
        $row = q_one('SELECT * FROM bookings WHERE id = ?', [$id]);
        if (!$row || $row['payment_status'] !== 'unpaid' || !in_array($row['status'], ['pending', 'confirmed'], true) || !empty($row['checked_in_at'])) {
            return true;
        }
        restore_booking_extras_stock($id);
        $newLog = append_booking_log($row['action_log'] ?? '[]', $row['customer_name'] ?: 'Khách hàng', 'Khách tự hủy đơn', 'Khách hủy giữ sân khi chưa chuyển khoản');
        q("UPDATE bookings SET status = 'cancelled', cancel_reason = 'Khách hủy giữ sân', cancelled_by = 'customer', action_log = ? WHERE id = ?", [$newLog, $id]);
        q("UPDATE recurring_bookings SET status = 'cancelled' WHERE note LIKE ?", ['%Đơn gốc: ' . $row['code'] . '%']);
        $custUid = resolve_booking_customer_id($row);
        if (!$custUid && ($cu = current_user())) {
            $custUid = (int) $cu['id'];
        }
        if ($custUid > 0) {
            $isReqOnly = empty($row['approved_at']);
            push_notification(
                $custUid,
                ($isReqOnly ? 'Đã hủy yêu cầu đặt sân #' : 'Đã hủy giữ sân #') . $row['code'],
                'Đơn tại ' . ($row['court_name'] ?: 'sân thể thao') . ' ngày ' . date('d/m/Y', strtotime($row['booking_date'])) . ' đã được hủy thành công.',
                'booking',
                '/don-dat-san/' . $row['code'],
                'cust_cancel:' . $row['code'],
                'customer',
                ['kind' => 'booking_cancelled', 'bookingId' => $id, 'bookingCode' => $row['code']]
            );
        }
        $court = q_one('SELECT owner_id FROM courts WHERE id = ?', [$row['court_id']]);
        if (!empty($court['owner_id'])) {
            push_notification(
                (int) $court['owner_id'],
                'Khách đã hủy đơn #' . $row['code'],
                ($row['customer_name'] ?: 'Khách') . ' vừa hủy yêu cầu đặt sân ' . ($row['court_name'] ?: '') . '.',
                'booking',
                '/chu-san?tab=bookings',
                'ow_cancel:' . $row['code'],
                'owner',
                ['ownerPref' => 'cancel', 'kind' => 'booking_cancelled', 'bookingId' => $id, 'bookingCode' => $row['code']]
            );
        }
        notify_admins(
            'Khách hủy giữ sân #' . $row['code'],
            ($row['customer_name'] ?: 'Khách') . ' đã hủy yêu cầu đặt tại ' . ($row['court_name'] ?: 'sân thể thao') . '.',
            'booking',
            '/quan-tri?tab=bookings',
            'adm_cancel:' . $row['code'],
            ['kind' => 'booking_cancelled', 'bookingId' => $id, 'bookingCode' => $row['code']],
            'bookings'
        );
        ws_emit_booking($row['court_id'], $row['booking_date'], $row['code'], 'cancelled', $row['payment_status'], 'booking_cancelled');
        $updated = booking_by_code($row['code']);
        if ($updated) {
            @send_booking_status_email($updated, 'cancelled', 'Khách hàng tự hủy giữ sân trước khi chuyển cọc', 'customer');
            @send_owner_booking_email($updated, 'cancelled', 'Khách hàng tự hủy giữ sân trước khi chuyển cọc');
        }
        return true;
    },

    // Xem 1 đơn theo mã vé
    'get' => function () {
        auto_cancel_expired_holds();
        $b = booking_by_code(strtoupper(trim($_GET['code'] ?? in_str('code'))));
        if (!$b) fail('Không tìm thấy đơn với mã này.');
        return $b;
    },

    // Kiểm tra trực tiếp biến động số dư SePay (Real-time Polling siêu nhanh dựa vào Webhook + API Fallback)
    'check_sepay' => function () {
        auto_cancel_expired_holds();
        $id = in_str('id') ?: trim((string)($_GET['id'] ?? ''));
        $code = strtoupper(trim(in_str('code') ?: (string)($_GET['code'] ?? '')));
        $b = $id ? q_one('SELECT * FROM bookings WHERE id = ?', [$id]) : ($code ? q_one('SELECT * FROM bookings WHERE code = ?', [$code]) : null);
        if (!$b) fail('Không tìm thấy đơn.');

        if ($b['status'] === 'cancelled') {
            return ['confirmed' => false, 'cancelled' => true, 'booking' => booking_by_code($b['code'])];
        }

        // 1. Kiểm tra tiền thật từ Webhook SePay (nếu đã lưu CSDL thì trả về ngay)
        if (in_array($b['payment_status'], ['paid', 'deposit_paid'], true)) {
            return ['confirmed' => true, 'booking' => booking_by_code($b['code'])];
        }

        // 2. Fallback: Nếu Webhook chưa tới (hoặc Tunnel mất kết nối), truy vấn thẳng SePay Transactions API
        $now = time();
        $sessKey = 'last_sepay_check_' . $b['id'];
        $lastCheck = (int)($_SESSION[$sessKey] ?? 0);

        if (($now - $lastCheck) >= 2) {
            $_SESSION[$sessKey] = $now;
            $token = defined('SEPAY_API_TOKEN') ? SEPAY_API_TOKEN : '';
            if ($token) {
                $cmd = 'curl.exe -s -m 3 -H "Authorization: Bearer ' . $token . '" -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" "https://my.sepay.vn/userapi/transactions/list?limit=5"';
                $raw = shell_exec($cmd);
                $json = json_decode((string)$raw, true);
                $cleanCode = str_replace('-', '', $b['code']);

                foreach ($json['transactions'] ?? [] as $tx) {
                    $txContent = (string)($tx['transaction_content'] ?? '');
                    if (stripos($txContent, $cleanCode) !== false || stripos($txContent, $b['code']) !== false) {
                        $amountIn = (int)($tx['amount_in'] ?? 0);
                        $isFull = ($amountIn >= (int)$b['total_price']) || ($b['payment_method'] === 'vietqr-full');
                        $newStatus = $isFull ? 'paid' : 'deposit_paid';

                        q("UPDATE bookings SET 
                            payment_status = ?, 
                            status = 'confirmed', 
                            payment_method = 'vietqr-deposit',
                            hold_expires_at = NULL, 
                            approved_at = COALESCE(approved_at, NOW()) 
                           WHERE id = ?", 
                           [$newStatus, $b['id']]
                        );

                        $updatedBooking = q_one('SELECT * FROM bookings WHERE id = ?', [$b['id']]);

                        // Gửi thông báo khách hàng
                        $targetUserId = resolve_booking_customer_id($updatedBooking);
                        if ($targetUserId > 0) {
                            push_notification(
                                $targetUserId,
                                'Thanh toán đơn #' . $b['code'] . ' thành công!',
                                'Hệ thống tự động nhận tiền qua chuyển khoản ngân hàng. Vé QR đặt sân của bạn đã sẵn sàng!',
                                'payment',
                                '/don-dat-san/' . $b['code'] . '?ve=1',
                                'paid_cust:' . $b['code'],
                                'customer',
                                ['kind' => 'deposit_paid', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                            );
                        }

                        // Gửi thông báo chủ sân
                        $court = q_one('SELECT owner_id FROM courts WHERE id = ?', [$updatedBooking['court_id']]);
                        if (!empty($court['owner_id'])) {
                            push_notification(
                                (int) $court['owner_id'],
                                'Đơn #' . $b['code'] . ' đã cọc qua Ngân hàng',
                                'Khách ' . ($updatedBooking['customer_name'] ?: 'Khách') . ' đã chuyển khoản thành công.',
                                'payment',
                                '/chu-san?tab=bookings',
                                'paid_owner:' . $b['code'],
                                'owner',
                                ['kind' => 'deposit_paid', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                            );
                        }

                        ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], 'confirmed', $newStatus, 'payment_confirmed');

                        // Gửi email vé điện tử & báo chủ sân đã nhận cọc
                        require_once __DIR__ . '/../includes/mailer.php';
                        send_booking_ticket_email($updatedBooking);
                        @send_owner_booking_email($updatedBooking, 'deposit_paid');

                        return ['confirmed' => true, 'booking' => booking_by_code($b['code'])];
                    }
                }
            }
        }

        return ['confirmed' => false, 'booking' => booking_by_code($b['code'])];
    },

    // Giả lập duyệt cọc nhanh khi bấm nút (Chỉ hoạt động khi PAYMENT_TEST_MODE = true)
    'confirm_test' => function () {
        if (!defined('PAYMENT_TEST_MODE') || !PAYMENT_TEST_MODE) {
            fail('Chế độ Test không được bật trên máy chủ.');
        }
        $id = in_str('id') ?: trim((string)($_GET['id'] ?? ''));
        $code = strtoupper(trim(in_str('code') ?: (string)($_GET['code'] ?? '')));
        $b = $id ? q_one('SELECT * FROM bookings WHERE id = ?', [$id]) : ($code ? q_one('SELECT * FROM bookings WHERE code = ?', [$code]) : null);
        if (!$b) fail('Không tìm thấy đơn.');

        if (!in_array($b['payment_status'], ['paid', 'deposit_paid'], true)) {
            q("UPDATE bookings SET payment_status = 'deposit_paid', status = 'confirmed', hold_expires_at = NULL, approved_at = COALESCE(approved_at, NOW()) WHERE id = ?", [$b['id']]);
            $updated = q_one('SELECT * FROM bookings WHERE id = ?', [$b['id']]);
            ws_emit_booking($b['court_id'], $b['booking_date'], $b['code'], 'confirmed', 'deposit_paid', 'payment_confirmed');
            if ($updated) {
                $custUid = resolve_booking_customer_id($updated);
                if ($custUid > 0) {
                    push_notification($custUid, 'Thanh toán đơn #' . $b['code'] . ' thành công!', 'Vé QR đặt sân của bạn đã sẵn sàng!', 'payment', '/don-dat-san/' . $b['code'] . '?ve=1', 'paid_cust:' . $b['code'], 'customer', ['bookingId' => $b['id'], 'bookingCode' => $b['code']]);
                }
                $court = q_one('SELECT owner_id FROM courts WHERE id = ?', [$updated['court_id']]);
                if (!empty($court['owner_id'])) {
                    push_notification((int) $court['owner_id'], 'Đơn #' . $b['code'] . ' đã xác nhận cọc', 'Khách ' . ($updated['customer_name'] ?: 'Khách') . ' đã hoàn tất thanh toán.', 'payment', '/chu-san?tab=bookings', 'paid_owner:' . $b['code'], 'owner', ['bookingId' => $b['id'], 'bookingCode' => $b['code']]);
                }
                @send_booking_ticket_email($updated);
                @send_owner_booking_email($updated, 'deposit_paid');
            }
        }
        return ['confirmed' => true, 'booking' => booking_by_code($b['code'])];
    },
]);
