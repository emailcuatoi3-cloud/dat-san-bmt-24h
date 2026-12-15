<?php
/**
 * API QUẢN TRỊ — mỗi action kiểm tra quyền theo module (admin_access()['allowed']) và ghi nhật ký thao tác.
 */
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/stats.php';
require_once __DIR__ . '/../includes/mailer.php';

$ADMIN = api_require_admin();
ensure_owner_requests_table();
const ROLE_LABELS = ['customer' => 'Khách hàng', 'owner' => 'Chủ sân', 'admin' => 'Quản trị viên'];

function need(string ...$modules): void
{
    $allowed = admin_access()['allowed'];
    foreach ($modules as $m) {
        if (in_array($m, $allowed, true)) {
            api_require_admin();
            return;
        }
    }
    api_require_admin($modules[0] ?? '');
}

function require_sudo(): void
{
    if (!is_sudo_active()) {
        json_error('Yêu cầu xác thực Quản trị viên (Sudo Mode) để thực hiện thao tác nhạy cảm này.', 403, ['require_sudo' => true]);
    }
}

function map_user(array $r): array
{
    return [ 
        'id' => (int) $r['id'], 'email' => $r['email'], 'fullName' => $r['full_name'], 'phone' => $r['phone'], 'role' => $r['role'],
        'businessName' => $r['business_name'], 'status' => $r['status'], 'createdAt' => iso($r['created_at']),
        'adminRole' => $r['role_key'] ?? null,
        'courtCount' => (int) ($r['court_count'] ?? 0), 'bookingCount' => (int) ($r['booking_count'] ?? 0),
    ];
}

function map_role(array $r): array
{
    return ['key' => $r['key'], 'name' => $r['name'], 'description' => $r['description'], 'permissions' => jd($r['permissions'])];
}

function all_bookings(): array
{
    auto_complete_bookings();
    $rows = q_all(BOOKING_SELECT . ' ORDER BY b.booking_date DESC, b.created_at DESC');
    return array_values(array_filter(array_map('map_booking', $rows), fn($b) => !$b['expiredHold']));
}

function owner_names(): array
{
    $map = [];
    foreach (q_all("SELECT id, full_name, business_name, email FROM users WHERE role = 'owner'") as $o) {
        $map[(int) $o['id']] = $o['business_name'] ?: ($o['full_name'] ?: $o['email']);
    }
    return $map;
}

run_api([
    // ---------------- Tổng quan ----------------
    'overview' => function () {
        need('overview');
        auto_cancel_expired_holds();
        auto_complete_bookings();

        $range = in_str('range') ?: '7d';
        if (!in_array($range, ['7d', '30d', 'month', 'custom'], true)) $range = '7d';
        $today = date('Y-m-d');
        $isDate = static fn(string $v): bool => (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && strtotime($v) !== false;
        if ($range === 'custom') {
            $rawFrom = in_str('from');
            $rawTo = in_str('to');
            $endDate = $isDate($rawTo) ? $rawTo : $today;
            $startDate = $isDate($rawFrom) ? $rawFrom : date('Y-m-d', strtotime($endDate . ' -29 day'));
            if ($startDate > $endDate) [$startDate, $endDate] = [$endDate, $startDate];
            $spanDays = max(1, min(366, (int) floor((strtotime($endDate) - strtotime($startDate)) / 86400) + 1));
            $startDate = date('Y-m-d', strtotime($endDate . ' -' . ($spanDays - 1) . ' day'));
            $prevEnd = date('Y-m-d', strtotime($startDate . ' -1 day'));
            $prevStart = date('Y-m-d', strtotime($prevEnd . ' -' . ($spanDays - 1) . ' day'));
        } elseif ($range === '30d') {
            $startDate = date('Y-m-d', strtotime('-29 day'));
            $endDate = $today;
            $prevStart = date('Y-m-d', strtotime('-59 day'));
            $prevEnd = date('Y-m-d', strtotime('-30 day'));
        } elseif ($range === 'month') {
            $startDate = date('Y-m-01');
            $endDate = $today;
            $prevStart = date('Y-m-01', strtotime('first day of last month'));
            $prevEnd = date('Y-m-t', strtotime('last month'));
        } else {
            $startDate = date('Y-m-d', strtotime('-6 day'));
            $endDate = $today;
            $prevStart = date('Y-m-d', strtotime('-13 day'));
            $prevEnd = date('Y-m-d', strtotime('-7 day'));
        }

        $cfg = system_settings_all();
        $commissionRate = max(0, min(50, (int) ($cfg['platform_commission_rate'] ?? 5)));
        $notExpired = "NOT (status = 'pending' AND payment_status = 'unpaid' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW())";
        $notExpiredB = "NOT (b.status = 'pending' AND b.payment_status = 'unpaid' AND b.hold_expires_at IS NOT NULL AND b.hold_expires_at <= NOW())";

        // Chuỗi dữ liệu theo ngày trong khoảng chọn (tách GMV toàn hệ thống & Phí sàn Admin thu trên đơn online)
        $dailyRows = q_all(
            "SELECT b.booking_date AS dt,
                    COUNT(*) AS total_count,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') THEN 1 ELSE 0 END) AS ok_count,
                    SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancel_count,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') THEN b.total_price ELSE 0 END) AS revenue,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' THEN b.total_price ELSE 0 END) AS online_revenue,
                    SUM(CASE WHEN b.status = 'cancelled' THEN b.total_price ELSE 0 END) AS cancel_revenue,
                    SUM(CASE WHEN b.status != 'cancelled' AND b.source = 'online' THEN 1 ELSE 0 END) AS online_count,
                    SUM(CASE WHEN b.status != 'cancelled' AND c.sport = 'football' THEN 1 ELSE 0 END) AS football_count,
                    SUM(CASE WHEN b.status != 'cancelled' AND c.sport = 'badminton' THEN 1 ELSE 0 END) AS badminton_count,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') AND c.sport = 'football' THEN b.total_price ELSE 0 END) AS football_revenue,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') AND c.sport = 'badminton' THEN b.total_price ELSE 0 END) AS badminton_revenue,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' AND c.sport = 'football' THEN b.total_price ELSE 0 END) AS football_online_revenue,
                    SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' AND c.sport = 'badminton' THEN b.total_price ELSE 0 END) AS badminton_online_revenue
             FROM bookings b
             LEFT JOIN courts c ON c.id = b.court_id
             WHERE $notExpiredB
               AND b.booking_date BETWEEN ? AND ?
             GROUP BY b.booking_date",
            [$startDate, $endDate]
        );
        $dailyMap = [];
        foreach ($dailyRows as $r) $dailyMap[$r['dt']] = $r;

        $days = [];
        $curTs = strtotime($startDate);
        $endTs = strtotime($endDate);
        while ($curTs <= $endTs) {
            $d = date('Y-m-d', $curTs);
            $row = $dailyMap[$d] ?? null;
            $onlineRevDay = (int) ($row['online_revenue'] ?? 0);
            $fbOnlineDay = (int) ($row['football_online_revenue'] ?? 0);
            $bmOnlineDay = (int) ($row['badminton_online_revenue'] ?? 0);
            $days[] = [
                'date' => $d,
                'revenue' => (int) ($row['revenue'] ?? 0),
                'onlineRevenue' => $onlineRevDay,
                'platformRevenue' => (int) round($onlineRevDay * $commissionRate / 100),
                'cancelRevenue' => (int) ($row['cancel_revenue'] ?? 0),
                'count' => (int) ($row['total_count'] ?? 0),
                'okCount' => (int) ($row['ok_count'] ?? 0),
                'onlineCount' => (int) ($row['online_count'] ?? 0),
                'cancelCount' => (int) ($row['cancel_count'] ?? 0),
                'footballCount' => (int) ($row['football_count'] ?? 0),
                'badmintonCount' => (int) ($row['badminton_count'] ?? 0),
                'footballRevenue' => (int) ($row['football_revenue'] ?? 0),
                'badmintonRevenue' => (int) ($row['badminton_revenue'] ?? 0),
                'footballPlatformRevenue' => (int) round($fbOnlineDay * $commissionRate / 100),
                'badmintonPlatformRevenue' => (int) round($bmOnlineDay * $commissionRate / 100),
            ];
            $curTs = strtotime('+1 day', $curTs);
        }

        // Tổng hợp kỳ hiện tại & kỳ trước để tính % tăng trưởng
        $aggPeriod = function (string $from, string $to) use ($commissionRate, $notExpiredB): array {
            $r = q_one(
                "SELECT COUNT(*) AS bookings,
                        SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END) AS pending,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') THEN 1 ELSE 0 END) AS completed,
                        SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') THEN b.total_price ELSE 0 END) AS revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' THEN b.total_price ELSE 0 END) AS online_revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source != 'online' THEN b.total_price ELSE 0 END) AS counter_revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' THEN 1 ELSE 0 END) AS online_count,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source != 'online' THEN 1 ELSE 0 END) AS counter_count,
                        SUM(CASE WHEN b.status != 'cancelled' AND c.sport = 'football' THEN 1 ELSE 0 END) AS football_count,
                        SUM(CASE WHEN b.status != 'cancelled' AND c.sport = 'badminton' THEN 1 ELSE 0 END) AS badminton_count,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND c.sport = 'football' THEN b.total_price ELSE 0 END) AS football_revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND c.sport = 'badminton' THEN b.total_price ELSE 0 END) AS badminton_revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' AND c.sport = 'football' THEN b.total_price ELSE 0 END) AS football_online_revenue,
                        SUM(CASE WHEN b.status IN ('confirmed','completed') AND b.source = 'online' AND c.sport = 'badminton' THEN b.total_price ELSE 0 END) AS badminton_online_revenue
                 FROM bookings b
                 LEFT JOIN courts c ON c.id = b.court_id
                 WHERE $notExpiredB
                   AND b.booking_date BETWEEN ? AND ?",
                [$from, $to]
            ) ?: [];
            $onlineRev = (int) ($r['online_revenue'] ?? 0);
            $fbOnlineRev = (int) ($r['football_online_revenue'] ?? 0);
            $bmOnlineRev = (int) ($r['badminton_online_revenue'] ?? 0);
            return [
                'bookings' => (int) ($r['bookings'] ?? 0),
                'pending' => (int) ($r['pending'] ?? 0),
                'completed' => (int) ($r['completed'] ?? 0),
                'cancelled' => (int) ($r['cancelled'] ?? 0),
                'revenue' => (int) ($r['revenue'] ?? 0),
                'onlineRevenue' => $onlineRev,
                'counterRevenue' => (int) ($r['counter_revenue'] ?? 0),
                'onlineCount' => (int) ($r['online_count'] ?? 0),
                'counterCount' => (int) ($r['counter_count'] ?? 0),
                'platformRevenue' => (int) round($onlineRev * $commissionRate / 100),
                'footballCount' => (int) ($r['football_count'] ?? 0),
                'badmintonCount' => (int) ($r['badminton_count'] ?? 0),
                'footballRevenue' => (int) ($r['football_revenue'] ?? 0),
                'badmintonRevenue' => (int) ($r['badminton_revenue'] ?? 0),
                'footballPlatformRevenue' => (int) round($fbOnlineRev * $commissionRate / 100),
                'badmintonPlatformRevenue' => (int) round($bmOnlineRev * $commissionRate / 100),
            ];
        };
        $curP = $aggPeriod($startDate, $endDate);
        $prevP = $aggPeriod($prevStart, $prevEnd);

        // Trạng thái đơn toàn hệ thống
        $stRow = q_one(
            "SELECT SUM(status = 'pending') AS pending,
                    SUM(status = 'confirmed') AS confirmed,
                    SUM(status = 'completed') AS completed,
                    SUM(status = 'cancelled') AS cancelled
             FROM bookings WHERE $notExpired"
        ) ?: [];
        $statuses = [
            'pending' => (int) ($stRow['pending'] ?? 0),
            'confirmed' => (int) ($stRow['confirmed'] ?? 0),
            'completed' => (int) ($stRow['completed'] ?? 0),
            'cancelled' => (int) ($stRow['cancelled'] ?? 0),
        ];
        $totalBookingsAll = array_sum($statuses);
        $validAll = max(1, $totalBookingsAll - $statuses['cancelled']);
        $completionRate = $totalBookingsAll > 0
            ? (int) round((($statuses['completed'] + $statuses['confirmed']) / $validAll) * 100)
            : 0;

        // Top 5 sân doanh thu cao nhất
        $topRows = q_all(
            "SELECT c.id, c.name, c.area,
                    COUNT(b.id) AS booking_count,
                    COALESCE(SUM(CASE WHEN b.status != 'cancelled' THEN b.total_price ELSE 0 END), 0) AS revenue
             FROM courts c
             LEFT JOIN bookings b ON b.court_id = c.id
                AND NOT (b.status = 'pending' AND b.payment_status = 'unpaid' AND b.hold_expires_at IS NOT NULL AND b.hold_expires_at <= NOW())
             WHERE c.deleted_at IS NULL
             GROUP BY c.id, c.name, c.area
             ORDER BY revenue DESC, booking_count DESC
             LIMIT 5"
        );
        $top = array_map(fn($c) => [
            'name' => $c['name'],
            'area' => $c['area'],
            'count' => (int) $c['booking_count'],
            'revenue' => (int) $c['revenue'],
        ], $topRows);

        // Top 5 chủ sân đóng góp phí sàn & giao dịch cao nhất trong kỳ
        $topOwnerRows = q_all(
            "SELECT u.id, u.full_name, u.business_name, u.status,
                    COUNT(DISTINCT CASE WHEN c.deleted_at IS NULL THEN c.id END) AS courts_count,
                    COUNT(DISTINCT CASE WHEN b.id IS NOT NULL AND $notExpiredB AND b.booking_date BETWEEN ? AND ? AND b.status IN ('confirmed','completed') THEN b.id END) AS booking_count,
                    COALESCE(SUM(CASE WHEN b.id IS NOT NULL AND $notExpiredB AND b.booking_date BETWEEN ? AND ? AND b.status IN ('confirmed','completed') THEN b.total_price ELSE 0 END), 0) AS gmv,
                    COALESCE(SUM(CASE WHEN b.id IS NOT NULL AND $notExpiredB AND b.booking_date BETWEEN ? AND ? AND b.status IN ('confirmed','completed') AND b.source = 'online' THEN b.total_price ELSE 0 END), 0) AS online_gmv
             FROM users u
             LEFT JOIN courts c ON c.owner_id = u.id
             LEFT JOIN bookings b ON b.court_id = c.id
             WHERE u.role = 'owner'
             GROUP BY u.id, u.full_name, u.business_name, u.status
             ORDER BY online_gmv DESC, gmv DESC, courts_count DESC
             LIMIT 5",
            [$startDate, $endDate, $startDate, $endDate, $startDate, $endDate]
        );
        $topOwners = array_map(function ($o) use ($commissionRate) {
            $onlineGmv = (int) ($o['online_gmv'] ?? 0);
            return [
                'id' => (int) $o['id'],
                'name' => $o['business_name'] ?: $o['full_name'],
                'ownerName' => $o['full_name'],
                'status' => $o['status'],
                'courtsCount' => (int) ($o['courts_count'] ?? 0),
                'bookingsCount' => (int) ($o['booking_count'] ?? 0),
                'gmv' => (int) ($o['gmv'] ?? 0),
                'onlineGmv' => $onlineGmv,
                'platformRevenue' => (int) round($onlineGmv * $commissionRate / 100),
            ];
        }, $topOwnerRows);

        $roles = [];
        foreach (q_all('SELECT role, COUNT(*) n FROM users GROUP BY role') as $r) $roles[$r['role']] = (int) $r['n'];
        $monthPrefix = date('Y-m') . '%';
        $monthRevenue = (int) q_val(
            "SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE $notExpired AND status IN ('confirmed','completed') AND booking_date LIKE ?",
            [$monthPrefix]
        );
        $monthOnlineRevenue = (int) q_val(
            "SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE $notExpired AND status IN ('confirmed','completed') AND source = 'online' AND booking_date LIKE ?",
            [$monthPrefix]
        );
        $payoutAgg = q_one(
            "SELECT COALESCE(SUM(CASE WHEN status = 'transferred' THEN commission_amount ELSE 0 END), 0) AS settled_commission,
                    COALESCE(SUM(CASE WHEN status = 'transferred' THEN gross_amount ELSE 0 END), 0) AS settled_gross,
                    COALESCE(SUM(CASE WHEN status = 'transferred' THEN 1 ELSE 0 END), 0) AS settled_count,
                    COALESCE(SUM(CASE WHEN status = 'pending' THEN commission_amount ELSE 0 END), 0) AS pending_commission,
                    COALESCE(SUM(CASE WHEN status = 'pending' THEN net_amount ELSE 0 END), 0) AS pending_net,
                    COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_count
             FROM payouts"
        ) ?: [];
        $newUsers = (int) q_val('SELECT COUNT(*) FROM users WHERE DATE(created_at) BETWEEN ? AND ?', [$startDate, $endDate]);
        $prevNewUsers = (int) q_val('SELECT COUNT(*) FROM users WHERE DATE(created_at) BETWEEN ? AND ?', [$prevStart, $prevEnd]);
        $newCustomers = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'customer' AND DATE(created_at) BETWEEN ? AND ?", [$startDate, $endDate]);
        $prevNewCustomers = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'customer' AND DATE(created_at) BETWEEN ? AND ?", [$prevStart, $prevEnd]);
        $revAgg = q_one("SELECT COUNT(*) AS n, COALESCE(AVG(rating), 0) AS avg_rating FROM reviews WHERE moderation_status = 'approved'") ?: [];

        $recentRows = q_all(
            BOOKING_SELECT . " WHERE $notExpiredB
             ORDER BY b.created_at DESC LIMIT 6"
        );

        // Trạng thái trực tiếp toàn hệ thống lúc này & tỷ lệ lấp đầy tuần theo chủ sân
        $nowHour = date('H') . ':00';
        $nowMin = (int) date('H') * 60 + (int) date('i');
        $nowPrefix = date('H') . ':';
        $dowNow = (int) date('N'); // 1..7
        $weekStart = date('Y-m-d', strtotime('-' . ($dowNow - 1) . ' days'));
        $weekEnd = date('Y-m-d', strtotime('+' . (7 - $dowNow) . ' days'));

        $allOwners = q_all("SELECT id, full_name, business_name, status FROM users WHERE role = 'owner' ORDER BY full_name");
        $allCourts = q_all('SELECT id, owner_id, name, status, open_time, close_time FROM courts WHERE deleted_at IS NULL');
        $todayBookings = q_all(
            "SELECT b.id, b.code, b.court_id, b.customer_name, b.start_slot, b.duration_minutes, b.slots, b.status, b.source, b.total_price, c.owner_id, c.name AS court_name
             FROM bookings b JOIN courts c ON c.id = b.court_id
             WHERE $notExpiredB AND b.booking_date = ? AND b.status != 'cancelled'",
            [$today]
        );
        $todayBlockedRows = q_all('SELECT court_id, slot FROM blocked_slots WHERE block_date = ?', [$today]);
        $blockedByCourtNow = [];
        foreach ($todayBlockedRows as $bl) {
            $sl = (string) ($bl['slot'] ?? '');
            if ($sl === $nowHour || str_starts_with($sl, $nowPrefix)) {
                $blockedByCourtNow[$bl['court_id']] = true;
            }
        }
        $weekHoursRows = q_all(
            "SELECT c.owner_id,
                    COALESCE(SUM(CASE WHEN b.duration_minutes > 0 THEN b.duration_minutes / 60 ELSE GREATEST(1, JSON_LENGTH(b.slots)) END), 0) AS booked_hours
             FROM bookings b JOIN courts c ON c.id = b.court_id
             WHERE $notExpiredB AND b.status IN ('confirmed','completed') AND b.booking_date BETWEEN ? AND ?
             GROUP BY c.owner_id",
            [$weekStart, $weekEnd]
        );
        $weekHoursByOwner = [];
        foreach ($weekHoursRows as $wh) $weekHoursByOwner[(int) $wh['owner_id']] = (float) $wh['booked_hours'];

        $toMin = static function (string $hhmm): int {
            $parts = explode(':', $hhmm);
            return ((int) ($parts[0] ?? 0)) * 60 + ((int) ($parts[1] ?? 0));
        };
        $activeBookingByCourt = [];
        $todayStatsByOwner = [];
        foreach ($todayBookings as $tb) {
            $oid = (int) $tb['owner_id'];
            if (!isset($todayStatsByOwner[$oid])) {
                $todayStatsByOwner[$oid] = ['bookings' => 0, 'gmv' => 0, 'onlineGmv' => 0];
            }
            $todayStatsByOwner[$oid]['bookings']++;
            if (in_array($tb['status'], ['confirmed', 'completed'], true)) {
                $todayStatsByOwner[$oid]['gmv'] += (int) $tb['total_price'];
                if ($tb['source'] === 'online') {
                    $todayStatsByOwner[$oid]['onlineGmv'] += (int) $tb['total_price'];
                }
            }
            $dur = max(30, (int) ($tb['duration_minutes'] ?: 60));
            $bStart = $toMin((string) $tb['start_slot']);
            $bEnd = $bStart + $dur;
            if ($bStart <= $nowMin && $nowMin < $bEnd) {
                $endStr = sprintf('%02d:%02d', intdiv($bEnd, 60) % 24, $bEnd % 60);
                $activeBookingByCourt[$tb['court_id']] = [
                    'code' => $tb['code'],
                    'courtName' => $tb['court_name'],
                    'customerName' => $tb['customer_name'],
                    'timeRange' => $tb['start_slot'] . '–' . $endStr,
                ];
            }
        }

        $courtsByOwner = [];
        foreach ($allCourts as $ct) $courtsByOwner[(int) $ct['owner_id']][] = $ct;
        $liveTotals = ['busy' => 0, 'free' => 0, 'blocked' => 0, 'closed' => 0, 'total' => count($allCourts)];
        $liveOwners = [];
        foreach ($allOwners as $ow) {
            $oid = (int) $ow['id'];
            $oCourts = $courtsByOwner[$oid] ?? [];
            $busy = 0; $free = 0; $blocked = 0; $closed = 0; $activeCount = 0; $weekOpenHours = 0.0;
            $activeMatches = [];
            foreach ($oCourts as $ct) {
                if ($ct['status'] === 'active') $activeCount++;
                $openM = $toMin((string) ($ct['open_time'] ?: '05:00'));
                $closeM = $toMin((string) ($ct['close_time'] ?: '23:00'));
                $weekOpenHours += max(0, ($closeM - $openM) / 60) * 7;
                if (isset($activeBookingByCourt[$ct['id']])) {
                    $busy++;
                    if (count($activeMatches) < 2) $activeMatches[] = $activeBookingByCourt[$ct['id']];
                } elseif (isset($blockedByCourtNow[$ct['id']]) || $ct['status'] === 'maintenance') {
                    $blocked++;
                } elseif ($ct['status'] !== 'active' || $nowMin < $openM || $nowMin >= $closeM) {
                    $closed++;
                } else {
                    $free++;
                }
            }
            $liveTotals['busy'] += $busy;
            $liveTotals['free'] += $free;
            $liveTotals['blocked'] += $blocked;
            $liveTotals['closed'] += $closed;
            $tdStat = $todayStatsByOwner[$oid] ?? ['bookings' => 0, 'gmv' => 0, 'onlineGmv' => 0];
            $wkBooked = round($weekHoursByOwner[$oid] ?? 0, 1);
            $wkPct = $weekOpenHours > 0 ? min(100, (int) round(($wkBooked / $weekOpenHours) * 100)) : 0;
            $liveOwners[] = [
                'id' => $oid,
                'name' => $ow['business_name'] ?: $ow['full_name'],
                'ownerName' => $ow['full_name'],
                'status' => $ow['status'],
                'totalCourts' => count($oCourts),
                'activeCourts' => $activeCount,
                'busyNow' => $busy,
                'freeNow' => $free,
                'blockedNow' => $blocked,
                'closedNow' => $closed,
                'todayBookings' => $tdStat['bookings'],
                'todayPlatformRevenue' => (int) round($tdStat['onlineGmv'] * $commissionRate / 100),
                'activeMatches' => $activeMatches,
                'weekBookedHours' => $wkBooked,
                'weekOccupancy' => $wkPct,
            ];
        }

        // Hàng chờ cần Admin duyệt/xử lý ngay tại Tổng quan
        $pendingBookingsList = array_map('map_booking', q_all(
            BOOKING_SELECT . " WHERE $notExpiredB AND b.status = 'pending' ORDER BY b.created_at DESC LIMIT 5"
        ));
        $pendingPayoutsList = array_map(fn($r) => [
            'id' => $r['id'],
            'ownerName' => $r['owner_name'],
            'periodLabel' => $r['period_label'],
            'netAmount' => (int) $r['net_amount'],
            'commissionAmount' => (int) $r['commission_amount'],
            'commissionRate' => (int) $r['commission_rate'],
        ], q_all("SELECT * FROM payouts WHERE status = 'pending' ORDER BY created_at DESC LIMIT 4"));
        $pendingOwnerReqList = array_map('map_owner_request', q_all(
            "SELECT r.*, u.role user_role, u.status user_status FROM owner_requests r JOIN users u ON u.id = r.user_id WHERE r.status = 'pending' ORDER BY r.created_at DESC LIMIT 4"
        ));
        $pendingCourtsList = array_map(fn($r) => [
            'id' => $r['id'],
            'name' => $r['name'],
            'area' => $r['area'],
            'sportLabel' => $r['sport_label'],
            'ownerName' => $r['business_name'] ?: $r['owner_full_name'],
        ], q_all(
            "SELECT c.id, c.name, c.area, c.sport_label, u.full_name AS owner_full_name, u.business_name
             FROM courts c LEFT JOIN users u ON u.id = c.owner_id
             WHERE c.deleted_at IS NULL AND c.status = 'pending' ORDER BY c.created_at DESC LIMIT 4"
        ));

        // Thống kê khung giờ trong kỳ chọn (nhóm 2 giờ 05:00 -> 23:00)
        $peakHourRows = q_all(
            "SELECT start_slot FROM bookings b WHERE $notExpiredB AND b.status IN ('confirmed','completed') AND b.booking_date BETWEEN ? AND ?",
            [$startDate, $endDate]
        );
        $hourCounts = [];
        foreach ($peakHourRows as $pr) {
            $hh = (int) substr((string) ($pr['start_slot'] ?? '00'), 0, 2);
            $hourCounts[$hh] = ($hourCounts[$hh] ?? 0) + 1;
        }
        $peakHours = [];
        for ($h = 5; $h < 23; $h += 2) {
            $cnt = ($hourCounts[$h] ?? 0) + ($hourCounts[$h + 1] ?? 0);
            $peakHours[] = ['label' => sprintf('%02dh–%02dh', $h, min(23, $h + 2)), 'count' => $cnt];
        }

        return [
            'range' => $range,
            'from' => $startDate,
            'to' => $endDate,
            'days' => $days,
            'statuses' => $statuses,
            'topCourts' => $top,
            'topOwners' => $topOwners,
            'liveSummary' => array_merge($liveTotals, ['nowHour' => $nowHour, 'weekStart' => $weekStart, 'weekEnd' => $weekEnd]),
            'liveOwners' => $liveOwners,
            'pendingBookingsList' => $pendingBookingsList,
            'pendingPayoutsList' => $pendingPayoutsList,
            'pendingOwnerReqList' => $pendingOwnerReqList,
            'pendingCourtsList' => $pendingCourtsList,
            'peakHours' => $peakHours,
            'roles' => $roles,
            'period' => $curP,
            'prevPeriod' => $prevP,
            'platform' => [
                'commissionRate' => $commissionRate,
                'monthRevenue' => (int) round($monthOnlineRevenue * $commissionRate / 100),
                'settledCommission' => (int) ($payoutAgg['settled_commission'] ?? 0),
                'settledGross' => (int) ($payoutAgg['settled_gross'] ?? 0),
                'settledPayoutCount' => (int) ($payoutAgg['settled_count'] ?? 0),
                'pendingCommission' => (int) ($payoutAgg['pending_commission'] ?? 0),
                'pendingPayoutNet' => (int) ($payoutAgg['pending_net'] ?? 0),
                'pendingPayoutCount' => (int) ($payoutAgg['pending_count'] ?? 0),
            ],
            'totals' => [
                'users' => array_sum($roles),
                'owners' => (int) ($roles['owner'] ?? 0),
                'activeOwners' => (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'owner' AND status = 'active'"),
                'suspendedOwners' => (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'owner' AND status = 'suspended'"),
                'customers' => (int) ($roles['customer'] ?? 0),
                'admins' => (int) ($roles['admin'] ?? 0),
                'newUsers' => $newUsers,
                'prevNewUsers' => $prevNewUsers,
                'newCustomers' => $newCustomers,
                'prevNewCustomers' => $prevNewCustomers,
                'suspended' => (int) q_val("SELECT COUNT(*) FROM users WHERE status = 'suspended'"),
                'courts' => (int) q_val('SELECT COUNT(*) FROM courts WHERE deleted_at IS NULL'),
                'activeCourts' => (int) q_val("SELECT COUNT(*) FROM courts WHERE deleted_at IS NULL AND status = 'active'"),
                'pendingCourts' => (int) q_val("SELECT COUNT(*) FROM courts WHERE deleted_at IS NULL AND status = 'pending'"),
                'bookings' => $totalBookingsAll,
                'monthRevenue' => $monthRevenue,
                'completionRate' => $completionRate,
                'avgRating' => round((float) ($revAgg['avg_rating'] ?? 0), 1),
                'reviewCount' => (int) ($revAgg['n'] ?? 0),
                'openReports' => (int) q_val("SELECT COUNT(*) FROM reports WHERE status IN ('open','reviewing')"),
                'pendingReviews' => (int) q_val("SELECT COUNT(*) FROM reviews WHERE moderation_status = 'pending'"),
                'newContacts' => (int) q_val("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'"),
                'openContacts' => (int) q_val("SELECT COUNT(*) FROM contact_messages WHERE status IN ('new','in_progress')"),
                'pendingOwnerRequests' => (int) q_val("SELECT COUNT(*) FROM owner_requests WHERE status = 'pending'"),
            ],
            'recentBookings' => array_map('map_booking', $recentRows),
            'recentAudit' => array_map(
                fn($a) => ['action' => $a['action'], 'actor' => $a['actor_name'], 'target' => $a['target_label'], 'level' => $a['level'], 'createdAt' => iso($a['created_at'])],
                q_all('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 6')
            ),
        ];
    },

    // ---------------- Tài khoản & phân quyền ----------------
    'accounts' => function () {
        need('accounts');
        $users = q_all("SELECT u.*, a.role_key,
                          (SELECT COUNT(*) FROM courts c WHERE c.owner_id = u.id AND c.deleted_at IS NULL) court_count,
                          (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = u.id) booking_count
                        FROM users u LEFT JOIN admin_role_assignments a ON a.user_id = u.id ORDER BY u.created_at DESC");
        return [
            'users' => array_map('map_user', $users),
            'roles' => array_map('map_role', q_all('SELECT * FROM admin_roles ORDER BY `key` = "super_admin" DESC, name')),
            'modules' => ADMIN_MODULES,
            'me' => (int) current_user()['id'],
        ];
    },

    'account_save' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        $email = mb_strtolower(in_str('email'));
        $name = in_str('fullName');
        $phone = in_str('phone');
        $role = in_str('role') ?: 'customer';
        $businessName = in_str('businessName');
        $address = in_str('address');
        $status = in_str('status') === 'suspended' ? 'suspended' : 'active';
        $adminRole = in_str('adminRole');
        $password = (string) (input()['password'] ?? '');

        if (!isset(ROLE_LABELS[$role])) fail('Vai trò không hợp lệ.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email chưa đúng định dạng. Ví dụ: user@example.com.');
        if (mb_strlen($name) < 2) fail('Họ tên cần ít nhất 2 ký tự.');

        if ($id <= 0) {
            // TẠO MỚI (CREATE)
            if (strlen($password) < 6) fail('Mật khẩu tạo mới cần ít nhất 6 ký tự.');
            if (q_val('SELECT id FROM users WHERE email = ?', [$email])) fail('Email này đã được sử dụng bởi tài khoản khác.');

            q('INSERT INTO users (email, password_hash, full_name, phone, address, role, business_name, status, favorites) VALUES (?,?,?,?,?,?,?,?,?)',
                [$email, password_hash($password, PASSWORD_DEFAULT), $name, $phone, $address, $role, $businessName, $status, '[]']);
            $id = (int) db()->lastInsertId();

            if ($role === 'admin' && $adminRole) {
                q('INSERT INTO admin_role_assignments (user_id, role_key, assigned_by) VALUES (?,?,?)',
                    [$id, $adminRole, admin_access()['actorName']]);
            }
            audit('accounts', 'Tạo tài khoản mới', $email, 'Tạo tài khoản ' . $name . ' (' . (ROLE_LABELS[$role] ?? $role) . ')', 'success');
            return ['id' => $id, 'created' => true];
        } else {
            // CẬP NHẬT (UPDATE)
            $existing = q_one('SELECT * FROM users WHERE id = ?', [$id]) ?: fail('Không tìm thấy tài khoản cần sửa.');
            if (q_val('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, $id])) fail('Email này đã được tài khoản khác sử dụng.');

            $me = (int) current_user()['id'];
            if ($id === $me && $status === 'suspended') fail('Bạn không thể tự khóa tài khoản của chính mình.');
            if ($id === $me && $role !== 'admin') fail('Bạn không thể tự hạ quyền quản trị của chính mình.');

            if ($existing['role'] === 'admin' && ($status === 'suspended' || $role !== 'admin')) {
                $activeAdminCount = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND status = 'active' AND id <> ?", [$id]);
                if ($activeAdminCount === 0) fail('Không thể tạm khóa hoặc chuyển vai trò của Quản trị viên duy nhất còn đang hoạt động trên hệ thống.');
            }

            if ($password !== '') {
                if (strlen($password) < 6) fail('Mật khẩu mới cần ít nhất 6 ký tự.');
                $hash = password_hash($password, PASSWORD_DEFAULT);
                q('UPDATE users SET email = ?, full_name = ?, phone = ?, address = ?, role = ?, business_name = ?, status = ?, password_hash = ? WHERE id = ?',
                    [$email, $name, $phone, $address, $role, $businessName, $status, $hash, $id]);
            } else {
                q('UPDATE users SET email = ?, full_name = ?, phone = ?, address = ?, role = ?, business_name = ?, status = ? WHERE id = ?',
                    [$email, $name, $phone, $address, $role, $businessName, $status, $id]);
            }

            if ($role === 'admin') {
                if ($adminRole) {
                    q('INSERT INTO admin_role_assignments (user_id, role_key, assigned_by) VALUES (?,?,?) ON DUPLICATE KEY UPDATE role_key = VALUES(role_key), assigned_by = VALUES(assigned_by)',
                        [$id, $adminRole, admin_access()['actorName']]);
                } else {
                    q('DELETE FROM admin_role_assignments WHERE user_id = ?', [$id]);
                }
            } else {
                q('DELETE FROM admin_role_assignments WHERE user_id = ?', [$id]);
            }

            audit('accounts', 'Cập nhật tài khoản', $email, "Chỉnh sửa thông tin {$name} (#{$id})", 'info');
            return ['id' => $id, 'created' => false];
        }
    },

    'account_delete' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        $me = (int) current_user()['id'];
        if ($id === $me) fail('Bạn không thể tự xóa tài khoản của chính mình.');
        $u = q_one('SELECT * FROM users WHERE id = ?', [$id]) ?: fail('Không tìm thấy tài khoản.');

        if ($u['role'] === 'admin') {
            $activeAdminCount = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND status = 'active' AND id <> ?", [$id]);
            if ($activeAdminCount === 0) fail('Không thể xóa Quản trị viên duy nhất còn đang hoạt động trên hệ thống.');
        }

        $courtCount = (int) q_val('SELECT COUNT(*) FROM courts WHERE owner_id = ? AND deleted_at IS NULL', [$id]);
        if ($courtCount > 0) {
            fail("Không thể xóa tài khoản này vì đang phụ trách {$courtCount} sân bóng trên hệ thống. Vui lòng chuyển giao hoặc gỡ sân trước.");
        }

        q('DELETE FROM admin_role_assignments WHERE user_id = ?', [$id]);
        q('UPDATE bookings SET customer_id = NULL WHERE customer_id = ?', [$id]);
        q('DELETE FROM users WHERE id = ?', [$id]);

        audit('accounts', 'Xóa tài khoản', $u['email'], "Đã xóa vĩnh viễn tài khoản {$u['full_name']} (#{$id})", 'danger');
        return true;
    },

    'account_role' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        $role = in_str('role');
        if (!isset(ROLE_LABELS[$role])) fail('Vai trò không hợp lệ.');
        if ($id === (int) current_user()['id']) fail('Bạn không thể tự đổi vai trò của chính mình.');
        $u = q_one('SELECT * FROM users WHERE id = ?', [$id]) ?: fail('Không tìm thấy tài khoản.');
        if ($u['role'] === 'admin' && $role !== 'admin') {
            $activeAdminCount = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND status = 'active' AND id <> ?", [$id]);
            if ($activeAdminCount === 0) fail('Hệ thống phải có ít nhất một Quản trị viên hoạt động. Không thể chuyển vai trò của Quản trị viên cuối cùng.');
        }
        q('UPDATE users SET role = ?, business_name = IF(? = "owner" AND business_name = "", full_name, business_name) WHERE id = ?', [$role, $role, $id]);
        if ($role !== 'admin') q('DELETE FROM admin_role_assignments WHERE user_id = ?', [$id]);
        audit('accounts', 'Đổi vai trò tài khoản', $u['email'], ROLE_LABELS[$u['role']] . ' → ' . ROLE_LABELS[$role], 'warning');
        return true;
    },

    'account_status' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        if ($id === (int) current_user()['id']) fail('Bạn không thể tự khóa tài khoản của chính mình.');
        $u = q_one('SELECT * FROM users WHERE id = ?', [$id]) ?: fail('Không tìm thấy tài khoản.');
        $status = in_str('status') === 'suspended' ? 'suspended' : 'active';
        if ($status === 'suspended' && $u['role'] === 'admin') {
            $activeAdminCount = (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND status = 'active' AND id <> ?", [$id]);
            if ($activeAdminCount === 0) fail('Không thể tạm khóa Quản trị viên duy nhất còn đang hoạt động trên hệ thống.');
        }
        q('UPDATE users SET status = ? WHERE id = ?', [$status, $id]);
        audit('accounts', $status === 'suspended' ? 'Tạm khóa tài khoản' : 'Mở khóa tài khoản', $u['email'], in_str('reason'), $status === 'suspended' ? 'danger' : 'success');
        return true;
    },

    'assign_admin_role' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        $key = in_str('roleKey');
        $u = q_one("SELECT * FROM users WHERE id = ? AND role = 'admin'", [$id]) ?: fail('Chỉ gán bộ quyền cho tài khoản quản trị.');
        if ($key === '') {
            q('DELETE FROM admin_role_assignments WHERE user_id = ?', [$id]);
            audit('accounts', 'Thu hồi bộ quyền quản trị', $u['email'], '', 'warning');
            return true;
        }
        $role = q_one('SELECT * FROM admin_roles WHERE `key` = ?', [$key]) ?: fail('Không tìm thấy bộ quyền.');
        q('INSERT INTO admin_role_assignments (user_id, role_key, assigned_by) VALUES (?,?,?) ON DUPLICATE KEY UPDATE role_key = VALUES(role_key), assigned_by = VALUES(assigned_by)',
            [$id, $key, admin_access()['actorName']]);
        audit('accounts', 'Gán bộ quyền quản trị', $u['email'], $role['name'], 'info');
        return true;
    },

    'role_save' => function () {
        need('accounts');
        require_sudo();
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị cấp cao được chỉnh bộ quyền.');
        $key = in_str('key') ?: slugify(in_str('name'));
        $name = in_str('name');
        if (mb_strlen($name) < 3) fail('Tên bộ quyền cần ít nhất 3 ký tự.');
        $perms = array_values(array_intersect(in_arr('permissions'), array_column(ADMIN_MODULES, 'key')));
        if (!$perms) fail('Chọn ít nhất 1 mục được phép.');
        if ($key === 'super_admin') $perms = array_column(ADMIN_MODULES, 'key');
        q('INSERT INTO admin_roles (`key`, name, description, permissions) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), permissions = VALUES(permissions)',
            [$key, $name, in_str('description'), j($perms)]);
        audit('accounts', 'Cập nhật bộ quyền', $name, count($perms) . ' mục được phép', 'warning');
        return true;
    },

    'role_delete' => function () {
        need('accounts');
        require_sudo();
        $key = in_str('key');
        if ($key === 'super_admin') fail('Không thể xóa bộ quyền Quản trị cấp cao.');
        if (q_val('SELECT COUNT(*) FROM admin_role_assignments WHERE role_key = ?', [$key])) fail('Bộ quyền đang được gán cho tài khoản, hãy thu hồi trước.');
        q('DELETE FROM admin_roles WHERE `key` = ?', [$key]);
        audit('accounts', 'Xóa bộ quyền', $key, '', 'danger');
        return true;
    },

    'verify_sudo' => function () {
        $password = (string) (input()['password'] ?? '');
        if ($password === '') fail('Vui lòng nhập mật khẩu quản trị.');
        $u = current_user();
        if (!$u) fail('Phiên đăng nhập đã hết hạn.');
        $row = q_one('SELECT password_hash FROM users WHERE id = ?', [$u['id']]);
        if (!$row || !password_verify($password, $row['password_hash'])) {
            fail('Mật khẩu quản trị không chính xác.');
        }
        activate_sudo(900);
        audit('accounts', 'Xác thực Sudo Mode', $u['email'], 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info');
        return ['ok' => true, 'expiresIn' => 900];
    },

    'impersonate' => function () {
        need('accounts');
        require_sudo();
        $id = in_int('id');
        $me = (int) current_user()['id'];
        if ($id === $me) fail('Bạn không thể đăng nhập danh nghĩa chính mình.');
        $target = q_one('SELECT id, email, full_name, role, status FROM users WHERE id = ?', [$id]);
        if (!$target) fail('Không tìm thấy tài khoản người dùng.');
        if ($target['role'] === 'admin' && admin_access()['roleKey'] !== 'super_admin') {
            fail('Chỉ Quản trị cấp cao mới được phép giả lập tài khoản quản trị khác.');
        }
        if (!start_impersonating($id)) fail('Không thể khởi tạo phiên giả lập.');
        
        $redirect = $target['role'] === 'owner' ? url('/chu-san') : ($target['role'] === 'admin' ? url('/quan-tri') : url('/tai-khoan'));
        return ['redirect' => $redirect, 'target' => $target['full_name'] ?: $target['email']];
    },

    'account_detail' => function () {
        need('accounts');
        $id = in_int('id');
        $u = q_one('SELECT u.*, a.role_key FROM users u LEFT JOIN admin_role_assignments a ON a.user_id = u.id WHERE u.id = ?', [$id]);
        if (!$u) fail('Không tìm thấy tài khoản.');

        $rows = q_all(BOOKING_SELECT . ' WHERE b.customer_id = ? ORDER BY b.created_at DESC LIMIT 6', [$id]);
        $recentBookings = array_map('map_booking', $rows);

        $totalSpent = (int) q_val("SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE customer_id = ? AND status IN ('confirmed', 'completed')", [$id]);
        $totalBookings = (int) q_val("SELECT COUNT(*) FROM bookings WHERE customer_id = ?", [$id]);

        $courts = [];
        $ownerRevenue = 0;
        if ($u['role'] === 'owner') {
            $courts = q_all("SELECT id, name, sport, sport_label, area, status, rating, review_count, monthly_bookings FROM courts WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC", [$id]);
            $ownerRevenue = (int) q_val("SELECT COALESCE(SUM(b.total_price), 0) FROM bookings b JOIN courts c ON c.id = b.court_id WHERE c.owner_id = ? AND b.status IN ('confirmed', 'completed')", [$id]);
        }

        $logs = q_all("SELECT * FROM audit_logs WHERE target_label LIKE ? OR detail LIKE ? OR actor_id = ? ORDER BY id DESC LIMIT 10",
            ['%' . $u['email'] . '%', '%' . $u['email'] . '%', $id]);

        return [
            'user' => map_user($u),
            'phone' => $u['phone'],
            'address' => $u['address'],
            'totalSpent' => $totalSpent,
            'totalBookings' => $totalBookings,
            'ownerRevenue' => $ownerRevenue,
            'courts' => $courts,
            'recentBookings' => $recentBookings,
            'auditLogs' => array_map(fn($a) => [
                'action' => $a['action'],
                'actor' => $a['actor_name'],
                'detail' => $a['detail'],
                'level' => $a['level'],
                'createdAt' => iso($a['created_at']),
            ], $logs),
        ];
    },

    // ---------------- Quản lý chủ sân ----------------
    'owners' => function () {
        need('owners', 'accounts');
        $owners = q_all("SELECT u.*,
                            (SELECT COUNT(*) FROM courts c WHERE c.owner_id = u.id AND c.deleted_at IS NULL) court_count,
                            (SELECT GROUP_CONCAT(c.name SEPARATOR ', ') FROM courts c WHERE c.owner_id = u.id AND c.deleted_at IS NULL) court_names,
                            (SELECT COUNT(*) FROM bookings b JOIN courts c ON c.id = b.court_id WHERE c.owner_id = u.id) booking_count,
                            (SELECT COALESCE(SUM(b.total_price), 0) FROM bookings b JOIN courts c ON c.id = b.court_id WHERE c.owner_id = u.id AND b.status IN ('confirmed','completed')) revenue
                         FROM users u
                         WHERE u.role = 'owner'
                         ORDER BY u.created_at DESC");

        $mappedOwners = array_map(function ($u) {
            $user = map_user($u);
            $user['courtCount'] = (int) $u['court_count'];
            $user['courtNames'] = (string) ($u['court_names'] ?? '');
            $user['bookingCount'] = (int) $u['booking_count'];
            $user['revenue'] = (int) $u['revenue'];
            return $user;
        }, $owners);

        $pendingReqs = (int) q_val("SELECT COUNT(*) FROM owner_requests WHERE status = 'pending'");
        $totalCourts = (int) q_val("SELECT COUNT(*) FROM courts WHERE owner_id IS NOT NULL AND deleted_at IS NULL");
        $totalRevenue = (int) q_val("SELECT COALESCE(SUM(total_price), 0) FROM bookings b JOIN courts c ON c.id = b.court_id WHERE c.owner_id IS NOT NULL AND b.status IN ('confirmed','completed')");

        return [
            'owners' => $mappedOwners,
            'roles' => array_map('map_role', q_all('SELECT * FROM admin_roles ORDER BY `key` = "super_admin" DESC, name')),
            'stat' => [
                'total' => count($mappedOwners),
                'active' => count(array_filter($mappedOwners, fn($o) => $o['status'] === 'active')),
                'suspended' => count(array_filter($mappedOwners, fn($o) => $o['status'] === 'suspended')),
                'pendingRequests' => $pendingReqs,
                'totalCourts' => $totalCourts,
                'totalRevenue' => $totalRevenue,
            ],
            'me' => (int) current_user()['id'],
        ];
    },

    // ---------------- Yêu cầu làm chủ sân ----------------
    'owner_requests' => function () {
        need('owners', 'accounts');
        return array_map('map_owner_request', q_all("SELECT r.*, u.role user_role, u.status user_status FROM owner_requests r JOIN users u ON u.id = r.user_id
            ORDER BY FIELD(r.status, 'pending', 'approved', 'rejected'), r.created_at DESC"));
    },

    'owner_request_review' => function () {
        need('owners', 'accounts');
        $r = q_one('SELECT r.*, u.email user_email, u.role user_role FROM owner_requests r JOIN users u ON u.id = r.user_id WHERE r.id = ?', [in_str('id')]) ?: fail('Không tìm thấy yêu cầu.');
        if ($r['status'] !== 'pending') fail('Yêu cầu này đã được xử lý.');
        $approve = in_str('decision') === 'approve';
        $note = mb_substr(in_str('note'), 0, 255);
        if (!$approve && mb_strlen($note) < 5) fail('Vui lòng ghi lý do từ chối (ít nhất 5 ký tự) để gửi cho người đăng ký.');
        q('UPDATE owner_requests SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
            [$approve ? 'approved' : 'rejected', $note, admin_access()['actorName'], $r['id']]);
        if ($approve) {
            q("UPDATE users SET role = 'owner', business_name = ?, phone = IF(phone = '', ?, phone), address = IF(address = '', ?, address) WHERE id = ?",
                [$r['business_name'], $r['phone'], $r['address'], $r['user_id']]);
            push_notification((int) $r['user_id'], 'Đăng ký chủ sân đã được duyệt!', 'Chúc mừng bạn! Yêu cầu đăng ký cơ sở "' . $r['business_name'] . '" đã được phê duyệt. Kênh chủ sân đã sẵn sàng hoạt động.', 'system', '/chu-san', 'or_approved:' . $r['id'], 'owner');
        } else {
            push_notification((int) $r['user_id'], 'Yêu cầu đăng ký chủ sân chưa được duyệt', 'Lý do: ' . $note, 'system', '/dang-ky-chu-san', 'or_rejected:' . $r['id'], 'customer');
        }
        // Khi duyệt đăng ký chủ sân: tự động khởi tạo sân mà chủ sân đã đăng ký (gắn đúng owner_id)
        if ($approve && !q_val('SELECT id FROM courts WHERE owner_id = ? AND name = ? AND deleted_at IS NULL', [$r['user_id'], $r['business_name']])) {
            $sport = ($r['sports'] === 'badminton') ? 'badminton' : 'football';
            $cid = 'oc-' . bin2hex(random_bytes(4));
            $slug = slugify($r['business_name']) ?: $cid;
            while (q_val('SELECT id FROM courts WHERE slug = ?', [$slug])) $slug .= '-' . random_int(2, 99);
            $price = $sport === 'badminton' ? 80000 : 180000;
            $peak = $sport === 'badminton' ? 100000 : 240000;
            $bands = [
                ['id' => 'morning', 'label' => 'Buổi sáng và chiều', 'shortLabel' => 'Sáng – chiều', 'start' => '05:00', 'end' => '17:00', 'price' => $price],
                ['id' => 'evening', 'label' => 'Buổi tối', 'shortLabel' => 'Tối', 'start' => '17:00', 'end' => '23:00', 'price' => $peak, 'peak' => true],
            ];
            $defaultImg = $sport === 'badminton' ? CATEGORY_IMAGE_BADMINTON : CATEGORY_IMAGE_FOOTBALL;
            $reqImgs = !empty($r['images']) ? jd($r['images']) : [];
            $courtImages = !empty($reqImgs) && is_array($reqImgs) ? $reqImgs : [$defaultImg];
            q('INSERT INTO courts (id, slug, owner_id, name, sport, sport_label, area, address, price_per_hour, peak_price, price_bands, images, description, status, open_time, close_time, highlights, facilities, map_query) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$cid, $slug, $r['user_id'], $r['business_name'], $sport, sport_label($sport), 'Tân Lợi', $r['address'] ?: 'TP. Buôn Ma Thuột', $price, $peak, j($bands), j($courtImages), $r['note'] ?: ('Cơ sở ' . $r['business_name'] . ' tại Buôn Ma Thuột.'), 'active', '05:00', '23:00', j(['Sân mới đăng ký', 'Đặt lịch online 24/7']), j(['Bãi giữ xe', 'Nước uống']), $r['address'] ?: 'TP. Buôn Ma Thuột']);
        }
        audit('accounts', $approve ? 'Duyệt đăng ký chủ sân' : 'Từ chối đăng ký chủ sân', $r['business_name'] . ' · ' . $r['user_email'], $note, $approve ? 'success' : 'warning');
        @send_owner_request_result_email($r, $approve, $note);
        return true;
    },

    'owner_create' => function () {
        need('owners', 'accounts');
        require_sudo();
        $name = in_str('fullName');
        $business = in_str('businessName');
        $email = strtolower(in_str('email'));
        $phone = preg_replace('/[^\d+]/', '', in_str('phone'));
        $address = in_str('address');
        $password = in_str('password') ?: '123456';
        if (mb_strlen($name) < 2) fail('Vui lòng nhập họ tên chủ sân.');
        if (mb_strlen($business) < 2) fail('Vui lòng nhập tên cơ sở / sân.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email không hợp lệ.');
        if (q_val('SELECT id FROM users WHERE email = ?', [$email])) fail('Email này đã được sử dụng.');
        if (strlen($password) < 6) fail('Mật khẩu tối thiểu 6 ký tự.');

        $hash = password_hash($password, PASSWORD_DEFAULT);
        q('INSERT INTO users (email, password_hash, full_name, phone, address, role, business_name, status, favorites) VALUES (?,?,?,?,?,?,?,?,?)',
            [$email, $hash, $name, $phone, $address, 'owner', $business, 'active', '[]']);
        audit('accounts', 'Thêm chủ sân mới', $business . ' · ' . $email, 'Admin tạo trực tiếp', 'success');
        return true;
    },

    'owner_edit' => function () {
        need('owners', 'accounts');
        require_sudo();
        $id = in_int('id');
        $u = q_one("SELECT * FROM users WHERE id = ? AND role = 'owner'", [$id]) ?: fail('Không tìm thấy chủ sân.');
        $name = in_str('fullName');
        $business = in_str('businessName');
        $phone = preg_replace('/[^\d+]/', '', in_str('phone'));
        $address = in_str('address');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập họ tên chủ sân.');
        if (mb_strlen($business) < 2) fail('Vui lòng nhập tên cơ sở / sân.');

        $email = strtolower(in_str('email'));
        if ($email && $email !== $u['email']) {
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email không hợp lệ.');
            if (q_val('SELECT id FROM users WHERE email = ? AND id != ?', [$email, $id])) fail('Email này đã được sử dụng.');
        } else {
            $email = $u['email'];
        }

        q('UPDATE users SET full_name = ?, business_name = ?, phone = ?, address = ?, email = ? WHERE id = ?',
            [$name, $business, $phone, $address, $email, $id]);
        audit('accounts', 'Sửa thông tin chủ sân', $business . ' · ' . $email, 'Cập nhật thông tin cơ sở', 'info');
        return true;
    },

    // ---------------- Sân ----------------
    'courts' => function () {
        need('courts');
        $names = owner_names();
        $bookings = q_all("SELECT court_id, COUNT(*) n, SUM(IF(status IN ('confirmed','completed'), total_price, 0)) rev FROM bookings GROUP BY court_id");
        $stat = array_column($bookings, null, 'court_id');
        return [
            'courts' => array_map(function ($r) use ($names, $stat) {
                $c = map_court($r);
                $c['ownerName'] = $c['ownerId'] ? ($names[$c['ownerId']] ?? 'Không rõ') : 'Hệ thống';
                $c['bookingCount'] = (int) ($stat[$c['id']]['n'] ?? 0);
                $c['revenue'] = (int) ($stat[$c['id']]['rev'] ?? 0);
                return $c;
            }, q_all('SELECT * FROM courts ORDER BY deleted_at IS NOT NULL, sort_order, created_at')),
            'owners' => array_map(fn($id, $n) => ['id' => $id, 'name' => $n], array_keys($names), $names),
        ];
    },

    'court_status' => function () {
        need('courts');
        $c = q_one('SELECT * FROM courts WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy sân.');
        $status = in_str('status');
        if (!in_array($status, ['active', 'pending', 'maintenance', 'paused'], true)) fail('Trạng thái không hợp lệ.');
        q('UPDATE courts SET status = ? WHERE id = ?', [$status, $c['id']]);
        $actionLabel = $c['status'] === 'pending' && $status === 'active' ? 'Duyệt sân mới' : ($status === 'active' ? 'Mở lại sân' : 'Tạm dừng sân');
        audit('courts', $actionLabel, $c['name'], in_str('reason'), $status === 'active' ? 'success' : 'warning');
        if (!empty($c['owner_id'])) {
            $reasonTxt = in_str('reason');
            push_notification(
                (int) $c['owner_id'],
                "{$actionLabel}: {$c['name']}",
                $reasonTxt ? "Ghi chú từ Quản trị: {$reasonTxt}" : "Quản trị viên đã cập nhật trạng thái sân {$c['name']}.",
                'system',
                '/chu-san?tab=courts',
                null,
                'owner',
                ['courtId' => $c['id'], 'status' => $status]
            );
        }
        return true;
    },

    'court_owner' => function () {
        need('courts');
        $c = q_one('SELECT * FROM courts WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy sân.');
        $owner = in_int('ownerId');
        if ($owner && !q_val("SELECT id FROM users WHERE id = ? AND role = 'owner'", [$owner])) fail('Tài khoản được chọn không phải chủ sân.');
        q('UPDATE courts SET owner_id = ? WHERE id = ?', [$owner ?: null, $c['id']]);
        audit('courts', 'Đổi chủ sân phụ trách', $c['name'], $owner ? (owner_names()[$owner] ?? '') : 'Hệ thống', 'info');
        return true;
    },

    'court_featured' => function () {
        need('courts');
        $c = q_one('SELECT * FROM courts WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy sân.');
        q('UPDATE courts SET featured = 1 - featured WHERE id = ?', [$c['id']]);
        audit('courts', $c['featured'] ? 'Bỏ nổi bật sân' : 'Đánh dấu sân nổi bật', $c['name']);
        return true;
    },

    'court_remove' => function () {
        need('courts');
        $c = q_one('SELECT * FROM courts WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy sân.');
        if (input()['restore'] ?? false) {
            q("UPDATE courts SET deleted_at = NULL, status = 'paused' WHERE id = ?", [$c['id']]);
            audit('courts', 'Khôi phục sân', $c['name'], '', 'success');
        } else {
            q("UPDATE courts SET deleted_at = NOW(), status = 'paused' WHERE id = ?", [$c['id']]);
            audit('courts', 'Gỡ sân khỏi nền tảng', $c['name'], in_str('reason'), 'danger');
        }
        return true;
    },

    'court_save' => function () {
        need('courts');
        require_sudo();
        $id = in_str('id');
        $name = in_str('name');
        if (mb_strlen($name) < 3) fail('Tên sân cần ít nhất 3 ký tự.');
        $sport = in_str('sport') === 'badminton' ? 'badminton' : 'football';
        $price = in_int('pricePerHour');
        $peak = in_int('peakPrice') ?: $price;
        if ($price <= 0) fail('Vui lòng nhập giá thuê mỗi giờ.');
        $area = in_str('area') ?: 'Tân Lợi';
        $address = in_str('address') ?: 'Buôn Ma Thuột';
        $d = input();
        $ownerId = in_int('ownerId') ?: null;
        $rawImages = is_array($d['images'] ?? null) ? $d['images'] : (in_str('image') !== '' ? [in_str('image')] : []);
        $images = save_court_images([], $rawImages);
        if (!$images) {
            $images = ['https://images.unsplash.com/photo-1529900240041-22f114d18e40?w=1000'];
        }
        $status = in_array(in_str('status'), ['active', 'pending', 'maintenance', 'paused'], true) ? in_str('status') : 'active';
        $featured = in_int('featured') ? 1 : 0;
        $desc = in_str('description') ?: 'Sân thể thao chất lượng cao tại Buôn Ma Thuột.';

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
        if (!$subNames && is_array($d['subCourts'] ?? null)) {
            foreach (array_filter(array_map('trim', $d['subCourts']), 'strlen') as $sName) {
                $sName = mb_substr($sName, 0, 80);
                $key = mb_strtolower($sName);
                if (isset($seenSub[$key])) continue;
                $seenSub[$key] = true;
                $subNames[] = $sName;
                $subDetails[] = ['name' => $sName, 'area' => $area, 'fieldType' => ''];
            }
        }

        $bands = [
            ['id' => 'morning', 'label' => 'Buổi sáng và chiều', 'shortLabel' => 'Sáng – chiều', 'start' => '05:00', 'end' => '17:00', 'price' => $price],
            ['id' => 'evening', 'label' => 'Buổi tối', 'shortLabel' => 'Tối', 'start' => '17:00', 'end' => '23:00', 'price' => $peak, 'peak' => true],
        ];

        if (!$id) {
            $num = (int) q_val('SELECT MAX(CAST(SUBSTRING(id, 2) AS UNSIGNED)) FROM courts');
            $id = 'c' . str_pad((string) ($num + 1), 2, '0', STR_PAD_LEFT);
            $slug = slugify($name);
            if (q_val('SELECT id FROM courts WHERE slug = ?', [$slug])) {
                $slug .= '-' . bin2hex(random_bytes(2));
            }
            if (!$subNames) {
                $subNames = ['Sân 1'];
                $subDetails = [['name' => 'Sân 1', 'area' => $area, 'fieldType' => '']];
            }
            q('INSERT INTO courts (id, slug, owner_id, name, sport, sport_label, area, address, price_per_hour, peak_price, price_bands, images, description, status, featured, open_time, close_time, highlights, facilities, sub_courts, sub_court_details) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$id, $slug, $ownerId, $name, $sport, sport_label($sport), $area, $address, $price, $peak, j($bands), j($images), $desc, $status, $featured, '05:00', '23:00', j(['Mặt sân mới', 'Đèn LED chiếu sáng']), j(['Bãi giữ xe', 'Nước uống']), j($subNames), j($subDetails)]);
            audit('courts', 'Thêm sân mới', $name, "Tạo sân {$name} ({$area})", 'success');
            return ['id' => $id, 'created' => true];
        } else {
            $c = q_one('SELECT * FROM courts WHERE id = ?', [$id]) ?: fail('Không tìm thấy sân.');
            $finalSubNames = $subNames ?: court_sub_courts_list($c);
            $finalSubDetails = $subDetails ?: court_sub_court_details_list($c);
            q('UPDATE courts SET name = ?, sport = ?, sport_label = ?, area = ?, address = ?, owner_id = ?, price_per_hour = ?, peak_price = ?, price_bands = ?, images = ?, description = ?, status = ?, featured = ?, sub_courts = ?, sub_court_details = ? WHERE id = ?',
                [$name, $sport, sport_label($sport), $area, $address, $ownerId, $price, $peak, j($bands), j($images), $desc, $status, $featured, j($finalSubNames), j($finalSubDetails), $id]);
            audit('courts', 'Cập nhật sân', $name, "Sửa thông tin sân {$name} (#{$id})", 'info');
            return ['id' => $id, 'created' => false];
        }
    },

    'court_upload_images' => function () {
        need('courts');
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

    'court_delete_permanent' => function () {
        need('courts');
        require_sudo();
        $id = in_str('id');
        $c = q_one('SELECT * FROM courts WHERE id = ?', [$id]) ?: fail('Không tìm thấy sân.');
        $bookings = (int) q_val('SELECT COUNT(*) FROM bookings WHERE court_id = ?', [$id]);
        if ($bookings > 0) {
            fail("Sân này đã có {$bookings} đơn đặt trong lịch sử. Để bảo toàn dữ liệu đối soát tài chính, bạn hãy dùng chức năng 'Gỡ sân' thay vì xóa vĩnh viễn.");
        }
        q('DELETE FROM courts WHERE id = ?', [$id]);
        audit('courts', 'Xóa sân vĩnh viễn', $c['name'], "Đã xóa vĩnh viễn sân {$c['name']} khỏi hệ thống", 'danger');
        return true;
    },

    // ---------------- Đơn & hóa đơn ----------------
    'bookings' => function () {
        need('bookings');
        auto_cancel_expired_holds();
        return all_bookings();
    },

    'booking_status' => function () {
        need('bookings');
        auto_cancel_expired_holds();
        $b = q_one('SELECT * FROM bookings WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy đơn.');
        $status = in_str('status') ?: $b['status'];
        if (!in_array($status, ['pending', 'confirmed', 'completed', 'cancelled'], true)) fail('Trạng thái không hợp lệ.');
        $reqPay = in_str('paymentStatus');
        $validPays = ['unpaid', 'deposit_claimed', 'deposit_paid', 'paid', 'refund_pending', 'refunded'];
        $nextPay = ($reqPay && in_array($reqPay, $validPays, true)) ? $reqPay : $b['payment_status'];
        $reason = $status === 'cancelled' ? (in_str('reason') ?: 'Quản trị viên hủy / từ chối đơn') : null;
        $now = date('Y-m-d H:i:s');
        $holdExp = null;
        $holdMins = max(1, (int) (system_setting('hold_minutes', (string) HOLD_MINUTES) ?: HOLD_MINUTES));

        if ($status === 'confirmed') {
            $slots = jd($b['slots']);
            $bAttrs = extract_booking_attributes($b['court_name'] ?? '', $b['note'] ?? '');
            $unavailable = array_intersect($slots, taken_slots($b['court_id'], $b['booking_date'], $b['id'], $bAttrs['fieldType'], $bAttrs['spaceType']));
            if (!empty($unavailable)) {
                fail('Không thể duyệt đơn vì khung giờ ' . implode(', ', $unavailable) . ' ngày ' . $b['booking_date'] . ' đã bị trùng lịch với đơn khác hoặc đang bị khóa.');
            }
            if ($b['source'] === 'online' && (int) $b['deposit_amount'] > 0 && $nextPay === 'unpaid') {
                $holdExp = date('Y-m-d H:i:s', time() + $holdMins * 60);
                q('UPDATE bookings SET approved_at = ?, hold_expires_at = ?, status = ?, payment_status = ?, reject_reason = NULL, cancel_reason = NULL WHERE id = ?', [$now, $holdExp, 'confirmed', $nextPay, $b['id']]);
            } else {
                q('UPDATE bookings SET approved_at = COALESCE(approved_at, ?), hold_expires_at = NULL, status = ?, payment_status = ?, reject_reason = NULL, cancel_reason = NULL WHERE id = ?', [$now, 'confirmed', $nextPay, $b['id']]);
                if ($reqPay === '') approve_deposit($b, $status);
            }
        } elseif ($status === 'completed') {
            q('UPDATE bookings SET approved_at = COALESCE(approved_at, ?), hold_expires_at = NULL, status = ?, payment_status = ?, reject_reason = NULL, cancel_reason = NULL WHERE id = ?', [$now, 'completed', $nextPay, $b['id']]);
        } elseif ($status === 'pending') {
            q('UPDATE bookings SET status = ?, payment_status = ?, hold_expires_at = NULL, reject_reason = NULL, cancel_reason = NULL WHERE id = ?', ['pending', $nextPay, $b['id']]);
        } else {
            q('UPDATE bookings SET status = ?, payment_status = ?, hold_expires_at = NULL, reject_reason = ? WHERE id = ?', [$status, $nextPay, $reason, $b['id']]);
            if ($reqPay === '') approve_deposit($b, $status);
        }

        $statusLabels = ['pending' => 'Chờ xác nhận', 'confirmed' => 'Đã xác nhận', 'completed' => 'Hoàn thành', 'cancelled' => 'Đã hủy'];
        $targetUserId = resolve_booking_customer_id($b);
        if ($targetUserId > 0 && $status !== $b['status']) {
            if ($status === 'confirmed' && !empty($holdExp)) {
                push_notification(
                    $targetUserId,
                    "Còn {$holdMins} phút chuyển cọc đơn #{$b['code']}!",
                    'Đơn đặt sân tại ' . ($b['court_name'] ?: 'sân thể thao') . ' đã được duyệt. Vui lòng chuyển ' . money((int) $b['deposit_amount']) . ' trước ' . date('H:i:s', strtotime($holdExp)) . ' để giữ chỗ.',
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
                    'Đơn đặt sân tại ' . ($b['court_name'] ?: 'sân thể thao') . ' ngày ' . date('d/m/Y', strtotime($b['booking_date'])) . ' đã được duyệt thành công.',
                    'booking',
                    '/don-dat-san/' . $b['code'],
                    'cust_confirmed:' . $b['code'],
                    'customer',
                    ['kind' => 'booking_confirmed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            } elseif ($status === 'completed') {
                push_notification(
                    $targetUserId,
                    'Đơn đặt sân #' . $b['code'] . ' đã hoàn thành!',
                    'Đơn đặt sân tại ' . ($b['court_name'] ?: 'sân thể thao') . ' đã được cập nhật hoàn thành.',
                    'booking',
                    '/don-dat-san/' . $b['code'],
                    null,
                    'customer',
                    ['kind' => 'booking_completed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            } elseif ($status === 'cancelled') {
                push_notification(
                    $targetUserId,
                    'Đơn đặt sân #' . $b['code'] . ' đã bị hủy / từ chối',
                    'Lý do: ' . ($reason ?: 'Đơn đã bị hủy.') . '.',
                    'booking',
                    '/don-dat-san/' . $b['code'],
                    null,
                    'customer',
                    ['kind' => 'booking_cancelled', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
                );
            }
        }
        $courtOwner = q_val('SELECT owner_id FROM courts WHERE id = ?', [$b['court_id']]);
        if ($courtOwner && ($status !== $b['status'] || $nextPay !== $b['payment_status'])) {
            push_notification(
                (int) $courtOwner,
                'Quản trị cập nhật đơn #' . $b['code'] . ' → ' . ($statusLabels[$status] ?? $status),
                ($b['court_name'] ?: 'Sân') . ' · ' . date('d/m/Y', strtotime($b['booking_date'])) . ($reason ? " · {$reason}" : ''),
                'booking',
                '/chu-san?tab=bookings',
                null,
                'owner',
                ['kind' => $status === 'cancelled' ? 'booking_cancelled' : 'booking_confirmed', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
            );
        }
        audit('bookings', 'Cập nhật trạng thái đơn → ' . ($statusLabels[$status] ?? $status), $b['code'] . ' · ' . $b['court_name'], trim(($reason ? $reason . ' · ' : '') . "TT: {$nextPay}"), $status === 'cancelled' ? 'warning' : 'success');
        $updated = map_booking(q_one(BOOKING_SELECT . ' WHERE b.id = ?', [$b['id']]));
        ws_emit_booking((string) $b['court_id'], (string) $b['booking_date'], (string) $b['code'], $status, $updated['paymentStatus'] ?? $nextPay, 'booking_status');
        if (in_array($status, ['confirmed', 'cancelled'], true) && $status !== $b['status']) {
            @send_booking_status_email($updated, $status, (string) ($reason ?: ''), 'admin');
        }
        return $updated;
    },

    'invoices' => function () {
        need('payments', 'invoices');
        return invoices_where('1');
    },

    // ---------------- Danh mục (Loại sân, Tiện ích, Khu vực) ----------------
    'categories' => function () {
        need('categories');
        $counts = [];
        foreach (q_all('SELECT sport, area, facilities FROM courts WHERE deleted_at IS NULL') as $c) {
            $counts['sport:' . $c['sport']] = ($counts['sport:' . $c['sport']] ?? 0) + 1;
            $counts['area:' . $c['area']] = ($counts['area:' . $c['area']] ?? 0) + 1;
            foreach (jd($c['facilities']) as $fac) {
                $k = 'amenity:' . mb_strtolower(trim((string) $fac));
                $counts[$k] = ($counts[$k] ?? 0) + 1;
            }
        }
        return array_map(fn($r) => [
            'id' => $r['id'], 'kind' => $r['kind'], 'name' => $r['name'], 'slug' => $r['slug'], 'description' => $r['description'], 'icon' => $r['icon'],
            'sortOrder' => (int) $r['sort_order'], 'active' => (bool) $r['active'],
            'courtCount' => $r['kind'] === 'amenity'
                ? ($counts['amenity:' . mb_strtolower(trim($r['name']))] ?? 0)
                : ($counts[$r['kind'] . ':' . ($r['kind'] === 'sport' ? $r['slug'] : $r['name'])] ?? 0),
        ], q_all('SELECT * FROM categories ORDER BY kind, sort_order, name'));
    },

    'category_save' => function () {
        need('categories');
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị hệ thống mới có quyền thêm/sửa danh mục. Nhân viên chỉ có quyền xem.');
        $name = in_str('name');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập tên danh mục.');
        $kind = in_array(in_str('kind'), ['sport', 'area', 'amenity'], true) ? in_str('kind') : 'sport';
        $vals = [$kind, $name, in_str('slug') ?: slugify($name), in_str('description'), in_str('icon') ?: 'ri-price-tag-3-line', in_int('sortOrder'), (input()['active'] ?? true) ? 1 : 0];
        if ($id = in_str('id')) {
            q('UPDATE categories SET kind=?, name=?, slug=?, description=?, icon=?, sort_order=?, active=? WHERE id = ?', array_merge($vals, [$id]));
            audit('categories', 'Cập nhật danh mục', $name);
        } else {
            q('INSERT INTO categories (kind, name, slug, description, icon, sort_order, active, id) VALUES (?,?,?,?,?,?,?,?)', array_merge($vals, [uid('cat-')]));
            audit('categories', 'Thêm danh mục', $name, '', 'success');
        }
        return true;
    },

    'category_toggle' => function () {
        need('categories');
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị hệ thống mới có quyền ẩn/hiện danh mục. Nhân viên chỉ có quyền xem.');
        $c = q_one('SELECT * FROM categories WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy danh mục.');
        $newActive = $c['active'] ? 0 : 1;
        q('UPDATE categories SET active = ? WHERE id = ?', [$newActive, $c['id']]);
        audit('categories', $newActive ? 'Hiện danh mục' : 'Ẩn danh mục', $c['name'], '', $newActive ? 'success' : 'warning');
        return true;
    },

    'category_delete' => function () {
        need('categories');
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị hệ thống mới có quyền xóa danh mục. Nhân viên chỉ có quyền xem.');
        $c = q_one('SELECT * FROM categories WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy danh mục.');
        q('DELETE FROM categories WHERE id = ?', [$c['id']]);
        audit('categories', 'Xóa danh mục', $c['name'], '', 'danger');
        return true;
    },

    // ---------------- Dịch vụ & Thuộc tính chung (Admin + Chủ sân) ----------------
    'shared_services' => function () {
        need('categories');
        ensure_sitemap_schema();
        $services = q_all('SELECT * FROM owner_services WHERE is_shared = 1 ORDER BY sort_order, name');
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
            'isShared' => true,
            'name' => $s['name'],
            'category' => $s['category'],
            'sport' => $s['sport'] ?? 'all',
            'unit' => $s['unit'],
            'price' => (int) $s['price'],
            'stock' => (int) $s['stock'],
            'hasVariants' => (bool) ($s['has_variants'] ?? 0),
            'attributesSchema' => jd($s['attributes_schema'] ?? '[]'),
            'variants' => $variantsMap[$s['id']] ?? [],
            'active' => (bool) $s['active'],
        ], $services);
    },

    'shared_service_save' => function () {
        need('categories');
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị hệ thống mới có quyền thêm/sửa dịch vụ dùng chung.');
        ensure_sitemap_schema();
        $name = in_str('name');
        if (mb_strlen($name) < 2) fail('Vui lòng nhập tên dịch vụ.');
        $cat = in_array(in_str('category'), ['drink', 'rental', 'food', 'other'], true) ? in_str('category') : 'drink';
        $sport = in_array(in_str('sport'), ['football', 'badminton', 'all'], true) ? in_str('sport') : 'all';
        $unit = in_str('unit') ?: 'cái';
        $price = max(0, in_int('price'));
        $stock = max(0, in_int('stock'));
        $active = (input()['active'] ?? true) ? 1 : 0;
        $hasVariants = !empty(input()['hasVariants']) ? 1 : 0;
        $attributesSchema = in_arr('attributesSchema');
        $rawVariants = in_arr('variants');

        if ($hasVariants && $rawVariants) {
            $varPrices = array_column($rawVariants, 'price');
            $price = $varPrices ? min(array_map('intval', $varPrices)) : $price;
            $stock = array_sum(array_map(fn($v) => max(0, (int) ($v['stock'] ?? 0)), $rawVariants));
        }

        $id = in_str('id');
        $ownerId = (int) (q_val("SELECT id FROM users WHERE role IN ('owner','admin') ORDER BY id ASC LIMIT 1") ?: 2);
        if ($id) {
            $exists = q_one('SELECT id, owner_id FROM owner_services WHERE id = ?', [$id]);
            if (!$exists) fail('Không tìm thấy dịch vụ.');
            $ownerId = (int) $exists['owner_id'];
            q('UPDATE owner_services SET name = ?, category = ?, sport = ?, unit = ?, price = ?, stock = ?, has_variants = ?, attributes_schema = ?, active = ?, is_shared = 1 WHERE id = ?',
                [$name, $cat, $sport, $unit, $price, $stock, $hasVariants, j($attributesSchema), $active, $id]);
            audit('categories', 'Cập nhật dịch vụ chung', $name);
        } else {
            $id = uid('sv-');
            q('INSERT INTO owner_services (id, owner_id, name, category, sport, unit, price, stock, has_variants, attributes_schema, active, is_shared, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,999)',
                [$id, $ownerId, $name, $cat, $sport, $unit, $price, $stock, $hasVariants, j($attributesSchema), $active]);
            audit('categories', 'Thêm dịch vụ chung', $name, '', 'success');
        }

        if ($hasVariants && $rawVariants) {
            $keptVarIds = [];
            foreach ($rawVariants as $idx => $v) {
                $vid = !empty($v['id']) ? $v['id'] : uid('svvar-');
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
                   [$vid, $id, $ownerId, $vsku, $vname, j($vattrs), $vprice, $vstock, $vactive, $idx + 1]);
            }
            if ($keptVarIds) {
                q('DELETE FROM service_variants WHERE service_id = ? AND id NOT IN (' . in_list($keptVarIds) . ')', array_merge([$id], $keptVarIds));
            }
        } else {
            q('DELETE FROM service_variants WHERE service_id = ?', [$id]);
        }
        return ['id' => $id];
    },

    'shared_service_delete' => function () {
        need('categories');
        if (admin_access()['roleKey'] !== 'super_admin') fail('Chỉ Quản trị hệ thống mới có quyền xóa dịch vụ dùng chung.');
        $id = in_str('id');
        $svc = q_one('SELECT name FROM owner_services WHERE id = ? AND is_shared = 1', [$id]) ?: fail('Không tìm thấy dịch vụ chung.');
        q('DELETE FROM service_variants WHERE service_id = ?', [$id]);
        q('DELETE FROM owner_services WHERE id = ? AND is_shared = 1', [$id]);
        audit('categories', 'Xóa dịch vụ chung', $svc['name'], '', 'danger');
        return true;
    },

    // ---------------- Nội dung ----------------
    'contents' => function () {
        need('content');
        return array_map(fn($r) => [
            'id' => $r['id'], 'kind' => $r['kind'], 'title' => $r['title'], 'slug' => $r['slug'], 'summary' => $r['summary'], 'body' => (string) $r['body'],
            'image' => $r['image'], 'linkUrl' => $r['link_url'], 'status' => $r['status'], 'pinned' => (bool) $r['pinned'], 'sortOrder' => (int) $r['sort_order'],
            'updatedAt' => iso($r['updated_at']),
        ], q_all('SELECT * FROM contents ORDER BY kind, pinned DESC, sort_order, updated_at DESC'));
    },

    'content_save' => function () {
        need('content');
        $title = in_str('title');
        if (mb_strlen($title) < 3) fail('Tiêu đề cần ít nhất 3 ký tự.');
        $kind = in_array(in_str('kind'), ['banner', 'news', 'faq', 'policy'], true) ? in_str('kind') : 'news';
        $status = in_array(in_str('status'), ['draft', 'published', 'archived'], true) ? in_str('status') : 'draft';
        $vals = [$kind, $title, slugify($title), in_str('summary'), in_str('body'), in_str('image'), in_str('linkUrl'), $status, (input()['pinned'] ?? false) ? 1 : 0, in_int('sortOrder')];
        if ($id = in_str('id')) {
            q('UPDATE contents SET kind=?, title=?, slug=?, summary=?, body=?, image=?, link_url=?, status=?, pinned=?, sort_order=? WHERE id = ?', array_merge($vals, [$id]));
            audit('content', 'Cập nhật nội dung', $title);
        } else {
            q('INSERT INTO contents (kind, title, slug, summary, body, image, link_url, status, pinned, sort_order, id) VALUES (?,?,?,?,?,?,?,?,?,?,?)', array_merge($vals, [uid('ct-')]));
            audit('content', 'Đăng nội dung mới', $title, '', 'success');
        }
        return true;
    },

    'content_delete' => function () {
        need('content');
        $c = q_one('SELECT * FROM contents WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy nội dung.');
        q('DELETE FROM contents WHERE id = ?', [$c['id']]);
        audit('content', 'Xóa nội dung', $c['title'], '', 'danger');
        return true;
    },

    // ---------------- Kiểm duyệt ----------------
    'moderation' => function () {
        need('moderation');
        $reviews = array_map('map_review', q_all(REVIEW_SELECT . ' ORDER BY FIELD(r.moderation_status, "pending", "hidden", "approved"), r.created_at DESC'));
        $reportsRaw = q_all('SELECT rp.*,
            rv.comment AS review_comment, rv.rating AS review_rating, rv.customer_name AS review_author, rv.moderation_status AS review_mod_status
            FROM reports rp
            LEFT JOIN reviews rv ON (rp.target_type = "review" AND rv.id = rp.target_id)
            ORDER BY FIELD(rp.status, "open", "reviewing", "resolved", "rejected"), rp.created_at DESC');

        $reports = array_map(fn($r) => [
            'id' => $r['id'], 'targetType' => $r['target_type'], 'targetId' => $r['target_id'], 'targetLabel' => $r['target_label'],
            'reporterName' => $r['reporter_name'], 'reporterContact' => $r['reporter_contact'], 'reason' => $r['reason'], 'detail' => (string) $r['detail'],
            'severity' => $r['severity'], 'status' => $r['status'], 'resolutionNote' => $r['resolution_note'], 'resolvedAt' => iso($r['resolved_at']), 'createdAt' => iso($r['created_at']),
            'reviewComment' => $r['review_comment'] ?? '',
            'reviewRating' => (int) ($r['review_rating'] ?? 0),
            'reviewAuthor' => $r['review_author'] ?? '',
            'reviewModStatus' => $r['review_mod_status'] ?? '',
        ], $reportsRaw);

        $contactsRaw = q_all('SELECT * FROM contact_messages ORDER BY FIELD(status, "new", "in_progress", "resolved"), created_at DESC');
        $contacts = array_map(fn($c) => [
            'id' => (int) $c['id'],
            'name' => (string) $c['name'],
            'phone' => (string) $c['phone'],
            'email' => (string) $c['email'],
            'topic' => (string) $c['topic'],
            'message' => (string) $c['message'],
            'status' => (string) ($c['status'] ?: 'new'),
            'adminNote' => (string) ($c['admin_note'] ?? ''),
            'repliedBy' => (string) ($c['replied_by'] ?? ''),
            'repliedAt' => $c['replied_at'] ? iso($c['replied_at']) : null,
            'mailSent' => !empty($c['mail_sent']),
            'createdAt' => iso($c['created_at']),
        ], $contactsRaw);

        return [
            'reviews' => $reviews,
            'reports' => $reports,
            'contacts' => $contacts,
        ];
    },

    'review_moderate' => function () {
        need('moderation');
        $r = q_one('SELECT r.*, c.name court_name FROM reviews r JOIN courts c ON c.id = r.court_id WHERE r.id = ?', [in_str('id')]) ?: fail('Không tìm thấy đánh giá.');
        $status = in_array(in_str('status'), ['approved', 'hidden', 'pending'], true) ? in_str('status') : 'approved';
        $note = mb_substr(in_str('note'), 0, 250);
        if ($status === 'hidden' && mb_strlen($note) < 5) fail('Vui lòng ghi lý do ẩn đánh giá (ít nhất 5 ký tự).');
        q('UPDATE reviews SET moderation_status = ?, moderation_note = ?, moderated_by = ? WHERE id = ?', [$status, $note, admin_access()['actorName'], $r['id']]);
        // Cập nhật lại điểm trung bình của sân (chỉ tính đánh giá đang hiển thị)
        $agg = q_one("SELECT COUNT(*) n, AVG(rating) avg FROM reviews WHERE court_id = ? AND moderation_status = 'approved'", [$r['court_id']]);
        q('UPDATE courts SET rating = ?, review_count = ? WHERE id = ?', [round((float) $agg['avg'], 1), (int) $agg['n'], $r['court_id']]);
        audit('moderation', $status === 'hidden' ? 'Ẩn đánh giá' : 'Duyệt hiển thị đánh giá', $r['customer_name'] . ' · ' . $r['court_name'], $note, $status === 'hidden' ? 'warning' : 'success');
        if ($status === 'hidden') {
            $ownerId = (int) q_val('SELECT owner_id FROM courts WHERE id = ?', [$r['court_id']]);
            if ($ownerId > 0) {
                push_notification($ownerId, 'Quản trị đã ẩn 1 đánh giá tại ' . $r['court_name'], 'Lý do: ' . $note, 'review', '/chu-san?tab=customers&sub=reviews', null, 'owner');
            }
        }
        return true;
    },

    'report_update' => function () {
        need('moderation');
        $r = q_one('SELECT * FROM reports WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy báo cáo.');
        $status = in_array(in_str('status'), ['open', 'reviewing', 'resolved', 'rejected'], true) ? in_str('status') : 'reviewing';
        $note = mb_substr(in_str('note'), 0, 500);
        $hideReview = !empty(input()['hideReview']);
        if (in_array($status, ['resolved', 'rejected'], true) && mb_strlen($note) < 3) fail('Vui lòng ghi kết quả xử lý hoặc lý do.');
        q('UPDATE reports SET status = ?, resolution_note = ?, resolved_at = ? WHERE id = ?', [$status, $note, in_array($status, ['resolved', 'rejected'], true) ? now_sql() : null, $r['id']]);

        // Nếu quản trị viên xử lý báo cáo về đánh giá và chọn ẩn đánh giá luôn
        if ($r['target_type'] === 'review' && ($hideReview || $status === 'resolved')) {
            $rv = q_one('SELECT r.*, c.name court_name FROM reviews r JOIN courts c ON c.id = r.court_id WHERE r.id = ?', [$r['target_id']]);
            if ($rv && $rv['moderation_status'] !== 'hidden' && $hideReview) {
                q("UPDATE reviews SET moderation_status = 'hidden', moderation_note = ?, moderated_by = ? WHERE id = ?",
                    ['Ẩn theo khiếu nại ' . $r['id'] . ($note ? (': ' . $note) : ''), admin_access()['actorName'], $rv['id']]);
                $agg = q_one("SELECT COUNT(*) n, AVG(rating) avg FROM reviews WHERE court_id = ? AND moderation_status = 'approved'", [$rv['court_id']]);
                q('UPDATE courts SET rating = ?, review_count = ? WHERE id = ?', [round((float) $agg['avg'], 1), (int) $agg['n'], $rv['court_id']]);
                audit('moderation', 'Ẩn đánh giá theo khiếu nại', $rv['customer_name'] . ' · ' . $rv['court_name'], $note, 'warning');
            }
        }

        $labels = ['open' => 'Mở lại báo cáo', 'reviewing' => 'Tiếp nhận báo cáo', 'resolved' => 'Xử lý xong báo cáo', 'rejected' => 'Bác bỏ báo cáo'];
        audit('moderation', $labels[$status], $r['target_label'], $note, $status === 'resolved' ? 'success' : 'info');
        $ownerId = (int) (q_val('SELECT owner_id FROM courts WHERE id = ? OR name = ? LIMIT 1', [$r['target_id'], $r['target_label']]) ?: 0);
        if (!$ownerId && $r['target_id']) {
            $ownerId = (int) (q_val('SELECT c.owner_id FROM bookings b JOIN courts c ON c.id = b.court_id WHERE b.id = ? OR b.code = ? LIMIT 1', [$r['target_id'], $r['target_id']]) ?: 0);
        }
        if ($ownerId > 0) {
            push_notification($ownerId, "{$labels[$status]}: {$r['target_label']}", $note ?: 'Quản trị viên đã cập nhật trạng thái xử lý khiếu nại.', 'system', '/chu-san?tab=customers&sub=complaints', null, 'owner');
        }
        return true;
    },

    'contact_update' => function () {
        need('moderation');
        $id = in_int('id');
        $c = q_one('SELECT * FROM contact_messages WHERE id = ?', [$id]) ?: fail('Không tìm thấy đơn liên hệ.');
        $status = in_array(in_str('status'), ['new', 'in_progress', 'resolved'], true) ? in_str('status') : 'in_progress';
        $note = mb_substr(in_str('note'), 0, 2000);
        $sendEmail = !empty(input()['sendEmail']);
        $actor = admin_access()['actorName'] ?: 'Quản trị viên';

        if ($sendEmail && mb_strlen($note) < 3) {
            fail('Vui lòng nhập nội dung phản hồi trước khi gửi email cho khách.');
        }

        $mailSent = !empty($c['mail_sent']) ? 1 : 0;
        $mailErr = null;
        $justSent = false;
        if ($sendEmail && $note !== '') {
            $justSent = send_contact_reply_email($c, $note, $actor, $mailErr);
            if ($justSent) $mailSent = 1;
        }

        $repliedAt = ($note !== '' || $status === 'resolved') ? now_sql() : ($c['replied_at'] ?? null);
        $repliedBy = ($note !== '' || $status === 'resolved') ? $actor : ($c['replied_by'] ?? null);

        q('UPDATE contact_messages SET status = ?, admin_note = ?, replied_by = ?, replied_at = ?, mail_sent = ? WHERE id = ?',
            [$status, $note, $repliedBy, $repliedAt, $mailSent, $id]);

        $labels = ['new' => 'Mở lại đơn liên hệ', 'in_progress' => 'Tiếp nhận đơn liên hệ', 'resolved' => 'Phản hồi & hoàn tất liên hệ'];
        audit('moderation', $labels[$status], $c['name'] . ' · ' . $c['topic'], $note ?: $c['email'], $status === 'resolved' ? 'success' : 'info');

        return [
            'ok' => true,
            'mailRequested' => $sendEmail,
            'mailSent' => $justSent,
            'mailError' => $mailErr,
        ];
    },

    'contact_delete' => function () {
        need('moderation');
        $id = in_int('id');
        $c = q_one('SELECT * FROM contact_messages WHERE id = ?', [$id]) ?: fail('Không tìm thấy đơn liên hệ.');
        q('DELETE FROM contact_messages WHERE id = ?', [$id]);
        audit('moderation', 'Xóa đơn liên hệ', $c['name'] . ' · ' . $c['topic'], $c['email'], 'warning');
        return true;
    },

    // ---------------- Khuyến mãi ----------------
    'promotions' => function () {
        need('promotions');
        $uses = q_all("SELECT code, promo_code, discount_amount, total_price, customer_name, court_name, booking_date, status, created_at FROM bookings WHERE promo_code IS NOT NULL ORDER BY created_at DESC");
        return [
            'promotions' => array_map('map_promotion', q_all('SELECT * FROM promotions ORDER BY updated_at DESC')),
            'redemptions' => array_map(fn($r) => ['bookingCode' => $r['code'], 'code' => $r['promo_code'], 'discount' => (int) $r['discount_amount'], 'paidTotal' => (int) $r['total_price'],
                'customerName' => $r['customer_name'], 'courtName' => $r['court_name'], 'bookingDate' => $r['booking_date'], 'status' => $r['status'], 'createdAt' => iso($r['created_at'])], $uses),
        ];
    },

    'promotion_status' => function () {
        need('promotions');
        $p = q_one('SELECT * FROM promotions WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy mã.');
        $status = in_str('status') === 'paused' ? 'paused' : 'active';
        q('UPDATE promotions SET status = ? WHERE id = ?', [$status, $p['id']]);
        audit('promotions', $status === 'paused' ? 'Tạm dừng mã giảm giá' : 'Mở lại mã giảm giá', $p['code'], '', 'warning');
        return true;
    },

    'promotion_extend' => function () {
        need('promotions');
        $p = q_one('SELECT * FROM promotions WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy mã.');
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
        q("UPDATE promotions SET end_date = ?, status = 'active' WHERE id = ?", [$endDate, $p['id']]);
        audit('promotions', 'Mở thêm ngày mã giảm giá', $p['code'], "Gia hạn đến {$endDate}", 'info');
        return ['ok' => true, 'endDate' => $endDate];
    },

    'promotion_delete' => function () {
        need('promotions');
        $p = q_one('SELECT * FROM promotions WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy mã.');
        q('DELETE FROM promotions WHERE id = ?', [$p['id']]);
        audit('promotions', 'Xóa mã giảm giá', $p['code'], '', 'danger');
        return true;
    },

    'wheel_management' => function () {
        need('wheel', 'content');
        $config = wheel_config(true);
        $activeWeight = array_sum(array_map(
            fn($prize) => !empty($prize['active']) ? (int) $prize['weight'] : 0,
            $config['prizes']
        ));
        $spins = q_all(
            'SELECT ws.id, ws.prize_code, ws.prize_title, ws.prize_desc, ws.spun_at, u.full_name, u.email
             FROM wheel_spins ws LEFT JOIN users u ON u.id = ws.user_id
             ORDER BY ws.spun_at DESC LIMIT 500'
        );
        $promotions = array_map('map_promotion', q_all('SELECT * FROM promotions ORDER BY updated_at DESC, created_at DESC'));
        return [
            'config' => $config,
            'stats' => [
                'total' => (int) q_val('SELECT COUNT(*) FROM wheel_spins'),
                'customers' => (int) q_val('SELECT COUNT(DISTINCT user_id) FROM wheel_spins'),
                'last30Days' => (int) q_val('SELECT COUNT(*) FROM wheel_spins WHERE spun_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'),
            ],
            'prizes' => array_map(function ($prize) use ($activeWeight) {
                $prize['chancePercent'] = !empty($prize['active']) && $activeWeight > 0
                    ? round((int) $prize['weight'] * 100 / $activeWeight, 2)
                    : 0;
                return $prize;
            }, $config['prizes']),
            'promotions' => $promotions,
            'spins' => array_map(fn($row) => [
                'id' => $row['id'],
                'code' => $row['prize_code'],
                'title' => $row['prize_title'],
                'description' => $row['prize_desc'],
                'customerName' => $row['full_name'] ?: ($row['email'] ?: 'Tài khoản đã xóa'),
                'customerEmail' => $row['email'] ?: '',
                'createdAt' => iso($row['spun_at']),
            ], $spins),
        ];
    },

    'wheel_save' => function () {
        need('wheel', 'content');
        $in = input();
        $cooldownHours = filter_var($in['cooldownHours'] ?? null, FILTER_VALIDATE_INT);
        if ($cooldownHours === false || $cooldownHours < 1 || $cooldownHours > 8760) {
            fail('Thời gian chờ phải từ 1 đến 8.760 giờ.');
        }
        $enabled = filter_var($in['enabled'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($enabled === null) fail('Trạng thái vòng quay không hợp lệ.');
        $rawPrizes = $in['prizes'] ?? null;
        if (!is_array($rawPrizes) || count($rawPrizes) === 0) {
            fail('Vòng quay cần có ít nhất 1 mã phần thưởng.');
        }

        $seen = [];
        $normalized = [];
        $hasAvailablePrize = false;
        foreach ($rawPrizes as $row) {
            if (!is_array($row) || !is_string($row['code'] ?? null)) {
                fail('Danh sách phần thưởng có mục không hợp lệ.');
            }
            $code = strtoupper(trim($row['code']));
            if ($code === '' || !preg_match('/^[A-Z0-9_-]{2,32}$/', $code) || isset($seen[$code])) {
                fail('Mã phần thưởng không hợp lệ hoặc bị trùng: ' . $code);
            }
            $seen[$code] = true;
            foreach (['short', 'sub', 'badge', 'title', 'desc', 'type', 'color', 'colorDark'] as $textKey) {
                if (!is_string($row[$textKey] ?? null)) fail('Thông tin phần thưởng ' . $code . ' không hợp lệ.');
            }
            $short = trim($row['short']);
            $sub = trim($row['sub']);
            $badge = trim($row['badge']);
            $title = trim($row['title']);
            $description = trim($row['desc']);
            $type = $row['type'];
            $value = filter_var($row['value'] ?? null, FILTER_VALIDATE_INT);
            $minOrder = filter_var($row['minOrder'] ?? null, FILTER_VALIDATE_INT);
            $weight = filter_var($row['weight'] ?? null, FILTER_VALIDATE_INT);
            $active = filter_var($row['active'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            $color = strtoupper($row['color']);
            $colorDark = strtoupper($row['colorDark']);

            if (mb_strlen($short) < 1 || mb_strlen($short) > 18 || mb_strlen($sub) > 18 ||
                mb_strlen($badge) < 1 || mb_strlen($badge) > 12 || mb_strlen($title) < 3 || mb_strlen($title) > 160 ||
                mb_strlen($description) > 290) {
                fail('Nhãn, tên quà hoặc mô tả phần thưởng ' . $code . ' không hợp lệ.');
            }
            if (!in_array($type, ['percent', 'amount', 'gift'], true) || $value === false ||
                ($type === 'percent' && ($value < 1 || $value > 100)) ||
                ($type === 'amount' && ($value < 1 || $value > 5000000)) ||
                ($type === 'gift' && $value !== 0)) {
                fail('Giá trị hoặc loại phần thưởng ' . $code . ' không hợp lệ.');
            }
            if ($minOrder === false || $minOrder < 0 || $minOrder > 50000000 ||
                $weight === false || $weight < 0 || $weight > 10000 || $active === null ||
                !preg_match('/^#[0-9A-F]{6}$/', $color) || !preg_match('/^#[0-9A-F]{6}$/', $colorDark)) {
                fail('Điều kiện, trọng số, trạng thái hoặc màu phần thưởng ' . $code . ' không hợp lệ.');
            }
            if ($active && $weight > 0) $hasAvailablePrize = true;
            $normalized[] = [
                'code' => $code,
                'short' => $short,
                'sub' => $sub,
                'badge' => $badge,
                'title' => $title,
                'type' => $type,
                'value' => $value,
                'minOrder' => $minOrder,
                'desc' => $description,
                'color' => $color,
                'colorDark' => $colorDark,
                'weight' => $weight,
                'active' => $active,
            ];
        }
        if ($enabled && !$hasAvailablePrize) fail('Cần có ít nhất một phần thưởng đang bật với trọng số lớn hơn 0.');

        $pdo = db();
        $pdo->beginTransaction();
        try {
            system_settings_save([
                'wheel_enabled' => $enabled ? '1' : '0',
                'wheel_cooldown_hours' => (string) $cooldownHours,
                'wheel_prizes' => j($normalized),
            ]);
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
        audit(
            'content',
            'Cập nhật vòng quay ưu đãi',
            'Vòng quay ưu đãi',
            ($enabled ? 'Đang bật' : 'Đã tạm dừng') . ' · ' . $cooldownHours . ' giờ giữa hai lượt',
            $enabled ? 'success' : 'warning'
        );
        return true;
    },

    // ---------------- Nhật ký ----------------
    'audit' => function () {
        need('settings', 'audit');
        return array_map(fn($a) => ['id' => (int) $a['id'], 'actorName' => $a['actor_name'], 'actorRole' => $a['actor_role'], 'module' => $a['module'], 'action' => $a['action'],
            'targetLabel' => $a['target_label'], 'detail' => $a['detail'], 'level' => $a['level'], 'createdAt' => iso($a['created_at'])],
            q_all('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 500'));
    },

    // ---------------- Thanh toán & đối soát (Chuyển tiền chủ sân + Hoàn tiền) ----------------
    'payouts' => function () {
        need('payments');
        $payouts = array_map(fn($r) => [
            'id' => $r['id'], 'ownerId' => (int) $r['owner_id'], 'ownerName' => $r['owner_name'], 'periodLabel' => $r['period_label'],
            'grossAmount' => (int) $r['gross_amount'], 'commissionRate' => (int) $r['commission_rate'],
            'commissionAmount' => (int) $r['commission_amount'], 'netAmount' => (int) $r['net_amount'],
            'status' => $r['status'], 'note' => $r['note'], 'transferredAt' => iso($r['transferred_at']), 'createdAt' => iso($r['created_at']),
        ], q_all('SELECT * FROM payouts ORDER BY FIELD(status, "pending", "transferred"), created_at DESC'));
        $owners = q_all("SELECT u.id, u.full_name, u.business_name, os.bank_name, os.bank_account, os.bank_holder,
                            (SELECT COALESCE(SUM(b.total_price), 0) FROM bookings b JOIN courts c ON c.id = b.court_id WHERE c.owner_id = u.id AND b.status IN ('confirmed','completed') AND b.source = 'online') online_rev
                         FROM users u LEFT JOIN owner_settings os ON os.owner_id = u.id WHERE u.role = 'owner' ORDER BY u.full_name");
        return [
            'payouts' => $payouts,
            'owners' => array_map(fn($o) => [
                'id' => (int) $o['id'], 'name' => $o['business_name'] ?: $o['full_name'],
                'bankName' => (string) ($o['bank_name'] ?? ''), 'bankAccount' => (string) ($o['bank_account'] ?? ''), 'bankHolder' => (string) ($o['bank_holder'] ?? ''),
                'onlineRevenue' => (int) $o['online_rev'],
            ], $owners),
        ];
    },

    'payout_create' => function () {
        need('payments');
        $ownerId = in_int('ownerId');
        $owner = q_one("SELECT id, full_name, business_name FROM users WHERE id = ? AND role = 'owner'", [$ownerId]) ?: fail('Không tìm thấy chủ sân.');
        $gross = max(0, in_int('grossAmount'));
        if ($gross <= 0) fail('Doanh thu đối soát phải lớn hơn 0.');
        $rate = max(0, min(50, in_int('commissionRate', 5)));
        $comm = (int) round($gross * $rate / 100);
        $net = max(0, $gross - $comm);
        $period = in_str('periodLabel') ?: ('Tháng ' . date('m/Y'));
        q('INSERT INTO payouts (id, owner_id, owner_name, period_label, gross_amount, commission_rate, commission_amount, net_amount, status, note) VALUES (?,?,?,?,?,?,?,?,"pending",?)',
            [uid('po-'), $owner['id'], $owner['business_name'] ?: $owner['full_name'], $period, $gross, $rate, $comm, $net, mb_substr(in_str('note'), 0, 250)]);
        audit('payments', 'Tạo phiếu đối soát chủ sân', ($owner['business_name'] ?: $owner['full_name']) . ' · ' . $period, 'Thực chuyển: ' . money($net), 'info');
        return true;
    },

    'payout_transfer' => function () {
        need('payments');
        $p = q_one('SELECT * FROM payouts WHERE id = ?', [in_str('id')]) ?: fail('Không tìm thấy phiếu đối soát.');
        q("UPDATE payouts SET status = 'transferred', transferred_at = NOW(), note = IF(? <> '', ?, note) WHERE id = ?", [in_str('note'), in_str('note'), $p['id']]);
        push_notification((int) $p['owner_id'], 'Đã nhận tiền đối soát ' . $p['period_label'], 'Hệ thống đã chuyển khoản ' . money((int) $p['net_amount']) . ' về tài khoản ngân hàng của bạn.', 'payment', '/chu-san?tab=payments', 'payout:' . $p['id'], 'owner', ['payoutId' => $p['id'], 'amount' => (int) $p['net_amount']]);
        audit('payments', 'Xác nhận chuyển tiền chủ sân', $p['owner_name'] . ' · ' . $p['period_label'], money((int) $p['net_amount']), 'success');
        return true;
    },

    'refunds_all' => function () {
        need('payments');
        $refunds = array_map(fn($r) => [
            'id' => $r['id'], 'bookingCode' => $r['booking_code'], 'customerName' => $r['customer_name'], 'courtName' => $r['court_name'],
            'amount' => (int) $r['amount'], 'method' => $r['method'], 'note' => $r['note'], 'createdAt' => iso($r['created_at']),
        ], q_all('SELECT * FROM refunds ORDER BY created_at DESC LIMIT 100'));
        $pendingRefunds = array_map('map_booking', q_all(BOOKING_SELECT . " WHERE b.status = 'cancelled' AND b.payment_status IN ('deposit_paid','paid') ORDER BY b.updated_at DESC LIMIT 50"));
        return ['refunds' => $refunds, 'pending' => $pendingRefunds];
    },

    // ---------------- Báo cáo doanh thu ----------------
    'reports_analytics' => function () {
        need('reports', 'overview');
        return stats_compute([
            'allowedCourtIds' => null,
            'ownerId' => in_int('ownerId'),
            'courtId' => in_str('courtId'),
            'sport' => in_str('sport') ?: 'all',
            'preset' => in_str('preset') ?: '30d',
            'from' => in_str('from'),
            'to' => in_str('to'),
        ]);
    },

    'reports_revenue' => function () {
        need('reports', 'overview');
        $days = in_array(in_int('days', 30), [7, 30, 90], true) ? in_int('days', 30) : 30;
        $from = date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
        $rows = q_all("SELECT b.*, c.owner_id, u.business_name, u.full_name owner_full FROM bookings b
                       LEFT JOIN courts c ON c.id = b.court_id LEFT JOIN users u ON u.id = c.owner_id
                       WHERE b.status IN ('confirmed','completed') AND b.booking_date >= ? ORDER BY b.booking_date ASC", [$from]);
        $byDate = [];
        $byOwner = [];
        $byCourt = [];
        $bySport = ['football' => 0, 'badminton' => 0];
        $totalRev = 0;
        foreach ($rows as $r) {
            $amt = (int) $r['total_price'];
            $totalRev += $amt;
            $d = $r['booking_date'];
            $byDate[$d] = ($byDate[$d] ?? 0) + $amt;
            $sp = $r['sport'] === 'badminton' ? 'badminton' : 'football';
            $bySport[$sp] += $amt;
            $oname = $r['business_name'] ?: ($r['owner_full'] ?: 'Hệ thống');
            if (!isset($byOwner[$oname])) $byOwner[$oname] = ['name' => $oname, 'bookings' => 0, 'revenue' => 0];
            $byOwner[$oname]['bookings']++;
            $byOwner[$oname]['revenue'] += $amt;
            $cname = $r['court_name'];
            if (!isset($byCourt[$cname])) $byCourt[$cname] = ['name' => $cname, 'sport' => $sp, 'bookings' => 0, 'revenue' => 0];
            $byCourt[$cname]['bookings']++;
            $byCourt[$cname]['revenue'] += $amt;
        }
        usort($byOwner, fn($a, $b) => $b['revenue'] <=> $a['revenue']);
        usort($byCourt, fn($a, $b) => $b['revenue'] <=> $a['revenue']);
        return [
            'days' => $days, 'from' => $from, 'to' => date('Y-m-d'),
            'totalRevenue' => $totalRev, 'totalBookings' => count($rows),
            'avgOrder' => count($rows) ? (int) round($totalRev / count($rows)) : 0,
            'byDate' => $byDate, 'bySport' => $bySport,
            'byOwner' => array_values($byOwner), 'byCourt' => array_slice(array_values($byCourt), 0, 12),
        ];
    },

    // ---------------- Quản lý AI & Cấu hình hệ thống ----------------
    'settings_get' => function () {
        need('settings', 'ai');
        $cfg = system_settings_all();
        $cfg['ai_quick_replies_list'] = jd($cfg['ai_quick_replies'] ?? '[]');
        $cfg['ai_custom_qa_list'] = jd($cfg['ai_custom_qa'] ?? '[]');

        // Bổ sung siêu dữ liệu nhà cung cấp Chatbot AI
        $st = chatbot_status();
        $cfg['chatbot_provider'] = $st['provider'];
        $cfg['chatbot_key_configured'] = $st['configured'];
        $cfg['chatbot_model'] = $st['model'];
        $cfg['chatbot_base_url'] = $st['base_url'];
        $cfg['chatbot_enabled'] = $st['enabled'];
        $cfg['ai_provider'] = $st['provider'];
        $cfg['ai_model'] = $st['model'];
        $cfg['ai_base_url'] = $st['base_url'];
        $cfg['ai_key_configured'] = $st['configured'];

        // Bổ sung siêu dữ liệu cấu hình Email SMTP (không trả mật khẩu thật ra trình duyệt)
        $mailCfg = mail_resolve_config();
        $cfg['mail_enabled'] = $mailCfg['enabled'] ? '1' : '0';
        $cfg['smtp_host'] = $mailCfg['host'];
        $cfg['smtp_port'] = (string) $mailCfg['port'];
        $cfg['smtp_user'] = $mailCfg['user'];
        $cfg['smtp_pass'] = '';
        $cfg['smtp_from_name'] = $mailCfg['from_name'];
        $cfg['mail_admin_notify'] = $mailCfg['admin_notify'];
        $cfg['mail_admin_copy_all'] = $mailCfg['admin_copy_all'] ? '1' : '0';
        $cfg['smtp_pass_configured'] = $mailCfg['pass'] !== '';
        $cfg['smtp_pass_source'] = $mailCfg['pass_source'];
        $cfg['mail_configured'] = $mailCfg['configured'];
        $cfg['current_admin_email'] = (string) (current_user()['email'] ?? '');
        return $cfg;
    },

    'settings_save' => function () {
        need('settings', 'ai');
        $in = input();
        $allowed = ['site_name', 'hotline', 'support_email', 'site_address', 'bank_id', 'bank_name', 'bank_account', 'bank_holder',
            'deposit_rate', 'hold_minutes', 'cancel_cutoff_hours', 'general_policy',
            'mail_enabled', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from_name', 'mail_admin_notify', 'mail_admin_copy_all',
            'ai_enabled', 'ai_bot_name', 'ai_greeting',
            'ai_quick_replies', 'ai_fallback_reply', 'ai_custom_qa', 'ai_provider', 'ai_model', 'ai_base_url', 'ai_api_key'];
        $pairs = [];
        foreach ($allowed as $k) {
            if (array_key_exists($k, $in)) {
                $val = is_array($in[$k]) ? j($in[$k]) : (string) $in[$k];
                if (($k === 'ai_api_key' || $k === 'smtp_pass') && (trim($val) === '' || str_contains($val, '***'))) {
                    continue;
                }
                if ($k === 'smtp_pass') {
                    $val = preg_replace('/\s+/', '', $val);
                } elseif (in_array($k, ['smtp_host', 'smtp_user', 'smtp_from_name', 'mail_admin_notify'], true)) {
                    $val = trim($val);
                } elseif ($k === 'smtp_port') {
                    $p = (int) $val;
                    $val = (string) ($p > 0 && $p <= 65535 ? $p : 587);
                }
                $pairs[$k] = $val;
            }
        }
        if ($pairs) {
            system_settings_save($pairs);
            $isAi = isset($pairs['ai_bot_name']) || isset($pairs['ai_enabled']) || isset($pairs['ai_custom_qa']) || isset($pairs['ai_provider']) || isset($pairs['ai_model']) || isset($pairs['ai_base_url']) || isset($pairs['ai_api_key']);
            $isMail = isset($pairs['mail_enabled']) || isset($pairs['smtp_host']) || isset($pairs['smtp_port']) || isset($pairs['smtp_user']) || isset($pairs['smtp_pass']) || isset($pairs['smtp_from_name']) || isset($pairs['mail_admin_notify']) || isset($pairs['mail_admin_copy_all']);
            $auditLabel = $isAi ? 'Cập nhật cấu hình Chatbot AI' : ($isMail ? 'Cập nhật cấu hình Email SMTP' : 'Cập nhật cấu hình hệ thống');
            $safeKeys = array_keys($pairs);
            audit($isAi ? 'ai' : 'settings', $auditLabel, implode(', ', $safeKeys), '', 'success');
        }
        return true;
    },

    'mail_test' => function () {
        need('settings');
        $raw = input();
        $toEmail = trim((string) ($raw['to_email'] ?? ''));
        $override = [];
        foreach (['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from_name', 'mail_admin_notify'] as $k) {
            if (array_key_exists($k, $raw) && trim((string) $raw[$k]) !== '') {
                $override[$k] = (string) $raw[$k];
            }
        }
        $res = mail_test_connection($toEmail, $override ?: null);
        audit('settings', 'Kiểm tra gửi Email SMTP', $toEmail ?: '(chưa nhập)', $res['ok'] ? ($res['message'] ?? 'Thành công') : ($res['error'] ?? 'Thất bại'), $res['ok'] ? 'success' : 'warning');
        return $res;
    },

    'ai_test' => function () {
        need('ai');
        $raw = input();
        $provider = !empty($raw['provider']) ? trim((string)$raw['provider']) : (!empty($raw['ai_provider']) ? trim((string)$raw['ai_provider']) : null);
        $apiKey = !empty($raw['api_key']) ? trim((string)$raw['api_key']) : (!empty($raw['ai_api_key']) ? trim((string)$raw['ai_api_key']) : null);
        $model = !empty($raw['model']) ? trim((string)$raw['model']) : (!empty($raw['ai_model']) ? trim((string)$raw['ai_model']) : null);
        $baseUrl = array_key_exists('base_url', $raw)
            ? trim((string)$raw['base_url'])
            : (array_key_exists('ai_base_url', $raw) ? trim((string)$raw['ai_base_url']) : null);
        return chatbot_test_connection($provider, $apiKey, $model, $baseUrl);
    },
]);