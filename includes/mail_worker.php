<?php
/**
 * Background worker gửi email bất đồng bộ qua SMTP để API đặt/hủy sân phản hồi tức thì.
 * Chỉ được kích hoạt từ PHP CLI với tên tệp batch hợp lệ trong uploads/emails/.queue/.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden');
}

@set_time_limit(120);
@ignore_user_abort(true);

$batchName = $argv[1] ?? '';
if (!preg_match('/^[a-zA-Z0-9._-]+\.json$/', $batchName)) {
    exit(0);
}

$queueDir = __DIR__ . '/../uploads/emails/.queue';
$batchPath = $queueDir . '/' . $batchName;
if (!is_file($batchPath)) {
    exit(0);
}

$raw = @file_get_contents($batchPath);
@unlink($batchPath);
if (!$raw) {
    exit(0);
}

$jobs = json_decode($raw, true);
if (!is_array($jobs) || empty($jobs)) {
    exit(0);
}

require_once __DIR__ . '/mailer.php';

foreach ($jobs as $job) {
    if (!is_array($job)) continue;
    $to = (string) ($job['toEmail'] ?? '');
    $subject = (string) ($job['rawSubject'] ?? '');
    $html = (string) ($job['html'] ?? '');
    $replyTo = (string) ($job['replyTo'] ?? '');
    $isAdminCopy = (bool) ($job['isAdminCopy'] ?? false);
    if ($to === '' || $html === '') continue;

    $err = null;
    send_app_mail($to, $subject, $html, '', $err, null, $replyTo, $isAdminCopy);
}

