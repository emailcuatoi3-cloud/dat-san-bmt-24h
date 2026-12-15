<?php
/**
 * Chuyển dòng CSDL thành mảng dữ liệu cho giao diện + các truy vấn nghiệp vụ dùng chung.
 */

function sport_label(string $sport): string
{
    return $sport === 'badminton' ? 'Sân cầu lông' : 'Sân bóng đá';
} 
  
// ======================= SÂN =======================

function court_sub_courts_list(array $r): array
{
    $raw = isset($r['sub_courts']) ? (is_array($r['sub_courts']) ? $r['sub_courts'] : jd($r['sub_courts'])) : (isset($r['subCourts']) && is_array($r['subCourts']) ? $r['subCourts'] : []);
    $clean = is_array($raw) ? array_values(array_filter(array_map(fn($x) => trim((string) $x), $raw), 'strlen')) : [];
    return $clean ?: ['Sân 1', 'Sân 2', 'Sân 3'];
}

function court_sub_court_details_list(array $r): array
{
    $raw = isset($r['sub_court_details'])
        ? (is_array($r['sub_court_details']) ? $r['sub_court_details'] : jd($r['sub_court_details']))
        : (isset($r['subCourtDetails']) && is_array($r['subCourtDetails']) ? $r['subCourtDetails'] : []);
    $names = court_sub_courts_list($r);
    $fallbackArea = trim((string) ($r['area'] ?? ''));

    $byName = [];
    if (is_array($raw)) {
        foreach ($raw as $item) {
            if (!is_array($item)) continue;
            $n = trim((string) ($item['name'] ?? ''));
            if ($n === '') continue;
            $byName[$n] = [
                'name' => mb_substr($n, 0, 80),
                'area' => mb_substr(trim((string) ($item['area'] ?? $fallbackArea)), 0, 120),
                'fieldType' => mb_substr(trim((string) ($item['fieldType'] ?? '')), 0, 120),
            ];
        }
    }

    $result = [];
    foreach ($names as $n) {
        $result[] = $byName[$n] ?? [
            'name' => $n,
            'area' => $fallbackArea,
            'fieldType' => '',
        ];
    }
    return $result;
}

function default_sub_court_for(string $courtId): string
{
    static $cache = [];
    if (isset($cache[$courtId])) return $cache[$courtId];
    $raw = q_val('SELECT sub_courts FROM courts WHERE id = ?', [$courtId]);
    $list = court_sub_courts_list(['sub_courts' => $raw]);
    return $cache[$courtId] = ($list[0] ?? 'Sân 1');
}

function court_public_image_url(string $src): string
{
    $src = trim($src);
    if ($src === '') return '';
    if (str_starts_with($src, '/uploads/') && function_exists('url')) {
        return url($src);
    }
    return $src;
}

function map_court(array $r): array
{
    $images = array_values(array_filter(array_map('court_public_image_url', jd($r['images']))));
    return [
        'id' => $r['id'],
        'slug' => $r['slug'],
        'ownerId' => $r['owner_id'] !== null ? (int) $r['owner_id'] : null,
        'name' => $r['name'],
        'sport' => $r['sport'] === 'badminton' ? 'badminton' : 'football',
        'sportLabel' => $r['sport_label'] ?: sport_label($r['sport']),
        'area' => $r['area'],
        'address' => $r['address'],
        'pricePerHour' => (int) $r['price_per_hour'],
        'peakPrice' => (int) $r['peak_price'],
        'priceNote' => $r['price_note'],
        'priceBands' => jd($r['price_bands']),
        'fieldPriceStep' => $r['field_price_step'] !== null ? (int) $r['field_price_step'] : null,
        'operatingNote' => $r['operating_note'],
        'rating' => (float) $r['rating'],
        'reviewCount' => (int) $r['review_count'],
        'monthlyBookings' => (int) $r['monthly_bookings'],
        'description' => (string) $r['description'],
        'highlights' => jd($r['highlights']),
        'facilities' => jd($r['facilities']),
        'images' => $images,
        'image' => $images[0] ?? '',
        'openTime' => $r['open_time'],
        'closeTime' => $r['close_time'],
        'weeklyHours' => $r['weekly_hours'] ? jd($r['weekly_hours']) : null,
        'fieldTypes' => jd($r['field_types']),
        'subCourts' => court_sub_courts_list($r),
        'subCourtDetails' => court_sub_court_details_list($r),
        'featured' => (bool) $r['featured'],
        'status' => $r['status'],
        'mapQuery' => $r['map_query'] ?: $r['address'],
        'note' => (string) $r['note'],
        'deletedAt' => iso($r['deleted_at']),
        'createdAt' => iso($r['created_at']),
    ];
}

/** Sân hiển thị cho khách: chưa xóa, không bị tạm dừng. */
function public_courts(): array
{
    static $cache = null;
    if ($cache === null) {
        $rows = q_all("SELECT * FROM courts WHERE deleted_at IS NULL AND status <> 'paused' ORDER BY sort_order, created_at");
        $cache = array_map('map_court', $rows);
    }
    return $cache;
}

/** Tóm tắt danh sách sân yêu thích theo mảng slug đã lưu của người dùng. */
function favorite_courts_for(array $slugs): array
{
    if (!$slugs) return [];
    $bySlug = [];
    foreach (public_courts() as $c) {
        $bySlug[$c['slug']] = $c;
    }
    $out = [];
    foreach ($slugs as $slug) {
        $c = $bySlug[(string) $slug] ?? null;
        if (!$c) continue;
        $out[] = [
            'id' => $c['id'],
            'slug' => $c['slug'],
            'name' => $c['name'],
            'sport' => $c['sport'],
            'sportLabel' => $c['sportLabel'],
            'area' => $c['area'],
            'address' => $c['address'],
            'pricePerHour' => $c['pricePerHour'],
            'rating' => $c['rating'],
            'image' => $c['image'],
        ];
    }
    return $out;
}

function find_court(string $idOrSlug): ?array
{
    $row = q_one('SELECT * FROM courts WHERE (id = ? OR slug = ?) AND deleted_at IS NULL', [$idOrSlug, $idOrSlug]);
    return $row ? map_court($row) : null;
}

/** Danh sách khu vực (lấy từ danh mục đang bật, bổ sung khu vực của sân). */
function court_areas(): array
{
    $areas = array_column(q_all("SELECT name FROM categories WHERE kind = 'area' AND active = 1 ORDER BY sort_order"), 'name');
    foreach (public_courts() as $c) {
        if ($c['area'] && !in_array($c['area'], $areas, true)) $areas[] = $c['area'];
    }
    return $areas;
}

// ======================= ĐƠN ĐẶT SÂN =======================

function slot_end(string $slot): string
{
    [$h, $m] = array_map('intval', explode(':', $slot) + [0, 0]);
    return sprintf('%02d:%02d', $h + 1, $m);
}

/** Thời điểm kết thúc lượt chơi (timestamp) — ưu tiên start_slot + duration_minutes, fallback giờ cuối + 60 phút. */
function session_end_ts(string $date, array $slots, ?string $startSlot = null, ?int $durationMinutes = null): ?int
{
    if (!$date) return null;
    $base = strtotime($date . ' 00:00:00');
    if (!$base) return null;
    $cleanStart = trim((string) ($startSlot ?? ''));
    if ($cleanStart !== '' && preg_match('/^\d{1,2}:\d{2}$/', $cleanStart) && $durationMinutes !== null && $durationMinutes > 0) {
        [$sh, $sm] = array_map('intval', explode(':', $cleanStart) + [0, 0]);
        return $base + ($sh * 60 + $sm + $durationMinutes) * 60;
    }
    if (!$slots) return null;
    $last = end($slots);
    [$h, $m] = array_map('intval', explode(':', $last) + [0, 0]);
    return $base + ($h * 60 + $m + 60) * 60;
}

function session_ended(string $date, array $slots, ?string $startSlot = null, ?int $durationMinutes = null): bool
{
    $end = session_end_ts($date, $slots, $startSlot, $durationMinutes);
    return $end !== null && $end <= time();
}

function is_expired_hold(array $r): bool
{
    return $r['source'] === 'online' && in_array($r['status'], ['pending', 'confirmed'], true) && $r['payment_status'] === 'unpaid'
        && $r['hold_expires_at'] && strtotime($r['hold_expires_at']) <= time();
}

function payment_method_label(?string $m): string
{
    return ['cash' => 'Tiền mặt', 'vietqr' => 'VietQR', 'transfer' => 'Chuyển khoản'][$m ?? ''] ?? ($m ?: 'VietQR');
}

function booking_payment_label(array $r): string
{
    $st = (string) ($r['payment_status'] ?? 'unpaid');
    if ($r['source'] === 'owner') {
        if (($r['status'] ?? '') === 'cancelled' && in_array($st, ['unpaid', ''], true)) {
            return 'Chưa thu (đã hủy)';
        }
        return $r['payment_label'] ?: 'Thanh toán tại sân';
    }
    $total = (int) $r['total_price'];
    $dep = (int) $r['deposit_amount'];
    if (($r['status'] ?? '') === 'cancelled' && in_array($st, ['unpaid', ''], true)) {
        return 'Chưa cọc (đã hủy)';
    }
    if ($st === 'refund_pending' || (($r['status'] ?? '') === 'cancelled' && in_array($st, ['deposit_paid', 'paid', 'deposit_claimed'], true))) {
        $amt = $st === 'paid' ? $total : ($dep ?: $total);
        return 'Chờ hoàn tiền cọc ' . money($amt);
    }
    $methodLbl = payment_method_label($r['payment_method'] ?? 'vietqr');
    switch ($st) {
        case 'unpaid': return 'VietQR – chờ cọc ' . money($dep);
        case 'paid': return $methodLbl . ' – đã thu đủ ' . money($total);
        case 'deposit_paid': return 'VietQR – đã nhận cọc ' . money($dep);
        case 'refunded': return 'Đã hoàn cọc ' . money($dep ?: $total);
        default: return $dep > 0 ? 'VietQR – đã báo cọc ' . money($dep) : 'Thanh toán tại sân';
    }
}

function map_booking(array $r): array
{
    $slots = jd($r['slots']);
    $raw = $r['status'];
    $expired = is_expired_hold($r);
    $status = $expired ? 'cancelled' : (($raw === 'confirmed' && session_ended($r['booking_date'], $slots, $r['start_slot'] ?? null, (int) ($r['duration_minutes'] ?? 0))) ? 'completed' : $raw);
    $cancelledBy = (string) ($r['cancelled_by'] ?? '');
    if ($status === 'cancelled' && $cancelledBy === '') {
        $cancelReasonText = (string) ($r['cancel_reason'] ?? '');
        if ($expired || str_contains($cancelReasonText, '15 phút') || str_contains($cancelReasonText, '5 phút') || str_contains($cancelReasonText, 'Hết thời gian')) {
            $cancelledBy = 'system';
        } elseif (!empty($r['reject_reason'])) {
            $cancelledBy = 'owner';
        } elseif (!empty($r['cancel_reason'])) {
            $cancelledBy = 'customer';
        }
    }
    $payStatus = (string) ($r['payment_status'] ?? 'unpaid');
    if ($status === 'cancelled' && in_array($payStatus, ['deposit_paid', 'paid', 'deposit_claimed'], true)) {
        $payStatus = 'refund_pending';
    }

    $refundInfo = null;
    if (!empty($r['refund_info'])) {
        $riJson = jd($r['refund_info']);
        if (is_array($riJson)) {
            $refundInfo = [
                'id' => null,
                'amount' => (int) ($riJson['amount'] ?? 0),
                'method' => (string) ($riJson['method'] ?? 'transfer'),
                'status' => (string) ($riJson['status'] ?? ($payStatus === 'refunded' ? 'completed' : 'pending')),
                'bankBin' => (string) ($riJson['bankBin'] ?? ''),
                'bankName' => (string) ($riJson['bankName'] ?? ($riJson['bank'] ?? '')),
                'bankAccount' => (string) ($riJson['bankAccount'] ?? ($riJson['account'] ?? '')),
                'bankHolder' => (string) ($riJson['bankHolder'] ?? ($riJson['name'] ?? '')),
                'qrImage' => (string) ($riJson['qrImage'] ?? ''),
                'note' => (string) ($riJson['note'] ?? ''),
                'createdAt' => (string) ($riJson['requestedAt'] ?? ''),
                'completedAt' => null,
            ];
        }
    }
    if ($status === 'cancelled' && in_array($payStatus, ['refund_pending', 'deposit_paid', 'paid', 'refunded'], true)) {
        try {
            $rf = q_one('SELECT id, amount, method, status, bank_bin, bank_name, bank_account, bank_holder, qr_image, note, created_at, completed_at FROM refunds WHERE booking_code = ? ORDER BY created_at DESC LIMIT 1', [$r['code']]);
            if ($rf) {
                $refundInfo = [
                    'id' => $rf['id'],
                    'amount' => (int) $rf['amount'],
                    'method' => $rf['method'],
                    'status' => $rf['status'] ?? ($payStatus === 'refunded' ? 'completed' : 'pending'),
                    'bankBin' => (string) ($rf['bank_bin'] ?? ($refundInfo['bankBin'] ?? '')),
                    'bankName' => (string) ($rf['bank_name'] ?? ($refundInfo['bankName'] ?? '')),
                    'bankAccount' => (string) ($rf['bank_account'] ?? ($refundInfo['bankAccount'] ?? '')),
                    'bankHolder' => (string) ($rf['bank_holder'] ?? ($refundInfo['bankHolder'] ?? '')),
                    'qrImage' => (string) (($rf['qr_image'] ?? '') ?: ($refundInfo['qrImage'] ?? '')),
                    'note' => (string) ($rf['note'] ?? ''),
                    'createdAt' => iso($rf['created_at'] ?? null),
                    'completedAt' => iso($rf['completed_at'] ?? null),
                ];
            }
        } catch (Throwable $e) {}
    }
    return [
        'id' => $r['id'],
        'code' => $r['code'],
        'source' => $r['source'],
        'courtId' => $r['court_id'],
        'courtSlug' => $r['court_slug'] ?? null,
        'courtName' => $r['court_name'],
        'subCourt' => (string) ($r['sub_court'] ?? ''),
        'address' => $r['court_address'] ?? '',
        'sport' => $r['sport'] === 'badminton' ? 'badminton' : 'football',
        'sportLabel' => sport_label($r['sport']),
        'area' => $r['area'],
        'image' => $r['image'],
        'customerId' => $r['customer_id'] !== null ? (int) $r['customer_id'] : null,
        'customerName' => $r['customer_name'],
        'customerPhone' => $r['customer_phone'],
        'customerEmail' => (string) $r['customer_email'],
        'date' => $r['booking_date'],
        'startSlot' => $r['start_slot'],
        'durationMinutes' => (int) $r['duration_minutes'],
        'slots' => $slots,
        'unitPrice' => (int) $r['unit_price'],
        'baseTotal' => (int) $r['base_total'],
        'discount' => (int) $r['discount_amount'],
        'promoCode' => $r['promo_code'],
        'promoCodes' => parse_promo_codes($r['promo_code']),
        'totalPrice' => (int) $r['total_price'],
        'depositAmount' => (int) $r['deposit_amount'],
        'extras' => jd($r['extras']),
        'paymentMethod' => $r['payment_method'],
        'paymentStatus' => $payStatus,
        'payment' => booking_payment_label($r),
        'status' => $status,
        'rawStatus' => $raw,
        'expiredHold' => $expired,
        'rejectReason' => $r['reject_reason'],
        'cancelReason' => $expired ? 'Hết thời gian giữ sân do chưa xác nhận tiền cọc.' : $r['cancel_reason'],
        'cancelledBy' => $cancelledBy,
        'refundInfo' => $refundInfo,
        'actionLog' => jd($r['action_log'] ?? '[]'),
        'holdExpiresAt' => iso($r['hold_expires_at']),
        'approvedAt' => iso($r['approved_at'] ?? null),
        'checkedInAt' => iso($r['checked_in_at']),
        'note' => (string) $r['note'],
        'createdAt' => iso($r['created_at']),
    ];
}

/** Ghi thêm một mốc nhật ký thao tác vào action_log JSON của đơn đặt sân. */
function append_booking_log(?string $existingJson, string $actor, string $action, string $detail = ''): string
{
    $list = jd($existingJson ?? '[]');
    if (!is_array($list)) $list = [];
    $list[] = [
        'at' => date('c'),
        'actor' => $actor,
        'action' => $action,
        'detail' => $detail,
    ];
    return j(array_slice($list, -40));
}

if (!defined('EXTRA_SERVICES')) {
    define('EXTRA_SERVICES', [
        'bong' => ['Thuê bóng thi đấu', 30000],
        'bib' => ['Thuê áo bib (bộ 10 áo)', 40000],
        'vot' => ['Thuê vợt cầu lông', 20000],
        'cau' => ['Ống cầu lông (3 quả)', 45000],
    ]);
}

/** Phân giải dịch vụ thêm & biến thể đa thuộc tính dùng chung (khách đặt + tạo tại quầy). */
function resolve_booking_extras(array $rawExtras, ?array $court = null): array
{
    $items = [];
    $total = 0;
    $cfg = $court ? owner_service_settings((int) ($court['ownerId'] ?? 0)) : null;
    if ($court && empty($cfg['showServicesOnBooking'])) {
        if ($rawExtras && function_exists('fail')) {
            fail('Cơ sở này hiện không mở đặt thêm dịch vụ/đồ thuê trên trang thanh toán online.');
        }
        return ['items' => [], 'total' => 0];
    }

    $assertAllowedOnline = function (array $svc, bool $isVariant = false) use ($court, $cfg): void {
        if (!$court) return;
        if (empty($svc['active']) || (isset($svc['show_on_booking']) && !(int) $svc['show_on_booking'])) {
            if (function_exists('fail')) fail("Dịch vụ \"{$svc['name']}\" hiện không mở trên trang đặt sân.");
        }
        $courtOwner = (int) ($court['ownerId'] ?? 0);
        if ($courtOwner > 0) {
            $mine = (int) ($svc['owner_id'] ?? 0) === $courtOwner;
            $sharedOk = !empty($svc['is_shared']) && !empty($cfg['useSharedServices']) && !in_array((string) $svc['id'], $cfg['hiddenSharedServices'] ?? [], true);
            if (!$mine && !$sharedOk && function_exists('fail')) {
                fail("Dịch vụ \"{$svc['name']}\" không thuộc cơ sở của sân này.");
            }
        }
        $svcSport = (string) ($svc['sport'] ?? 'all');
        if ($svcSport !== '' && $svcSport !== 'all' && $svcSport !== ($court['sport'] ?? '') && function_exists('fail')) {
            fail("Dịch vụ \"{$svc['name']}\" không áp dụng cho môn thể thao của sân này.");
        }
        $cids = array_values(array_filter(array_map('strval', jd($svc['court_ids'] ?? '[]'))));
        if ($cids && !in_array((string) ($court['id'] ?? ''), $cids, true) && function_exists('fail')) {
            fail("Dịch vụ \"{$svc['name']}\" không áp dụng tại sân {$court['name']}.");
        }
        if ($isVariant && empty($cfg['allowServiceVariants']) && function_exists('fail')) {
            fail('Cơ sở này hiện không bật chọn phân loại đa thuộc tính khi đặt online.');
        }
    };

    foreach ($rawExtras as $item) {
        if (is_string($item)) {
            $sid = trim($item);
            if (!$court && isset(EXTRA_SERVICES[$sid])) {
                $p = (int) EXTRA_SERVICES[$sid][1];
                $items[] = [
                    'id' => $sid, 'variantId' => '', 'label' => EXTRA_SERVICES[$sid][0],
                    'variantName' => '', 'price' => $p, 'quantity' => 1, 'total' => $p,
                ];
                $total += $p;
                continue;
            }
            $svc = q_one('SELECT * FROM owner_services WHERE id = ?', [$sid]);
            if ($svc) {
                $assertAllowedOnline($svc, false);
                $avail = (int) ($svc['stock'] ?? 0);
                if ($avail < 1 && function_exists('fail')) {
                    fail("Dịch vụ \"{$svc['name']}\" hiện đã hết hàng.");
                }
                $p = (int) $svc['price'];
                $items[] = [
                    'id' => $svc['id'], 'variantId' => '', 'label' => $svc['name'],
                    'variantName' => '', 'price' => $p, 'quantity' => 1, 'total' => $p,
                ];
                $total += $p;
            }
            continue;
        }

        if (is_array($item)) {
            $sid = trim((string) ($item['id'] ?? ''));
            $vid = trim((string) ($item['variantId'] ?? ''));
            $qty = max(1, (int) ($item['quantity'] ?? 1));

            if ($vid) {
                $var = q_one('SELECT v.*, s.name as service_name, s.owner_id, s.sport, s.court_ids, s.active AS svc_active, s.show_on_booking, s.is_shared FROM service_variants v JOIN owner_services s ON v.service_id = s.id WHERE v.id = ?', [$vid]);
                if ($var) {
                    $assertAllowedOnline([
                        'id' => $var['service_id'],
                        'name' => $var['service_name'],
                        'owner_id' => $var['owner_id'],
                        'sport' => $var['sport'],
                        'court_ids' => $var['court_ids'],
                        'active' => $var['svc_active'],
                        'show_on_booking' => $var['show_on_booking'],
                        'is_shared' => $var['is_shared'],
                    ], true);
                    if ($court && empty($var['active']) && function_exists('fail')) {
                        fail("Phân loại \"{$var['service_name']} - {$var['name']}\" hiện đã tạm ngưng.");
                    }
                    $avail = (int) ($var['stock'] ?? 0);
                    if ($qty > $avail && function_exists('fail')) {
                        fail("Dịch vụ \"{$var['service_name']} - {$var['name']}\" chỉ còn {$avail} trong kho.");
                    }
                    $p = (int) $var['price'];
                    $t = $p * $qty;
                    $items[] = [
                        'id' => $var['service_id'], 'variantId' => $var['id'], 'sku' => $var['sku'],
                        'label' => $var['service_name'], 'variantName' => $var['name'],
                        'price' => $p, 'quantity' => $qty, 'total' => $t,
                    ];
                    $total += $t;
                    continue;
                }
            }

            if ($sid) {
                $svc = q_one('SELECT * FROM owner_services WHERE id = ?', [$sid]);
                if ($svc) {
                    $assertAllowedOnline($svc, false);
                    $avail = (int) ($svc['stock'] ?? 0);
                    if ($qty > $avail && function_exists('fail')) {
                        fail("Dịch vụ \"{$svc['name']}\" chỉ còn {$avail} trong kho.");
                    }
                    $p = (int) $svc['price'];
                    $t = $p * $qty;
                    $items[] = [
                        'id' => $svc['id'], 'variantId' => '', 'label' => $svc['name'],
                        'variantName' => '', 'price' => $p, 'quantity' => $qty, 'total' => $t,
                    ];
                    $total += $t;
                    continue;
                }
                if (!$court && isset(EXTRA_SERVICES[$sid])) {
                    $p = (int) EXTRA_SERVICES[$sid][1];
                    $t = $p * $qty;
                    $items[] = [
                        'id' => $sid, 'variantId' => '', 'label' => EXTRA_SERVICES[$sid][0],
                        'variantName' => '', 'price' => $p, 'quantity' => $qty, 'total' => $t,
                    ];
                    $total += $t;
                }
            }
        }
    }
    return ['items' => $items, 'total' => $total];
}

/** Hoàn lại số lượng tồn kho của các dịch vụ / biến thể khi đơn bị hủy. */
function restore_booking_extras_stock(string $bookingId): void
{
    $b = q_one('SELECT extras FROM bookings WHERE id = ?', [$bookingId]);
    if (!$b || empty($b['extras'])) return;
    $items = jd($b['extras']);
    if (!is_array($items)) return;
    foreach ($items as $it) {
        $qty = (int) ($it['quantity'] ?? 1);
        if (!empty($it['variantId'])) {
            q('UPDATE service_variants SET stock = stock + ? WHERE id = ?', [$qty, $it['variantId']]);
            q('UPDATE owner_services SET stock = stock + ? WHERE id = ?', [$qty, $it['id']]);
        } elseif (!empty($it['id'])) {
            q('UPDATE owner_services SET stock = stock + ? WHERE id = ?', [$qty, $it['id']]);
        }
    }
}

/** Giá mỗi giờ tại một khung giờ theo bảng giá của sân. */
function court_price_at(array $court, string $slot): int
{
    $m = slot_to_minutes($slot);
    foreach ($court['priceBands'] ?? [] as $b) {
        if ($m >= slot_to_minutes((string) $b['start']) && $m < slot_to_minutes((string) $b['end'])) return (int) $b['price'];
    }
    return (int) ($court['pricePerHour'] ?? 0);
}

/** Tiền sân cho một lượt chơi (60/90/120p + ma trận đa thuộc tính Đắk Lắk). */
function court_price_calc(array $court, string $start, int $duration, string $fieldType = '', string $spaceType = 'outdoor', string $bookingType = 'single', int $sessions = 1): int
{
    $total = 0;
    $remain = $duration;
    $cursor = slot_to_minutes($start);
    while ($remain > 0) {
        $chunk = min(30, $remain);
        $slotStr = sprintf('%02d:%02d', intdiv($cursor, 60) % 24, $cursor % 60);
        $total += court_price_at($court, $slotStr) * $chunk / 60;
        $remain -= $chunk;
        $cursor += $chunk;
    }

    $types = (isset($court['fieldTypes']) && is_array($court['fieldTypes']) && count($court['fieldTypes']) > 0)
        ? $court['fieldTypes']
        : (($court['sport'] ?? 'football') === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
    if ($fieldType && in_array($fieldType, $types, true)) {
        $idx = array_search($fieldType, $types, true);
        if ($idx > 0) {
            $step = isset($court['fieldPriceStep']) && is_numeric($court['fieldPriceStep'])
                ? (int) $court['fieldPriceStep']
                : (($court['sport'] ?? 'football') === 'football' ? 140000 : 30000);
            $total += (int) (($step * ($duration / 60)) * $idx);
        }
    }

    if ($spaceType === 'indoor' && ($court['sport'] ?? '') === 'football') {
        $total += (int) (30000 * ($duration / 60));
    }

    if ($bookingType === 'recurring') {
        $total = (int) (round(($total * 0.9) / 1000) * 1000);
    }

    $sessionPrice = (int) (round($total / 1000) * 1000);
    return $sessionPrice * max(1, $sessions);
}

/** Câu SELECT đơn kèm slug + địa chỉ sân. */
const BOOKING_SELECT = 'SELECT b.*, c.slug AS court_slug, c.address AS court_address, c.owner_id AS court_owner_id FROM bookings b LEFT JOIN courts c ON c.id = b.court_id';

/** Giới hạn khung giờ check-in: cho phép sớm 30 phút và muộn tối đa 30 phút so với giờ bắt đầu */
const CHECKIN_EARLY_MINUTES = 30;
const CHECKIN_LATE_MINUTES = 30;

/** Tính khung giờ check-in hợp lệ [start - 30p, start + 30p] cho một đơn đặt sân */
function booking_checkin_window(array $b): ?array
{
    $date = trim((string) ($b['booking_date'] ?? ($b['date'] ?? '')));
    $slots = isset($b['slots']) ? (is_array($b['slots']) ? $b['slots'] : jd($b['slots'])) : [];
    $startSlot = trim((string) (($b['start_slot'] ?? ($b['startSlot'] ?? '')) ?: ($slots[0] ?? '')));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !preg_match('/^\d{2}:\d{2}/', $startSlot)) {
        return null;
    }
    $hhmm = substr($startSlot, 0, 5);
    $startTs = strtotime($date . ' ' . $hhmm . ':00');
    if (!$startTs) return null;

    $openTs = $startTs - (CHECKIN_EARLY_MINUTES * 60);
    $closeTs = $startTs + (CHECKIN_LATE_MINUTES * 60);
    return [
        'startTs' => $startTs,
        'openTs' => $openTs,
        'closeTs' => $closeTs,
        'startSlot' => $hhmm,
        'openClock' => date('H:i', $openTs),
        'closeClock' => date('H:i', $closeTs),
        'dateLabel' => date('d/m/Y', $startTs),
    ];
}

/** Đánh giá trạng thái thời gian check-in của đơn tại thời điểm $now */
function booking_checkin_state(array $b, ?int $now = null): array
{
    $win = booking_checkin_window($b);
    if (!$win) {
        return ['state' => 'invalid', 'window' => null, 'minutesUntilOpen' => 0, 'minutesRemaining' => 0, 'minutesLate' => 0];
    }
    $now = $now ?? time();
    if ($now < $win['openTs']) {
        return [
            'state' => 'too_early',
            'window' => $win,
            'minutesUntilOpen' => max(1, (int) ceil(($win['openTs'] - $now) / 60)),
            'minutesRemaining' => 0,
            'minutesLate' => 0,
        ];
    }
    if ($now > $win['closeTs']) {
        return [
            'state' => 'expired',
            'window' => $win,
            'minutesUntilOpen' => 0,
            'minutesRemaining' => 0,
            'minutesLate' => max(1, (int) ceil(($now - $win['startTs']) / 60)),
        ];
    }
    return [
        'state' => 'open',
        'window' => $win,
        'minutesUntilOpen' => 0,
        'minutesRemaining' => max(1, (int) ceil(($win['closeTs'] - $now) / 60)),
        'minutesLate' => $now > $win['startTs'] ? (int) floor(($now - $win['startTs']) / 60) : 0,
    ];
}

/**
 * Tự động hủy 1 đơn quá hạn check-in (+30p sau giờ bắt đầu mà chưa nhận sân), mở lại khung giờ trống
 * và gửi thông báo + email cho Khách hàng, Chủ sân và Quản trị viên (atomic chống gửi trùng).
 */
function cancel_single_missed_checkin(array $er, ?array $win = null): bool
{
    $win = $win ?: booking_checkin_window($er);
    $startLabel = $win ? $win['startSlot'] : (string) ($er['start_slot'] ?? '');
    $closeLabel = $win ? $win['closeClock'] : '';
    $dateLabel = $win ? $win['dateLabel'] : date('d/m/Y', strtotime((string) ($er['booking_date'] ?? 'now')));
    $reason = "Quá thời hạn check-in 30 phút sau giờ bắt đầu {$startLabel} (hạn cuối {$closeLabel} ngày {$dateLabel}) — hệ thống tự động hủy đơn và mở lại khung giờ trống.";
    $newLog = append_booking_log($er['action_log'] ?? '[]', 'Hệ thống', 'Tự động hủy đơn', "Quá hạn check-in 30 phút (hạn cuối {$closeLabel}) — mở lại khung giờ trống");

    $stmt = q(
        "UPDATE bookings SET status = 'cancelled', cancel_reason = ?, cancelled_by = 'system', action_log = ? WHERE id = ? AND status = 'confirmed' AND checked_in_at IS NULL",
        [$reason, $newLog, $er['id']]
    );
    if ($stmt->rowCount() < 1) {
        return false;
    }

    restore_booking_extras_stock($er['id']);

    // Đồng bộ hủy lịch cố định nếu có đơn gốc tương ứng
    q("UPDATE recurring_bookings SET status = 'cancelled' WHERE status = 'active' AND note LIKE ?", ['%Đơn gốc: ' . $er['code'] . '%']);

    if (function_exists('push_notification')) {
        $cid = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($er) : (int) ($er['customer_id'] ?? 0);
        if ($cid > 0) {
            push_notification(
                $cid,
                'Đơn #' . $er['code'] . ' đã tự hủy do quá hạn check-in 30 phút',
                'Bạn chưa check-in tại ' . ($er['court_name'] ?: 'sân thể thao') . " trước {$closeLabel} ngày {$dateLabel}. Hệ thống đã hủy đơn và mở lại khung giờ trống.",
                'booking',
                '/don-dat-san/' . $er['code'],
                'checkin_expired_cust:' . $er['code'],
                'customer',
                ['kind' => 'checkin_expired', 'bookingId' => $er['id'], 'bookingCode' => $er['code']]
            );
        }
        $ownerId = (int) ($er['owner_id'] ?? ($er['court_owner_id'] ?? 0));
        if ($ownerId <= 0 && !empty($er['court_id'])) {
            $ownerId = (int) q_val('SELECT owner_id FROM courts WHERE id = ?', [$er['court_id']]);
        }
        if ($ownerId > 0) {
            push_notification(
                $ownerId,
                'Quá hạn check-in 30 phút · Đơn #' . $er['code'],
                ($er['customer_name'] ?: 'Khách') . " không check-in trước {$closeLabel} ngày {$dateLabel}. Đơn đã tự động hủy và khung giờ {$startLabel} đã mở lại.",
                'booking',
                '/chu-san?tab=bookings',
                'checkin_expired_owner:' . $er['code'],
                'owner',
                ['ownerPref' => 'cancel', 'kind' => 'checkin_expired', 'bookingId' => $er['id'], 'bookingCode' => $er['code'], 'courtId' => $er['court_id']]
            );
        }
    }

    require_once __DIR__ . '/mailer.php';
    @send_checkin_expired_customer_email($er, $reason);
    @send_owner_booking_email($er, 'checkin_expired', $reason);
    return true;
}

/**
 * Gửi email + thông báo nhắc Khách hàng đúng 1 lần khi đến khung giờ mở check-in (trước giờ bắt đầu 30 phút).
 */
function process_checkin_reminders(): void
{
    static $ran = false;
    if ($ran) return;
    $ran = true;

    if (function_exists('ensure_sitemap_schema')) {
        ensure_sitemap_schema();
    }

    try {
        $rows = q_all(
            "SELECT b.*, c.slug AS court_slug, c.address AS court_address, c.owner_id AS court_owner_id
             FROM bookings b
             LEFT JOIN courts c ON c.id = b.court_id
             WHERE b.status = 'confirmed'
               AND b.checked_in_at IS NULL
               AND b.checkin_reminder_sent_at IS NULL
               AND b.booking_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 1 DAY)
               AND NOT (b.source = 'online' AND b.payment_status = 'unpaid' AND b.deposit_amount > 0)"
        );
    } catch (Throwable $e) {
        return;
    }
    if (!$rows) return;

    $now = time();
    foreach ($rows as $b) {
        $st = booking_checkin_state($b, $now);
        if ($st['state'] !== 'open') continue;

        $claim = q(
            'UPDATE bookings SET checkin_reminder_sent_at = NOW() WHERE id = ? AND checkin_reminder_sent_at IS NULL',
            [$b['id']]
        );
        if ($claim->rowCount() < 1) continue;

        $win = $st['window'];
        if (function_exists('push_notification')) {
            $cid = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($b) : (int) ($b['customer_id'] ?? 0);
            if ($cid > 0) {
                push_notification(
                    $cid,
                    "Đã mở check-in đơn #{$b['code']} ({$win['openClock']} – {$win['closeClock']})",
                    'Đã đến khung giờ check-in tại ' . ($b['court_name'] ?: 'sân thể thao') . ". Vui lòng check-in trước {$win['closeClock']} để tránh đơn bị tự động hủy.",
                    'reminder',
                    '/don-dat-san/' . $b['code'] . '?ve=1',
                    'checkin_open:' . $b['code'],
                    'customer',
                    ['kind' => 'checkin_open', 'bookingId' => $b['id'], 'bookingCode' => $b['code'], 'openClock' => $win['openClock'], 'closeClock' => $win['closeClock']]
                );
            }
        }
        require_once __DIR__ . '/mailer.php';
        @send_checkin_reminder_email($b);
    }
}

/**
 * Quét và tự động hủy các đơn đã xác nhận nhưng quá hạn check-in 30 phút mà chưa check-in (mở lại khung giờ trống).
 */
function auto_cancel_missed_checkins(): void
{
    static $ran = false;
    if ($ran) return;
    $ran = true;

    if (function_exists('ensure_sitemap_schema')) {
        ensure_sitemap_schema();
    }

    $rows = q_all(
        "SELECT b.*, c.slug AS court_slug, c.address AS court_address, c.owner_id AS owner_id
         FROM bookings b
         LEFT JOIN courts c ON c.id = b.court_id
         WHERE b.status = 'confirmed'
           AND b.checked_in_at IS NULL
           AND b.booking_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 1 DAY) AND CURDATE()
           AND NOT (b.source = 'online' AND b.payment_status = 'unpaid' AND b.deposit_amount > 0)"
    );
    if (!$rows) return;

    $now = time();
    foreach ($rows as $b) {
        $st = booking_checkin_state($b, $now);
        if ($st['state'] !== 'expired') continue;
        // Chỉ tự động hủy các đơn trong vòng 24 giờ gần đây (tránh hồi tố dữ liệu cũ nhiều ngày trước)
        if (($now - $st['window']['startTs']) > 86400) continue;
        cancel_single_missed_checkin($b, $st['window']);
    }
}

/**
 * Quét các đơn đặt sân mới đang chờ xác nhận quá 15 phút chưa được chủ sân/admin xử lý,
 * gửi thông báo + email nhắc nhở đúng 1 lần cho Chủ sân và Quản trị viên (atomic chống gửi trùng).
 */
function process_pending_booking_reminders(): void
{
    static $ran = false;
    if ($ran) return;
    $ran = true;

    if (function_exists('ensure_sitemap_schema')) {
        ensure_sitemap_schema();
    }

    try {
        $rows = q_all(
            "SELECT b.*, c.slug AS court_slug, c.address AS court_address, c.owner_id AS owner_id
             FROM bookings b
             LEFT JOIN courts c ON c.id = b.court_id
             WHERE b.status = 'pending'
               AND b.approved_at IS NULL
               AND b.pending_reminder_sent_at IS NULL
               AND b.booking_date >= CURDATE()
               AND b.created_at <= DATE_SUB(NOW(), INTERVAL 15 MINUTE)
               AND b.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)"
        );
    } catch (Throwable $e) {
        return;
    }
    if (!$rows) return;

    foreach ($rows as $b) {
        $claim = q(
            "UPDATE bookings SET pending_reminder_sent_at = NOW() WHERE id = ? AND status = 'pending' AND approved_at IS NULL AND pending_reminder_sent_at IS NULL",
            [$b['id']]
        );
        if ($claim->rowCount() < 1) continue;

        $waitMins = !empty($b['created_at']) ? max(15, (int) floor((time() - strtotime((string) $b['created_at'])) / 60)) : 15;
        $dateLabel = date('d/m/Y', strtotime((string) $b['booking_date']));
        if (function_exists('push_notification')) {
            $ownerId = (int) ($b['owner_id'] ?? 0);
            if ($ownerId > 0) {
                push_notification(
                    $ownerId,
                    "Nhắc duyệt đơn mới #{$b['code']} (đã chờ {$waitMins} phút)",
                    ($b['customer_name'] ?: 'Khách hàng') . ' đặt ' . ($b['court_name'] ?: 'sân') . " lúc {$b['start_slot']} ngày {$dateLabel} đã chờ quá 15 phút chưa được duyệt.",
                    'booking',
                    '/chu-san?tab=bookings',
                    'pending_rem_owner:' . $b['code'],
                    'owner',
                    ['ownerPref' => 'new_booking', 'kind' => 'pending_reminder', 'bookingId' => $b['id'], 'bookingCode' => $b['code'], 'courtId' => $b['court_id']]
                );
            }
        }

        require_once __DIR__ . '/mailer.php';
        @send_owner_booking_email($b, 'pending_reminder');
    }
}

/** Đơn đã duyệt và đã hết giờ chơi thì tự chốt Hoàn thành trong CSDL, hiện thông báo và gửi email mời đánh giá. */
function auto_complete_bookings(): void
{
    static $ran = false;
    if ($ran) return;
    $ran = true;

    if (function_exists('ensure_sitemap_schema')) {
        ensure_sitemap_schema();
    }
    try { auto_cancel_missed_checkins(); } catch (Throwable $e) {}
    try { process_checkin_reminders(); } catch (Throwable $e) {}
    try { process_pending_booking_reminders(); } catch (Throwable $e) {}

    $hasReviewInviteCol = true;
    try {
        $rows = q_all(
            "SELECT id, code, court_id, court_name, booking_date, start_slot, duration_minutes, slots, status,
                    customer_id, customer_name, customer_phone, customer_email, total_price, deposit_amount, review_invite_sent_at
             FROM bookings
             WHERE booking_date <= CURDATE()
               AND (
                 (status = 'confirmed' AND NOT (source = 'online' AND payment_status = 'unpaid' AND deposit_amount > 0))
                 OR (status = 'completed' AND review_invite_sent_at IS NULL AND booking_date >= DATE_SUB(CURDATE(), INTERVAL 2 DAY))
               )
             ORDER BY booking_date DESC
             LIMIT 30"
        );
    } catch (Throwable $e) {
        $hasReviewInviteCol = false;
        try {
            $rows = q_all(
                "SELECT id, code, court_id, court_name, booking_date, start_slot, duration_minutes, slots, status,
                        customer_id, customer_name, customer_phone, customer_email, total_price, deposit_amount
                 FROM bookings
                 WHERE status = 'confirmed' AND booking_date <= CURDATE()
                   AND NOT (source = 'online' AND payment_status = 'unpaid' AND deposit_amount > 0)
                 ORDER BY booking_date DESC
                 LIMIT 30"
            );
        } catch (Throwable $e2) {
            return;
        }
    }
    $doneRows = [];
    $toCompleteIds = [];
    foreach ($rows as $r) {
        if (session_ended($r['booking_date'], jd($r['slots']), $r['start_slot'] ?? null, (int) ($r['duration_minutes'] ?? 0))) {
            $doneRows[] = $r;
            if ($r['status'] === 'confirmed') {
                $toCompleteIds[] = $r['id'];
            }
        }
    }
    if (!$doneRows) return;
    if ($toCompleteIds) {
        q('UPDATE bookings SET status = \'completed\' WHERE id IN (' . in_list($toCompleteIds) . ')', $toCompleteIds);
    }
    $recentCutoff = date('Y-m-d', strtotime('-2 days'));
    $emailsSent = 0;
    foreach ($doneRows as $dr) {
        if (q_val('SELECT id FROM reviews WHERE booking_id = ?', [$dr['id']])) continue;
        $cid = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($dr) : (int) ($dr['customer_id'] ?? 0);
        if (function_exists('push_notification') && $cid > 0) {
            push_notification(
                $cid,
                'Đánh giá sân sau lượt chơi #' . $dr['code'],
                'Lượt chơi tại ' . ($dr['court_name'] ?: 'sân thể thao') . ' đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!',
                'review',
                '/don-dat-san/' . $dr['code'] . '?danh-gia=1#review-card',
                'review_invite:' . $dr['code'],
                'customer',
                ['kind' => 'review_invite', 'action' => 'review', 'bookingId' => $dr['id'], 'bookingCode' => $dr['code'], 'courtId' => $dr['court_id'], 'courtName' => $dr['court_name']]
            );
        }
        if ($hasReviewInviteCol && $emailsSent < 2 && ($dr['booking_date'] ?? '') >= $recentCutoff && empty($dr['review_invite_sent_at']) && (!empty($dr['customer_email']) || $cid > 0)) {
            try {
                $claimed = q('UPDATE bookings SET review_invite_sent_at = NOW() WHERE id = ? AND review_invite_sent_at IS NULL', [$dr['id']]);
                if ($claimed->rowCount() > 0) {
                    require_once __DIR__ . '/mailer.php';
                    @send_review_invite_email($dr);
                    $emailsSent++;
                }
            } catch (Throwable $e) {}
        }
    }
}

function auto_cancel_expired_holds(): void
{
    if (function_exists('ensure_sitemap_schema')) {
        ensure_sitemap_schema();
    }
    $expiredRows = q_all(
        "SELECT b.id, b.code, b.court_id, b.court_name, b.customer_id, b.customer_name, b.customer_phone, b.customer_email, b.booking_date, b.start_slot, b.duration_minutes, b.slots, b.total_price, b.deposit_amount, b.payment_status, b.extras, b.action_log, c.owner_id
         FROM bookings b
         LEFT JOIN courts c ON c.id = b.court_id
         WHERE b.source = 'online' AND b.status IN ('pending', 'confirmed') AND b.payment_status = 'unpaid'
           AND b.hold_expires_at IS NOT NULL AND b.hold_expires_at <= NOW()"
    );
    if (!$expiredRows) {
        auto_cancel_missed_checkins();
        process_checkin_reminders();
        process_pending_booking_reminders();
        return;
    }
    foreach ($expiredRows as $er) {
        restore_booking_extras_stock($er['id']);
        $newLog = append_booking_log($er['action_log'] ?? '[]', 'Hệ thống', 'Tự động hủy đơn', 'Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc');
        try {
            q("UPDATE bookings SET status = 'cancelled', cancel_reason = 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', cancelled_by = 'system', action_log = ? WHERE id = ?", [$newLog, $er['id']]);
        } catch (Throwable $e) {
            q("UPDATE bookings SET status = 'cancelled', cancel_reason = 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.' WHERE id = ?", [$er['id']]);
        }
        if (function_exists('ws_emit_booking')) {
            ws_emit_booking((string) $er['court_id'], (string) $er['booking_date'], (string) $er['code'], 'cancelled', (string) ($er['payment_status'] ?? 'unpaid'));
        }
        if (function_exists('push_notification')) {
            $cid = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($er) : (int) ($er['customer_id'] ?? 0);
            if ($cid > 0) {
                push_notification(
                    $cid,
                    'Đơn #' . $er['code'] . ' đã hủy do hết hạn giữ chỗ 15 phút',
                    'Lịch tại ' . ($er['court_name'] ?: 'sân thể thao') . ' đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.',
                    'booking',
                    '/dat-san',
                    'hold_expired_cust:' . $er['code'],
                    'customer',
                    ['kind' => 'hold_expired', 'bookingId' => $er['id'], 'bookingCode' => $er['code']]
                );
            }
            $ownerId = (int) ($er['owner_id'] ?? 0);
            if ($ownerId > 0) {
                push_notification(
                    $ownerId,
                    'Hết hạn giữ chỗ 15p · Đơn #' . $er['code'],
                    ($er['customer_name'] ?: 'Khách') . ' chưa chuyển cọc kịp thời. Khung giờ ' . ($er['start_slot'] ?: '') . ' ngày ' . date('d/m/Y', strtotime($er['booking_date'])) . ' đã được mở lại.',
                    'booking',
                    '/chu-san?tab=bookings',
                    'hold_expired_owner:' . $er['code'],
                    'owner',
                    ['ownerPref' => 'cancel', 'kind' => 'hold_expired', 'bookingId' => $er['id'], 'bookingCode' => $er['code'], 'courtId' => $er['court_id']]
                );
            }
            require_once __DIR__ . '/mailer.php';
            @send_booking_status_email($er, 'cancelled', 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system');
            @send_owner_booking_email($er, 'cancelled', 'Khách hàng quá hạn giữ chỗ 15 phút chưa thanh toán cọc');
        }
    }

    // Đồng bộ hủy lịch cố định tương ứng nếu đơn đặt sân giữ chỗ bị hủy
    q("UPDATE recurring_bookings rb
       INNER JOIN bookings b ON rb.note LIKE CONCAT('%Đơn gốc: ', b.code, '%')
       SET rb.status = 'cancelled'
       WHERE b.status = 'cancelled' AND rb.status = 'active'");

    // Đồng thời kiểm tra quá hạn check-in 30 phút, nhắc check-in và nhắc đơn chờ duyệt quá 15 phút
    auto_cancel_missed_checkins();
    process_checkin_reminders();
    process_pending_booking_reminders();
}

/**
 * Trích xuất thuộc tính phân loại sân (sân con, kích thước, không gian) từ cột hoặc tên sân/ghi chú.
 */
function extract_booking_attributes(?string $courtName, ?string $note = '', ?string $subCourt = ''): array
{
    $combined = ($courtName ?? '') . ' ' . ($note ?? '');
    $fieldType = '';
    if (str_contains($combined, 'Sân 5 người')) {
        $fieldType = 'Sân 5 người';
    } elseif (str_contains($combined, 'Sân 7 người')) {
        $fieldType = 'Sân 7 người';
    } elseif (str_contains($combined, 'Sân 11 người')) {
        $fieldType = 'Sân 11 người';
    } elseif (str_contains($combined, 'Sân VIP')) {
        $fieldType = 'Sân VIP';
    } elseif (str_contains($combined, 'Sân tập luyện')) {
        $fieldType = 'Sân tập luyện';
    } elseif (str_contains($combined, 'Sân tiêu chuẩn')) {
        $fieldType = 'Sân tiêu chuẩn';
    }

    $spaceType = '';
    if (str_contains($combined, 'Có mái che') || str_contains($combined, 'indoor') || str_contains($combined, 'Trong nhà')) {
        $spaceType = 'indoor';
    } elseif (str_contains($combined, 'Ngoài trời') || str_contains($combined, 'outdoor')) {
        $spaceType = 'outdoor';
    }

    $resolvedSub = trim((string) $subCourt);
    if ($resolvedSub === '' && preg_match('/\(\s*(Sân\s+\d+(?:\s*[A-Za-zÀ-ỹ0-9]*)?)\s*(?:[-·]|$)/iu', (string) $courtName, $m)) {
        if (!preg_match('/người|VIP|tiêu chuẩn|tập luyện/iu', $m[1])) {
            $resolvedSub = trim($m[1]);
        }
    }

    return [
        'fieldType' => $fieldType,
        'spaceType' => $spaceType,
        'subCourt' => $resolvedSub,
    ];
}

/** Chuyển HH:MM sang tổng số phút trong ngày. */
function slot_to_minutes(string $t): int
{
    [$h, $m] = array_map('intval', explode(':', $t) + [0, 0]);
    return $h * 60 + $m;
}

/**
 * Chi tiết khung giờ đã bị chiếm kèm thuộc tính phân loại (fieldType, spaceType) và khoảng phút [startMin, endMin).
 * Trả về [court_id => [ ['slot' => '18:00', 'startMin' => 1080, 'endMin' => 1140, 'fieldType' => 'Sân 5 người', 'spaceType' => 'outdoor'], ... ]].
 */
/** Chuẩn hóa 1 đơn thành các khoảng [startMin, endMin) phục vụ check trùng và sinh mốc lệch 30 phút. */
function booking_occupied_chunks(array $r): array
{
    $slots = jd($r['slots']) ?: [];
    $dur = (int) ($r['duration_minutes'] ?: 60);
    $startSlot = trim((string) ($r['start_slot'] ?? ''));

    $useStartDur = false;
    if ($startSlot !== '' && preg_match('/^\d{2}:\d{2}$/', $startSlot)) {
        if (($r['source'] ?? '') !== 'owner' || empty($slots) || count($slots) === 1) {
            $useStartDur = true;
        } elseif (count($slots) === (int) ceil($dur / 60)) {
            $sMCheck = slot_to_minutes($startSlot);
            $contiguous = true;
            foreach (array_values($slots) as $idx => $sVal) {
                $expected = sprintf('%02d:%02d', intdiv($sMCheck + $idx * 60, 60) % 24, ($sMCheck + $idx * 60) % 60);
                if ((string) $sVal !== $expected) {
                    $contiguous = false;
                    break;
                }
            }
            $useStartDur = $contiguous;
        }
    }

    $entries = [];
    if ($useStartDur) {
        $startM = slot_to_minutes($startSlot);
        $endM = $startM + $dur;
        for ($m = $startM; $m < $endM; $m += 60) {
            $entries[] = [
                'slot' => sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60),
                'startMin' => $m,
                'endMin' => min($m + 60, $endM),
            ];
        }
        return $entries;
    }

    foreach ($slots as $s) {
        $sStr = (string) $s;
        $sM = slot_to_minutes($sStr);
        $entries[] = [
            'slot' => $sStr,
            'startMin' => $sM,
            'endMin' => $sM + 60,
        ];
    }
    return $entries;
}

function occupied_slots_details(string $date, string $excludeId = ''): array
{
    auto_cancel_expired_holds();
    $rows = q_all("SELECT id, court_id, court_name, sub_court, start_slot, duration_minutes, slots, source, status, payment_status, hold_expires_at, note FROM bookings
                   WHERE booking_date = ? AND status IN ('pending','confirmed','completed')", [$date]);
    $map = [];
    foreach ($rows as $r) {
        if ($excludeId && $r['id'] === $excludeId) continue;
        if (is_expired_hold($r)) continue;
        $attrs = extract_booking_attributes($r['court_name'] ?? '', $r['note'] ?? '', $r['sub_court'] ?? '');
        foreach (booking_occupied_chunks($r) as $ent) {
            $map[$r['court_id']][] = [
                'slot' => $ent['slot'],
                'startMin' => $ent['startMin'],
                'endMin' => $ent['endMin'],
                'fieldType' => $attrs['fieldType'],
                'spaceType' => $attrs['spaceType'],
                'subCourt' => $attrs['subCourt'],
            ];
        }
    }

    // Bổ sung các khung giờ từ Lịch đặt cố định (recurring_bookings) đang có hiệu lực trong chu kỳ
    $isoDay = (int) date('N', strtotime($date)); // 1=Thứ 2 ... 7=Chủ nhật
    $excludeCode = $excludeId ? (string) q_val("SELECT code FROM bookings WHERE id = ?", [$excludeId]) : '';
    $recs = q_all("SELECT id, court_id, court_name, sub_court, weekdays, start_slot, duration_minutes, note FROM recurring_bookings
                   WHERE status = 'active' AND start_date <= ? AND end_date >= ?", [$date, $date]);
    foreach ($recs as $rec) {
        if ($excludeCode && str_contains((string) ($rec['note'] ?? ''), "Đơn gốc: $excludeCode")) {
            continue;
        }
        $wds = jd($rec['weekdays']) ?: [];
        $matches = false;
        foreach ($wds as $w) {
            if ((int) $w === $isoDay) {
                $matches = true;
                break;
            }
        }
        if ($matches) {
            $duration = (int) ($rec['duration_minutes'] ?: 60);
            $startM = slot_to_minutes((string) $rec['start_slot']);
            $endM = $startM + $duration;
            $attrs = extract_booking_attributes($rec['court_name'] ?? '', $rec['note'] ?? '', $rec['sub_court'] ?? '');
            for ($m = $startM; $m < $endM; $m += 60) {
                $recSlot = sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60);
                $chunkEnd = min($m + 60, $endM);
                $map[$rec['court_id']][] = [
                    'slot' => $recSlot,
                    'startMin' => $m,
                    'endMin' => $chunkEnd,
                    'fieldType' => $attrs['fieldType'],
                    'spaceType' => $attrs['spaceType'],
                    'subCourt' => $attrs['subCourt'],
                ];
            }
        }
    }

    return $map;
}

/**
 * Khung giờ đã bị chiếm trong một ngày: đơn còn hiệu lực + lượt đang giữ sân chưa hết hạn + lịch cố định đang hoạt động.
 * Trả về [court_id => [slot, ...]].
 */
function occupied_slots(string $date, string $excludeId = ''): array
{
    $details = occupied_slots_details($date, $excludeId);
    $map = [];
    foreach ($details as $courtId => $items) {
        $slots = [];
        foreach ($items as $it) {
            $slots[] = $it['slot'];
        }
        $map[$courtId] = array_values(array_unique($slots));
    }
    return $map;
}

/** Khung giờ chủ sân khóa: ["court_id:date" => [slot,...]] (từ hôm nay trở đi hoặc 1 ngày). */
function blocked_slots_map(?string $date = null, ?array $courtIds = null): array
{
    $sql = 'SELECT court_id, block_date, slot FROM blocked_slots WHERE block_date >= CURDATE() - INTERVAL 1 DAY';
    $params = [];
    if ($date) { $sql = 'SELECT court_id, block_date, slot FROM blocked_slots WHERE block_date = ?'; $params[] = $date; }
    if ($courtIds !== null) {
        if (!$courtIds) return [];
        $sql .= ' AND court_id IN (' . in_list($courtIds) . ')';
        $params = array_merge($params, $courtIds);
    }
    $map = [];
    foreach (q_all($sql, $params) as $r) {
        $map[$r['court_id'] . ':' . $r['block_date']][] = $r['slot'];
    }
    return $map;
}

/**
 * Các khung giờ đang bận của 1 sân trong 1 ngày (đơn + khóa của chủ sân), có hỗ trợ lọc theo thuộc tính phân loại sân.
 */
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

/**
 * Kiểm tra xem khoảng thời gian [startSlot, startSlot + duration) có giao với bất kỳ đơn/lịch cố định/khóa nào không.
 * Hỗ trợ đầy đủ 60 phút, 90 phút, 120 phút kể cả lịch bắt đầu lệch 30 phút.
 */
function slots_conflict(string $courtId, string $date, string $startSlot, int $duration, string $excludeId = '', string $fieldType = '', string $spaceType = '', string $subCourt = ''): array
{
    $candStart = slot_to_minutes($startSlot);
    $candEnd = $candStart + max(30, $duration);
    $conflicts = [];
    $defaultSub = $subCourt !== '' ? default_sub_court_for($courtId) : '';

    $details = occupied_slots_details($date, $excludeId)[$courtId] ?? [];
    foreach ($details as $item) {
        $matchField = empty($item['fieldType']) || empty($fieldType) || $item['fieldType'] === $fieldType;
        $matchSpace = empty($item['spaceType']) || empty($spaceType) || $item['spaceType'] === $spaceType;
        $itemSub = ($item['subCourt'] ?? '') !== '' ? $item['subCourt'] : $defaultSub;
        $matchSub = $subCourt === '' || $itemSub === $subCourt;
        if (!$matchField || !$matchSpace || !$matchSub) continue;

        $iStart = isset($item['startMin']) ? (int) $item['startMin'] : slot_to_minutes((string) $item['slot']);
        $iEnd = isset($item['endMin']) ? (int) $item['endMin'] : ($iStart + 60);
        if ($candStart < $iEnd && $candEnd > $iStart) {
            $conflicts[] = (string) $item['slot'];
        }
    }

    $blk = blocked_slots_map($date, [$courtId])[$courtId . ':' . $date] ?? [];
    foreach ($blk as $bSlot) {
        $bStart = slot_to_minutes((string) $bSlot);
        $bEnd = $bStart + 60;
        if ($candStart < $bEnd && $candEnd > $bStart) {
            $conflicts[] = (string) $bSlot;
        }
    }

    return array_values(array_unique($conflicts));
}

/**
 * Quét nhanh lịch bận & khóa sân trên toàn bộ chu kỳ lịch cố định (tối ưu 3 truy vấn SQL cho tối đa 12 tuần).
 * Trả về ['occupiedDetails' => [court_id => [...]], 'blockedDetails' => [court_id => [...]]].
 */
function recurring_range_availability(string $startDate, string $endDate, array $weekdays): array
{
    auto_cancel_expired_holds();

    $bookingsByDate = [];
    $rows = q_all(
        "SELECT id, court_id, court_name, sub_court, booking_date, start_slot, duration_minutes, slots, source, status, payment_status, hold_expires_at, note
         FROM bookings WHERE booking_date >= ? AND booking_date < ? AND status IN ('pending','confirmed','completed')",
        [$startDate, $endDate]
    );
    foreach ($rows as $r) {
        if (is_expired_hold($r)) continue;
        $bookingsByDate[$r['booking_date']][] = $r;
    }

    $recs = q_all(
        "SELECT id, court_id, court_name, sub_court, weekdays, start_slot, duration_minutes, start_date, end_date, note
         FROM recurring_bookings WHERE status = 'active' AND end_date >= ? AND start_date < ?",
        [$startDate, $endDate]
    );

    $blockedByDate = [];
    foreach (q_all('SELECT court_id, block_date, slot FROM blocked_slots WHERE block_date >= ? AND block_date < ?', [$startDate, $endDate]) as $br) {
        $blockedByDate[$br['block_date']][$br['court_id']][] = $br['slot'];
    }

    $recOccDetails = [];
    $recOccSeen = [];
    $recBlockedDetails = [];
    $recBlkSeen = [];

    $curTs = strtotime($startDate);
    $endTs = strtotime($endDate);
    while ($curTs < $endTs) {
        $checkDate = date('Y-m-d', $curTs);
        $isoDay = (int) date('N', $curTs);
        if (in_array($isoDay, $weekdays, true)) {
            foreach ($bookingsByDate[$checkDate] ?? [] as $r) {
                $attrs = extract_booking_attributes($r['court_name'] ?? '', $r['note'] ?? '', $r['sub_court'] ?? '');
                foreach (booking_occupied_chunks($r) as $ent) {
                    $key = $r['court_id'] . '|' . $ent['slot'] . '|' . $ent['startMin'] . '|' . $ent['endMin'] . '|' . $attrs['fieldType'] . '|' . $attrs['spaceType'] . '|' . $attrs['subCourt'];
                    if (!isset($recOccSeen[$key])) {
                        $recOccSeen[$key] = true;
                        $recOccDetails[$r['court_id']][] = [
                            'slot' => $ent['slot'],
                            'startMin' => $ent['startMin'],
                            'endMin' => $ent['endMin'],
                            'fieldType' => $attrs['fieldType'],
                            'spaceType' => $attrs['spaceType'],
                            'subCourt' => $attrs['subCourt'],
                            'conflictDate' => $checkDate,
                        ];
                    }
                }
            }

            foreach ($recs as $rec) {
                if ($rec['start_date'] > $checkDate || $rec['end_date'] < $checkDate) continue;
                $wds = array_map('intval', jd($rec['weekdays']) ?: []);
                if (!in_array($isoDay, $wds, true)) continue;
                $dur = (int) ($rec['duration_minutes'] ?: 60);
                $sM = slot_to_minutes((string) $rec['start_slot']);
                $eM = $sM + $dur;
                $attrs = extract_booking_attributes($rec['court_name'] ?? '', $rec['note'] ?? '', $rec['sub_court'] ?? '');
                for ($m = $sM; $m < $eM; $m += 60) {
                    $recSlot = sprintf('%02d:%02d', intdiv($m, 60) % 24, $m % 60);
                    $chunkEnd = min($m + 60, $eM);
                    $key = $rec['court_id'] . '|' . $recSlot . '|' . $m . '|' . $chunkEnd . '|' . $attrs['fieldType'] . '|' . $attrs['spaceType'] . '|' . $attrs['subCourt'];
                    if (!isset($recOccSeen[$key])) {
                        $recOccSeen[$key] = true;
                        $recOccDetails[$rec['court_id']][] = [
                            'slot' => $recSlot,
                            'startMin' => $m,
                            'endMin' => $chunkEnd,
                            'fieldType' => $attrs['fieldType'],
                            'spaceType' => $attrs['spaceType'],
                            'subCourt' => $attrs['subCourt'],
                            'conflictDate' => $checkDate,
                        ];
                    }
                }
            }

            foreach ($blockedByDate[$checkDate] ?? [] as $cid => $blkSlots) {
                foreach ($blkSlots as $bSlot) {
                    $k = $cid . '|' . $bSlot;
                    if (!isset($recBlkSeen[$k])) {
                        $recBlkSeen[$k] = true;
                        $bM = slot_to_minutes((string) $bSlot);
                        $recBlockedDetails[$cid][] = [
                            'slot' => (string) $bSlot,
                            'startMin' => $bM,
                            'endMin' => $bM + 60,
                            'conflictDate' => $checkDate,
                        ];
                    }
                }
            }
        }
        $curTs = strtotime('+1 day', $curTs);
    }

    return [
        'occupiedDetails' => $recOccDetails,
        'blockedDetails' => $recBlockedDetails,
    ];
}

// ======================= HÓA ĐƠN =======================

function map_invoice(array $b): array
{
    $total = $b['totalPrice'];
    if ($b['source'] === 'online') {
        $deposit = min($b['depositAmount'], $total);
        $isPaid = $b['paymentStatus'] === 'paid';
        $paid = $isPaid ? $total : (in_array($b['paymentStatus'], ['deposit_paid', 'deposit_claimed'], true) ? $deposit : 0);
        $method = $isPaid ? payment_method_label($b['paymentMethod']) : ($paid > 0 ? 'Đã cọc qua ' . payment_method_label($b['paymentMethod']) : 'Chưa thu');
    } else {
        $deposit = 0;
        $isPaid = $b['paymentStatus'] === 'paid';
        $paid = $isPaid ? $total : 0;
        $label = $b['payment'];
        $method = $isPaid ? (trim(preg_replace('/[·-]/u', '', str_replace('Đã thu đủ', '', $label))) ?: 'Tiền mặt') : ($label ?: 'Chưa thu');
    }
    $debt = max(0, $total - $paid);
    return [
        'id' => ($b['source'] === 'online' ? 'ci-' : 'oi-') . $b['id'],
        'code' => 'HD-' . $b['code'],
        'bookingId' => $b['id'],
        'bookingCode' => $b['code'],
        'source' => $b['source'] === 'online' ? 'customer' : 'owner',
        'courtId' => $b['courtId'],
        'courtName' => $b['courtName'],
        'customerName' => $b['customerName'],
        'customerPhone' => $b['customerPhone'],
        'bookingDate' => $b['date'],
        'slots' => $b['slots'],
        'courtFee' => $total,
        'deposit' => $deposit,
        'discount' => $b['discount'],
        'total' => $total,
        'paid' => $paid,
        'debt' => $debt,
        'status' => ($total > 0 && $paid >= $total) ? 'paid' : ($paid > 0 ? 'partial' : 'unpaid'),
        'method' => $method,
        'issuedAt' => $b['createdAt'] ?: $b['date'],
    ];
}

/** Hóa đơn từ các lượt chơi đã xác nhận hoặc đã hoàn thành. $where/$params lọc thêm trên bảng b. */
function invoices_where(string $where = '1=1', array $params = []): array
{
    auto_complete_bookings();
    $rows = q_all(BOOKING_SELECT . " WHERE b.status IN ('completed','confirmed') AND ($where) ORDER BY b.booking_date DESC, b.code DESC", $params);
    $list = [];
    foreach ($rows as $r) {
        $b = map_booking($r);
        if (in_array($b['status'], ['completed', 'confirmed'], true)) {
            $list[] = map_invoice($b);
        }
    }
    return $list;
}

// ======================= KHUYẾN MÃI =======================

function map_promotion(array $r): array
{
    return [
        'id' => $r['id'],
        'ownerId' => $r['owner_id'] !== null ? (int) $r['owner_id'] : null,
        'ownerName' => $r['owner_name'],
        'code' => $r['code'],
        'title' => $r['title'],
        'description' => $r['description'],
        'discountType' => $r['discount_type'],
        'discountValue' => (int) $r['discount_value'],
        'maxDiscount' => $r['max_discount'] !== null ? (int) $r['max_discount'] : null,
        'minOrder' => (int) $r['min_order'],
        'startDate' => $r['start_date'],
        'endDate' => $r['end_date'],
        'weekdays' => array_map('intval', jd($r['weekdays'])),
        'startTime' => $r['start_time'],
        'endTime' => $r['end_time'],
        'usageLimit' => $r['usage_limit'] !== null ? (int) $r['usage_limit'] : null,
        'countdownHours' => isset($r['countdown_hours']) && $r['countdown_hours'] !== null ? (int) $r['countdown_hours'] : 24,
        'savedCount' => isset($r['saved_count']) && $r['saved_count'] !== null ? (int) $r['saved_count'] : null,
        'claimedCount' => isset($r['claimed_count']) && $r['claimed_count'] !== null ? (int) $r['claimed_count'] : null,
        'remainingCount' => isset($r['remaining_count']) && $r['remaining_count'] !== null ? (int) $r['remaining_count'] : null,
        'status' => $r['status'],
        'createdAt' => iso($r['created_at']),
        'updatedAt' => iso($r['updated_at']),
    ];
}

/** Tách và chuẩn hóa danh sách mã giảm giá (hỗ trợ cả chuỗi 1 mã, chuỗi nhiều mã phân cách dấu phẩy, hoặc mảng). */
function parse_promo_codes($raw): array
{
    if ($raw === null || $raw === '') return [];
    $items = is_array($raw) ? $raw : explode(',', (string) $raw);
    $out = [];
    foreach ($items as $item) {
        $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $item));
        if ($c !== '' && !in_array($c, $out, true)) {
            $out[] = $c;
        }
    }
    return $out;
}

function promo_used_count(string $code): int
{
    $code = strtoupper(trim($code));
    if ($code === '') return 0;
    return (int) q_val("SELECT COUNT(*) FROM bookings WHERE promo_code IS NOT NULL AND FIND_IN_SET(?, REPLACE(UPPER(promo_code), ' ', '')) > 0 AND status <> 'cancelled'", [$code]);
}

/** Đếm tổng số lượng mã đã được người dùng nhận (lưu vào ví) hoặc dùng đặt sân */
function promo_claimed_count(string $code): int
{
    $code = strtoupper(trim($code));
    if ($code === '') return 0;
    $saved = (int) q_val("SELECT COUNT(*) FROM user_vouchers WHERE UPPER(code) = ?", [$code]);
    $directBookings = (int) q_val("SELECT COUNT(*) FROM bookings b
                                   WHERE b.promo_code IS NOT NULL
                                     AND FIND_IN_SET(?, REPLACE(UPPER(b.promo_code), ' ', '')) > 0
                                     AND b.status <> 'cancelled'
                                     AND (b.customer_id IS NULL OR b.customer_id NOT IN (
                                         SELECT uv.user_id FROM user_vouchers uv WHERE UPPER(uv.code) = ?
                                     ))", [$code, $code]);
    return $saved + $directBookings;
}

/** Tính tiền giảm (làm tròn nghìn) — giống utils/promotions.js. */
function promo_discount(array $p, int $total): int
{
    if ($total <= 0) return 0;
    if ($p['discountType'] === 'percent') {
        $raw = (int) (round($total * $p['discountValue'] / 100 / 1000) * 1000);
        $capped = ($p['maxDiscount'] && $p['maxDiscount'] > 0) ? min($raw, $p['maxDiscount']) : $raw;
        return min($capped, $total);
    }
    return min((int) (round($p['discountValue'] / 1000) * 1000), $total);
}

/** Kiểm tra mã có áp dụng được cho đơn không. Trả về chuỗi lỗi hoặc '' nếu hợp lệ. */
function promo_check(array $p, string $date, string $startSlot, int $total): string
{
    $today = date('Y-m-d');
    $vn = fn($d) => implode('/', array_reverse(explode('-', $d)));
    if ($p['status'] === 'paused') return 'Mã này đang tạm dừng, chưa dùng được.';
    if ($p['status'] === 'used') return 'Mã voucher này đã được sử dụng trước đó.';
    if (!empty($p['expiresAt']) && strtotime($p['expiresAt']) <= time()) return 'Mã voucher này đã hết hạn sử dụng.';
    if ($today < $p['startDate']) return 'Mã chưa tới ngày áp dụng (từ ' . $vn($p['startDate']) . ').';
    if ($today > $p['endDate']) return 'Mã đã hết hạn từ ' . $vn($p['endDate']) . '.';
    if ($date < $p['startDate'] || $date > $p['endDate']) return 'Ngày chơi bạn chọn nằm ngoài thời gian áp dụng của mã.';
    $wd = (int) date('N', strtotime($date));
    if ($p['weekdays'] && !in_array($wd, $p['weekdays'], true)) return 'Mã không áp dụng cho ngày này trong tuần.';
    if ($p['startTime'] && $p['endTime']) {
        $m = fn($t) => ((int) substr($t, 0, 2)) * 60 + (int) substr($t, 3, 2);
        if ($m($startSlot) < $m($p['startTime']) || $m($startSlot) >= $m($p['endTime'])) {
            return 'Mã chỉ áp dụng cho khung giờ ' . $p['startTime'] . ' – ' . $p['endTime'] . '.';
        }
    }
    if ($p['minOrder'] > 0 && $total < $p['minOrder']) return 'Mã áp dụng cho đơn từ ' . money($p['minOrder']) . '.';
    if ($p['usageLimit'] && promo_used_count($p['code']) >= $p['usageLimit']) return 'Mã đã hết lượt sử dụng.';
    if (promo_discount($p, $total) <= 0) return 'Mã chưa giảm được giá trị nào cho đơn này.';
    return '';
}

// ======================= ĐÁNH GIÁ =======================

function map_review(array $r): array
{
    $verified = !empty($r['booking_id']);
    $name = $r['customer_name'];
    return [
        'id' => $r['id'],
        'bookingId' => (string) $r['booking_id'],
        'bookingCode' => $verified ? (string) $r['booking_code'] : '',
        'courtId' => $r['court_id'],
        'courtSlug' => $r['court_slug'] ?? '',
        'courtName' => $r['court_name'] ?? '',
        'name' => $name,
        'initials' => initials_of($name),
        'bookingLabel' => $r['booking_label'] ?: ($verified ? 'Lượt chơi đã hoàn thành' : 'Khách ghé sân'),
        'dateLabel' => date('d/m/Y', strtotime($r['created_at'])),
        'rating' => max(1, min(5, (int) $r['rating'])),
        'comment' => trim($r['comment']),
        'tags' => jd($r['tags']),
        'verified' => $verified,
        'createdAt' => iso($r['created_at']),
        'ownerReply' => (string) $r['owner_reply'],
        'ownerRepliedAt' => iso($r['owner_replied_at']),
        'moderationStatus' => $r['moderation_status'],
        'moderationNote' => $r['moderation_note'],
        'moderatedBy' => $r['moderated_by'] ?? '',
    ];
}

const REVIEW_SELECT = 'SELECT r.*, c.slug AS court_slug, c.name AS court_name FROM reviews r JOIN courts c ON c.id = r.court_id';


/** Chủ sân/quản trị duyệt đơn online mà khách đã báo chuyển cọc → ghi nhận đã nhận cọc (hoặc đã thu đủ). */
function approve_deposit(array $b, string $status): void
{
    if ($status !== 'confirmed' || $b['source'] !== 'online' || $b['payment_status'] !== 'deposit_claimed') return;
    $full = $b['payment_method'] === 'vietqr-full' || (int) $b['deposit_amount'] >= (int) $b['total_price'];
    q('UPDATE bookings SET payment_status = ? WHERE id = ?', [$full ? 'paid' : 'deposit_paid', $b['id']]);

    $targetUserId = function_exists('resolve_booking_customer_id') ? resolve_booking_customer_id($b) : (int) ($b['customer_id'] ?? 0);
    if ($targetUserId > 0) {
        $payText = $full ? 'toàn bộ tiền sân' : 'tiền cọc ' . number_format((int) $b['deposit_amount'], 0, ',', '.') . 'đ';
        push_notification(
            $targetUserId,
            'Xác nhận thanh toán đơn #' . $b['code'] . ' thành công!',
            'Hệ thống đã nhận ' . $payText . ' cho đơn đặt sân tại ' . ($b['court_name'] ?: 'sân thể thao') . '. Vé QR đặt sân của bạn đã sẵn sàng!',
            'payment',
            '/don-dat-san/' . $b['code'] . '?ve=1',
            'paid_cust:' . $b['code'],
            'customer',
            ['kind' => 'deposit_paid', 'bookingId' => $b['id'], 'bookingCode' => $b['code']]
        );
    }
}

// ===================== YÊU CẦU ĐĂNG KÝ CHỦ SÂN =====================
const OWNER_REQUEST_SPORTS = ['football' => 'Bóng đá', 'badminton' => 'Cầu lông', 'both' => 'Bóng đá & cầu lông'];

/** Tự tạo bảng owner_requests nếu CSDL cũ chưa có. */
function ensure_owner_requests_table(): void
{
    static $checked = false;
    if ($checked) return;
    $checked = true;
    if (q_val("SHOW TABLES LIKE 'owner_requests'")) return;

    q("CREATE TABLE IF NOT EXISTS owner_requests (
      id VARCHAR(40) PRIMARY KEY,
      user_id INT NOT NULL,
      business_name VARCHAR(160) NOT NULL,
      contact_name VARCHAR(120) NOT NULL DEFAULT '',
      phone VARCHAR(30) NOT NULL DEFAULT '',
      email VARCHAR(190) NOT NULL DEFAULT '',
      address VARCHAR(255) NOT NULL DEFAULT '',
      sports VARCHAR(40) NOT NULL DEFAULT 'football',
      court_count INT NOT NULL DEFAULT 1,
      note TEXT NULL,
      status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
      admin_note VARCHAR(255) NOT NULL DEFAULT '',
      reviewed_by VARCHAR(120) NOT NULL DEFAULT '',
      reviewed_at DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY (user_id), KEY (status),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

function map_owner_request(?array $r): ?array
{
    if (!$r) return null;
    $images = !empty($r['images']) ? (is_array($r['images']) ? $r['images'] : jd($r['images'])) : [];
    return [
        'id' => $r['id'], 'userId' => (int) $r['user_id'], 'businessName' => $r['business_name'], 'contactName' => $r['contact_name'],
        'phone' => $r['phone'], 'email' => $r['email'], 'address' => $r['address'], 'sports' => $r['sports'],
        'sportsLabel' => OWNER_REQUEST_SPORTS[$r['sports']] ?? $r['sports'], 'courtCount' => (int) $r['court_count'], 'note' => (string) $r['note'],
        'images' => is_array($images) ? $images : [],
        'status' => $r['status'], 'adminNote' => $r['admin_note'], 'reviewedBy' => $r['reviewed_by'], 'reviewedAt' => iso($r['reviewed_at']),
        'createdAt' => iso($r['created_at']), 'userRole' => $r['user_role'] ?? null, 'userStatus' => $r['user_status'] ?? null,
    ];
}

/** Yêu cầu gần nhất của 1 tài khoản */
function latest_owner_request(int $userId): ?array
{
    ensure_owner_requests_table();
    return map_owner_request(q_one('SELECT * FROM owner_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [$userId]));
}

/**
 * Lưu ảnh mã QR hoàn tiền (từ chuỗi Base64 data URI hoặc giữ nguyên đường dẫn /uploads/refunds/ đã lưu).
 */
function save_refund_qr_image(string $raw): string
{
    $raw = trim($raw);
    if ($raw === '') return '';
    if (preg_match('#^/uploads/refunds/[a-zA-Z0-9._-]+$#', $raw)) {
        return $raw;
    }
    if (!preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,(.+)$#i', $raw, $m)) {
        return '';
    }
    $ext = strtolower($m[1]) === 'jpeg' ? 'jpg' : strtolower($m[1]);
    $bin = base64_decode($m[2], true);
    if ($bin === false || strlen($bin) < 32 || strlen($bin) > 5 * 1024 * 1024) {
        return '';
    }
    if (function_exists('getimagesizefromstring') && @getimagesizefromstring($bin) === false) {
        return '';
    }
    $uploadDir = __DIR__ . '/../uploads/refunds';
    if (!is_dir($uploadDir)) {
        @mkdir($uploadDir, 0755, true);
    }
    $safeName = 'rfqr_' . date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
    if (@file_put_contents($uploadDir . '/' . $safeName, $bin) === false) {
        return '';
    }
    return '/uploads/refunds/' . $safeName;
}

/**
 * Lưu ảnh sân được tải lên (từ $_FILES hoặc chuỗi Base64 / URL) vào /uploads/courts/
 */
function save_court_images(array $files = [], $additionalImages = []): array
{
    $results = [];
    $uploadDir = __DIR__ . '/../uploads/courts';
    if (!is_dir($uploadDir)) {
        @mkdir($uploadDir, 0755, true);
    }

    // 1. Xử lý ảnh dạng file upload qua $_FILES
    if (!empty($files) && isset($files['name'])) {
        $names = is_array($files['name']) ? $files['name'] : [$files['name']];
        $tmpNames = is_array($files['tmp_name']) ? $files['tmp_name'] : [$files['tmp_name']];
        $errors = is_array($files['error']) ? $files['error'] : [$files['error']];
        $sizes = is_array($files['size']) ? $files['size'] : [$files['size']];

        $allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        for ($i = 0; $i < count($names); $i++) {
            if (($errors[$i] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) continue;
            $tmp = $tmpNames[$i] ?? '';
            if (!$tmp || !is_uploaded_file($tmp)) continue;
            if (($sizes[$i] ?? 0) > 8 * 1024 * 1024) continue; // Tối đa 8MB / ảnh

            $ext = strtolower(pathinfo($names[$i] ?? '', PATHINFO_EXTENSION));
            if (!in_array($ext, $allowedExts, true)) $ext = 'jpg';

            $safeName = 'court_' . date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
            $dest = $uploadDir . '/' . $safeName;
            if (move_uploaded_file($tmp, $dest)) {
                $results[] = '/uploads/courts/' . $safeName;
            }
        }
    }

    // 2. Xử lý ảnh bổ sung (chuỗi Base64 hoặc URL)
    $list = is_string($additionalImages) ? json_decode($additionalImages, true) : $additionalImages;
    if (is_array($list)) {
        foreach ($list as $item) {
            $item = trim((string) $item);
            if ($item === '') continue;
            if (preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,(.+)$#i', $item, $m)) {
                $ext = strtolower($m[1]) === 'jpeg' ? 'jpg' : strtolower($m[1]);
                $bin = base64_decode($m[2]);
                if ($bin && strlen($bin) <= 8 * 1024 * 1024) {
                    $safeName = 'court_b64_' . date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
                    if (file_put_contents($uploadDir . '/' . $safeName, $bin) !== false) {
                        $results[] = '/uploads/courts/' . $safeName;
                        continue;
                    }
                }
            }
            $base = function_exists('base_path') ? base_path() : '';
            if ($base && str_starts_with($item, $base . '/uploads/')) {
                $item = substr($item, strlen($base));
            }
            if (str_starts_with($item, 'http://') || str_starts_with($item, 'https://') || str_starts_with($item, '/uploads/')) {
                $results[] = $item;
            }
        }
    }

    return array_values(array_unique($results));
}

/** Kiểm tra dữ liệu và tạo yêu cầu (trạng thái chờ duyệt) */
function create_owner_request(array $user, array $d): array
{
    ensure_owner_requests_table();
    $business = trim((string) ($d['businessName'] ?? ''));
    $address = trim((string) ($d['address'] ?? ''));
    $sports = isset(OWNER_REQUEST_SPORTS[$d['sports'] ?? '']) ? $d['sports'] : 'football';
    $count = max(1, min(50, (int) ($d['courtCount'] ?? 1)));
    $phone = preg_replace('/[^\d+]/', '', (string) ($d['phone'] ?? $user['phone']));
    if (mb_strlen($business) < 3) fail('Vui lòng nhập tên sân hoặc cơ sở của bạn.');
    if (mb_strlen($address) < 8) fail('Vui lòng nhập địa chỉ sân đầy đủ (số nhà, đường, phường).');
    if (!preg_match('/^0\d{9,10}$/', $phone) && !preg_match('/^\+84\d{9,10}$/', $phone)) fail('Số điện thoại liên hệ chưa đúng (ví dụ 0912 345 678).');
    if (q_val("SELECT id FROM owner_requests WHERE user_id = ? AND status = 'pending'", [$user['id']])) fail('Bạn đã có một yêu cầu đang chờ duyệt. Vui lòng chờ quản trị viên phản hồi.');

    ensure_sitemap_schema();

    // Thu thập file ảnh từ $_FILES hoặc dữ liệu gửi lên
    $files = $_FILES['images'] ?? ($_FILES['court_images'] ?? []);
    $extraImgs = $d['images'] ?? ($d['court_images'] ?? []);
    $savedImages = save_court_images($files, $extraImgs);

    $id = uid('or-');
    q('INSERT INTO owner_requests (id, user_id, business_name, contact_name, phone, email, address, sports, court_count, note, images) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [
        $id, $user['id'], mb_substr($business, 0, 160), mb_substr(trim((string) ($d['contactName'] ?? $user['full_name'])) ?: $user['full_name'], 0, 120),
        $phone, $user['email'], mb_substr($address, 0, 255), $sports, $count, mb_substr(trim((string) ($d['note'] ?? '')), 0, 1000),
        !empty($savedImages) ? j($savedImages) : null,
    ]);
    if (function_exists('notify_admins')) {
        notify_admins(
            'Hồ sơ đăng ký chủ sân mới: ' . $business,
            ($d['contactName'] ?? $user['full_name'] ?: $user['email']) . " đăng ký cơ sở ({$count} sân) tại {$address}.",
            'system',
            '/quan-tri?tab=accounts&sub=owners',
            'adm_or:' . $id,
            ['kind' => 'owner_request', 'requestId' => $id],
            'accounts'
        );
    }
    $mappedReq = map_owner_request(q_one('SELECT * FROM owner_requests WHERE id = ?', [$id]));
    if ($mappedReq) {
        require_once __DIR__ . '/mailer.php';
        @send_owner_request_submitted_email($mappedReq);
        @send_owner_request_admin_email($mappedReq);
    }
    return $mappedReq;
}

// ======================= DỊCH VỤ & BIẾN THỂ (ĐA THUỘC TÍNH) =======================

/** Cấu hình hiển thị dịch vụ & đa thuộc tính riêng theo từng chủ sân. */
function owner_service_settings(int $ownerId): array
{
    ensure_sitemap_schema();
    if ($ownerId <= 0) {
        return ['showServicesOnBooking' => true, 'allowServiceVariants' => true, 'useSharedServices' => true, 'hiddenSharedServices' => []];
    }
    $row = q_one('SELECT show_services_on_booking, allow_service_variants, use_shared_services, hidden_shared_services FROM owner_settings WHERE owner_id = ?', [$ownerId]);
    return [
        'showServicesOnBooking' => !isset($row['show_services_on_booking']) || (bool) $row['show_services_on_booking'],
        'allowServiceVariants' => !isset($row['allow_service_variants']) || (bool) $row['allow_service_variants'],
        'useSharedServices' => !isset($row['use_shared_services']) || (bool) $row['use_shared_services'],
        'hiddenSharedServices' => array_values(array_filter(array_map('strval', jd($row['hidden_shared_services'] ?? '[]')))),
    ];
}

/** Bản đồ cấu hình dịch vụ của mọi chủ sân để nhúng xuống trang Đặt sân. */
function owner_service_settings_map(): array
{
    ensure_sitemap_schema();
    $rows = q_all('SELECT owner_id, show_services_on_booking, allow_service_variants, use_shared_services, hidden_shared_services FROM owner_settings');
    $map = [];
    foreach ($rows as $row) {
        $oid = (int) ($row['owner_id'] ?? 0);
        if ($oid <= 0) continue;
        $map[(string) $oid] = [
            'showServicesOnBooking' => !isset($row['show_services_on_booking']) || (bool) $row['show_services_on_booking'],
            'allowServiceVariants' => !isset($row['allow_service_variants']) || (bool) $row['allow_service_variants'],
            'useSharedServices' => !isset($row['use_shared_services']) || (bool) $row['use_shared_services'],
            'hiddenSharedServices' => array_values(array_filter(array_map('strval', jd($row['hidden_shared_services'] ?? '[]')))),
        ];
    }
    return $map;
}

/** Lấy danh sách dịch vụ kèm biến thể phục vụ đặt sân và quản lý (gồm dịch vụ chung Admin/Hệ thống + dịch vụ riêng của chủ sân) */
function services_with_variants(int $ownerId = 0, string $sport = '', string $courtId = '', bool $bookingOnly = false): array
{
    ensure_sitemap_schema();
    $cfg = $ownerId > 0 ? owner_service_settings($ownerId) : null;
    if ($bookingOnly && $cfg && !$cfg['showServicesOnBooking']) {
        return [];
    }

    $sql = 'SELECT * FROM owner_services WHERE active = 1';
    $params = [];
    if ($bookingOnly) {
        $sql .= ' AND show_on_booking = 1';
    }
    if ($ownerId > 0) {
        if ($cfg && !$cfg['useSharedServices']) {
            $sql .= ' AND owner_id = ?';
            $params[] = $ownerId;
        } else {
            $sql .= ' AND (owner_id = ? OR is_shared = 1)';
            $params[] = $ownerId;
        }
    }
    if ($sport !== '' && in_array($sport, ['football', 'badminton'], true)) {
        $sql .= " AND (sport = ? OR sport = 'all')";
        $params[] = $sport;
    }
    $sql .= ' ORDER BY is_shared ASC, sort_order, name';
    $services = q_all($sql, $params);
    if (!$services && $ownerId > 0 && !$bookingOnly) {
        $fbSql = 'SELECT * FROM owner_services WHERE active = 1';
        $fbParams = [];
        if ($sport !== '' && in_array($sport, ['football', 'badminton'], true)) {
            $fbSql .= " AND (sport = ? OR sport = 'all')";
            $fbParams[] = $sport;
        }
        $fbSql .= ' ORDER BY is_shared ASC, sort_order, name';
        $services = q_all($fbSql, $fbParams);
    }
    $hiddenSet = ($cfg && !empty($cfg['hiddenSharedServices'])) ? array_flip($cfg['hiddenSharedServices']) : [];
    if ($bookingOnly || $ownerId > 0) {
        $services = array_values(array_filter($services, function ($s) use ($ownerId, $courtId, $hiddenSet, $bookingOnly) {
            if ($hiddenSet && !empty($s['is_shared']) && isset($hiddenSet[(string) $s['id']])) {
                return false;
            }
            if ($bookingOnly && $courtId !== '') {
                $cids = array_values(array_filter(array_map('strval', jd($s['court_ids'] ?? '[]'))));
                if ($cids && !in_array($courtId, $cids, true)) {
                    return false;
                }
            }
            return true;
        }));
    }

    $sIds = array_column($services, 'id');
    $variantsMap = [];
    if ($sIds) {
        $vars = q_all('SELECT * FROM service_variants WHERE active = 1 AND service_id IN (' . in_list($sIds) . ') ORDER BY sort_order, id', $sIds);
        foreach ($vars as $v) {
            $variantsMap[$v['service_id']][] = [
                'id' => $v['id'],
                'serviceId' => $v['service_id'],
                'sku' => $v['sku'],
                'name' => $v['name'],
                'attributes' => jd($v['attributes'] ?? '{}'),
                'price' => (int) $v['price'],
                'stock' => (int) $v['stock'],
            ];
        }
    }
    return array_map(function ($s) use ($variantsMap) {
        return [
            'id' => $s['id'],
            'ownerId' => (int) $s['owner_id'],
            'isShared' => (bool) ($s['is_shared'] ?? 0),
            'name' => $s['name'],
            'category' => $s['category'],
            'sport' => $s['sport'] ?? 'all',
            'courtIds' => array_values(array_filter(array_map('strval', jd($s['court_ids'] ?? '[]')))),
            'unit' => $s['unit'],
            'price' => (int) $s['price'],
            'stock' => (int) $s['stock'],
            'hasVariants' => (bool) ($s['has_variants'] ?? 0),
            'showOnBooking' => !isset($s['show_on_booking']) || (bool) $s['show_on_booking'],
            'attributesSchema' => jd($s['attributes_schema'] ?? '[]'),
            'variants' => $variantsMap[$s['id']] ?? [],
        ];
    }, $services);
}
