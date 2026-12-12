<?php
/**
 * Trả về JSON snapshot lịch bận/khóa của 1 ngày dùng cho WebSocket Server (realtime/ws-server.mjs).
 * Chạy qua CLI: php realtime/snapshot.php 2026-12-12
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only');
}

require_once __DIR__ . '/../includes/bootstrap.php';

$date = trim((string) ($argv[1] ?? date('Y-m-d')));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}

$state = ws_build_slot_state($date);
echo json_encode($state, JSON_UNESCAPED_UNICODE);

