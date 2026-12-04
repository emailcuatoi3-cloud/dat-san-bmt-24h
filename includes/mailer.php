<?php
/**
 * HỆ THỐNG GỬI EMAIL XÁC NHẬN VÉ ĐẶT SÂN & THÔNG BÁO TỰ ĐỘNG
 * - Tự động tạo thư HTML chuyên nghiệp kèm mã QR check-in
 * - Hỗ trợ SMTP Gmail và lưu bản sao xem trước tại /uploads/emails/ khi chạy localhost
 */
require_once __DIR__ . '/bootstrap.php';

function render_ticket_email_html(array $b): string
{
    $code = htmlspecialchars($b['code'] ?? '');
    $name = htmlspecialchars($b['customer_name'] ?? 'Quý khách');
    $court = htmlspecialchars($b['court_name'] ?? 'Sân thể thao');
    $date = date('d/m/Y', strtotime($b['booking_date'] ?? 'now'));
    $slots = is_array($b['slots']) ? $b['slots'] : (json_decode($b['slots'] ?? '[]', true) ?: [$b['start_slot'] ?? '18:00']);
    $start = $slots[0] ?? '18:00';
    $duration = (int) ($b['duration_minutes'] ?? 60);
    $timeRange = $start . ' (' . $duration . ' phút)';
    $total = number_format((int) ($b['total_price'] ?? 0), 0, ',', '.') . 'đ';
    $isPaidFull = ($b['payment_status'] ?? '') === 'paid' || ($b['payment_method'] ?? '') === 'vietqr-full';
    $paidAmount = number_format((int) ($isPaidFull ? ($b['total_price'] ?? 0) : ($b['deposit_amount'] ?? 0)), 0, ',', '.') . 'đ';
    $debt = (int) ($b['total_price'] ?? 0) - (int) ($isPaidFull ? ($b['total_price'] ?? 0) : ($b['deposit_amount'] ?? 0));
    $debtText = $debt > 0 ? number_format($debt, 0, ',', '.') . 'đ (thanh toán tại sân)' : 'Đã thanh toán đủ 100%';
    $qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=' . urlencode($code);

    return <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Vé đặt sân #{$code} - {$court}</title>
</head>
<body style="margin: 0; padding: 20px 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">ĐẶT SÂN BMT 24H</h1>
              <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Xác nhận đặt sân &amp; Vé điện tử check-in</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 28px 24px;">
              <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.5;">Xin chào <strong>{$name}</strong>,</p>
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
                Yêu cầu đặt sân của bạn đã được xác nhận tiền cọc thành công! Dưới đây là thông tin chi tiết và <strong>Vé QR Check-in</strong> để bạn xuất trình khi đến sân:
              </p>

              <!-- QR Ticket Box -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <span style="display: inline-block; background-color: #ecfdf5; color: #047857; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase;">Vé điện tử hợp lệ</span>
                    <h2 style="margin: 10px 0 4px; font-size: 20px; font-family: monospace; color: #047857; letter-spacing: 1px;">#{$code}</h2>
                    <p style="margin: 0 0 16px; font-size: 12px; color: #64748b;">Đưa mã QR này cho nhân viên sân đối chiếu</p>
                    <img src="{$qrUrl}" alt="Vé QR {$code}" width="160" height="160" style="display: block; margin: 0 auto; border-radius: 8px; border: 1px solid #e2e8f0; background: #ffffff; padding: 6px;">
                  </td>
                </tr>
              </table>

              <!-- Details Table -->
              <table role="presentation" width="100%" style="border-collapse: collapse; font-size: 13px; line-height: 1.6; margin-bottom: 24px;">
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b; width: 140px;">Sân thể thao:</td>
                  <td style="padding: 10px 0; font-weight: 700; color: #0f172a;">{$court}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b;">Ngày chơi:</td>
                  <td style="padding: 10px 0; font-weight: 600; color: #0f172a;">{$date}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b;">Khung giờ:</td>
                  <td style="padding: 10px 0; font-weight: 600; color: #0f172a;">{$timeRange}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b;">Tổng tiền sân:</td>
                  <td style="padding: 10px 0; font-weight: 700; color: #0f172a;">{$total}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b;">Đã thanh toán/cọc:</td>
                  <td style="padding: 10px 0; font-weight: 700; color: #059669;">{$paidAmount} (Xác nhận thành công)</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #64748b;">Còn lại tại sân:</td>
                  <td style="padding: 10px 0; font-weight: 600; color: #b45309;">{$debtText}</td>
                </tr>
              </table>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 14px; border-radius: 4px; font-size: 12px; color: #92400e; line-height: 1.5;">
                <strong>Lưu ý:</strong> Vui lòng có mặt trước giờ chơi 10 phút. Nếu có việc bận cần hủy, bạn có thể tự hủy trên web trước giờ chơi ít nhất 4 tiếng để được hoàn lại 100% tiền cọc.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; line-height: 1.6;">
              <p style="margin: 0;">Cần hỗ trợ gấp? Gọi hotline: <strong style="color: #059669;">0262 399 8888</strong></p>
              <p style="margin: 4px 0 0;">Website Đặt Sân Bóng Đá &amp; Cầu Lông Buôn Ma Thuột 24H</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}

/**
 * Gửi email xác nhận đặt sân & vé QR
 */
function send_booking_ticket_email(array $booking): bool
{
    $toEmail = trim($booking['customer_email'] ?? '');
    if (!$toEmail && !empty($booking['customer_id'])) {
        $toEmail = q_val('SELECT email FROM users WHERE id = ?', [$booking['customer_id']]);
    }

    $html = render_ticket_email_html($booking);

    // Luôn lưu bản sao thư tại uploads/emails/ để xem trước trên trình duyệt
    $dir = __DIR__ . '/../uploads/emails';
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
    @file_put_contents($dir . '/' . ($booking['code'] ?? 'ticket') . '.html', $html);

    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $subject = '=?UTF-8?B?' . base64_encode('Vé đặt sân #' . $booking['code'] . ' - ' . ($booking['court_name'] ?? 'Đặt Sân BMT 24H')) . '?=';

    // Nếu có cấu hình tài khoản SMTP -> Gửi qua SMTP Socket trực tiếp
    if (SMTP_USER && SMTP_PASS) {
        return send_smtp_mail($toEmail, $subject, $html);
    }

    // Nếu chạy trên máy chủ có sendmail -> gọi mail()
    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: ' . SMTP_FROM_NAME . ' <' . (SMTP_USER ?: 'no-reply@datsanbmt24h.vn') . '>',
        'X-Mailer: PHP/' . phpversion(),
    ];
    return @mail($toEmail, $subject, $html, implode("\r\n", $headers));
}

/**
 * Gửi email xác nhận ngay khi khách hàng gửi yêu cầu đặt sân (Bước 2 -> Bước 3)
 */
function send_booking_request_email(array $booking): bool
{
    $toEmail = trim((string) ($booking['customerEmail'] ?? $booking['customer_email'] ?? ''));
    if (!$toEmail && !empty($booking['customerId'])) {
        $toEmail = (string) q_val('SELECT email FROM users WHERE id = ?', [$booking['customerId']]);
    }
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $code = htmlspecialchars((string) ($booking['code'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $name = htmlspecialchars((string) ($booking['customerName'] ?? $booking['customer_name'] ?? 'Quý khách'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $court = htmlspecialchars((string) ($booking['courtName'] ?? $booking['court_name'] ?? 'Sân thể thao'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $rawDate = (string) ($booking['date'] ?? $booking['booking_date'] ?? 'now');
    $date = date('d/m/Y', strtotime($rawDate));
    $slots = $booking['slots'] ?? [];
    if (is_string($slots)) {
        $slots = json_decode($slots, true) ?: [];
    }
    $start = (string) ($booking['startSlot'] ?? $booking['start_slot'] ?? ($slots[0] ?? '18:00'));
    $duration = (int) ($booking['durationMinutes'] ?? $booking['duration_minutes'] ?? 60);
    $totalPrice = (int) ($booking['totalPrice'] ?? $booking['total_price'] ?? 0);
    $depositAmt = (int) ($booking['depositAmount'] ?? $booking['deposit_amount'] ?? 0);
    $totalFmt = number_format($totalPrice, 0, ',', '.') . 'đ';
    $depositFmt = number_format($depositAmt, 0, ',', '.') . 'đ';
    $holdMins = max(1, (int) (function_exists('system_setting') ? system_setting('hold_minutes', (string) (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)) : (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)));

    $html = <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><title>Tiếp nhận yêu cầu đặt sân #{$code}</title></head>
<body style="margin:0;padding:20px 0;background-color:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:24px;text-align:center;color:#ffffff;">
            <h1 style="margin:0;font-size:20px;font-weight:800;">ĐẶT SÂN BMT 24H</h1>
            <p style="margin:6px 0 0;font-size:13px;opacity:.9;">Xác nhận tiếp nhận yêu cầu đặt sân #{$code}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
              Hệ thống đã tiếp nhận yêu cầu đặt sân của bạn và gửi đến chủ sân duyệt. Sau khi chủ sân duyệt, bạn có {$holdMins} phút để chuyển cọc giữ chỗ.
            </p>
            <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;">
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày chơi:</td><td style="padding:8px 0;font-weight:600;">{$date}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khung giờ:</td><td style="padding:8px 0;font-weight:600;">{$start} ({$duration} phút)</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tổng tiền đơn:</td><td style="padding:8px 0;font-weight:700;">{$totalFmt}</td></tr>
              <tr><td style="padding:8px 0;color:#64748b;">Tiền cọc dự kiến:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">{$depositFmt}</td></tr>
            </table>
            <p style="margin:0;font-size:12px;color:#64748b;">Hotline hỗ trợ: <strong style="color:#059669;">0262 399 8888</strong></p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    $dir = __DIR__ . '/../uploads/emails';
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
    @file_put_contents($dir . '/' . ($booking['code'] ?? 'request') . '_request.html', $html);

    $subject = '=?UTF-8?B?' . base64_encode('Xác nhận yêu cầu đặt sân #' . ($booking['code'] ?? '') . ' - ' . SITE_NAME) . '?=';
    if (SMTP_USER && SMTP_PASS) {
        return send_smtp_mail($toEmail, $subject, $html);
    }

    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: ' . SMTP_FROM_NAME . ' <' . (SMTP_USER ?: 'no-reply@datsanbmt24h.vn') . '>',
        'X-Mailer: PHP/' . phpversion(),
    ];
    return @mail($toEmail, $subject, $html, implode("\r\n", $headers));
}

/**
 * Gửi email thông báo khi đơn được chủ sân / nhân viên duyệt hoặc bị hủy/từ chối
 */
function send_booking_status_email(array $booking, string $status, string $reason = '', string $actor = 'owner', string $actorDisplay = ''): bool
{
    $toEmail = trim((string) ($booking['customerEmail'] ?? $booking['customer_email'] ?? ''));
    if (!$toEmail && !empty($booking['customerId'])) {
        $toEmail = (string) q_val('SELECT email FROM users WHERE id = ?', [$booking['customerId']]);
    }
    if (!$toEmail && !empty($booking['customer_id'])) {
        $toEmail = (string) q_val('SELECT email FROM users WHERE id = ?', [$booking['customer_id']]);
    }
    if (!$toEmail) {
        $phone = trim((string) ($booking['customerPhone'] ?? $booking['customer_phone'] ?? ''));
        if ($phone !== '') {
            $toEmail = (string) q_val('SELECT email FROM users WHERE phone = ? LIMIT 1', [$phone]);
        }
    }
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $code = htmlspecialchars((string) ($booking['code'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $rawCode = (string) ($booking['code'] ?? '');
    $name = htmlspecialchars((string) ($booking['customerName'] ?? $booking['customer_name'] ?? 'Quý khách'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $court = htmlspecialchars((string) ($booking['courtName'] ?? $booking['court_name'] ?? 'Sân thể thao'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $rawDate = (string) ($booking['date'] ?? $booking['booking_date'] ?? 'now');
    $date = date('d/m/Y', strtotime($rawDate));
    $slots = $booking['slots'] ?? [];
    if (is_string($slots)) $slots = json_decode($slots, true) ?: [];
    $start = (string) ($booking['startSlot'] ?? $booking['start_slot'] ?? ($slots[0] ?? '18:00'));
    $duration = (int) ($booking['durationMinutes'] ?? $booking['duration_minutes'] ?? 60);
    $totalFmt = number_format((int) ($booking['totalPrice'] ?? $booking['total_price'] ?? 0), 0, ',', '.') . 'đ';
    $depositAmt = (int) ($booking['depositAmount'] ?? $booking['deposit_amount'] ?? 0);
    $depositFmt = number_format($depositAmt, 0, ',', '.') . 'đ';
    $paymentStatus = (string) ($booking['paymentStatus'] ?? $booking['payment_status'] ?? 'unpaid');
    $safeReason = htmlspecialchars($reason ?: 'Theo yêu cầu xử lý đơn', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeActorDisplay = htmlspecialchars(trim($actorDisplay), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    $isConfirmed = ($status === 'confirmed');
    if ($actor === 'customer') {
        $actorLabel = 'Khách hàng tự hủy';
        $actorShort = 'Khách hàng';
    } elseif ($actor === 'system') {
        $actorLabel = 'Hệ thống tự động hủy (quá hạn giữ chỗ)';
        $actorShort = 'Hệ thống';
    } elseif ($actor === 'staff') {
        $actorShort = $safeActorDisplay !== '' ? $safeActorDisplay : 'Nhân viên sân';
        $actorLabel = $isConfirmed ? "{$actorShort} xác nhận đơn" : "{$actorShort} từ chối / hủy đơn";
    } else {
        $actorShort = $safeActorDisplay !== '' ? $safeActorDisplay : 'Chủ sân';
        $actorLabel = $isConfirmed ? "{$actorShort} xác nhận đơn" : "{$actorShort} từ chối / hủy đơn";
    }

    $headerBg = $isConfirmed ? 'linear-gradient(135deg,#059669 0%,#10b981 100%)' : 'linear-gradient(135deg,#e11d48 0%,#f43f5e 100%)';
    $titleText = $isConfirmed
        ? "Đơn #{$code} đã được xác nhận"
        : ($actor === 'staff' || $actor === 'owner' ? "Đơn #{$code} đã bị từ chối / hủy" : "Thông báo hủy đơn đặt sân #{$code}");
    $holdMins = max(1, (int) (function_exists('system_setting') ? system_setting('hold_minutes', (string) (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)) : (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)));
    $holdExpiresRaw = (string) ($booking['holdExpiresAt'] ?? $booking['hold_expires_at'] ?? '');
    $holdDeadline = $holdExpiresRaw ? date('H:i d/m/Y', strtotime($holdExpiresRaw)) : '';

    $appBase = defined('APP_URL') && APP_URL !== '' ? rtrim(APP_URL, '/') : 'http://localhost/dat-san-bmt-24h-main';
    $ctaUrl = $isConfirmed
        ? ($paymentStatus === 'unpaid' && $depositAmt > 0
            ? $appBase . '/don-dat-san/' . rawurlencode($rawCode)
            : $appBase . '/don-dat-san/' . rawurlencode($rawCode) . '?ve=1')
        : $appBase . '/tim-san';
    $ctaText = $isConfirmed
        ? ($paymentStatus === 'unpaid' && $depositAmt > 0 ? 'Chuyển cọc ngay để giữ sân' : 'Xem vé QR check-in')
        : 'Chọn khung giờ / sân khác';
    $ctaBg = $isConfirmed ? '#059669' : '#e11d48';

    $leadText = $isConfirmed
        ? ($paymentStatus === 'unpaid' && $depositAmt > 0
            ? "<strong>{$actorShort}</strong> đã xác nhận lịch chơi của bạn. Vui lòng chuyển khoản tiền cọc <strong>{$depositFmt}</strong> trong vòng <strong>{$holdMins} phút</strong>" . ($holdDeadline ? " (trước <strong>{$holdDeadline}</strong>)" : '') . ' để hoàn tất giữ sân và nhận mã QR.'
            : "<strong>{$actorShort}</strong> đã xác nhận đơn đặt sân của bạn thành công. Vui lòng có mặt đúng giờ tại sân.")
        : "Đơn đặt sân của bạn đã chuyển sang trạng thái <strong>Đã hủy / Từ chối</strong>.<br><strong>Người xử lý:</strong> {$actorLabel}<br><strong>Lý do:</strong> {$safeReason}";

    $actorRow = "<tr style=\"border-bottom:1px solid #f1f5f9;\"><td style=\"padding:8px 0;color:#64748b;\">Người xử lý:</td><td style=\"padding:8px 0;font-weight:600;color:#0f172a;\">{$actorShort}</td></tr>";
    $reasonRow = !$isConfirmed
        ? "<tr><td style=\"padding:8px 0;color:#64748b;\">Lý do từ chối / hủy:</td><td style=\"padding:8px 0;font-weight:700;color:#be123c;\">{$safeReason}</td></tr>"
        : "<tr><td style=\"padding:8px 0;color:#64748b;\">Tiền cọc / Thanh toán:</td><td style=\"padding:8px 0;font-weight:700;color:#059669;\">{$depositFmt}" . ($holdDeadline && $paymentStatus === 'unpaid' ? " (hạn {$holdDeadline})" : '') . '</td></tr>';

    $html = <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><title>{$titleText}</title></head>
<body style="margin:0;padding:20px 0;background-color:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:{$headerBg};padding:24px;text-align:center;color:#ffffff;">
            <h1 style="margin:0;font-size:20px;font-weight:800;">ĐẶT SÂN BMT 24H</h1>
            <p style="margin:6px 0 0;font-size:13px;opacity:.92;">{$titleText}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">{$leadText}</p>
            <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;">
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:155px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày chơi:</td><td style="padding:8px 0;font-weight:600;">{$date}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khung giờ:</td><td style="padding:8px 0;font-weight:600;">{$start} ({$duration} phút)</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tổng tiền đơn:</td><td style="padding:8px 0;font-weight:700;">{$totalFmt}</td></tr>
              {$actorRow}
              {$reasonRow}
            </table>
            <div style="text-align:center;margin:22px 0;">
              <a href="{$ctaUrl}" style="display:inline-block;background-color:{$ctaBg};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">{$ctaText}</a>
            </div>
            <p style="margin:0;font-size:12px;color:#64748b;">Cần hỗ trợ? Hotline: <strong style="color:#059669;">0262 399 8888</strong></p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    $dir = __DIR__ . '/../uploads/emails';
    if (!is_dir($dir)) @mkdir($dir, 0777, true);
    $suffix = $isConfirmed ? 'approved' : 'cancelled';
    @file_put_contents($dir . '/' . ($booking['code'] ?? 'booking') . "_{$suffix}.html", $html);

    $subject = '=?UTF-8?B?' . base64_encode($titleText . ' - ' . SITE_NAME) . '?=';
    if (SMTP_USER && SMTP_PASS) {
        $smtpErr = null;
        $ok = send_smtp_mail($toEmail, $subject, $html, $smtpErr);
        if (!$ok && $smtpErr) {
            error_log('[Mailer] send_booking_status_email failed for #' . $rawCode . ': ' . $smtpErr);
        }
        return $ok;
    }

    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: ' . SMTP_FROM_NAME . ' <' . (SMTP_USER ?: 'no-reply@datsanbmt24h.vn') . '>',
        'X-Mailer: PHP/' . phpversion(),
    ];
    return @mail($toEmail, $subject, $html, implode("\r\n", $headers));
}

/**
 * Tạo nội dung Email HTML chứa mã OTP đặt lại mật khẩu
 */
function render_otp_email_html(array $user, string $otp, int $expiresMinutes = 10): string
{
    $name = htmlspecialchars((string) ($user['full_name'] ?: $user['email'] ?: 'Quý khách'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $email = htmlspecialchars((string) ($user['email'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeOtp = htmlspecialchars($otp, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $siteName = htmlspecialchars(SITE_NAME, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $hotline = htmlspecialchars(HOTLINE, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    return <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Mã OTP đặt lại mật khẩu - {$siteName}</title>
</head>
<body style="margin: 0; padding: 20px 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          <tr>
            <td style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">ĐẶT SÂN BMT 24H</h1>
              <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.92;">Mã xác thực OTP khôi phục mật khẩu</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px;">
              <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.5;">Xin chào <strong>{$name}</strong>,</p>
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
                Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>{$email}</strong>. Vui lòng nhập mã xác thực OTP gồm 6 chữ số bên dưới vào trang khôi phục mật khẩu:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 22px 0;">
                <tr>
                  <td align="center">
                    <div style="display: inline-block; background-color: #ecfdf5; border: 2px dashed #10b981; border-radius: 10px; padding: 16px 32px;">
                      <span style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #047857; margin-bottom: 6px;">Mã OTP của bạn</span>
                      <span style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #065f46;">{$safeOtp}</span>
                    </div>
                  </td>
                </tr>
              </table>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 14px; border-radius: 4px; font-size: 12px; color: #92400e; line-height: 1.55;">
                <strong>Lưu ý bảo mật:</strong> Mã OTP có hiệu lực trong vòng <strong>{$expiresMinutes} phút</strong> và tuyệt đối không chia sẻ mã này cho bất kỳ ai. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 18px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; line-height: 1.6;">
              <p style="margin: 0;">Cần hỗ trợ? Gọi hotline: <strong style="color: #059669;">{$hotline}</strong></p>
              <p style="margin: 4px 0 0;">{$siteName} • TP. Buôn Ma Thuột, Đắk Lắk</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}

/**
 * Gửi email mã OTP đặt lại mật khẩu tới người dùng
 */
function send_password_reset_otp_email(array $user, string $otp, ?string &$errorOut = null): bool
{
    $toEmail = trim((string) ($user['email'] ?? ''));
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        $errorOut = 'Email người nhận không hợp lệ.';
        return false;
    }

    $html = render_otp_email_html($user, $otp, 10);
    $subject = '=?UTF-8?B?' . base64_encode("Mã OTP đặt lại mật khẩu: {$otp} - " . SITE_NAME) . '?=';

    if (SMTP_USER && SMTP_PASS) {
        return send_smtp_mail($toEmail, $subject, $html, $errorOut);
    }

    $fromName = '=?UTF-8?B?' . base64_encode(SMTP_FROM_NAME) . '?=';
    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: ' . $fromName . ' <no-reply@datsanbmt24h.vn>',
        'X-Mailer: PHP/' . phpversion(),
    ];
    return @mail($toEmail, $subject, $html, implode("\r\n", $headers));
}

/**
 * Tạo nội dung Email HTML đặt lại mật khẩu
 */
function render_reset_password_email_html(array $user, string $resetUrl, int $expiresMinutes = 60): string
{
    $name = htmlspecialchars((string) ($user['full_name'] ?: $user['email'] ?: 'Quý khách'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $email = htmlspecialchars((string) ($user['email'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeUrl = htmlspecialchars($resetUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $siteName = htmlspecialchars(SITE_NAME, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $hotline = htmlspecialchars(HOTLINE, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    return <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Đặt lại mật khẩu - {$siteName}</title>
</head>
<body style="margin: 0; padding: 20px 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          <tr>
            <td style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">ĐẶT SÂN BMT 24H</h1>
              <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.92;">Yêu cầu đặt lại mật khẩu tài khoản</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px;">
              <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.5;">Xin chào <strong>{$name}</strong>,</p>
              <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #475569;">
                Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>{$email}</strong> tại <strong>{$siteName}</strong>. Nhấn vào nút bên dưới để tạo mật khẩu mới:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
                <tr>
                  <td align="center">
                    <a href="{$safeUrl}" target="_blank" style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 13px 28px; border-radius: 8px; box-shadow: 0 2px 6px rgba(5,150,105,0.3);">
                      Đặt lại mật khẩu ngay
                    </a>
                  </td>
                </tr>
              </table>

              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px;">
                <p style="margin: 0 0 6px; font-size: 12px; color: #64748b;">Nếu nút bấm không hoạt động, bạn hãy sao chép và dán đường dẫn sau vào trình duyệt:</p>
                <p style="margin: 0; font-size: 12px; word-break: break-all;"><a href="{$safeUrl}" style="color: #059669; text-decoration: underline;">{$safeUrl}</a></p>
              </div>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 14px; border-radius: 4px; font-size: 12px; color: #92400e; line-height: 1.55;">
                <strong>Lưu ý bảo mật:</strong> Liên kết này chỉ có hiệu lực trong vòng <strong>{$expiresMinutes} phút</strong>. Nếu bạn không yêu cầu đổi mật khẩu, hãy bỏ qua email này — mật khẩu hiện tại của bạn vẫn được giữ nguyên an toàn.
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 18px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; line-height: 1.6;">
              <p style="margin: 0;">Cần hỗ trợ? Gọi hotline: <strong style="color: #059669;">{$hotline}</strong></p>
              <p style="margin: 4px 0 0;">{$siteName} • TP. Buôn Ma Thuột, Đắk Lắk</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}

/**
 * Gửi email đặt lại mật khẩu tới người dùng
 */
function send_password_reset_email(array $user, string $resetUrl, ?string &$errorOut = null): bool
{
    $toEmail = trim((string) ($user['email'] ?? ''));
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        $errorOut = 'Email người nhận không hợp lệ.';
        return false;
    }

    $html = render_reset_password_email_html($user, $resetUrl, 60);
    $subject = '=?UTF-8?B?' . base64_encode('Đặt lại mật khẩu tài khoản - ' . SITE_NAME) . '?=';

    if (SMTP_USER && SMTP_PASS) {
        return send_smtp_mail($toEmail, $subject, $html, $errorOut);
    }

    $fromName = '=?UTF-8?B?' . base64_encode(SMTP_FROM_NAME) . '?=';
    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: ' . $fromName . ' <no-reply@datsanbmt24h.vn>',
        'X-Mailer: PHP/' . phpversion(),
    ];
    return @mail($toEmail, $subject, $html, implode("\r\n", $headers));
}

/**
 * Gửi thư qua kết nối SMTP Socket bảo mật (TLS/SSL)
 */
function send_smtp_mail(string $to, string $subject, string $html, ?string &$errorOut = null): bool
{
    $host = SMTP_HOST;
    $port = (int) SMTP_PORT;
    $user = SMTP_USER;
    $pass = SMTP_PASS;
    $from = $user;

    if (!$host || !$user || !$pass) {
        $errorOut = 'Chưa cấu hình đầy đủ tài khoản SMTP.';
        return false;
    }

    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'allow_self_signed' => false,
        ],
    ]);

    $target = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $socket = @stream_socket_client($target, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        $errorOut = "Không kết nối được SMTP ($errno): $errstr";
        error_log('[SMTP] ' . $errorOut);
        return false;
    }

    stream_set_timeout($socket, 15);

    $readResponse = function () use ($socket): array {
        $full = '';
        $code = 0;
        while (($line = fgets($socket, 1024)) !== false) {
            $full .= $line;
            if (strlen($line) >= 4 && ($line[3] === ' ' || $line[3] === "\r" || $line[3] === "\n")) {
                $code = (int) substr($line, 0, 3);
                break;
            }
        }
        return [$code, trim($full)];
    };

    $sendCmd = function (string $cmd, array $expectedCodes) use ($socket, $readResponse, &$errorOut): bool {
        if ($cmd !== '') {
            fputs($socket, $cmd . "\r\n");
        }
        [$code, $resp] = $readResponse();
        if (!in_array($code, $expectedCodes, true)) {
            $errorOut = "SMTP lỗi [$code]: $resp";
            error_log('[SMTP] ' . $errorOut);
            return false;
        }
        return true;
    };

    $ehloHost = gethostname() ?: 'localhost';

    if (!$sendCmd('', [220])) { fclose($socket); return false; }
    if (!$sendCmd("EHLO {$ehloHost}", [250])) { fclose($socket); return false; }

    if ($port === 587) {
        if (!$sendCmd('STARTTLS', [220])) { fclose($socket); return false; }
        $cryptoMethod = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) {
            $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
        }
        if (!@stream_socket_enable_crypto($socket, true, $cryptoMethod)) {
            $errorOut = 'Không thể bật mã hóa STARTTLS.';
            error_log('[SMTP] ' . $errorOut);
            fclose($socket);
            return false;
        }
        if (!$sendCmd("EHLO {$ehloHost}", [250])) { fclose($socket); return false; }
    }

    if (!$sendCmd('AUTH LOGIN', [334])) { fclose($socket); return false; }
    if (!$sendCmd(base64_encode($user), [334])) { fclose($socket); return false; }
    if (!$sendCmd(base64_encode($pass), [235])) { fclose($socket); return false; }

    if (!$sendCmd("MAIL FROM:<{$from}>", [250])) { fclose($socket); return false; }
    if (!$sendCmd("RCPT TO:<{$to}>", [250, 251])) { fclose($socket); return false; }
    if (!$sendCmd('DATA', [354])) { fclose($socket); return false; }

    $encodedFromName = '=?UTF-8?B?' . base64_encode(SMTP_FROM_NAME) . '?=';
    $msgId = '<' . bin2hex(random_bytes(12)) . '@' . $ehloHost . '>';

    $headers = "Date: " . date('r') . "\r\n";
    $headers .= "Message-ID: {$msgId}\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
    $headers .= "Content-Transfer-Encoding: base64\r\n";
    $headers .= "From: {$encodedFromName} <{$from}>\r\n";
    $headers .= "Reply-To: {$from}\r\n";
    $headers .= "To: <{$to}>\r\n";
    $headers .= "Subject: {$subject}\r\n";

    // Dot-stuffing + base64 body để đảm bảo không lỗi dòng dài hoặc ký tự tiếng Việt qua SMTP
    $body = chunk_split(base64_encode($html));
    $message = $headers . "\r\n" . $body . "\r\n.";

    if (!$sendCmd($message, [250])) { fclose($socket); return false; }

    @fputs($socket, "QUIT\r\n");
    @fclose($socket);
    return true;
}
