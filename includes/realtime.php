<?php
/**
 * Cầu nối đẩy sự kiện tức thì từ PHP sang WebSocket Server (realtime/ws-server.mjs).
 * Khi không bật WebSocket server, kết nối loopback từ chối ngay (< 2ms) và không gây lỗi API.
 */

function ws_build_slot_state(string $date, bool $cleanupExpired = true): array
{
    if ($cleanupExpired && function_exists('auto_cancel_expired_holds')) {
        auto_cancel_expired_holds();
    }
    $occ = occupied_slots($date);
    $occDetails = occupied_slots_details($date);
    $blk = blocked_slots_map($date);
    $hash = md5(json_encode([$occ, $occDetails, $blk]));

    return [
        'date' => $date,
        'hash' => $hash,
        'occupied' => (object) $occ,
        'occupiedDetails' => (object) $occDetails,
        'blocked' => (object) $blk,
        'timestamp' => time(),
    ];
}

function ws_state_down(?bool $set = null): bool
{
    static $wsDown = false;
    if ($set !== null) {
        $wsDown = $set;
    }
    return $wsDown;
}

function ws_push_emit(array $payload): void
{
    if (ws_state_down()) return;

    $port = defined('WS_PORT') ? (int) WS_PORT : 8089;
    if ($port <= 0) {
        ws_state_down(true);
        return;
    }

    $json = json_encode($payload, JSON_UNESCAPED_UNICODE);
    if ($json === false) return;

    $fp = @stream_socket_client("tcp://127.0.0.1:{$port}", $errno, $errstr, 0.06);
    if (!$fp) {
        ws_state_down(true);
        return;
    }

    stream_set_timeout($fp, 0, 80000);
    $req = "POST /emit HTTP/1.1\r\n"
        . "Host: 127.0.0.1:{$port}\r\n"
        . "Content-Type: application/json; charset=utf-8\r\n"
        . "Content-Length: " . strlen($json) . "\r\n"
        . "Connection: Close\r\n\r\n"
        . $json;
    @fwrite($fp, $req);
    @fflush($fp);
    @fread($fp, 128);
    @fclose($fp);
}

function ws_court_owner_id(string $courtId): int
{
    if ($courtId === '' || !function_exists('q_val')) return 0;
    try {
        return (int) q_val('SELECT owner_id FROM courts WHERE id = ?', [$courtId]);
    } catch (Throwable $e) {
        return 0;
    }
}

function ws_emit_slots(string $date, string $courtId = '', string $event = 'slots_update', array $extra = []): void
{
    if (ws_state_down()) return;
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) return;
    static $depth = 0;
    if ($depth > 0) return;
    $depth++;
    try {
        $state = ws_build_slot_state($date, false);
        $ownerId = isset($extra['ownerId']) ? (int) $extra['ownerId'] : ws_court_owner_id($courtId);
        ws_push_emit(array_merge([
            'event' => $event,
            'date' => $date,
            'courtId' => $courtId,
            'ownerId' => $ownerId,
            'state' => $state,
            'timestamp' => $state['timestamp'],
        ], $extra));
    } catch (Throwable $e) {
        // Không làm gián đoạn API nếu DB hoặc WS gặp sự cố ngoài ý muốn
    } finally {
        $depth--;
    }
}

function ws_emit_booking(string $courtId, string $date, string $bookingCode, string $bookingStatus = '', string $paymentStatus = '', string $event = 'booking_update'): void
{
    if (ws_state_down()) return;
    $ownerId = ws_court_owner_id($courtId);
    if ($date !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        ws_emit_slots($date, $courtId, $event, [
            'ownerId' => $ownerId,
            'bookingCode' => strtoupper(trim($bookingCode)),
            'bookingStatus' => $bookingStatus,
            'paymentStatus' => $paymentStatus,
        ]);
        return;
    }

    ws_push_emit([
        'event' => $event,
        'date' => $date,
        'courtId' => $courtId,
        'ownerId' => $ownerId,
        'bookingCode' => strtoupper(trim($bookingCode)),
        'bookingStatus' => $bookingStatus,
        'paymentStatus' => $paymentStatus,
        'timestamp' => time(),
    ]);
}
