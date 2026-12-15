<?php
/**
 * HỆ THỐNG GỬI EMAIL XÁC NHẬN VÉ ĐẶT SÂN & THÔNG BÁO TỰ ĐỘNG
 * - Tự động tạo thư HTML chuyên nghiệp kèm mã QR check-in
 * - Hỗ trợ SMTP Gmail và lưu bản sao xem trước tại /uploads/emails/ khi chạy localhost
 */
require_once __DIR__ . '/bootstrap.php';

function mail_bank_config(): array
{
    $cfg = function_exists('system_settings_all') ? system_settings_all() : [];
    return [
        'bin' => trim((string) (($cfg['bank_id'] ?? '') ?: (defined('BANK_BIN') ? BANK_BIN : '970422'))),
        'name' => trim((string) (($cfg['bank_name'] ?? '') ?: (defined('BANK_NAME') ? BANK_NAME : 'MB Bank'))),
        'account' => trim((string) (($cfg['bank_account'] ?? '') ?: (defined('BANK_ACCOUNT') ? BANK_ACCOUNT : ''))),
        'accountName' => trim((string) (($cfg['bank_holder'] ?? '') ?: (defined('BANK_ACCOUNT_NAME') ? BANK_ACCOUNT_NAME : ''))),
    ];
}

/**
 * Chuỗi payload QR check-in khớp 100% với assets/js/core/ticket.js (ticketPayload):
 * code|courtName|YYYY-MM-DD|startSlot|durationMinutes
 */
function mail_ticket_qr_payload(array $b): string
{
    $info = mail_booking_extract($b);
    return $info['code'] . '|' . $info['courtName'] . '|' . $info['rawDate'] . '|' . $info['startSlot'] . '|' . $info['duration'];
}

/** URL ảnh QR check-in chuẩn (khớp 100% với ticketQrUrl ở frontend) */
function mail_ticket_qr_url(array $b): string
{
    return 'https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=' . rawurlencode(mail_ticket_qr_payload($b));
}

/** URL ảnh QR thanh toán VietQR chuẩn dạng PNG (tương thích 100% với Gmail & app ngân hàng) */
function mail_vietqr_url(int $amount, string $transferContent, ?array $bank = null): string
{
    $bk = $bank ?: mail_bank_config();
    if ($bk['bin'] === '' || $bk['account'] === '') return '';
    // qr.sepay.vn trả ảnh PNG chuẩn VietQR (img.vietqr.io redirect sang SVG nên Gmail chặn không hiển thị)
    return 'https://qr.sepay.vn/img?acc=' . rawurlencode($bk['account'])
        . '&bank=' . rawurlencode($bk['bin'])
        . '&amount=' . max(0, $amount)
        . '&des=' . rawurlencode($transferContent)
        . '&template=compact';
}

/**
 * Tải ảnh QR PNG từ qr.sepay.vn / api.qrserver.com và nhúng trực tiếp dạng CID inline
 * để Gmail/Outlook hiển thị 100% ổn định, không bị proxy ảnh chặn.
 */
function mail_inline_qr_images(string $html): array
{
    static $cache = [];
    $inlineParts = [];
    $caFile = mail_detect_cafile();
    $idx = 0;

    $updatedHtml = preg_replace_callback(
        '#(<img\b[^>]*\bsrc=")((?:https://(?:qr\.sepay\.vn|api\.qrserver\.com)/[^"]+))(")#i',
        function (array $m) use (&$inlineParts, &$idx, &$cache, $caFile): string {
            $rawUrl = html_entity_decode($m[2], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            if (!array_key_exists($rawUrl, $cache)) {
                $sslOpts = ['verify_peer' => true, 'verify_peer_name' => true];
                if ($caFile !== '') $sslOpts['cafile'] = $caFile;
                $ctx = stream_context_create([
                    'http' => ['timeout' => 4, 'header' => "User-Agent: Mozilla/5.0\r\n"],
                    'ssl' => $sslOpts,
                ]);
                $bin = @file_get_contents($rawUrl, false, $ctx);
                if (is_string($bin) && strlen($bin) > 64) {
                    if (strncmp($bin, "\x89PNG", 4) === 0) {
                        $cache[$rawUrl] = ['mime' => 'image/png', 'ext' => 'png', 'data' => $bin];
                    } elseif (strncmp($bin, "\xFF\xD8\xFF", 3) === 0) {
                        $cache[$rawUrl] = ['mime' => 'image/jpeg', 'ext' => 'jpg', 'data' => $bin];
                    } else {
                        $cache[$rawUrl] = null;
                    }
                } else {
                    $cache[$rawUrl] = null;
                }
            }
            $asset = $cache[$rawUrl];
            if (!$asset) {
                return $m[0];
            }
            $idx++;
            $cid = 'qr_' . $idx . '_' . substr(md5($rawUrl), 0, 8) . '@bmt24h';
            $inlineParts[] = [
                'cid' => $cid,
                'mime' => $asset['mime'],
                'name' => "qr_{$idx}.{$asset['ext']}",
                'data' => $asset['data'],
            ];
            return $m[1] . 'cid:' . $cid . $m[3];
        },
        $html
    );

    return [$updatedHtml ?? $html, $inlineParts];
}

/** Khối HTML hiển thị mã QR Check-in chuẩn */
function render_mail_checkin_qr_box(array $b): string
{
    $info = mail_booking_extract($b);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $qrUrl = mail_esc(mail_ticket_qr_url($b));
    $slotInfo = mail_esc($info['startSlot'] . ' (' . $info['duration'] . ' phút) · ' . $info['dateLabel']);

    return <<<HTML
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 2px dashed #10b981; border-radius: 10px; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <span style="display: inline-block; background-color: #ecfdf5; color: #047857; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase;">Vé QR Check-in hợp lệ</span>
                    <h2 style="margin: 10px 0 4px; font-size: 20px; font-family: monospace; color: #047857; letter-spacing: 1px;">#{$code}</h2>
                    <p style="margin: 0 0 14px; font-size: 12px; color: #64748b;">Đưa mã QR này cho nhân viên sân quét khi đến nhận sân</p>
                    <img src="{$qrUrl}" alt="Mã QR check-in vé {$code}" width="180" height="180" style="display: block; margin: 0 auto; border-radius: 8px; border: 1px solid #e2e8f0; background: #ffffff; padding: 6px;">
                    <p style="margin: 10px 0 0; font-size: 11px; color: #475569;">{$court} · {$slotInfo}</p>
                  </td>
                </tr>
              </table>
HTML;
}

/** Khối HTML hiển thị mã QR thanh toán VietQR chuẩn kèm thông tin chuyển khoản */
function render_mail_payment_qr_box(string $bookingCode, int $amount, string $badge = 'QR thanh toán VietQR', string $heading = '', string $hint = ''): string
{
    if ($amount <= 0) return '';
    $bank = mail_bank_config();
    $vietQr = mail_vietqr_url($amount, $bookingCode, $bank);
    if ($vietQr === '') return '';

    $safeBadge = mail_esc($badge);
    $amountFmt = number_format($amount, 0, ',', '.') . 'đ';
    $safeHeading = mail_esc($heading !== '' ? $heading : "Quét mã VietQR để chuyển khoản {$amountFmt}");
    $safeHint = mail_esc($hint !== '' ? $hint : 'Mở ứng dụng ngân hàng để quét mã — hệ thống tự động đối soát khi giữ nguyên nội dung chuyển khoản.');
    $safeQr = mail_esc($vietQr);
    $safeBankName = mail_esc($bank['name']);
    $safeAccount = mail_esc($bank['account']);
    $safeHolder = mail_esc($bank['accountName']);
    $safeCode = mail_esc($bookingCode);

    return <<<HTML
              <table role="presentation" width="100%" style="background-color: #f0fdf4; border: 1.5px solid #86efac; border-radius: 10px; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 18px 20px; text-align: center;">
                    <span style="display: inline-block; background-color: #dcfce7; color: #166534; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase;">{$safeBadge}</span>
                    <p style="margin: 10px 0 4px; font-size: 15px; font-weight: 700; color: #0f172a;">{$safeHeading}</p>
                    <p style="margin: 0 0 14px; font-size: 12px; color: #475569; line-height: 1.5;">{$safeHint}</p>
                    <img src="{$safeQr}" alt="Mã VietQR thanh toán {$amountFmt} cho đơn {$safeCode}" width="220" style="display: block; max-width: 220px; width: 100%; height: auto; margin: 0 auto 14px; border-radius: 8px; border: 1px solid #bbf7d0; background: #ffffff; padding: 6px;">
                    <table role="presentation" width="100%" style="border-collapse: collapse; background-color: #ffffff; border: 1px solid #dcfce7; border-radius: 8px; font-size: 12px; text-align: left;">
                      <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td style="padding: 7px 12px; color: #64748b; width: 140px;">Ngân hàng:</td>
                        <td style="padding: 7px 12px; font-weight: 700; color: #0f172a;">{$safeBankName}</td>
                      </tr>
                      <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td style="padding: 7px 12px; color: #64748b;">Số tài khoản:</td>
                        <td style="padding: 7px 12px; font-weight: 700; font-family: monospace; color: #0f172a;">{$safeAccount}</td>
                      </tr>
                      <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td style="padding: 7px 12px; color: #64748b;">Chủ tài khoản:</td>
                        <td style="padding: 7px 12px; font-weight: 600; color: #0f172a;">{$safeHolder}</td>
                      </tr>
                      <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td style="padding: 7px 12px; color: #64748b;">Số tiền:</td>
                        <td style="padding: 7px 12px; font-weight: 800; color: #059669;">{$amountFmt}</td>
                      </tr>
                      <tr>
                        <td style="padding: 7px 12px; color: #64748b;">Nội dung CK:</td>
                        <td style="padding: 7px 12px; font-weight: 800; font-family: monospace; color: #b45309;">{$safeCode}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
HTML;
}

function render_ticket_email_html(array $b): string
{
    $info = mail_booking_extract($b);
    $code = mail_esc($info['code']);
    $name = mail_esc($info['customerName']);
    $court = mail_esc($info['courtName']);
    $date = mail_esc($info['dateLabel']);
    $timeRange = mail_esc($info['startSlot'] . ' (' . $info['duration'] . ' phút)');
    $total = $info['totalFmt'];
    $paidAmount = number_format($info['paidAmount'], 0, ',', '.') . 'đ';
    $debt = $info['remainingAmount'];
    $debtText = $debt > 0 ? number_format($debt, 0, ',', '.') . 'đ (thanh toán tại sân hoặc quét VietQR)' : 'Đã thanh toán đủ 100%';
    $paidStatusLabel = $info['paymentStatus'] === 'unpaid' ? 'Chưa thanh toán' : 'Xác nhận thành công';

    $checkinQrBox = render_mail_checkin_qr_box($b);
    $paymentQrBox = '';
    if ($info['paymentStatus'] === 'unpaid' && $info['payAmount'] > 0) {
        $payLabel = $info['isFullMode'] ? 'thanh toán 100% đơn đặt sân' : 'chuyển cọc giữ sân';
        $paymentQrBox = render_mail_payment_qr_box(
            $info['code'],
            $info['payAmount'],
            'QR thanh toán VietQR',
            'Quét mã VietQR để ' . $payLabel . ' (' . number_format($info['payAmount'], 0, ',', '.') . 'đ)',
            'Quét bằng app ngân hàng và giữ nguyên nội dung chuyển khoản để hệ thống xác nhận tự động.'
        );
    } elseif ($debt > 0) {
        $paymentQrBox = render_mail_payment_qr_box(
            $info['code'],
            $debt,
            'QR thanh toán phần còn lại (VietQR)',
            'Thanh toán phần còn lại ' . number_format($debt, 0, ',', '.') . 'đ qua VietQR',
            'Bạn đã cọc ' . $paidAmount . '. Có thể quét mã VietQR này để thanh toán nốt phần còn lại trước hoặc khi đến sân.'
        );
    }

    $detailUrl = mail_app_link('/don-dat-san/' . rawurlencode($info['code']) . '?ve=1');
    $ctaHtml = $detailUrl !== ''
        ? '<div style="margin: 20px 0; text-align: center;"><a href="' . mail_esc($detailUrl) . '" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-size: 13px; font-weight: 700;">Xem chi tiết</a></div>'
        : '';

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
                Yêu cầu đặt sân của bạn đã được xác nhận! Dưới đây là thông tin chi tiết và <strong>Vé QR Check-in</strong> để bạn xuất trình khi đến sân:
              </p>

              <!-- QR Check-in Box -->
              {$checkinQrBox}

              <!-- Payment VietQR Box (nếu còn số tiền cần thanh toán) -->
              {$paymentQrBox}

              <!-- Details Table -->
              <table role="presentation" width="100%" style="border-collapse: collapse; font-size: 13px; line-height: 1.6; margin-bottom: 20px;">
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 10px 0; color: #64748b; width: 145px;">Sân thể thao:</td>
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
                  <td style="padding: 10px 0; font-weight: 700; color: #059669;">{$paidAmount} ({$paidStatusLabel})</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #64748b;">Còn lại:</td>
                  <td style="padding: 10px 0; font-weight: 600; color: #b45309;">{$debtText}</td>
                </tr>
              </table>

              {$ctaHtml}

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
    $info = mail_booking_extract($booking);
    $toEmail = $info['customerEmail'];

    $html = render_ticket_email_html($booking);

    // Luôn lưu bản sao thư tại uploads/emails/ để xem trước trên trình duyệt
    $dir = __DIR__ . '/../uploads/emails';
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
    @file_put_contents($dir . '/' . ($info['code'] ?: 'ticket') . '.html', $html);

    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $rawSubject = 'Vé đặt sân #' . $info['code'] . ' - ' . ($info['courtName'] ?: 'Đặt Sân BMT 24H');
    return queue_app_mail($toEmail, $rawSubject, $html);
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

    $detailUrl = mail_app_link('/don-dat-san/' . rawurlencode((string) ($booking['code'] ?? '')));
    $ctaHtml = $detailUrl !== ''
        ? '<div style="margin:0 0 18px;"><a href="' . mail_esc($detailUrl) . '" style="display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;">Xem chi tiết</a></div>'
        : '';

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
              Hệ thống đã tiếp nhận yêu cầu đặt sân của bạn và gửi đến chủ sân duyệt. Sau khi chủ sân duyệt, bạn sẽ nhận được email kèm <strong>mã VietQR chuyển cọc</strong> trong vòng {$holdMins} phút để hoàn tất giữ sân.
            </p>
            <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;">
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày chơi:</td><td style="padding:8px 0;font-weight:600;">{$date}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khung giờ:</td><td style="padding:8px 0;font-weight:600;">{$start} ({$duration} phút)</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tổng tiền đơn:</td><td style="padding:8px 0;font-weight:700;">{$totalFmt}</td></tr>
              <tr><td style="padding:8px 0;color:#64748b;">Tiền cọc dự kiến:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">{$depositFmt}</td></tr>
            </table>
            {$ctaHtml}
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

    $rawSubject = 'Xác nhận yêu cầu đặt sân #' . ($booking['code'] ?? '') . ' - ' . SITE_NAME;
    return queue_app_mail($toEmail, $rawSubject, $html);
}

/**
 * Gửi email thông báo khi đơn được chủ sân duyệt hoặc bị hủy/từ chối
 */
function send_booking_status_email(array $booking, string $status, string $reason = '', string $actor = 'owner'): bool
{
    $info = mail_booking_extract($booking);
    $toEmail = $info['customerEmail'];
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $code = mail_esc($info['code']);
    $name = mail_esc($info['customerName']);
    $court = mail_esc($info['courtName']);
    $date = mail_esc($info['dateLabel']);
    $start = mail_esc($info['startSlot']);
    $duration = $info['duration'];
    $totalFmt = $info['totalFmt'];
    $payAmount = $info['payAmount'];
    $payFmt = number_format($payAmount, 0, ',', '.') . 'đ';
    $paymentStatus = $info['paymentStatus'];
    $safeReason = mail_esc($reason ?: 'Theo yêu cầu xử lý đơn');

    $isConfirmed = ($status === 'confirmed');
    $actorLabel = $actor === 'customer' ? 'Khách hàng tự hủy' : ($actor === 'system' ? 'Hệ thống tự động hủy (quá hạn giữ chỗ)' : ($actor === 'admin' ? 'Quản trị viên từ chối / hủy đơn' : 'Chủ sân từ chối / hủy đơn'));
    $headerBg = $isConfirmed ? 'linear-gradient(135deg,#059669 0%,#10b981 100%)' : 'linear-gradient(135deg,#e11d48 0%,#f43f5e 100%)';
    $titleText = $isConfirmed ? "Đơn #{$code} đã được " . ($actor === 'admin' ? 'quản trị viên' : 'chủ sân') . " duyệt" : "Thông báo hủy đơn đặt sân #{$code}";
    $holdMins = max(1, (int) (function_exists('system_setting') ? system_setting('hold_minutes', (string) (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)) : (defined('HOLD_MINUTES') ? HOLD_MINUTES : 15)));
    $leadText = $isConfirmed
        ? ($paymentStatus === 'unpaid' && $payAmount > 0
            ? ($actor === 'admin' ? 'Quản trị viên' : 'Chủ sân') . " đã xác nhận lịch chơi của bạn. Vui lòng quét mã <strong>VietQR bên dưới</strong> để chuyển khoản <strong>{$payFmt}</strong> trong vòng <strong>{$holdMins} phút</strong> để hoàn tất giữ sân và nhận vé check-in."
            : 'Đơn đặt sân của bạn đã được xác nhận thành công. Vui lòng xuất trình mã QR check-in bên dưới khi đến sân.')
        : "Đơn đặt sân của bạn đã chuyển sang trạng thái <strong>Đã hủy</strong>.<br><strong>Người thực hiện:</strong> {$actorLabel}<br><strong>Lý do:</strong> {$safeReason}";
    $reasonRow = !$isConfirmed
        ? "<tr><td style=\"padding:8px 0;color:#64748b;\">Lý do &amp; người hủy:</td><td style=\"padding:8px 0;font-weight:700;color:#be123c;\">{$actorLabel}: {$safeReason}</td></tr>"
        : "<tr><td style=\"padding:8px 0;color:#64748b;\">Tiền cọc / Thanh toán:</td><td style=\"padding:8px 0;font-weight:700;color:#059669;\">{$payFmt}</td></tr>";

    $qrSectionHtml = '';
    if ($isConfirmed) {
        if ($paymentStatus === 'unpaid' && $payAmount > 0) {
            $payLabel = $info['isFullMode'] ? 'thanh toán 100% đơn đặt sân' : 'chuyển cọc giữ sân';
            $qrSectionHtml = render_mail_payment_qr_box(
                $info['code'],
                $payAmount,
                'QR thanh toán VietQR',
                "Quét mã VietQR để {$payLabel} ({$payFmt})",
                "Vui lòng chuyển khoản đúng số tiền và giữ nguyên nội dung {$info['code']} trong vòng {$holdMins} phút để hệ thống xác nhận tự động."
            );
        } else {
            $qrSectionHtml = render_mail_checkin_qr_box($booking);
            if ($info['remainingAmount'] > 0) {
                $remFmt = number_format($info['remainingAmount'], 0, ',', '.') . 'đ';
                $qrSectionHtml .= render_mail_payment_qr_box(
                    $info['code'],
                    $info['remainingAmount'],
                    'QR thanh toán phần còn lại (VietQR)',
                    "Thanh toán phần còn lại {$remFmt} qua VietQR",
                    'Bạn có thể quét mã VietQR này để thanh toán nốt phần còn lại trước hoặc tại sân.'
                );
            }
        }
    }

    $detailPath = '/don-dat-san/' . rawurlencode($info['code']) . ($isConfirmed && $paymentStatus !== 'unpaid' ? '?ve=1' : '');
    $detailUrl = mail_app_link($detailPath);
    $ctaHtml = $detailUrl !== ''
        ? '<div style="margin:0 0 18px;text-align:center;"><a href="' . mail_esc($detailUrl) . '" style="display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-size:13px;font-weight:700;">Xem chi tiết</a></div>'
        : '';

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
            {$qrSectionHtml}
            <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;">
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày chơi:</td><td style="padding:8px 0;font-weight:600;">{$date}</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khung giờ:</td><td style="padding:8px 0;font-weight:600;">{$start} ({$duration} phút)</td></tr>
              <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tổng tiền đơn:</td><td style="padding:8px 0;font-weight:700;">{$totalFmt}</td></tr>
              {$reasonRow}
            </table>
            {$ctaHtml}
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
    @file_put_contents($dir . '/' . ($info['code'] ?: 'booking') . "_{$suffix}.html", $html);

    $rawSubject = $titleText . ' - ' . SITE_NAME;
    return queue_app_mail($toEmail, $rawSubject, $html);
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
    return send_app_mail($toEmail, "Mã OTP đặt lại mật khẩu: {$otp} - " . SITE_NAME, $html, '', $errorOut);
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
    return send_app_mail($toEmail, 'Đặt lại mật khẩu tài khoản - ' . SITE_NAME, $html, '', $errorOut);
}

/**
 * Đọc cấu hình SMTP hiệu lực (ưu tiên: override -> CSDL system_settings -> .env)
 */
function mail_resolve_config(?array $override = null): array
{
    $db = [];
    if (function_exists('system_settings_all')) {
        try {
            $db = system_settings_all();
        } catch (Throwable $e) {
            $db = [];
        }
    }
    $ov = $override ?: [];

    $envHost = defined('SMTP_HOST') ? (string) SMTP_HOST : 'smtp.gmail.com';
    $envPort = defined('SMTP_PORT') ? (int) SMTP_PORT : 587;
    $envUser = defined('SMTP_USER') ? (string) SMTP_USER : '';
    $envPass = defined('SMTP_PASS') ? (string) SMTP_PASS : '';
    $envFromName = defined('SMTP_FROM_NAME') ? (string) SMTP_FROM_NAME : (defined('SITE_NAME') ? SITE_NAME : 'Đặt Sân BMT 24H');

    $dbHost = trim((string) ($db['smtp_host'] ?? ''));
    $dbPort = (int) ($db['smtp_port'] ?? 0);
    $dbUser = trim((string) ($db['smtp_user'] ?? ''));
    $dbPass = preg_replace('/\s+/', '', (string) ($db['smtp_pass'] ?? ''));
    $dbFromName = trim((string) ($db['smtp_from_name'] ?? ''));
    $dbAdminNotify = trim((string) ($db['mail_admin_notify'] ?? ''));
    $dbAdminCopyAll = (string) ($db['mail_admin_copy_all'] ?? '1') !== '0';
    $dbEnabled = (string) ($db['mail_enabled'] ?? '1') !== '0';

    $host = trim((string) ($ov['smtp_host'] ?? '')) ?: ($dbHost !== '' ? $dbHost : $envHost);
    $port = (int) ($ov['smtp_port'] ?? 0);
    if ($port <= 0) $port = $dbPort > 0 ? $dbPort : ($envPort > 0 ? $envPort : 587);
    $user = trim((string) ($ov['smtp_user'] ?? '')) ?: ($dbUser !== '' ? $dbUser : $envUser);

    $ovPass = preg_replace('/\s+/', '', (string) ($ov['smtp_pass'] ?? ''));
    if ($ovPass !== '' && !str_contains($ovPass, '***')) {
        $pass = $ovPass;
        $passSource = 'override';
    } elseif ($dbPass !== '') {
        $pass = $dbPass;
        $passSource = 'db';
    } elseif ($envPass !== '') {
        $pass = $envPass;
        $passSource = 'env';
    } else {
        $pass = '';
        $passSource = 'none';
    }

    $fromName = trim((string) ($ov['smtp_from_name'] ?? '')) ?: ($dbFromName !== '' ? $dbFromName : $envFromName);
    $adminNotify = array_key_exists('mail_admin_notify', $ov) ? trim((string) $ov['mail_admin_notify']) : $dbAdminNotify;
    $adminCopyAll = array_key_exists('mail_admin_copy_all', $ov) ? ((string) $ov['mail_admin_copy_all'] !== '0') : $dbAdminCopyAll;
    $enabled = array_key_exists('mail_enabled', $ov) ? ((string) $ov['mail_enabled'] !== '0') : $dbEnabled;

    return [
        'enabled' => $enabled,
        'host' => $host,
        'port' => $port,
        'user' => $user,
        'pass' => $pass,
        'from_name' => $fromName,
        'admin_notify' => $adminNotify,
        'admin_copy_all' => $adminCopyAll,
        'pass_source' => $passSource,
        'configured' => $host !== '' && $user !== '' && $pass !== '',
    ];
}

/**
 * Kiểm tra email thuộc tên miền mẫu/giả lập không tồn tại thật để tránh Gmail trả lỗi bounce
 */
function mail_is_dummy_address(string $email): bool
{
    static $mxCache = [];
    $email = strtolower(trim($email));
    if ($email === '' || !str_contains($email, '@')) return true;
    $exactDummies = ['admin@gmail.com'];
    if (in_array($email, $exactDummies, true)) return true;

    $domain = substr($email, strrpos($email, '@') + 1);
    $dummyDomains = [
        'bmt24h.vn',
        'datsanbmt24h.vn',
        'hungsport.vn',
        'example.com',
        'example.org',
        'example.net',
        'example.vn',
        'localhost',
        'test',
        'local',
        'invalid',
    ];
    foreach ($dummyDomains as $d) {
        if ($domain === $d || str_ends_with($domain, '.' . $d)) return true;
    }

    $trustedDomains = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'yahoo.com.vn', 'icloud.com', 'fpt.edu.vn'];
    if (in_array($domain, $trustedDomains, true)) {
        return false;
    }

    if (!array_key_exists($domain, $mxCache)) {
        $mxCache[$domain] = function_exists('checkdnsrr') ? (bool) @checkdnsrr($domain, 'MX') : true;
    }
    return !$mxCache[$domain];
}

/**
 * Danh sách email quản trị hợp lệ (đã lọc email mẫu) để nhận thông báo & bản sao toàn bộ email
 */
function mail_admin_recipients(?array $cfg = null): array
{
    $cfg = $cfg ?: mail_resolve_config();
    $recipients = [];

    if (!empty($cfg['admin_notify'])) {
        foreach (preg_split('/[\s,;]+/', (string) $cfg['admin_notify']) as $em) {
            $em = trim($em);
            if ($em !== '' && filter_var($em, FILTER_VALIDATE_EMAIL) && !mail_is_dummy_address($em)) {
                $recipients[strtolower($em)] = $em;
            }
        }
    }
    if (!$recipients && !empty($cfg['user']) && filter_var($cfg['user'], FILTER_VALIDATE_EMAIL) && !mail_is_dummy_address($cfg['user'])) {
        $recipients[strtolower($cfg['user'])] = $cfg['user'];
    }
    if (!$recipients && function_exists('q_all')) {
        try {
            $admins = q_all("SELECT email FROM users WHERE role = 'admin' AND status = 'active' AND email <> ''");
            foreach ($admins as $adm) {
                $em = trim((string) ($adm['email'] ?? ''));
                if ($em !== '' && filter_var($em, FILTER_VALIDATE_EMAIL) && !mail_is_dummy_address($em)) {
                    $recipients[strtolower($em)] = $em;
                }
            }
        } catch (Throwable $e) {}
    }

    return array_values($recipients);
}

/**
 * Tìm tệp chứng chỉ CA hợp lệ cho TLS trên Windows/Laragon khi php.ini chưa khai báo openssl.cafile
 */
function mail_detect_cafile(): string
{
    $candidates = [
        (string) ini_get('openssl.cafile'),
        (string) ini_get('curl.cainfo'),
        'E:/laragon/etc/ssl/cacert.pem',
        'C:/laragon/etc/ssl/cacert.pem',
        'D:/laragon/etc/ssl/cacert.pem',
        'C:/xampp/apache/bin/curl-ca-bundle.crt',
        'C:/Program Files/Common Files/SSL/cert.pem',
    ];
    foreach ($candidates as $path) {
        $path = trim($path);
        if ($path !== '' && is_file($path)) return $path;
    }
    return '';
}

/**
 * Gửi thư qua kết nối SMTP Socket bảo mật (TLS/SSL)
 */
function send_smtp_mail(string $to, string $subject, string $html, ?string &$errorOut = null, ?array $configOverride = null, string $replyTo = ''): bool
{
    if (mail_is_dummy_address($to)) {
        $errorOut = "Bỏ qua gửi SMTP tới địa chỉ không có tên miền mail hợp lệ ({$to}).";
        return false;
    }

    $cfg = mail_resolve_config($configOverride);
    $host = $cfg['host'];
    $port = (int) $cfg['port'];
    $user = $cfg['user'];
    $pass = $cfg['pass'];
    $fromName = $cfg['from_name'];
    $from = $user;

    if (!$host || !$user || !$pass) {
        $errorOut = 'Chưa cấu hình đầy đủ tài khoản SMTP (Host, Email gửi hoặc Mật khẩu ứng dụng).';
        return false;
    }

    $sslOpts = [
        'verify_peer' => true,
        'verify_peer_name' => true,
        'allow_self_signed' => false,
    ];
    $caFile = mail_detect_cafile();
    if ($caFile !== '') {
        $sslOpts['cafile'] = $caFile;
    }
    $context = stream_context_create(['ssl' => $sslOpts]);

    $target = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $socket = @stream_socket_client($target, $errno, $errstr, 8, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        $errorOut = "Không kết nối được SMTP ($errno): $errstr";
        error_log('[SMTP] ' . $errorOut);
        return false;
    }

    stream_set_timeout($socket, 10);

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

    $encodedFromName = '=?UTF-8?B?' . base64_encode($fromName) . '?=';
    // Message-ID theo tên miền người gửi (tên máy tính cá nhân dễ bị bộ lọc spam chấm điểm xấu)
    $fromDomain = substr((string) strrchr($from, '@'), 1) ?: 'localhost';
    $msgId = '<' . bin2hex(random_bytes(12)) . '@' . $fromDomain . '>';
    $altBoundary = 'bmt_alt_' . bin2hex(random_bytes(10));
    $safeReplyTo = ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) ? $replyTo : $from;

    // Nhúng trực tiếp các ảnh QR PNG dạng CID inline để Gmail/Outlook hiển thị 100% ổn định
    [$mailHtml, $inlineParts] = mail_inline_qr_images($html);
    $plainText = mail_html_to_text($html);

    $headers = "Date: " . date('r') . "\r\n";
    $headers .= "Message-ID: {$msgId}\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "From: {$encodedFromName} <{$from}>\r\n";
    $headers .= "Reply-To: {$safeReplyTo}\r\n";
    $headers .= "To: <{$to}>\r\n";
    $headers .= "Subject: {$subject}\r\n";
    $headers .= "Auto-Submitted: auto-generated\r\n";

    $altBody = '';
    foreach (['text/plain' => $plainText, 'text/html' => $mailHtml] as $type => $content) {
        $altBody .= "--{$altBoundary}\r\n"
            . "Content-Type: {$type}; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($content));
    }
    $altBody .= "--{$altBoundary}--\r\n";

    if (!empty($inlineParts)) {
        $relBoundary = 'bmt_rel_' . bin2hex(random_bytes(10));
        $headers .= "Content-Type: multipart/related; boundary=\"{$relBoundary}\"\r\n";
        $body = "--{$relBoundary}\r\n"
            . "Content-Type: multipart/alternative; boundary=\"{$altBoundary}\"\r\n\r\n"
            . $altBody;
        foreach ($inlineParts as $part) {
            $body .= "--{$relBoundary}\r\n"
                . "Content-Type: {$part['mime']}; name=\"{$part['name']}\"\r\n"
                . "Content-Transfer-Encoding: base64\r\n"
                . "Content-Disposition: inline; filename=\"{$part['name']}\"\r\n"
                . "Content-ID: <{$part['cid']}>\r\n\r\n"
                . chunk_split(base64_encode($part['data']));
        }
        $body .= "--{$relBoundary}--\r\n";
    } else {
        $headers .= "Content-Type: multipart/alternative; boundary=\"{$altBoundary}\"\r\n";
        $body = $altBody;
    }

    $message = $headers . "\r\n" . $body . ".";

    if (!$sendCmd($message, [250])) { fclose($socket); return false; }

    @fputs($socket, "QUIT\r\n");
    @fclose($socket);
    return true;
}

/** Rút bản chữ thuần từ thư HTML (giữ nguyên đường link). */
function mail_html_to_text(string $html): string
{
    $text = preg_replace('#<(head|style|script)\b.*?</\1>#is', '', $html) ?? $html;
    $text = preg_replace('#<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>#is', '$2: $1', $text) ?? $text;
    $text = preg_replace('/\s+/u', ' ', $text) ?? $text;
    $text = preg_replace('#<br\s*/?>|</(p|tr|h[1-6]|div|li)>#i', "\n", $text) ?? $text;
    $text = str_ireplace('</td>', ' </td>', $text);
    $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $lines = array_filter(array_map(fn($l) => trim(preg_replace('/[ \t]+/', ' ', $l) ?? $l), explode("\n", $text)), 'strlen');
    return implode("\r\n", $lines);
}

function mail_esc(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function mail_app_link(string $path = '/'): string
{
    $origin = function_exists('oauth_app_origin') ? oauth_app_origin() : '';
    if ($origin === '') return '';
    return rtrim($origin, '/') . '/' . ltrim($path, '/');
}

/**
 * Chuẩn hóa dữ liệu đơn đặt sân (hỗ trợ cả định dạng map_booking camelCase lẫn dòng SQL snake_case)
 */
function mail_booking_extract(array $b): array
{
    $slots = $b['slots'] ?? [];
    if (is_string($slots)) {
        $slots = json_decode($slots, true) ?: [];
    }
    if (!is_array($slots)) $slots = [];
    $customerId = (int) ($b['customerId'] ?? $b['customer_id'] ?? 0);
    $toEmail = trim((string) ($b['customerEmail'] ?? $b['customer_email'] ?? ''));
    if (!$toEmail && $customerId <= 0 && function_exists('resolve_booking_customer_id')) {
        $customerId = resolve_booking_customer_id($b);
    }
    if (!$toEmail && $customerId > 0) {
        $toEmail = trim((string) q_val('SELECT email FROM users WHERE id = ?', [$customerId]));
    }
    $total = (int) ($b['totalPrice'] ?? $b['total_price'] ?? 0);
    $deposit = (int) ($b['depositAmount'] ?? $b['deposit_amount'] ?? 0);
    $rawDate = (string) ($b['date'] ?? $b['booking_date'] ?? date('Y-m-d'));
    if (strlen($rawDate) >= 10) $rawDate = substr($rawDate, 0, 10);
    $startSlot = (string) ($b['startSlot'] ?? $b['start_slot'] ?? ($slots[0] ?? '18:00'));
    $duration = (int) ($b['durationMinutes'] ?? $b['duration_minutes'] ?? (count($slots) > 0 ? count($slots) * 60 : 60));
    if ($duration <= 0) $duration = 60;
    $paymentMethod = (string) ($b['paymentMethod'] ?? $b['payment_method'] ?? 'vietqr-deposit');
    $paymentStatus = (string) ($b['paymentStatus'] ?? $b['payment_status'] ?? 'unpaid');
    $isFullMode = ($paymentMethod === 'vietqr-full');
    $isPaidFull = ($paymentStatus === 'paid');
    $isPaidDeposit = ($paymentStatus === 'deposit_paid');
    $payAmount = $isFullMode ? $total : ($deposit > 0 ? $deposit : (function_exists('calc_deposit') ? calc_deposit($total) : (int) round($total * 0.3 / 1000) * 1000));
    $paidAmount = $isPaidFull ? $total : ($isPaidDeposit ? ($deposit > 0 ? $deposit : $total) : 0);
    $remainingAmount = max(0, $total - $paidAmount);

    return [
        'id' => (string) ($b['id'] ?? ''),
        'code' => (string) ($b['code'] ?? ''),
        'courtId' => (string) ($b['courtId'] ?? $b['court_id'] ?? ''),
        'courtName' => (string) ($b['courtName'] ?? $b['court_name'] ?? 'Sân thể thao'),
        'customerName' => (string) ($b['customerName'] ?? $b['customer_name'] ?? 'Quý khách'),
        'customerPhone' => (string) ($b['customerPhone'] ?? $b['customer_phone'] ?? ''),
        'customerEmail' => $toEmail,
        'rawDate' => $rawDate,
        'dateLabel' => date('d/m/Y', strtotime($rawDate)),
        'slots' => $slots,
        'startSlot' => $startSlot,
        'duration' => $duration,
        'total' => $total,
        'deposit' => $deposit,
        'payAmount' => $payAmount,
        'paidAmount' => $paidAmount,
        'remainingAmount' => $remainingAmount,
        'totalFmt' => number_format($total, 0, ',', '.') . 'đ',
        'depositFmt' => number_format($deposit, 0, ',', '.') . 'đ',
        'paymentMethod' => $paymentMethod,
        'paymentStatus' => $paymentStatus,
        'isFullMode' => $isFullMode,
    ];
}

/**
 * Khung giao diện Email HTML thống nhất của Đặt Sân BMT 24H
 */
function render_email_layout(string $subtitle, string $bodyHtml, string $tone = 'green', string $pageTitle = ''): string
{
    $gradients = [
        'green' => 'linear-gradient(135deg,#059669 0%,#10b981 100%)',
        'rose' => 'linear-gradient(135deg,#e11d48 0%,#f43f5e 100%)',
        'amber' => 'linear-gradient(135deg,#d97706 0%,#f59e0b 100%)',
    ];
    $headerBg = $gradients[$tone] ?? $gradients['green'];
    $safeTitle = mail_esc($pageTitle ?: $subtitle);
    $safeSub = mail_esc($subtitle);
    $siteName = mail_esc(defined('SITE_NAME') ? SITE_NAME : 'ĐẶT SÂN BMT 24H');
    $hotline = mail_esc(defined('HOTLINE') ? HOTLINE : '0262 399 8888');

    return <<<HTML
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><title>{$safeTitle}</title></head>
<body style="margin:0;padding:20px 0;background-color:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:{$headerBg};padding:24px;text-align:center;color:#ffffff;">
            <h1 style="margin:0;font-size:20px;font-weight:800;letter-spacing:.3px;">{$siteName}</h1>
            <p style="margin:6px 0 0;font-size:13px;opacity:.92;">{$safeSub}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            {$bodyHtml}
            <p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;">
              Email tự động từ hệ thống Đặt Sân BMT 24H · Hotline hỗ trợ: <strong style="color:#059669;">{$hotline}</strong>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
}

/**
 * Lưu bản xem trước HTML và gửi email an toàn (ưu tiên SMTP, fallback PHP mail)
 * - Tự động chuyển hướng email thuộc tên miền mẫu (@bmt24h.vn, @example.com...) về email quản trị để không bị bounce.
 * - Khi bật `mail_admin_copy_all`, tự động gửi 1 bản sao về email quản trị (không gửi trùng).
 */
function send_app_mail(string $toEmail, string $rawSubject, string $html, string $previewName = '', ?string &$errorOut = null, ?array $configOverride = null, string $replyTo = '', bool $isAdminCopy = false): bool
{
    if ($previewName !== '') {
        $dir = __DIR__ . '/../uploads/emails';
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
        $safePreview = preg_replace('/[^a-zA-Z0-9._-]/', '_', $previewName);
        @file_put_contents($dir . '/' . $safePreview . '.html', $html);
    }

    $origTo = trim($toEmail);
    if (!$origTo || !filter_var($origTo, FILTER_VALIDATE_EMAIL)) {
        $errorOut = 'Email người nhận không hợp lệ.';
        return false;
    }

    $cfg = mail_resolve_config($configOverride);
    if (!$cfg['enabled'] && $configOverride === null) {
        $errorOut = 'Tính năng gửi email đang bị tắt trong cấu hình hệ thống.';
        return false;
    }

    $isTest = ($previewName === 'smtp_test');
    $adminRecipients = mail_admin_recipients($cfg);
    $effectiveTo = $origTo;
    $effectiveSubject = $rawSubject;
    $effectiveHtml = $html;
    $redirectedDummy = false;

    if (!$isAdminCopy && !$isTest && mail_is_dummy_address($origTo)) {
        if (!$adminRecipients) {
            return true; // Bỏ qua gửi SMTP ra tên miền ảo khi chưa có email quản trị thật
        }
        $effectiveTo = $adminRecipients[0];
        $redirectedDummy = true;
    }

    $dispatch = function (string $targetEmail, string $subjText, string $bodyHtml, ?string &$err) use ($cfg, $configOverride, $replyTo): bool {
        $encodedSubject = '=?UTF-8?B?' . base64_encode($subjText) . '?=';
        try {
            if ($cfg['configured']) {
                return send_smtp_mail($targetEmail, $encodedSubject, $bodyHtml, $err, $configOverride, $replyTo);
            }
            $encodedFromName = '=?UTF-8?B?' . base64_encode($cfg['from_name']) . '?=';
            $headers = [
                'MIME-Version: 1.0',
                'Content-type: text/html; charset=UTF-8',
                'From: ' . $encodedFromName . ' <' . ($cfg['user'] ?: 'no-reply@datsanbmt24h.vn') . '>',
                'X-Mailer: PHP/' . phpversion(),
            ];
            if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
                $headers[] = 'Reply-To: ' . $replyTo;
            }
            $ok = @mail($targetEmail, $encodedSubject, $bodyHtml, implode("\r\n", $headers));
            if (!$ok && !$err) {
                $err = 'Chưa cấu hình SMTP và máy chủ không hỗ trợ PHP mail().';
            }
            return $ok;
        } catch (Throwable $e) {
            $err = $e->getMessage();
            error_log('[Mail] ' . $err);
            return false;
        }
    };

    $ok = $dispatch($effectiveTo, $effectiveSubject, $effectiveHtml, $errorOut);

    // Gửi bản sao tới các email quản trị khác nếu bật `mail_admin_copy_all` (chống trùng với người nhận chính)
    if (!$isAdminCopy && !$isTest && !empty($cfg['admin_copy_all']) && $adminRecipients) {
        foreach ($adminRecipients as $admEmail) {
            if (strtolower($admEmail) === strtolower($effectiveTo)) continue;
            $dummyErr = null;
            @$dispatch($admEmail, $rawSubject, $html, $dummyErr);
        }
    }

    return $ok;
}

function mail_func_enabled(string $fn): bool
{
    if (!function_exists($fn)) {
        return false;
    }
    $disabled = (string) ini_get('disable_functions');
    if ($disabled === '') {
        return true;
    }
    $list = array_map('trim', explode(',', strtolower($disabled)));
    return !in_array(strtolower($fn), $list, true);
}

/**
 * Tìm đường dẫn php.exe / php CLI hợp lệ kể cả khi chạy dưới Apache mod_php, PHP-FPM hoặc LiteSpeed
 */
function mail_find_php_cli(): string
{
    $ini = php_ini_loaded_file();
    $ext = PHP_OS_FAMILY === 'Windows' ? 'php.exe' : 'php';
    $candidates = array_filter([
        PHP_BINARY ?: '',
        $ini ? dirname($ini) . DIRECTORY_SEPARATOR . $ext : '',
        PHP_BINDIR ? PHP_BINDIR . DIRECTORY_SEPARATOR . $ext : '',
    ]);
    if (PHP_OS_FAMILY === 'Windows') {
        foreach (['E:/laragon/bin/php/*/php.exe', 'C:/laragon/bin/php/*/php.exe', 'D:/laragon/bin/php/*/php.exe'] as $pattern) {
            foreach ((@glob($pattern) ?: []) as $bin) {
                $candidates[] = $bin;
            }
        }
    } else {
        $ver = PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION;
        $verShort = PHP_MAJOR_VERSION . PHP_MINOR_VERSION;
        $candidates = array_merge($candidates, [
            "/usr/local/lsws/lsphp{$verShort}/bin/php",
            "/opt/alt/php{$verShort}/usr/bin/php",
            "/usr/bin/php{$ver}",
            '/usr/local/bin/php',
            '/usr/bin/php',
        ]);
    }
    foreach ($candidates as $cand) {
        $base = strtolower(basename($cand));
        if (($base === 'php.exe' || $base === 'php' || preg_match('/^php\d+\.\d+$/', $base)) && @is_file($cand)) {
            if (PHP_OS_FAMILY === 'Windows' || @is_executable($cand)) {
                return $cand;
            }
        }
    }
    return '';
}

/**
 * Đẩy thư vào hàng đợi nền trong request và xử lý sau khi API trả kết quả xong (tránh làm chậm nút đặt/hủy)
 */
function queue_app_mail(string $toEmail, string $rawSubject, string $html, string $previewName = '', string $replyTo = '', bool $isAdminCopy = false): bool
{
    if ($previewName !== '') {
        $dir = __DIR__ . '/../uploads/emails';
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
        $safePreview = preg_replace('/[^a-zA-Z0-9._-]/', '_', $previewName);
        @file_put_contents($dir . '/' . $safePreview . '.html', $html);
    }

    $toEmail = trim($toEmail);
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $cfg = mail_resolve_config();
    if (!$cfg['enabled']) {
        return false;
    }

    if (!isset($GLOBALS['BMT_ASYNC_MAIL_QUEUE']) || !is_array($GLOBALS['BMT_ASYNC_MAIL_QUEUE'])) {
        $GLOBALS['BMT_ASYNC_MAIL_QUEUE'] = [];
    }
    $GLOBALS['BMT_ASYNC_MAIL_QUEUE'][] = [
        'toEmail' => $toEmail,
        'rawSubject' => $rawSubject,
        'html' => $html,
        'replyTo' => $replyTo,
        'isAdminCopy' => $isAdminCopy,
    ];

    if (empty($GLOBALS['BMT_ASYNC_MAIL_REGISTERED'])) {
        $GLOBALS['BMT_ASYNC_MAIL_REGISTERED'] = true;
        register_shutdown_function('mail_flush_async_queue');
    }
    return true;
}

/**
 * Tách tiến trình nền gửi toàn bộ email đã xếp hàng khi request kết thúc
 */
function mail_flush_async_queue(): void
{
    $jobs = $GLOBALS['BMT_ASYNC_MAIL_QUEUE'] ?? [];
    if (empty($jobs) || !is_array($jobs)) {
        return;
    }
    $GLOBALS['BMT_ASYNC_MAIL_QUEUE'] = [];

    // Giải phóng khóa session và đóng phản hồi HTTP trước để người dùng không phải chờ gửi email
    if (session_status() === PHP_SESSION_ACTIVE) {
        @session_write_close();
    }
    @ignore_user_abort(true);
    if (empty($GLOBALS['BMT_RESPONSE_FINISHED'])) {
        while (ob_get_level() > 0) {
            @ob_end_flush();
        }
        @flush();
        if (function_exists('fastcgi_finish_request')) {
            @fastcgi_finish_request();
        } elseif (function_exists('litespeed_finish_request')) {
            @litespeed_finish_request();
        }
        $GLOBALS['BMT_RESPONSE_FINISHED'] = true;
    }

    $queueDir = __DIR__ . '/../uploads/emails/.queue';
    if (!is_dir($queueDir)) {
        @mkdir($queueDir, 0777, true);
    }
    $batchName = 'batch_' . date('YmdHis') . '_' . bin2hex(random_bytes(4)) . '.json';
    $batchPath = $queueDir . '/' . $batchName;
    $workerPath = __DIR__ . '/mail_worker.php';
    $phpCli = mail_find_php_cli();

    if ($phpCli !== '' && is_file($workerPath) && @file_put_contents($batchPath, json_encode($jobs, JSON_UNESCAPED_UNICODE)) !== false) {
        if (PHP_OS_FAMILY === 'Windows' && mail_func_enabled('popen')) {
            $cmd = 'cmd /c start "" /B ' . escapeshellarg($phpCli) . ' ' . escapeshellarg($workerPath) . ' ' . escapeshellarg($batchName) . ' < NUL > NUL 2>&1';
            $h = @popen($cmd, 'r');
            if ($h) {
                @pclose($h);
                return;
            }
        } elseif (PHP_OS_FAMILY !== 'Windows' && mail_func_enabled('exec')) {
            $cmd = escapeshellarg($phpCli) . ' ' . escapeshellarg($workerPath) . ' ' . escapeshellarg($batchName) . ' < /dev/null > /dev/null 2>&1 &';
            @exec($cmd);
            return;
        }
        @unlink($batchPath);
    }

    foreach ($jobs as $job) {
        $err = null;
        send_app_mail(
            (string) ($job['toEmail'] ?? ''),
            (string) ($job['rawSubject'] ?? ''),
            (string) ($job['html'] ?? ''),
            '',
            $err,
            null,
            (string) ($job['replyTo'] ?? ''),
            (bool) ($job['isAdminCopy'] ?? false)
        );
    }
}

/**
 * Kiểm tra cấu hình và gửi email thử nghiệm từ trang Quản trị
 */
function mail_test_connection(string $toEmail, ?array $override = null): array
{
    $toEmail = trim($toEmail);
    if (!$toEmail || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'sent' => false, 'error' => 'Vui lòng nhập địa chỉ email nhận thư thử hợp lệ.'];
    }
    $cfg = mail_resolve_config($override);
    if (!$cfg['configured']) {
        return [
            'ok' => false,
            'sent' => false,
            'host' => $cfg['host'],
            'port' => $cfg['port'],
            'user' => $cfg['user'],
            'error' => 'Chưa điền đủ Máy chủ SMTP, Email gửi đi hoặc Mật khẩu ứng dụng.',
        ];
    }

    $timeStr = date('H:i:s d/m/Y');
    $safeHost = mail_esc($cfg['host']);
    $safeUser = mail_esc($cfg['user']);
    $safeFrom = mail_esc($cfg['from_name']);
    $subject = 'Kiểm tra cấu hình Email SMTP - ' . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào Quản trị viên,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Đây là email kiểm tra được gửi từ trang <strong>Cấu hình hệ thống</strong>. Nếu bạn nhận được thư này, kết nối SMTP đã hoạt động chính xác!
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Máy chủ SMTP:</td><td style="padding:8px 0;font-weight:700;">{$safeHost}:{$cfg['port']}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tài khoản gửi:</td><td style="padding:8px 0;font-weight:600;">{$safeUser}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tên hiển thị:</td><td style="padding:8px 0;">{$safeFrom}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Thời gian gửi:</td><td style="padding:8px 0;">{$timeStr}</td></tr>
      </table>
HTML;
    $html = render_email_layout('Kiểm tra cấu hình Email SMTP thành công', $body, 'green', $subject);
    $start = microtime(true);
    $err = null;
    $sent = send_app_mail($toEmail, $subject, $html, 'smtp_test', $err, array_merge($override ?: [], ['mail_enabled' => '1']));
    $latency = (int) round((microtime(true) - $start) * 1000);

    if ($sent) {
        return [
            'ok' => true,
            'sent' => true,
            'latency_ms' => $latency,
            'host' => $cfg['host'],
            'port' => $cfg['port'],
            'user' => $cfg['user'],
            'message' => "Đã gửi email kiểm tra thành công tới {$toEmail} qua {$cfg['host']}:{$cfg['port']} ({$latency}ms).",
        ];
    }
    return [
        'ok' => false,
        'sent' => false,
        'latency_ms' => $latency,
        'host' => $cfg['host'],
        'port' => $cfg['port'],
        'user' => $cfg['user'],
        'error' => $err ?: 'Không thể gửi email qua SMTP.',
    ];
}

/**
 * Gửi email thông báo cho Chủ sân (đơn mới / khách hủy đơn / đã thanh toán cọc)
 */
function send_owner_booking_email(array $booking, string $event = 'new_booking', string $reason = ''): bool
{
    $info = mail_booking_extract($booking);
    if ($info['courtId'] === '') return false;

    $owner = q_one(
        'SELECT u.id, u.email, u.full_name, u.business_name
         FROM courts c JOIN users u ON u.id = c.owner_id
         WHERE c.id = ? LIMIT 1',
        [$info['courtId']]
    );
    if (!$owner || empty($owner['email'])) return false;

    $ownerId = (int) $owner['id'];
    if (function_exists('owner_allows_notif')) {
        if ($event === 'new_booking' && !owner_allows_notif($ownerId, 'new_booking')) return false;
        if ($event === 'cancelled' && !owner_allows_notif($ownerId, 'cancel')) return false;
    }

    $ownerName = mail_esc((string) ($owner['full_name'] ?: $owner['business_name'] ?: 'Chủ sân'));
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $cust = mail_esc($info['customerName']);
    $phone = mail_esc($info['customerPhone'] ?: '—');
    $safeReason = mail_esc($reason ?: 'Khách hàng thực hiện hủy lịch');

    if ($event === 'checkin_expired') {
        $tone = 'rose';
        $subtitle = "Quá hạn check-in 30 phút · Đơn #{$info['code']} đã tự hủy";
        $subject = "Quá hạn check-in 30 phút - Đơn #{$info['code']} ({$info['courtName']})";
        $lead = "Khách hàng <strong>{$cust}</strong> không thực hiện check-in trong vòng 30 phút kể từ giờ bắt đầu. Hệ thống đã <strong>tự động chuyển đơn sang Đã hủy và mở lại khung giờ trống</strong> cho người chơi khác.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Chi tiết:</td><td style=\"padding:8px 0;font-weight:700;color:#be123c;\">{$safeReason}</td></tr>";
    } elseif ($event === 'pending_reminder') {
        $tone = 'amber';
        $waitMins = !empty($booking['created_at']) ? max(15, (int) floor((time() - strtotime((string) $booking['created_at'])) / 60)) : 15;
        $subtitle = "Nhắc xử lý đơn chờ duyệt #{$info['code']} (đã chờ {$waitMins} phút)";
        $subject = "[Nhắc nhở] Đơn mới #{$info['code']} đã chờ duyệt {$waitMins} phút - {$info['courtName']}";
        $lead = "Đơn đặt sân <strong>#{$code}</strong> của khách hàng <strong>{$cust}</strong> đã chờ xác nhận <strong>{$waitMins} phút</strong> nhưng chưa được xử lý. Vui lòng kiểm tra và duyệt hoặc từ chối sớm để tránh khách chờ lâu.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Trạng thái:</td><td style=\"padding:8px 0;font-weight:700;color:#b45309;\">Chờ xác nhận ({$waitMins} phút chưa xử lý)</td></tr>";
    } elseif ($event === 'cancelled') {
        $tone = 'rose';
        $subtitle = "Khách hủy đơn đặt sân #{$info['code']}";
        $subject = "Khách hủy đơn #{$info['code']} - {$info['courtName']}";
        $lead = "Khách hàng <strong>{$cust}</strong> vừa hủy lịch đặt sân. Khung giờ này đã được mở lại trên lịch sân.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Lý do hủy:</td><td style=\"padding:8px 0;font-weight:700;color:#be123c;\">{$safeReason}</td></tr>";
    } elseif ($event === 'deposit_paid') {
        $tone = 'green';
        $subtitle = "Đơn #{$info['code']} đã xác nhận tiền cọc";
        $subject = "Đã nhận cọc đơn #{$info['code']} - {$info['courtName']}";
        $lead = "Khách hàng <strong>{$cust}</strong> đã hoàn tất thanh toán cọc <strong>{$info['depositFmt']}</strong>. Lịch sân đã được khóa chính thức.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Đã thanh toán:</td><td style=\"padding:8px 0;font-weight:700;color:#059669;\">{$info['depositFmt']}</td></tr>";
    } else {
        $tone = 'amber';
        $subtitle = "Đơn đặt sân mới #{$info['code']} chờ duyệt";
        $subject = "Đơn đặt sân mới #{$info['code']} - {$info['courtName']}";
        $lead = "Khách hàng <strong>{$cust}</strong> vừa gửi yêu cầu đặt sân mới. Vui lòng kiểm tra và bấm duyệt để giữ sân cho khách.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Tiền cọc dự kiến:</td><td style=\"padding:8px 0;font-weight:700;color:#b45309;\">{$info['depositFmt']}</td></tr>";
    }

    $manageUrl = mail_app_link('/chu-san?tab=bookings');
    $ctaHtml = $manageUrl !== ''
        ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($manageUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Xem chi tiết</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$ownerName}</strong>,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">{$lead}</p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khách hàng:</td><td style="padding:8px 0;font-weight:600;">{$cust} ({$phone})</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày &amp; giờ chơi:</td><td style="padding:8px 0;font-weight:600;">{$info['startSlot']} ({$info['duration']} phút) · {$info['dateLabel']}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Tổng tiền sân:</td><td style="padding:8px 0;font-weight:700;">{$info['totalFmt']}</td></tr>
        {$extraRow}
      </table>
      {$ctaHtml}
HTML;

    $html = render_email_layout($subtitle, $body, $tone, $subject);
    $skipAdminCopy = in_array($event, ['checkin_expired', 'pending_reminder'], true);
    return queue_app_mail((string) $owner['email'], $subject . ' - ' . SITE_NAME, $html, ($info['code'] ?: 'booking') . "_owner_{$event}", '', $skipAdminCopy);
}

/**
 * Gửi email nhắc Khách hàng khi đến khung giờ mở check-in (trước giờ chơi 30 phút)
 */
function send_checkin_reminder_email(array $booking): bool
{
    $info = mail_booking_extract($booking);
    if ($info['customerEmail'] === '') return false;

    $win = function_exists('booking_checkin_window') ? booking_checkin_window($booking) : null;
    $openClock = $win ? mail_esc($win['openClock']) : mail_esc($info['startSlot']);
    $closeClock = $win ? mail_esc($win['closeClock']) : mail_esc($info['startSlot']);
    $name = mail_esc($info['customerName']);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $address = mail_esc((string) ($info['courtAddress'] ?? ($booking['court_address'] ?? ($booking['area'] ?? 'TP. Buôn Ma Thuột, Đắk Lắk'))));
    $qrBox = render_mail_checkin_qr_box($booking);
    $detailUrl = mail_app_link('/don-dat-san/' . $info['code'] . '?ve=1');
    $ctaHtml = $detailUrl !== ''
        ? "<div style=\"margin-top:20px;text-align:center;\"><a href=\"" . mail_esc($detailUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:700;\">Xem chi tiết</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Đã đến khung giờ mở check-in cho lịch đặt sân của bạn tại <strong>{$court}</strong>. Vui lòng mang mã QR bên dưới đến quầy để nhận sân.
      </p>
      <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:14px 16px;margin-bottom:18px;font-size:13px;line-height:1.6;color:#92400e;">
        <strong>Lưu ý thời gian check-in:</strong><br>
        • Khung giờ check-in hợp lệ: <strong>{$openClock} – {$closeClock}</strong> ngày <strong>{$info['dateLabel']}</strong> (trước giờ chơi 30 phút, muộn tối đa 30 phút).<br>
        • Sau <strong>{$closeClock}</strong> nếu bạn chưa check-in, hệ thống sẽ <strong>tự động hủy đơn</strong> và mở lại khung giờ trống cho người chơi khác.
      </div>
      {$qrBox}
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Địa chỉ:</td><td style="padding:8px 0;">{$address}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Giờ chơi:</td><td style="padding:8px 0;font-weight:700;">{$info['startSlot']} ({$info['duration']} phút) · {$info['dateLabel']}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Hạn chót check-in:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">{$closeClock} · {$info['dateLabel']}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $subject = "Đã mở check-in đơn #{$info['code']} ({$openClock} – {$closeClock}) - " . SITE_NAME;
    $html = render_email_layout("Nhắc check-in nhận sân · #{$info['code']}", $body, 'green', $subject);
    return queue_app_mail($info['customerEmail'], $subject, $html, ($info['code'] ?: 'booking') . '_checkin_reminder', '', true);
}

/**
 * Gửi email thông báo cho Khách hàng khi đơn bị tự động hủy do quá hạn check-in 30 phút
 */
function send_checkin_expired_customer_email(array $booking, string $reason = ''): bool
{
    $info = mail_booking_extract($booking);
    if ($info['customerEmail'] === '') return false;

    $win = function_exists('booking_checkin_window') ? booking_checkin_window($booking) : null;
    $closeClock = $win ? mail_esc($win['closeClock']) : mail_esc($info['startSlot']);
    $name = mail_esc($info['customerName']);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $safeReason = mail_esc($reason ?: "Quá thời hạn check-in 30 phút sau giờ bắt đầu (hạn cuối {$closeClock}).");
    $detailUrl = mail_app_link('/don-dat-san/' . $info['code']);
    $ctaHtml = $detailUrl !== ''
        ? "<div style=\"margin-top:20px;text-align:center;\"><a href=\"" . mail_esc($detailUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-size:13px;font-weight:700;\">Xem chi tiết</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Đơn đặt sân <strong>#{$code}</strong> của bạn tại <strong>{$court}</strong> đã quá thời hạn check-in (muộn quá 30 phút so với giờ bắt đầu) nên hệ thống đã <strong>tự động hủy đơn và mở lại khung giờ trống</strong>.
      </p>
      <div style="background-color:#fff1f2;border:1px solid #fecdd3;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;color:#9f1239;line-height:1.5;">
        <strong>Lý do hủy tự động:</strong> {$safeReason}
      </div>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Giờ chơi:</td><td style="padding:8px 0;font-weight:600;">{$info['startSlot']} ({$info['duration']} phút) · {$info['dateLabel']}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Hạn chót check-in:</td><td style="padding:8px 0;font-weight:700;color:#be123c;">{$closeClock} · {$info['dateLabel']}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Tổng tiền đơn:</td><td style="padding:8px 0;font-weight:700;">{$info['totalFmt']}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $subject = "Đơn #{$info['code']} đã tự hủy do quá hạn check-in 30 phút - " . SITE_NAME;
    $html = render_email_layout("Hết hạn check-in · Đơn #{$info['code']}", $body, 'rose', $subject);
    return queue_app_mail($info['customerEmail'], $subject, $html, ($info['code'] ?: 'booking') . '_checkin_expired_customer', '', true);
}

/**
 * Gửi email thông báo cho Quản trị viên khi có đơn tự động hủy do khách quá hạn check-in 30 phút
 */
function send_checkin_expired_admin_email(array $booking, string $reason = ''): bool
{
    $recipients = mail_admin_recipients();
    if (!$recipients) return false;

    $info = mail_booking_extract($booking);
    $win = function_exists('booking_checkin_window') ? booking_checkin_window($booking) : null;
    $closeClock = $win ? mail_esc($win['closeClock']) : mail_esc($info['startSlot']);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $cust = mail_esc($info['customerName']);
    $phone = mail_esc($info['customerPhone'] ?: '—');
    $custEmail = mail_esc($info['customerEmail'] ?: '—');
    $safeReason = mail_esc($reason ?: "Khách không check-in trong vòng 30 phút sau giờ bắt đầu (hạn cuối {$closeClock}).");

    $ownerName = '—';
    if ($info['courtId'] !== '') {
        $ownerRow = q_one('SELECT u.full_name, u.business_name FROM courts c JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1', [$info['courtId']]);
        if ($ownerRow) {
            $ownerName = mail_esc((string) ($ownerRow['business_name'] ?: $ownerRow['full_name'] ?: '—'));
        }
    }

    $manageUrl = mail_app_link('/quan-tri?tab=bookings');
    $ctaHtml = $manageUrl !== ''
        ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($manageUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Xem chi tiết</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>Quản trị viên</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Hệ thống vừa <strong>tự động hủy đơn #{$code}</strong> do khách hàng quá thời hạn check-in 30 phút mà chưa đến nhận sân. Khung giờ đã được mở lại trên hệ thống.
      </p>
      <div style="background-color:#fff1f2;border:1px solid #fecdd3;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;color:#9f1239;line-height:1.5;">
        <strong>Chi tiết sự kiện:</strong> {$safeReason}
      </div>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#be123c;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Cơ sở / Sân:</td><td style="padding:8px 0;font-weight:700;">{$court} ({$ownerName})</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khách hàng:</td><td style="padding:8px 0;font-weight:600;">{$cust} · {$phone} · {$custEmail}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày &amp; giờ chơi:</td><td style="padding:8px 0;font-weight:600;">{$info['startSlot']} ({$info['duration']} phút) · {$info['dateLabel']}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Hạn chót check-in:</td><td style="padding:8px 0;font-weight:700;color:#be123c;">{$closeClock} · {$info['dateLabel']}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Tổng tiền / Cọc:</td><td style="padding:8px 0;font-weight:700;">{$info['totalFmt']} · Cọc: {$info['depositFmt']}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $subject = "[Quản trị] Đơn #{$info['code']} tự hủy do quá hạn check-in 30 phút - " . SITE_NAME;
    $html = render_email_layout("Cảnh báo quá hạn check-in · #{$info['code']}", $body, 'rose', $subject);
    $ok = false;
    foreach ($recipients as $admEmail) {
        if (queue_app_mail($admEmail, $subject, $html, ($info['code'] ?: 'booking') . '_checkin_expired_admin', '', true)) {
            $ok = true;
        }
    }
    return $ok;
}

/**
 * Gửi email nhắc nhở Quản trị viên khi có đơn mới chờ duyệt quá 15 phút chưa được xử lý
 */
function send_pending_booking_reminder_admin_email(array $booking): bool
{
    $recipients = mail_admin_recipients();
    if (!$recipients) return false;

    $info = mail_booking_extract($booking);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $cust = mail_esc($info['customerName']);
    $phone = mail_esc($info['customerPhone'] ?: '—');
    $custEmail = mail_esc($info['customerEmail'] ?: '—');
    $waitMins = !empty($booking['created_at']) ? max(15, (int) floor((time() - strtotime((string) $booking['created_at'])) / 60)) : 15;
    $createdLabel = !empty($booking['created_at']) ? date('H:i d/m/Y', strtotime((string) $booking['created_at'])) : '—';

    $ownerName = '—';
    if ($info['courtId'] !== '') {
        $ownerRow = q_one('SELECT u.full_name, u.business_name FROM courts c JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1', [$info['courtId']]);
        if ($ownerRow) {
            $ownerName = mail_esc((string) ($ownerRow['business_name'] ?: $ownerRow['full_name'] ?: '—'));
        }
    }

    $manageUrl = mail_app_link('/quan-tri?tab=bookings');
    $ctaHtml = $manageUrl !== ''
        ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($manageUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Xem chi tiết</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>Quản trị viên</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Đơn đặt sân mới <strong>#{$code}</strong> tại <strong>{$court}</strong> đã chờ duyệt <strong>{$waitMins} phút</strong> (tạo lúc {$createdLabel}) nhưng chủ sân/quản trị viên vẫn chưa xử lý. Vui lòng kiểm tra và đôn đốc xử lý kịp thời.
      </p>
      <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;color:#92400e;line-height:1.5;">
        <strong>Cảnh báo quá hạn phản hồi 15 phút:</strong> Đơn vẫn đang ở trạng thái <strong>Chờ xác nhận</strong>.
      </div>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:140px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Cơ sở / Sân:</td><td style="padding:8px 0;font-weight:700;">{$court} ({$ownerName})</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khách hàng:</td><td style="padding:8px 0;font-weight:600;">{$cust} · {$phone} · {$custEmail}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Ngày &amp; giờ chơi:</td><td style="padding:8px 0;font-weight:600;">{$info['startSlot']} ({$info['duration']} phút) · {$info['dateLabel']}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Thời điểm đặt:</td><td style="padding:8px 0;font-weight:600;">{$createdLabel} (đã chờ {$waitMins} phút)</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Tổng tiền / Cọc:</td><td style="padding:8px 0;font-weight:700;">{$info['totalFmt']} · Cọc dự kiến: {$info['depositFmt']}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $subject = "[Quản trị] Nhắc duyệt đơn mới #{$info['code']} (đã chờ {$waitMins} phút) - " . SITE_NAME;
    $html = render_email_layout("Nhắc xử lý đơn mới · #{$info['code']}", $body, 'amber', $subject);
    $ok = false;
    foreach ($recipients as $admEmail) {
        if (queue_app_mail($admEmail, $subject, $html, ($info['code'] ?: 'booking') . '_pending_reminder_admin', '', true)) {
            $ok = true;
        }
    }
    return $ok;
}

/**
 * Gửi email thông báo đã hoàn tiền cọc cho Khách hàng
 */
function send_booking_refund_email(array $booking, int $amount, string $methodLabel, string $note = ''): bool
{
    $info = mail_booking_extract($booking);
    if ($info['customerEmail'] === '') return false;

    $name = mail_esc($info['customerName']);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $amountFmt = number_format($amount, 0, ',', '.') . 'đ';
    $safeMethod = mail_esc($methodLabel);
    $safeNote = mail_esc($note);
    $noteRow = $safeNote !== ''
        ? "<tr><td style=\"padding:8px 0;color:#64748b;\">Ghi chú:</td><td style=\"padding:8px 0;color:#334155;\">{$safeNote}</td></tr>"
        : '';

    $subject = "Đã hoàn tiền cọc đơn #{$info['code']} - " . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
        Chủ sân đã xác nhận hoàn trả tiền cọc cho đơn đặt sân đã hủy của bạn với thông tin như sau:
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Mã đơn:</td><td style="padding:8px 0;font-weight:700;color:#059669;">#{$code}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Sân:</td><td style="padding:8px 0;font-weight:700;">{$court}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Số tiền đã hoàn:</td><td style="padding:8px 0;font-weight:800;color:#059669;">{$amountFmt}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Hình thức:</td><td style="padding:8px 0;font-weight:600;">{$safeMethod}</td></tr>
        {$noteRow}
      </table>
HTML;

    $html = render_email_layout("Đã hoàn cọc đơn #{$info['code']}", $body, 'green', $subject);
    return queue_app_mail($info['customerEmail'], $subject, $html, ($info['code'] ?: 'booking') . '_refund');
}

/**
 * Gửi email xác nhận đã tiếp nhận hồ sơ đăng ký chủ sân
 */
function send_owner_request_submitted_email(array $req): bool
{
    $toEmail = trim((string) ($req['email'] ?? $req['user_email'] ?? ''));
    if ($toEmail === '') return false;

    $contactName = mail_esc((string) ($req['contactName'] ?? $req['contact_name'] ?? 'Quý đối tác'));
    $business = mail_esc((string) ($req['businessName'] ?? $req['business_name'] ?? 'Cơ sở thể thao'));
    $address = mail_esc((string) ($req['address'] ?? ''));
    $phone = mail_esc((string) ($req['phone'] ?? ''));
    $sports = mail_esc((string) ($req['sportsLabel'] ?? $req['sports'] ?? 'Thể thao'));
    $count = (int) ($req['courtCount'] ?? $req['court_count'] ?? 1);
    $reqId = (string) ($req['id'] ?? 'owner_req');

    $subject = 'Đã tiếp nhận hồ sơ đăng ký chủ sân - ' . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$contactName}</strong>,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
        Hệ thống đã tiếp nhận yêu cầu đăng ký đối tác chủ sân cho cơ sở <strong>{$business}</strong>. Quản trị viên sẽ kiểm tra thông tin và phản hồi qua email ngay khi duyệt.
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Tên cơ sở / sân:</td><td style="padding:8px 0;font-weight:700;">{$business}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Loại hình &amp; số sân:</td><td style="padding:8px 0;font-weight:600;">{$sports} · {$count} sân</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Số điện thoại:</td><td style="padding:8px 0;font-weight:600;">{$phone}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Địa chỉ:</td><td style="padding:8px 0;">{$address}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Trạng thái:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">Đang chờ quản trị viên xét duyệt</td></tr>
      </table>
HTML;

    $html = render_email_layout('Tiếp nhận đăng ký đối tác chủ sân', $body, 'amber', $subject);
    return queue_app_mail($toEmail, $subject, $html, $reqId . '_submitted');
}

/**
 * Gửi email thông báo cho Quản trị viên khi có hồ sơ đăng ký chủ sân mới
 */
function send_owner_request_admin_email(array $req): bool
{
    $recipients = mail_admin_recipients();
    if (!$recipients) return false;

    $contactName = mail_esc((string) ($req['contactName'] ?? $req['contact_name'] ?? ''));
    $business = mail_esc((string) ($req['businessName'] ?? $req['business_name'] ?? ''));
    $address = mail_esc((string) ($req['address'] ?? ''));
    $phone = mail_esc((string) ($req['phone'] ?? ''));
    $sports = mail_esc((string) ($req['sportsLabel'] ?? $req['sports'] ?? ''));
    $count = (int) ($req['courtCount'] ?? $req['court_count'] ?? 1);
    $reqId = (string) ($req['id'] ?? 'owner_req');
    $reviewUrl = mail_app_link('/quan-tri?tab=accounts&sub=owners');
    $ctaHtml = $reviewUrl !== ''
        ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($reviewUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Xem &amp; duyệt hồ sơ ngay</a></div>"
        : '';

    $subject = 'Hồ sơ đăng ký chủ sân mới: ' . ($req['businessName'] ?? $req['business_name'] ?? '') . ' - ' . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào Quản trị viên,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
        Có một hồ sơ đăng ký làm chủ sân mới vừa được gửi lên hệ thống và đang chờ xét duyệt:
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Tên cơ sở:</td><td style="padding:8px 0;font-weight:700;">{$business}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Người liên hệ:</td><td style="padding:8px 0;font-weight:600;">{$contactName} ({$phone})</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Loại hình &amp; số sân:</td><td style="padding:8px 0;">{$sports} · {$count} sân</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Địa chỉ:</td><td style="padding:8px 0;">{$address}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $html = render_email_layout('Hồ sơ đăng ký chủ sân mới', $body, 'amber', $subject);
    $sent = false;
    foreach ($recipients as $idx => $to) {
        $ok = queue_app_mail($to, $subject, $html, $idx === 0 ? ($reqId . '_admin') : '', '', true);
        $sent = $sent || $ok;
    }
    return $sent;
}

/**
 * Gửi email thông báo kết quả duyệt đăng ký chủ sân (Thành công / Từ chối)
 */
function send_owner_request_result_email(array $req, bool $approved, string $note = ''): bool
{
    $toEmail = trim((string) ($req['email'] ?? $req['user_email'] ?? ''));
    if ($toEmail === '') return false;

    $rawBusiness = (string) ($req['businessName'] ?? $req['business_name'] ?? 'Cơ sở thể thao');
    $contactName = mail_esc((string) ($req['contactName'] ?? $req['contact_name'] ?? 'Quý đối tác'));
    $business = mail_esc($rawBusiness);
    $address = mail_esc((string) ($req['address'] ?? ''));
    $reqId = (string) ($req['id'] ?? 'owner_req');
    $safeNote = mail_esc($note);

    if ($approved) {
        $tone = 'green';
        $subtitle = 'Đăng ký chủ sân thành công!';
        $subject = "Chúc mừng! Đăng ký chủ sân {$rawBusiness} thành công - " . SITE_NAME;
        $ownerUrl = mail_app_link('/chu-san');
        $ctaHtml = $ownerUrl !== ''
            ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($ownerUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Mở Kênh Chủ Sân ngay</a></div>"
            : '';
        $lead = "Chúc mừng! Hồ sơ đăng ký cơ sở <strong>{$business}</strong> của bạn đã được quản trị viên phê duyệt. Tài khoản của bạn đã được nâng cấp lên <strong>Chủ sân</strong> và sân đầu tiên đã được khởi tạo sẵn trên hệ thống.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Trạng thái:</td><td style=\"padding:8px 0;font-weight:700;color:#059669;\">Đã duyệt · Sẵn sàng nhận đơn</td></tr>";
    } else {
        $tone = 'rose';
        $subtitle = 'Hồ sơ đăng ký chủ sân chưa được duyệt';
        $subject = 'Kết quả xét duyệt đăng ký chủ sân - ' . SITE_NAME;
        $retryUrl = mail_app_link('/dang-ky-chu-san');
        $ctaHtml = $retryUrl !== ''
            ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($retryUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Cập nhật &amp; gửi lại hồ sơ</a></div>"
            : '';
        $lead = "Rất tiếc, hồ sơ đăng ký cơ sở <strong>{$business}</strong> chưa đáp ứng yêu cầu ở lần xét duyệt này. Bạn vui lòng xem lý do bên dưới, chỉnh sửa và gửi lại.";
        $extraRow = "<tr><td style=\"padding:8px 0;color:#64748b;\">Lý do chưa duyệt:</td><td style=\"padding:8px 0;font-weight:700;color:#be123c;\">" . ($safeNote ?: 'Thông tin chưa đầy đủ') . "</td></tr>";
    }

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$contactName}</strong>,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">{$lead}</p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:150px;">Tên cơ sở:</td><td style="padding:8px 0;font-weight:700;">{$business}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Địa chỉ:</td><td style="padding:8px 0;">{$address}</td></tr>
        {$extraRow}
      </table>
      {$ctaHtml}
HTML;

    $html = render_email_layout($subtitle, $body, $tone, $subject);
    $suffix = $approved ? 'approved' : 'rejected';
    return queue_app_mail($toEmail, $subject, $html, "{$reqId}_{$suffix}");
}

/**
 * Gửi email xác nhận cho khách hàng khi gửi yêu cầu từ trang Liên hệ
 */
function send_contact_received_email(array $contact): bool
{
    $toEmail = trim((string) ($contact['email'] ?? ''));
    if ($toEmail === '' || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) return false;

    $name = mail_esc((string) ($contact['name'] ?? 'Quý khách'));
    $phone = mail_esc((string) ($contact['phone'] ?? '—'));
    $topic = mail_esc((string) ($contact['topic'] ?? 'Yêu cầu hỗ trợ'));
    $message = nl2br(mail_esc((string) ($contact['message'] ?? '')));
    $id = (int) ($contact['id'] ?? 0);

    $subject = 'Đã tiếp nhận yêu cầu liên hệ - ' . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Cảm ơn bạn đã liên hệ với <strong>Đặt Sân BMT 24H</strong>. Chúng tôi đã tiếp nhận yêu cầu của bạn và sẽ phản hồi trong vòng 2 giờ làm việc.
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:130px;">Chủ đề:</td><td style="padding:8px 0;font-weight:700;">{$topic}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Số điện thoại:</td><td style="padding:8px 0;">{$phone}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;vertical-align:top;">Nội dung:</td><td style="padding:8px 0;line-height:1.6;color:#334155;">{$message}</td></tr>
      </table>
HTML;
    $html = render_email_layout('Đã tiếp nhận yêu cầu liên hệ', $body, 'green', $subject);
    return queue_app_mail($toEmail, $subject, $html, "contact_{$id}_received");
}

/**
 * Gửi email thông báo cho Quản trị viên khi có đơn liên hệ mới từ khách hàng
 */
function send_contact_admin_email(array $contact): bool
{
    $recipients = mail_admin_recipients();
    if (!$recipients) return false;

    $rawName = (string) ($contact['name'] ?? 'Khách hàng');
    $rawTopic = (string) ($contact['topic'] ?? 'Yêu cầu hỗ trợ');
    $rawEmail = trim((string) ($contact['email'] ?? ''));
    $name = mail_esc($rawName);
    $phone = mail_esc((string) ($contact['phone'] ?: 'Chưa cung cấp'));
    $email = mail_esc($rawEmail ?: '—');
    $topic = mail_esc($rawTopic);
    $message = nl2br(mail_esc((string) ($contact['message'] ?? '')));
    $id = (int) ($contact['id'] ?? 0);

    $manageUrl = mail_app_link('/quan-tri?tab=moderation&sub=contacts');
    $ctaHtml = $manageUrl !== ''
        ? "<div style=\"margin-top:20px;\"><a href=\"" . mail_esc($manageUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:700;\">Xem &amp; phản hồi trong Quản trị</a></div>"
        : '';

    $subject = "Liên hệ mới từ {$rawName}: {$rawTopic} - " . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào Quản trị viên,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Có một yêu cầu liên hệ mới vừa được khách hàng gửi qua trang <strong>Liên hệ</strong>:
      </p>
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:130px;">Khách hàng:</td><td style="padding:8px 0;font-weight:700;">{$name}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Số điện thoại:</td><td style="padding:8px 0;font-weight:600;">{$phone}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Email:</td><td style="padding:8px 0;">{$email}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Chủ đề:</td><td style="padding:8px 0;font-weight:700;color:#b45309;">{$topic}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;vertical-align:top;">Nội dung:</td><td style="padding:8px 0;line-height:1.6;color:#334155;">{$message}</td></tr>
      </table>
      {$ctaHtml}
HTML;

    $html = render_email_layout('Yêu cầu liên hệ mới từ khách hàng', $body, 'amber', $subject);
    $sent = false;
    $idx = 0;
    foreach ($recipients as $to) {
        $ok = queue_app_mail($to, $subject, $html, $idx === 0 ? "contact_{$id}_admin" : '', $rawEmail, true);
        $sent = $sent || $ok;
        $idx++;
    }
    return $sent;
}

/**
 * Gửi email phản hồi của Quản trị viên tới khách hàng đã gửi đơn liên hệ
 */
function send_contact_reply_email(array $contact, string $replyText, string $adminName = 'Đội ngũ hỗ trợ', ?string &$errorOut = null): bool
{
    $toEmail = trim((string) ($contact['email'] ?? ''));
    if ($toEmail === '' || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        $errorOut = 'Khách hàng không có địa chỉ email hợp lệ.';
        return false;
    }

    $rawTopic = (string) ($contact['topic'] ?? 'Yêu cầu hỗ trợ');
    $name = mail_esc((string) ($contact['name'] ?? 'Quý khách'));
    $topic = mail_esc($rawTopic);
    $origMsg = nl2br(mail_esc((string) ($contact['message'] ?? '')));
    $replyHtml = nl2br(mail_esc($replyText));
    $safeAdmin = mail_esc($adminName ?: 'Đội ngũ hỗ trợ');
    $id = (int) ($contact['id'] ?? 0);

    $subject = "Phản hồi: {$rawTopic} - " . SITE_NAME;
    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
        Cảm ơn bạn đã gửi yêu cầu liên hệ về chủ đề <strong>{$topic}</strong>. Dưới đây là phản hồi từ <strong>{$safeAdmin}</strong>:
      </p>
      <div style="background-color:#f0fdf4;border-left:4px solid #059669;border-radius:8px;padding:14px 16px;margin:0 0 18px;font-size:14px;line-height:1.65;color:#14532d;">
        {$replyHtml}
      </div>
      <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;font-size:12px;color:#64748b;">
        <p style="margin:0 0 6px;font-weight:700;color:#475569;">Nội dung yêu cầu ban đầu của bạn:</p>
        <p style="margin:0;line-height:1.55;">{$origMsg}</p>
      </div>
HTML;
    $html = render_email_layout('Phản hồi yêu cầu liên hệ', $body, 'green', $subject);
    return send_app_mail($toEmail, $subject, $html, "contact_{$id}_reply", $errorOut);
}

/**
 * Gửi email mời Khách hàng đánh giá 1-click sau khi hoàn thành lượt chơi.
 */
function send_review_invite_email(array $booking): bool
{
    $info = mail_booking_extract($booking);
    if ($info['customerEmail'] === '') return false;

    $name = mail_esc($info['customerName']);
    $code = mail_esc($info['code']);
    $court = mail_esc($info['courtName']);
    $token = function_exists('booking_review_token') ? booking_review_token($booking) : '';
    $baseReviewPath = '/don-dat-san/' . $info['code'] . '?danh-gia=1' . ($token !== '' ? '&rsig=' . urlencode($token) : '');
    $ctaUrl = mail_app_link($baseReviewPath . '&stars=5#review-card');

    $starLabels = [
        1 => '1 ★',
        2 => '2 ★',
        3 => '3 ★',
        4 => '4 ★',
        5 => '5 ★',
    ];
    $starButtonsHtml = '';
    foreach ($starLabels as $starVal => $starText) {
        $href = mail_app_link($baseReviewPath . '&stars=' . $starVal . '#review-card');
        if ($href === '') continue;
        $isTop = $starVal === 5;
        $bg = $isTop ? '#059669' : '#fffbeb';
        $bd = $isTop ? '#059669' : '#fde68a';
        $fg = $isTop ? '#ffffff' : '#b45309';
        $starButtonsHtml .= '<td style="padding:4px;"><a href="' . mail_esc($href) . '" style="display:inline-block;background-color:' . $bg . ';border:1px solid ' . $bd . ';color:' . $fg . ';text-decoration:none;padding:9px 12px;border-radius:8px;font-size:13px;font-weight:700;white-space:nowrap;">' . $starText . '</a></td>';
    }

    $ctaHtml = $ctaUrl !== ''
        ? "<div style=\"margin-top:18px;text-align:center;\"><a href=\"" . mail_esc($ctaUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:700;\">Viết đánh giá ngay →</a></div>"
        : '';

    $body = <<<HTML
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Cảm ơn bạn vừa hoàn thành lượt chơi tại <strong>{$court}</strong> (mã đơn <strong style="color:#059669;">#{$code}</strong> · {$info['startSlot']} ngày {$info['dateLabel']}).
        Đánh giá của bạn giúp chủ sân cải thiện chất lượng mặt sân, ánh sáng và hỗ trợ người chơi khác chọn sân chuẩn xác hơn.
      </p>
      <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:18px;text-align:center;">
        <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#0f172a;">Chọn nhanh mức độ hài lòng của bạn:</p>
        <table role="presentation" align="center" style="border-collapse:collapse;margin:0 auto;">
          <tr>{$starButtonsHtml}</tr>
        </table>
        <p style="margin:10px 0 0;font-size:11px;color:#64748b;">Bấm vào số sao bất kỳ để mở thẳng khung đánh giá chỉ trong 1 chạm.</p>
      </div>
      {$ctaHtml}
HTML;

    $subject = "Bạn thấy {$info['courtName']} hôm nay thế nào? (Đơn #{$info['code']}) - " . SITE_NAME;
    $html = render_email_layout("Mời đánh giá lượt chơi · #{$info['code']}", $body, 'green', $subject);
    return queue_app_mail($info['customerEmail'], $subject, $html, ($info['code'] ?: 'booking') . '_review_invite', '', true);
}

/**
 * Gửi email thông báo cho Chủ sân và Quản trị viên ngay khi khách hàng gửi đánh giá sân.
 */
function send_review_submitted_emails(array $review, array $booking, array $court = []): array
{
    $info = mail_booking_extract($booking);
    $rating = max(1, min(5, (int) ($review['rating'] ?? 5)));
    $starsStr = str_repeat('★', $rating) . str_repeat('☆', 5 - $rating);
    $tone = $rating <= 2 ? 'rose' : ($rating === 3 ? 'amber' : 'green');
    $starColor = $rating <= 2 ? '#e11d48' : ($rating === 3 ? '#d97706' : '#059669');

    $reviewId = (string) ($review['id'] ?? uid('rv-'));
    $courtId = (string) ($court['id'] ?? $booking['court_id'] ?? $info['courtId'] ?? '');
    $courtNameRaw = (string) ($court['name'] ?? $info['courtName'] ?? 'Sân thể thao');
    $reviewerRaw = (string) ($review['customer_name'] ?? $review['customerName'] ?? $info['customerName'] ?? 'Khách hàng');
    $commentRaw = (string) ($review['comment'] ?? '');
    $bookingLabelRaw = (string) ($review['booking_label'] ?? $review['bookingLabel'] ?? ($info['startSlot'] . ' · ' . $info['dateLabel']));
    $tags = $review['tags'] ?? [];
    if (is_string($tags)) $tags = json_decode($tags, true) ?: [];
    if (!is_array($tags)) $tags = [];

    $courtName = mail_esc($courtNameRaw);
    $reviewer = mail_esc($reviewerRaw);
    $code = mail_esc($info['code']);
    $bookingLabel = mail_esc($bookingLabelRaw);
    $commentHtml = nl2br(mail_esc($commentRaw));
    $tagsHtml = '';
    if ($tags) {
        $pills = [];
        foreach ($tags as $t) {
            $t = trim((string) $t);
            if ($t === '') continue;
            $pills[] = '<span style="display:inline-block;margin:2px 4px 2px 0;padding:3px 9px;border-radius:999px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:11px;font-weight:600;">' . mail_esc($t) . '</span>';
        }
        if ($pills) {
            $tagsHtml = '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;vertical-align:top;">Điểm nổi bật:</td><td style="padding:8px 0;">' . implode('', $pills) . '</td></tr>';
        }
    }

    $summaryTable = <<<HTML
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:13px;margin:14px 0;">
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;width:135px;">Sân thể thao:</td><td style="padding:8px 0;font-weight:700;color:#0f172a;">{$courtName}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Khách đánh giá:</td><td style="padding:8px 0;font-weight:600;">{$reviewer}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Mã đơn &amp; giờ chơi:</td><td style="padding:8px 0;">#{$code} · {$bookingLabel}</td></tr>
        <tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px 0;color:#64748b;">Số sao:</td><td style="padding:8px 0;font-weight:800;font-size:15px;color:{$starColor};">{$starsStr} ({$rating}/5)</td></tr>
        {$tagsHtml}
        <tr><td style="padding:8px 0;color:#64748b;vertical-align:top;">Nội dung nhận xét:</td><td style="padding:8px 0;line-height:1.6;color:#334155;">"{$commentHtml}"</td></tr>
      </table>
HTML;

    $result = ['owner' => false, 'admin' => false];
    $ownerSentEmailLower = '';

    // 1. Gửi email cho Chủ sân
    $owner = null;
    if (!empty($court['owner_id'])) {
        $owner = q_one('SELECT id, email, full_name, business_name FROM users WHERE id = ? LIMIT 1', [(int) $court['owner_id']]);
    } elseif ($courtId !== '') {
        $owner = q_one(
            'SELECT u.id, u.email, u.full_name, u.business_name FROM courts c JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1',
            [$courtId]
        );
    }
    if ($owner && !empty($owner['email'])) {
        $ownerId = (int) $owner['id'];
        $allowOwner = !function_exists('owner_allows_notif') || owner_allows_notif($ownerId, 'review');
        if ($allowOwner) {
            $ownerName = mail_esc((string) ($owner['full_name'] ?: $owner['business_name'] ?: 'Chủ sân'));
            $ownerUrl = mail_app_link('/chu-san?tab=customers&sub=reviews');
            $ownerCta = $ownerUrl !== ''
                ? "<div style=\"margin-top:18px;text-align:center;\"><a href=\"" . mail_esc($ownerUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-size:13px;font-weight:700;\">Xem &amp; phản hồi đánh giá →</a></div>"
                : '';
            $ownerSubject = "Đánh giá mới {$rating}★ tại {$courtNameRaw} từ {$reviewerRaw} - " . SITE_NAME;
            $ownerBody = <<<HTML
              <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>{$ownerName}</strong>,</p>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
                Khách hàng <strong>{$reviewer}</strong> vừa gửi đánh giá <strong>{$rating}/5 sao</strong> cho sân <strong>{$courtName}</strong>.
                Bạn có thể phản hồi công khai đánh giá này trong Kênh chủ sân để tăng uy tín cho cơ sở.
              </p>
              {$summaryTable}
              {$ownerCta}
HTML;
            $ownerHtml = render_email_layout("Đánh giá mới {$rating}★ · {$courtNameRaw}", $ownerBody, $tone, $ownerSubject);
            $result['owner'] = queue_app_mail((string) $owner['email'], $ownerSubject, $ownerHtml, $reviewId . '_owner_review', '', true);
            if ($result['owner'] && !mail_is_dummy_address((string) $owner['email'])) {
                $ownerSentEmailLower = strtolower(trim((string) $owner['email']));
            }
        }
    }

    // 2. Gửi email cho Quản trị viên (Admin)
    $adminMap = [];
    foreach (mail_admin_recipients() as $em) {
        $adminMap[strtolower($em)] = $em;
    }
    if (function_exists('q_all')) {
        try {
            $admins = q_all(
                "SELECT u.email, a.role_key, r.permissions
                 FROM users u
                 LEFT JOIN admin_role_assignments a ON a.user_id = u.id
                 LEFT JOIN admin_roles r ON r.`key` = a.role_key
                 WHERE u.role = 'admin' AND u.status = 'active' AND u.email <> ''"
            );
            foreach ($admins as $adm) {
                $em = trim((string) ($adm['email'] ?? ''));
                if ($em === '' || !filter_var($em, FILTER_VALIDATE_EMAIL) || mail_is_dummy_address($em)) continue;
                $roleKey = (string) ($adm['role_key'] ?? '');
                if ($roleKey !== '' && $roleKey !== 'super_admin') {
                    $perms = jd($adm['permissions'] ?? '[]');
                    if ($perms && !in_array('moderation', $perms, true)) continue;
                }
                $adminMap[strtolower($em)] = $em;
            }
        } catch (Throwable $e) {}
    }

    if ($ownerSentEmailLower !== '' && isset($adminMap[$ownerSentEmailLower]) && count($adminMap) > 1) {
        unset($adminMap[$ownerSentEmailLower]);
    }

    $adminRecipients = array_values($adminMap);
    if ($adminRecipients) {
        $adminUrl = mail_app_link('/quan-tri?tab=moderation');
        $adminCta = $adminUrl !== ''
            ? "<div style=\"margin-top:18px;text-align:center;\"><a href=\"" . mail_esc($adminUrl) . "\" style=\"display:inline-block;background-color:#059669;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-size:13px;font-weight:700;\">Kiểm duyệt đánh giá trong Quản trị →</a></div>"
            : '';
        $adminSubject = "[Đánh giá {$rating}★] {$reviewerRaw} vừa đánh giá {$courtNameRaw} - " . SITE_NAME;
        $adminBody = <<<HTML
          <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>Quản trị viên</strong>,</p>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
            Hệ thống vừa ghi nhận một đánh giá mới <strong>{$rating}/5 sao</strong> từ khách hàng <strong>{$reviewer}</strong> cho sân <strong>{$courtName}</strong>.
          </p>
          {$summaryTable}
          {$adminCta}
HTML;
        $adminHtml = render_email_layout("Thông báo đánh giá mới · {$rating}★", $adminBody, $tone, $adminSubject);
        foreach ($adminRecipients as $idx => $to) {
            if ($ownerSentEmailLower !== '' && strtolower($to) === $ownerSentEmailLower) {
                $result['admin'] = true;
                continue;
            }
            $ok = queue_app_mail($to, $adminSubject, $adminHtml, $idx === 0 ? ($reviewId . '_admin_review') : '', '', true);
            if ($ok) $result['admin'] = true;
        }
    }

    return $result;
}
