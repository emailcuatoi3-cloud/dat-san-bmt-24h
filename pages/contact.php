<?php
/**
 * LIÊN HỆ — form gửi bằng POST thuần (PHP xử lý, lưu vào bảng contact_messages),
 * sau đó chuyển hướng lại trang (mẫu Post/Redirect/Get) để tránh gửi trùng khi F5.
 */
$status = $_GET['gui'] ?? '';
$error = '';
$u = current_user();
$old = [
    'full_name' => trim((string) ($u['full_name'] ?? '')),
    'phone' => trim((string) ($u['phone'] ?? '')),
    'email' => trim((string) ($u['email'] ?? '')),
    'subject' => '',
    'message' => '',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($old as $k => $v) $old[$k] = trim((string) ($_POST[$k] ?? ''));
    if (trim((string) ($_POST['website_alt'] ?? '')) !== '') redirect('/lien-he?gui=ok'); // bẫy chống spam
    if ($old['full_name'] === '') $error = 'Vui lòng nhập họ tên.';
    elseif (mb_strlen($old['full_name']) < 2) $error = 'Họ tên cần tối thiểu 2 ký tự.';
    elseif (!filter_var($old['email'], FILTER_VALIDATE_EMAIL)) $error = 'Email chưa đúng định dạng.';
    elseif ($old['message'] === '') $error = 'Vui lòng nhập nội dung.';
    elseif (mb_strlen($old['message']) < 5) $error = 'Nội dung cần tối thiểu 5 ký tự.';
    else {
        $topic = $old['subject'] !== '' ? mb_substr($old['subject'], 0, 120) : 'Liên hệ chung';
        $savedName = mb_substr($old['full_name'], 0, 120);
        $savedPhone = mb_substr($old['phone'], 0, 30);
        $savedMessage = mb_substr($old['message'], 0, 500);
        q('INSERT INTO contact_messages (name, phone, email, topic, message) VALUES (?,?,?,?,?)',
            [$savedName, $savedPhone, $old['email'], $topic, $savedMessage]);
        $contactId = (int) db()->lastInsertId();
        if (function_exists('notify_admins')) {
            notify_admins(
                'Liên hệ mới: ' . $topic,
                $savedName . ' (' . $old['email'] . '): ' . mb_substr($savedMessage, 0, 140),
                'system',
                '/quan-tri?tab=moderation&sub=contacts',
                null,
                ['kind' => 'contact', 'contactId' => $contactId],
                'moderation'
            );
        }
        require_once __DIR__ . '/../includes/mailer.php';
        $contactPayload = [
            'id' => $contactId,
            'name' => $savedName,
            'phone' => $savedPhone,
            'email' => $old['email'],
            'topic' => $topic,
            'message' => $savedMessage,
        ];
        @send_contact_received_email($contactPayload);
        @send_contact_admin_email($contactPayload);
        redirect('/lien-he?gui=ok');
    }
}

render_page(['title' => 'Liên hệ - ' . SITE_NAME], function () use ($status, $error, $old) {
    $input = 'box-border w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none';
    $siteAddress = function_exists('system_setting') ? system_setting('site_address', '23 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột, Đắk Lắk') : '23 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột, Đắk Lắk';
    $hotline = function_exists('system_setting') ? system_setting('hotline', HOTLINE) : HOTLINE;
    ?>
<div class="w-full px-4 py-10 md:px-8 md:py-14">
  <div class="mx-auto w-full max-w-2xl">
    <div class="mb-6">
      <h1 class="font-heading text-2xl font-extrabold text-foreground-950">Liên hệ với chúng tôi</h1>
      <p class="mt-1 text-sm text-foreground-500">Để lại lời nhắn, chúng tôi sẽ trả lời qua email hoặc điện thoại.</p>
    </div>

    <div class="rounded-lg border border-background-200 bg-white p-5 md:p-6">
      <form method="post" action="<?= url('/lien-he') ?>" class="grid grid-cols-1 gap-4 sm:grid-cols-2" onsubmit="this.querySelector('button[type=submit]').disabled=true">
        <div class="min-w-0">
          <label for="contact-name" class="mb-1.5 block text-xs font-semibold text-foreground-700">Họ tên <span class="text-accent-600">*</span></label>
          <input id="contact-name" name="full_name" type="text" required value="<?= e($old['full_name']) ?>" placeholder="Nguyễn Minh Quân" class="<?= $input ?>">
        </div>
        <div class="min-w-0">
          <label for="contact-phone" class="mb-1.5 block text-xs font-semibold text-foreground-700">Số điện thoại</label>
          <input id="contact-phone" name="phone" type="tel" value="<?= e($old['phone']) ?>" placeholder="0912 345 678" class="<?= $input ?>">
        </div>
        <div class="min-w-0 sm:col-span-2">
          <label for="contact-email" class="mb-1.5 block text-xs font-semibold text-foreground-700">Email <span class="text-accent-600">*</span></label>
          <input id="contact-email" name="email" type="email" required value="<?= e($old['email']) ?>" placeholder="ban@example.com" class="<?= $input ?>">
        </div>
        <div class="min-w-0 sm:col-span-2">
          <label for="contact-subject" class="mb-1.5 block text-xs font-semibold text-foreground-700">Tiêu đề</label>
          <input id="contact-subject" name="subject" type="text" maxlength="120" value="<?= e($old['subject']) ?>" placeholder="VD: Hỏi giá thuê sân theo tháng" class="<?= $input ?>">
        </div>
        <div class="min-w-0 sm:col-span-2">
          <label for="contact-message" class="mb-1.5 block text-xs font-semibold text-foreground-700">Nội dung <span class="text-accent-600">*</span></label>
          <textarea id="contact-message" name="message" rows="5" required maxlength="500" placeholder="Nhập nội dung cần hỗ trợ..." class="<?= $input ?> leading-relaxed"><?= e($old['message']) ?></textarea>
        </div>
        <div class="lien-he-ghi-chu-phu" aria-hidden="true"><label for="contact-website-alt">Website phụ</label><input id="contact-website-alt" name="website_alt" type="text" tabindex="-1" autocomplete="off"></div>
        <div class="min-w-0 sm:col-span-2">
          <?php if ($status === 'ok'): ?><div class="mb-4 flex items-start gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-3"><i class="ri-checkbox-circle-line mt-0.5 text-primary-600" aria-hidden="true"></i><p class="text-sm text-primary-800">Cảm ơn bạn! Tin nhắn liên hệ đã được gửi, chúng tôi sẽ phản hồi sớm nhất.</p></div><?php endif; ?>
          <?php if ($error): ?><div class="mb-4 flex items-start gap-2.5 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-3"><i class="ri-error-warning-line mt-0.5 text-accent-700" aria-hidden="true"></i><p class="text-sm text-accent-900"><?= e($error) ?></p></div><?php endif; ?>
          <button type="submit" class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"><i class="ri-send-plane-line text-base" aria-hidden="true"></i>Gửi liên hệ</button>
        </div>
      </form>
    </div>

    <p class="mt-4 text-center text-xs text-foreground-500">
      Hotline: <a href="tel:<?= preg_replace('/\D/', '', $hotline) ?>" class="font-semibold text-foreground-700 hover:text-primary-600"><?= e($hotline) ?></a> · Địa chỉ: <?= e($siteAddress) ?>
    </p>
  </div>
</div>
<?php
});
