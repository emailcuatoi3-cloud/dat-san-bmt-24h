<?php
/**
 * Bộ máy Thống kê & Báo cáo dùng chung cho Chủ sân (Owner/Staff) và Quản trị viên (Admin).
 * - Sử dụng PDO prepared statements, không tạo dữ liệu giả, không cộng trùng cọc & thanh toán.
 * - Tuân thủ phân quyền: Owner/Staff chỉ truy vấn các sân thuộc phạm vi $opts['courtIds'].
 */

function stats_resolve_range(string $preset, string $fromIn = '', string $toIn = ''): array
{
    $today = date('Y-m-d');
    $preset = in_array($preset, ['today', '7d', 'month', 'last_month', 'year', 'custom'], true) ? $preset : '30d';

    if ($preset === 'today') {
        $from = $today;
        $to = $today;
        $prevFrom = date('Y-m-d', strtotime('-1 day'));
        $prevTo = $prevFrom;
    } elseif ($preset === '7d') {
        $from = date('Y-m-d', strtotime('-6 day'));
        $to = $today;
        $prevFrom = date('Y-m-d', strtotime('-13 day'));
        $prevTo = date('Y-m-d', strtotime('-7 day'));
    } elseif ($preset === 'month') {
        $from = date('Y-m-01');
        $to = $today;
        $prevFrom = date('Y-m-01', strtotime('first day of last month'));
        $prevTo = date('Y-m-t', strtotime('last month'));
    } elseif ($preset === 'last_month') {
        $from = date('Y-m-01', strtotime('first day of last month'));
        $to = date('Y-m-t', strtotime('last month'));
        $prevFrom = date('Y-m-01', strtotime('first day of -2 month'));
        $prevTo = date('Y-m-t', strtotime('-2 month'));
    } elseif ($preset === 'year') {
        $from = date('Y-01-01');
        $to = $today;
        $prevFrom = date('Y-01-01', strtotime('-1 year'));
        $prevTo = date('Y-12-31', strtotime('-1 year'));
    } else {
        $from = preg_match('/^\d{4}-\d{2}-\d{2}$/', $fromIn) ? $fromIn : date('Y-m-d', strtotime('-29 day'));
        $to = preg_match('/^\d{4}-\d{2}-\d{2}$/', $toIn) ? $toIn : $today;
        if ($from > $to) {
            fail('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
        }
        $spanDays = (int) round((strtotime($to) - strtotime($from)) / 86400) + 1;
        if ($spanDays > 366) {
            fail('Khoảng thời gian tùy chỉnh tối đa 366 ngày.');
        }
        $prevTo = date('Y-m-d', strtotime($from . ' -1 day'));
        $prevFrom = date('Y-m-d', strtotime($prevTo . ' -' . ($spanDays - 1) . ' days'));
    }

    $daysCount = (int) round((strtotime($to) - strtotime($from)) / 86400) + 1;
    $granularity = $daysCount > 120 ? 'month' : ($daysCount > 45 ? 'week' : 'day');

    return [
        'preset' => $preset,
        'from' => $from,
        'to' => $to,
        'prevFrom' => $prevFrom,
        'prevTo' => $prevTo,
        'daysCount' => $daysCount,
        'granularity' => $granularity,
    ];
}

function stats_time_to_hours(string $hhmm, float $fallback): float
{
    if (!preg_match('/^(\d{2}):(\d{2})$/', $hhmm, $m)) return $fallback;
    return (int) $m[1] + ((int) $m[2] / 60.0);
}

function stats_court_open_hours(array $court, string $date): float
{
    if (($court['status'] ?? 'active') !== 'active') return 0.0;
    $wh = jd($court['weekly_hours'] ?? '') ?: [];
    $dow = (int) date('w', strtotime($date));
    $dayCfg = is_array($wh) ? ($wh[(string) $dow] ?? $wh[$dow] ?? null) : null;
    if (is_array($dayCfg)) {
        if (!empty($dayCfg['closed'])) return 0.0;
        $open = stats_time_to_hours((string) ($dayCfg['open'] ?? $court['open_time'] ?? '05:00'), 5.0);
        $close = stats_time_to_hours((string) ($dayCfg['close'] ?? $court['close_time'] ?? '23:00'), 23.0);
        return max(0.0, $close - $open);
    }
    $open = stats_time_to_hours((string) ($court['open_time'] ?? '05:00'), 5.0);
    $close = stats_time_to_hours((string) ($court['close_time'] ?? '23:00'), 23.0);
    return max(0.0, $close - $open);
}

function stats_available_hours_map(array $courts, string $from, string $to): array
{
    if (!$courts) return ['total' => 0.0, 'byCourt' => [], 'bySport' => ['football' => 0.0, 'badminton' => 0.0], 'byOwner' => []];
    $cids = array_column($courts, 'id');
    $blockedRows = q_all(
        'SELECT court_id, block_date, COUNT(*) AS cnt FROM blocked_slots WHERE court_id IN (' . in_list($cids) . ') AND block_date BETWEEN ? AND ? GROUP BY court_id, block_date',
        array_merge($cids, [$from, $to])
    );
    $blockedMap = [];
    foreach ($blockedRows as $br) {
        $blockedMap[$br['court_id'] . '|' . $br['block_date']] = (int) $br['cnt'];
    }

    $byCourt = [];
    $bySport = ['football' => 0.0, 'badminton' => 0.0];
    $byOwner = [];
    $total = 0.0;

    foreach ($courts as $c) {
        $cid = $c['id'];
        $sp = ($c['sport'] ?? 'football') === 'badminton' ? 'badminton' : 'football';
        $oid = (int) $c['owner_id'];
        $cHrs = 0.0;
        $cur = strtotime($from);
        $end = strtotime($to);
        while ($cur <= $end) {
            $d = date('Y-m-d', $cur);
            $open = stats_court_open_hours($c, $d);
            if ($open > 0) {
                $blk = $blockedMap[$cid . '|' . $d] ?? 0;
                $cHrs += max(0.0, $open - $blk);
            }
            $cur = strtotime('+1 day', $cur);
        }
        $byCourt[$cid] = $cHrs;
        $bySport[$sp] += $cHrs;
        $byOwner[$oid] = ($byOwner[$oid] ?? 0.0) + $cHrs;
        $total += $cHrs;
    }

    return ['total' => $total, 'byCourt' => $byCourt, 'bySport' => $bySport, 'byOwner' => $byOwner];
}

function stats_customer_key(array $r): string
{
    if (!empty($r['customer_id'])) return 'u:' . (int) $r['customer_id'];
    $phone = preg_replace('/\D/', '', (string) ($r['customer_phone'] ?? ''));
    if ($phone !== '') return 'p:' . $phone;
    return 'n:' . mb_strtolower(trim((string) ($r['customer_name'] ?? 'khach')));
}

function stats_compute(array $opts): array
{
    auto_cancel_expired_holds();
    auto_complete_bookings();

    $range = stats_resolve_range(
        (string) ($opts['preset'] ?? '30d'),
        (string) ($opts['from'] ?? ''),
        (string) ($opts['to'] ?? '')
    );
    $sportIn = (string) ($opts['sport'] ?? 'all');
    $sportFilter = in_array($sportIn, ['all', 'football', 'badminton'], true) ? $sportIn : 'all';
    $facilityOwnerId = !empty($opts['ownerId']) ? (int) $opts['ownerId'] : 0;
    $courtFilterId = trim((string) ($opts['courtId'] ?? ''));
    $allowedCourtIds = $opts['allowedCourtIds'] ?? null; // null = Admin toàn quyền

    // Lấy danh sách sân thuộc phạm vi quyền
    $cWhere = ['c.deleted_at IS NULL'];
    $cParams = [];
    if (is_array($allowedCourtIds)) {
        if (!$allowedCourtIds) {
            return stats_empty_response($range, $sportFilter, $facilityOwnerId, $courtFilterId);
        }
        $cWhere[] = 'c.id IN (' . in_list($allowedCourtIds) . ')';
        $cParams = array_merge($cParams, $allowedCourtIds);
    }
    if ($facilityOwnerId > 0) {
        $cWhere[] = 'c.owner_id = ?';
        $cParams[] = $facilityOwnerId;
    }
    $allAccessibleCourts = q_all(
        'SELECT c.*, COALESCE(NULLIF(u.business_name,""), u.full_name, u.email) AS owner_name
         FROM courts c LEFT JOIN users u ON u.id = c.owner_id
         WHERE ' . implode(' AND ', $cWhere) . ' ORDER BY c.sort_order ASC, c.name ASC',
        $cParams
    );

    $filteredCourts = array_values(array_filter($allAccessibleCourts, function ($c) use ($sportFilter, $courtFilterId) {
        if ($sportFilter !== 'all' && $c['sport'] !== $sportFilter) return false;
        if ($courtFilterId !== '' && $c['id'] !== $courtFilterId) return false;
        return true;
    }));

    $targetCourtIds = array_column($filteredCourts, 'id');
    if (!$targetCourtIds) {
        $empty = stats_empty_response($range, $sportFilter, $facilityOwnerId, $courtFilterId);
        $empty['filters']['courts'] = array_map(fn($c) => ['id' => $c['id'], 'name' => $c['name'], 'sport' => $c['sport'], 'ownerId' => (int) $c['owner_id'], 'ownerName' => $c['owner_name']], $allAccessibleCourts);
        return $empty;
    }

    $notExpired = "NOT (b.status = 'pending' AND b.payment_status = 'unpaid' AND b.hold_expires_at IS NOT NULL AND b.hold_expires_at <= NOW())";
    $inClause = in_list($targetCourtIds);

    // Lấy toàn bộ đơn trong [prevFrom .. to] cho các sân đã lọc (1 query duy nhất tối ưu)
    $rows = q_all(
        "SELECT b.*, c.owner_id AS c_owner_id, COALESCE(NULLIF(u.business_name,''), u.full_name, 'Hệ thống') AS owner_name
         FROM bookings b
         LEFT JOIN courts c ON c.id = b.court_id
         LEFT JOIN users u ON u.id = c.owner_id
         WHERE b.court_id IN ($inClause) AND $notExpired AND b.booking_date BETWEEN ? AND ?
         ORDER BY b.booking_date ASC, b.created_at DESC",
        array_merge($targetCourtIds, [$range['prevFrom'], $range['to']])
    );

    $curRows = [];
    $prevRows = [];
    foreach ($rows as $r) {
        if ($r['booking_date'] >= $range['from']) $curRows[] = $r;
        else $prevRows[] = $r;
    }

    // Xác định ngày đặt đầu tiên của từng khách trên hệ thống (để phân biệt khách mới vs quay lại chính xác)
    $firstVisitMap = [];
    if ($curRows) {
        $firstRows = q_all(
            "SELECT b.customer_id, b.customer_phone, b.customer_name, MIN(b.booking_date) AS first_date
             FROM bookings b
             WHERE b.court_id IN ($inClause) AND b.status != 'cancelled' AND $notExpired
             GROUP BY b.customer_id, b.customer_phone, b.customer_name",
            $targetCourtIds
        );
        foreach ($firstRows as $fr) {
            $k = stats_customer_key($fr);
            if (!isset($firstVisitMap[$k]) || $fr['first_date'] < $firstVisitMap[$k]) {
                $firstVisitMap[$k] = $fr['first_date'];
            }
        }
    }

    // Tính giờ mở cửa khả dụng
    $curAvail = stats_available_hours_map($filteredCourts, $range['from'], $range['to']);
    $prevAvail = stats_available_hours_map($filteredCourts, $range['prevFrom'], $range['prevTo']);

    // Tổng hợp kỳ hiện tại & kỳ trước
    $summarize = function (array $list, array $avail) {
        $rev = 0;
        $validCount = 0;
        $bookedHours = 0.0;
        $custSet = [];
        foreach ($list as $r) {
            if (in_array($r['status'], ['confirmed', 'completed'], true)) {
                $rev += (int) $r['total_price'];
                $validCount++;
                $bookedHours += ((int) $r['duration_minutes']) / 60.0;
            }
            if ($r['status'] !== 'cancelled') {
                $custSet[stats_customer_key($r)] = true;
            }
        }
        $occ = $avail['total'] > 0 ? round(($bookedHours / $avail['total']) * 100, 1) : 0.0;
        return [
            'revenue' => $rev,
            'validBookings' => $validCount,
            'totalBookings' => count($list),
            'bookedHours' => round($bookedHours, 1),
            'availableHours' => round($avail['total'], 1),
            'occupancy' => $occ,
            'customers' => count($custSet),
        ];
    };

    $curSum = $summarize($curRows, $curAvail);
    $prevSum = $summarize($prevRows, $prevAvail);

    // Phân tách trạng thái đơn, bộ môn, sân, khung giờ, khách hàng, tiền cọc, hủy, dịch vụ
    $statuses = ['pending_unpaid' => 0, 'pending_review' => 0, 'confirmed' => 0, 'completed' => 0, 'cancelled' => 0];
    $sportStats = [
        'football' => ['bookings' => 0, 'revenue' => 0, 'hours' => 0.0, 'cancelled' => 0, 'availableHours' => round($curAvail['bySport']['football'], 1)],
        'badminton' => ['bookings' => 0, 'revenue' => 0, 'hours' => 0.0, 'cancelled' => 0, 'availableHours' => round($curAvail['bySport']['badminton'], 1)],
    ];
    $courtMap = [];
    foreach ($filteredCourts as $c) {
        $courtMap[$c['id']] = [
            'id' => $c['id'],
            'name' => $c['name'],
            'ownerId' => (int) $c['owner_id'],
            'ownerName' => $c['owner_name'],
            'sport' => $c['sport'],
            'bookings' => 0,
            'revenue' => 0,
            'hours' => 0.0,
            'availableHours' => round($curAvail['byCourt'][$c['id']] ?? 0, 1),
            'cancelled' => 0,
        ];
    }

    $custMap = [];
    $deposits = [
        'paidTotal' => 0,
        'depositPaid' => 0,
        'depositClaimed' => 0,
        'remainingCollectible' => 0,
        'refundedTotal' => 0,
        'refundCount' => 0,
        'txCount' => 0,
    ];
    $cancelReasons = [];
    $cancelBySport = ['football' => 0, 'badminton' => 0];
    $cancelByOwner = [];
    $servicesMap = [];
    $slotHoursCount = [];
    $minOpenHour = 23;
    $maxCloseHour = 5;
    foreach ($filteredCourts as $c) {
        $minOpenHour = min($minOpenHour, (int) floor(stats_time_to_hours((string) ($c['open_time'] ?? '05:00'), 5.0)));
        $maxCloseHour = max($maxCloseHour, (int) ceil(stats_time_to_hours((string) ($c['close_time'] ?? '23:00'), 23.0)));
    }
    if ($minOpenHour >= $maxCloseHour) {
        $minOpenHour = 5;
        $maxCloseHour = 23;
    }

    foreach ($curRows as $r) {
        $sp = ($r['sport'] ?? 'football') === 'badminton' ? 'badminton' : 'football';
        $cid = $r['court_id'];
        $oname = $r['owner_name'] ?: 'Hệ thống';

        if ($r['status'] === 'pending') {
            if ($r['payment_status'] === 'unpaid') $statuses['pending_unpaid']++;
            else $statuses['pending_review']++;
        } elseif (isset($statuses[$r['status']])) {
            $statuses[$r['status']]++;
        }

        if ($r['status'] === 'cancelled') {
            $sportStats[$sp]['cancelled']++;
            if (isset($courtMap[$cid])) $courtMap[$cid]['cancelled']++;
            $cancelBySport[$sp]++;
            $cancelByOwner[$oname] = ($cancelByOwner[$oname] ?? 0) + 1;
            $reason = trim((string) ($r['cancel_reason'] ?: $r['reject_reason'] ?: 'Không ghi lý do'));
            $cancelReasons[$reason] = ($cancelReasons[$reason] ?? 0) + 1;
        } else {
            // Đếm khung giờ
            $slots = jd($r['slots'] ?? '[]');
            if (is_array($slots)) {
                foreach ($slots as $sl) {
                    $hr = (int) substr((string) $sl, 0, 2);
                    $slotHoursCount[$hr] = ($slotHoursCount[$hr] ?? 0) + 1;
                }
            }
            // Khách hàng
            $ck = stats_customer_key($r);
            if (!isset($custMap[$ck])) {
                $custMap[$ck] = [
                    'name' => $r['customer_name'] ?: 'Khách lẻ',
                    'phone' => $r['customer_phone'] ?: '',
                    'bookings' => 0,
                    'spend' => 0,
                    'isNew' => ($firstVisitMap[$ck] ?? $r['booking_date']) >= $range['from'],
                ];
            }
            $custMap[$ck]['bookings']++;
        }

        if (in_array($r['status'], ['confirmed', 'completed'], true)) {
            $amt = (int) $r['total_price'];
            $dep = (int) $r['deposit_amount'];
            $hrs = ((int) $r['duration_minutes']) / 60.0;

            $sportStats[$sp]['bookings']++;
            $sportStats[$sp]['revenue'] += $amt;
            $sportStats[$sp]['hours'] += $hrs;

            if (isset($courtMap[$cid])) {
                $courtMap[$cid]['bookings']++;
                $courtMap[$cid]['revenue'] += $amt;
                $courtMap[$cid]['hours'] += $hrs;
            }

            $ck = stats_customer_key($r);
            if (isset($custMap[$ck])) $custMap[$ck]['spend'] += $amt;

            // Tiền cọc & thanh toán (tách bạch, không cộng trùng)
            if ($r['payment_status'] === 'paid') {
                $deposits['paidTotal'] += $amt;
                $deposits['txCount']++;
            } elseif ($r['payment_status'] === 'deposit_paid') {
                $deposits['depositPaid'] += $dep;
                $deposits['remainingCollectible'] += max(0, $amt - $dep);
                $deposits['txCount']++;
            } elseif ($r['payment_status'] === 'deposit_claimed') {
                $deposits['depositClaimed'] += $dep;
            } else {
                $deposits['remainingCollectible'] += $amt;
            }

            // Dịch vụ bổ sung (extras JSON)
            $extras = jd($r['extras'] ?? '[]');
            if (is_array($extras)) {
                foreach ($extras as $ex) {
                    if (!is_array($ex) || empty($ex['name'])) continue;
                    $sn = trim((string) $ex['name']);
                    $qty = max(1, (int) ($ex['qty'] ?? $ex['quantity'] ?? 1));
                    $price = (int) ($ex['price'] ?? $ex['unitPrice'] ?? 0);
                    if (!isset($servicesMap[$sn])) $servicesMap[$sn] = ['name' => $sn, 'qty' => 0, 'revenue' => 0];
                    $servicesMap[$sn]['qty'] += $qty;
                    $servicesMap[$sn]['revenue'] += $qty * $price;
                }
            }
        }
    }

    // Hoàn cọc từ bảng refunds trong khoảng ngày
    $refWhere = ['DATE(created_at) BETWEEN ? AND ?'];
    $refParams = [$range['from'], $range['to']];
    if ($facilityOwnerId > 0) {
        $refWhere[] = 'owner_id = ?';
        $refParams[] = $facilityOwnerId;
    } elseif (is_array($allowedCourtIds) && $allAccessibleCourts) {
        $refWhere[] = 'owner_id = ?';
        $refParams[] = (int) $allAccessibleCourts[0]['owner_id'];
    }
    if ($courtFilterId !== '' && isset($courtMap[$courtFilterId])) {
        $refWhere[] = 'court_name = ?';
        $refParams[] = $courtMap[$courtFilterId]['name'];
    }
    $refAgg = q_one('SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total FROM refunds WHERE ' . implode(' AND ', $refWhere), $refParams) ?: [];
    $deposits['refundCount'] = (int) ($refAgg['cnt'] ?? 0);
    $deposits['refundedTotal'] = (int) ($refAgg['total'] ?? 0);

    // Tính lấp đầy theo sân & bộ môn
    foreach ($sportStats as $sp => &$sv) {
        $sv['hours'] = round($sv['hours'], 1);
        $sv['occupancy'] = $sv['availableHours'] > 0 ? round(($sv['hours'] / $sv['availableHours']) * 100, 1) : 0.0;
    }
    unset($sv);

    $courtList = array_values(array_map(function ($c) {
        $c['hours'] = round($c['hours'], 1);
        $c['occupancy'] = $c['availableHours'] > 0 ? round(($c['hours'] / $c['availableHours']) * 100, 1) : 0.0;
        return $c;
    }, $courtMap));
    usort($courtList, fn($a, $b) => $b['revenue'] <=> $a['revenue']);

    // Gom nhóm khung giờ 2 tiếng dựa trên giờ mở-đóng thực tế
    $peakHours = [];
    for ($h = $minOpenHour; $h < $maxCloseHour; $h += 2) {
        $hEnd = min($maxCloseHour, $h + 2);
        $cnt = 0;
        for ($k = $h; $k < $hEnd; $k++) $cnt += ($slotHoursCount[$k] ?? 0);
        $peakHours[] = [
            'label' => sprintf('%02d:00–%02d:00', $h, $hEnd),
            'count' => $cnt,
        ];
    }

    // Chuỗi thời gian (series) cho biểu đồ doanh thu (có đối chiếu kỳ trước)
    $series = stats_build_series($curRows, $prevRows, $range);

    // Khách hàng mới vs quay lại & Top khách hàng
    $newCust = 0;
    $retCust = 0;
    foreach ($custMap as $cm) {
        if ($cm['isNew']) $newCust++;
        else $retCust++;
    }
    $topCustomers = array_values($custMap);
    usort($topCustomers, fn($a, $b) => $b['spend'] <=> $a['spend'] ?: $b['bookings'] <=> $a['bookings']);
    $topCustomers = array_slice($topCustomers, 0, 8);

    // Lý do hủy
    arsort($cancelReasons);
    $cancelReasonList = [];
    foreach ($cancelReasons as $reason => $cnt) $cancelReasonList[] = ['reason' => $reason, 'count' => $cnt];

    // Dịch vụ
    $servicesList = array_values($servicesMap);
    usort($servicesList, fn($a, $b) => $b['revenue'] <=> $a['revenue'] ?: $b['qty'] <=> $a['qty']);

    // Giao dịch gần đây (tối đa 8 dòng)
    $recentTx = [];
    $revSorted = array_reverse($curRows);
    foreach ($revSorted as $r) {
        if ($r['status'] === 'cancelled') continue;
        if (count($recentTx) >= 8) break;
        $recentTx[] = [
            'code' => $r['code'],
            'customerName' => $r['customer_name'],
            'courtName' => $r['court_name'],
            'date' => $r['booking_date'],
            'paymentStatus' => $r['payment_status'],
            'totalPrice' => (int) $r['total_price'],
            'depositAmount' => (int) $r['deposit_amount'],
        ];
    }

    // Nhận định kinh doanh (Insights) hoàn toàn từ dữ liệu thật
    $insights = stats_build_insights($curSum, $prevSum, $sportStats, $courtList, $peakHours, $statuses);

    // Danh sách cơ sở (owner) cho bộ lọc
    $facMap = [];
    foreach ($allAccessibleCourts as $c) {
        $oid = (int) $c['owner_id'];
        if (!isset($facMap[$oid])) $facMap[$oid] = ['id' => $oid, 'name' => $c['owner_name'] ?: 'Hệ thống'];
    }

    return [
        'range' => $range,
        'filters' => [
            'sport' => $sportFilter,
            'ownerId' => $facilityOwnerId,
            'courtId' => $courtFilterId,
            'facilities' => array_values($facMap),
            'courts' => array_map(fn($c) => ['id' => $c['id'], 'name' => $c['name'], 'sport' => $c['sport'], 'ownerId' => (int) $c['owner_id']], $allAccessibleCourts),
        ],
        'kpi' => [
            'revenue' => $curSum['revenue'],
            'prevRevenue' => $prevSum['revenue'],
            'bookings' => $curSum['validBookings'],
            'totalOrders' => $curSum['totalBookings'],
            'prevBookings' => $prevSum['validBookings'],
            'occupancy' => $curSum['occupancy'],
            'prevOccupancy' => $prevSum['occupancy'],
            'bookedHours' => $curSum['bookedHours'],
            'availableHours' => $curSum['availableHours'],
            'customers' => $curSum['customers'],
            'prevCustomers' => $prevSum['customers'],
            'newCustomers' => $newCust,
            'returningCustomers' => $retCust,
        ],
        'series' => $series,
        'statuses' => $statuses,
        'sports' => $sportStats,
        'peakHours' => $peakHours,
        'courts' => $courtList,
        'topCustomers' => $topCustomers,
        'deposits' => $deposits,
        'recentTransactions' => $recentTx,
        'cancellations' => [
            'total' => $statuses['cancelled'],
            'rate' => $curSum['totalBookings'] > 0 ? round(($statuses['cancelled'] / $curSum['totalBookings']) * 100, 1) : 0.0,
            'bySport' => $cancelBySport,
            'byFacility' => array_map(fn($k, $v) => ['name' => $k, 'count' => $v], array_keys($cancelByOwner), array_values($cancelByOwner)),
            'reasons' => $cancelReasonList,
        ],
        'services' => $servicesList,
        'insights' => $insights,
    ];
}

function stats_build_series(array $curRows, array $prevRows, array $range): array
{
    $gran = $range['granularity'];
    $buckets = [];
    $curTs = strtotime($range['from']);
    $endTs = strtotime($range['to']);
    $prevBaseTs = strtotime($range['prevFrom']);
    $idx = 0;

    while ($curTs <= $endTs) {
        if ($gran === 'month') {
            $bStart = date('Y-m-01', $curTs);
            $bEnd = min($range['to'], date('Y-m-t', $curTs));
            $label = 'T' . date('m/y', $curTs);
            $nextTs = strtotime(date('Y-m-01', $curTs) . ' +1 month');
        } elseif ($gran === 'week') {
            $bStart = date('Y-m-d', $curTs);
            $bEnd = min($range['to'], date('Y-m-d', strtotime('+6 day', $curTs)));
            $label = date('d/m', $curTs);
            $nextTs = strtotime('+7 day', $curTs);
        } else {
            $bStart = date('Y-m-d', $curTs);
            $bEnd = $bStart;
            $label = date('d/m', $curTs);
            $nextTs = strtotime('+1 day', $curTs);
        }
        $span = (int) round((strtotime($bEnd) - strtotime($bStart)) / 86400);
        $pStart = date('Y-m-d', strtotime("+$idx day", $prevBaseTs));
        $pEnd = date('Y-m-d', strtotime("+$span day", strtotime($pStart)));

        $buckets[] = ['label' => $label, 'from' => $bStart, 'to' => $bEnd, 'pFrom' => $pStart, 'pTo' => $pEnd, 'revenue' => 0, 'prevRevenue' => 0, 'footballRevenue' => 0, 'badmintonRevenue' => 0, 'footballCount' => 0, 'badmintonCount' => 0, 'bookings' => 0, 'cancelled' => 0];
        $idx += $span + 1;
        $curTs = $nextTs;
    }

    foreach ($curRows as $r) {
        $dt = $r['booking_date'];
        $sp = ($r['sport'] ?? 'football') === 'badminton' ? 'badminton' : 'football';
        foreach ($buckets as &$bk) {
            if ($dt >= $bk['from'] && $dt <= $bk['to']) {
                if (in_array($r['status'], ['confirmed', 'completed'], true)) {
                    $amt = (int) $r['total_price'];
                    $bk['revenue'] += $amt;
                    $bk['bookings']++;
                    if ($sp === 'badminton') {
                        $bk['badmintonRevenue'] += $amt;
                        $bk['badmintonCount']++;
                    } else {
                        $bk['footballRevenue'] += $amt;
                        $bk['footballCount']++;
                    }
                } elseif ($r['status'] === 'cancelled') {
                    $bk['cancelled']++;
                }
                break;
            }
        }
        unset($bk);
    }
    foreach ($prevRows as $r) {
        if (!in_array($r['status'], ['confirmed', 'completed'], true)) continue;
        $dt = $r['booking_date'];
        foreach ($buckets as &$bk) {
            if ($dt >= $bk['pFrom'] && $dt <= $bk['pTo']) {
                $bk['prevRevenue'] += (int) $r['total_price'];
                break;
            }
        }
        unset($bk);
    }

    return $buckets;
}

function stats_build_insights(array $cur, array $prev, array $sports, array $courts, array $peakHours, array $statuses): array
{
    $out = [];
    if ($prev['revenue'] > 0) {
        $pct = round((($cur['revenue'] - $prev['revenue']) / $prev['revenue']) * 100, 1);
        $out[] = ['type' => $pct >= 0 ? 'positive' : 'warning', 'icon' => $pct >= 0 ? 'ri-arrow-up-circle-line' : 'ri-arrow-down-circle-line', 'text' => ($pct >= 0 ? "Doanh thu tăng {$pct}%" : "Doanh thu giảm " . abs($pct) . "%") . " so với kỳ trước."];
    }
    $pendingTotal = ($statuses['pending_unpaid'] ?? 0) + ($statuses['pending_review'] ?? 0);
    if ($pendingTotal > 0) {
        $out[] = ['type' => 'warning', 'icon' => 'ri-time-line', 'text' => "Đang có {$pendingTotal} đơn chờ xử lý/đặt cọc."];
    }
    if ($courts && $courts[0]['occupancy'] > 0) {
        $best = $courts[0];
        foreach ($courts as $c) if ($c['occupancy'] > $best['occupancy']) $best = $c;
        $out[] = ['type' => 'info', 'icon' => 'ri-award-line', 'text' => "Sân lấp đầy cao nhất: {$best['name']} ({$best['occupancy']}%)."];
    }
    if ($peakHours) {
        $low = $peakHours[0];
        $high = $peakHours[0];
        foreach ($peakHours as $ph) {
            if ($ph['count'] < $low['count']) $low = $ph;
            if ($ph['count'] > $high['count']) $high = $ph;
        }
        if ($high['count'] > 0) {
            $out[] = ['type' => 'info', 'icon' => 'ri-fire-line', 'text' => "Khung giờ đông nhất: {$high['label']} ({$high['count']} lượt); ít khách nhất: {$low['label']} ({$low['count']} lượt)."];
        }
    }
    $fbRev = $sports['football']['revenue'] ?? 0;
    $bmRev = $sports['badminton']['revenue'] ?? 0;
    if ($fbRev > 0 || $bmRev > 0) {
        $topSport = $fbRev >= $bmRev ? 'Bóng đá' : 'Cầu lông';
        $out[] = ['type' => 'positive', 'icon' => 'ri-football-line', 'text' => "Môn {$topSport} dẫn đầu doanh thu trong kỳ."];
    }
    return $out;
}

function stats_empty_response(array $range, string $sport, int $ownerId, string $courtId): array
{
    return [
        'range' => $range,
        'filters' => ['sport' => $sport, 'ownerId' => $ownerId, 'courtId' => $courtId, 'facilities' => [], 'courts' => []],
        'kpi' => ['revenue' => 0, 'prevRevenue' => 0, 'bookings' => 0, 'totalOrders' => 0, 'prevBookings' => 0, 'occupancy' => 0, 'prevOccupancy' => 0, 'bookedHours' => 0, 'availableHours' => 0, 'customers' => 0, 'prevCustomers' => 0, 'newCustomers' => 0, 'returningCustomers' => 0],
        'series' => [],
        'statuses' => ['pending_unpaid' => 0, 'pending_review' => 0, 'confirmed' => 0, 'completed' => 0, 'cancelled' => 0],
        'sports' => ['football' => ['bookings' => 0, 'revenue' => 0, 'hours' => 0, 'cancelled' => 0, 'availableHours' => 0, 'occupancy' => 0], 'badminton' => ['bookings' => 0, 'revenue' => 0, 'hours' => 0, 'cancelled' => 0, 'availableHours' => 0, 'occupancy' => 0]],
        'peakHours' => [],
        'courts' => [],
        'topCustomers' => [],
        'deposits' => ['paidTotal' => 0, 'depositPaid' => 0, 'depositClaimed' => 0, 'remainingCollectible' => 0, 'refundedTotal' => 0, 'refundCount' => 0, 'txCount' => 0],
        'recentTransactions' => [],
        'cancellations' => ['total' => 0, 'rate' => 0, 'bySport' => ['football' => 0, 'badminton' => 0], 'byFacility' => [], 'reasons' => []],
        'services' => [],
        'insights' => [],
    ];
}
