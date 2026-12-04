<?php
require __DIR__ . '/_auth_layout.php';
$token = trim((string) ($_GET['token'] ?? ''));
$tokenUser = $token !== '' ? q_one('SELECT id, email, full_name FROM users WHERE reset_token = ? AND reset_expires > ?', [$token, now_sql()]) : null;

render_page(['title' => 'Đặt lại mật khẩu - ' . SITE_NAME, 'layout' => 'bare', 'script' => 'pages/auth.js', 'data' => ['token' => $token]], function () use ($tokenUser) {
    auth_layout(
        'Đặt lại mật khẩu',
        $tokenUser ? 'Nhập mật khẩu mới cho tài khoản của bạn (tối thiểu 6 ký tự).' : 'Liên kết đặt lại mật khẩu không còn hợp lệ.',
        function () use ($tokenUser) {
            if (!$tokenUser): ?>
<div class="rounded-md border border-accent-300 bg-accent-50 p-4">
  <div class="flex items-start gap-2.5">
    <i class="ri-error-warning-line mt-0.5 text-lg text-accent-700" aria-hidden="true"></i>
    <div>
      <p class="text-sm font-semibold text-accent-900">Liên kết không hợp lệ hoặc đã hết hạn</p>
      <p class="mt-1 text-xs leading-relaxed text-accent-800">Liên kết đặt lại mật khẩu chỉ có hiệu lực trong 60 phút hoặc đã được sử dụng trước đó. Bạn vui lòng yêu cầu gửi lại liên kết mới.</p>
    </div>
  </div>
</div>
<a href="<?= url('/quen-mat-khau') ?>" class="mt-4 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600">
  <i class="ri-mail-send-line" aria-hidden="true"></i>Yêu cầu liên kết mới
</a>
<?php else: ?>
<div class="mb-4 flex items-center gap-2 rounded-md border border-primary-200 bg-primary-50/70 px-3.5 py-2.5 text-xs text-primary-900">
  <i class="ri-user-line text-sm text-primary-600" aria-hidden="true"></i>
  <span>Tài khoản: <strong class="font-semibold"><?= e($tokenUser['email']) ?></strong></span>
</div>
<form id="reset-form" novalidate>
  <div data-field="password">
    <label for="reset-password" class="mb-1.5 block text-sm font-medium text-foreground-800"><span data-label>Mật khẩu mới</span> <span class="text-accent-600">*</span></label>
    <div class="relative">
      <input id="reset-password" name="password" type="password" autocomplete="new-password" placeholder="Tối thiểu 6 ký tự" class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 pr-11 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
      <button type="button" data-toggle-password aria-label="Hiện mật khẩu" class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-foreground-500 transition-colors hover:bg-background-100"><i class="ri-eye-line" aria-hidden="true"></i></button>
    </div>
    <p data-error class="mt-1 hidden text-xs text-accent-700"></p>
  </div>
  <div class="mt-4" data-field="confirm">
    <label for="reset-confirm" class="mb-1.5 block text-sm font-medium text-foreground-800"><span data-label>Nhập lại mật khẩu</span> <span class="text-accent-600">*</span></label>
    <div class="relative">
      <input id="reset-confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới" class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 pr-11 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
      <button type="button" data-toggle-password aria-label="Hiện mật khẩu" class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-foreground-500 transition-colors hover:bg-background-100"><i class="ri-eye-line" aria-hidden="true"></i></button>
    </div>
    <p data-error class="mt-1 hidden text-xs text-accent-700"></p>
  </div>
  <?php auth_alert('data-server-error', 'ri-error-warning-line', 'error'); ?>
  <?php auth_alert('data-server-ok', 'ri-checkbox-circle-line', 'ok'); ?>
  <button type="submit" class="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-70">Lưu mật khẩu mới</button>
</form>
<?php endif;
        },
        '<a href="' . url('/dang-nhap') . '" class="font-semibold text-primary-600 hover:text-primary-700">Quay lại đăng nhập</a>'
    );
});
