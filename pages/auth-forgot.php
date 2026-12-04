<?php
require __DIR__ . '/_auth_layout.php';

render_page(['title' => 'Quên mật khẩu - ' . SITE_NAME, 'layout' => 'bare', 'script' => 'pages/auth.js'], function () {
    auth_layout(
        'Quên mật khẩu',
        'Nhập email đã đăng ký để nhận mã xác thực OTP gồm 6 chữ số.',
        function () { ?>
<div id="otp-steps" class="mb-5 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
  <div data-step-ind="1" class="rounded-md border border-primary-200 bg-primary-50 px-2 py-1.5 text-primary-700">1. Nhập Email</div>
  <div data-step-ind="2" class="rounded-md border border-transparent bg-background-100 px-2 py-1.5 text-foreground-500">2. Nhập mã OTP</div>
  <div data-step-ind="3" class="rounded-md border border-transparent bg-background-100 px-2 py-1.5 text-foreground-500">3. Mật khẩu mới</div>
</div>

<!-- Bước 1: Nhập Email -->
<form id="forgot-form" novalidate>
  <?php auth_field('forgot-email', 'email', 'Email đã đăng ký', 'email', 'ban@example.com', 'email'); ?>
  <?php auth_alert('data-server-error', 'ri-error-warning-line', 'error'); ?>
  <button type="submit" class="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-70">
    <i class="ri-mail-send-line" aria-hidden="true"></i>Gửi mã OTP
  </button>
  <div class="mt-4 rounded-md bg-background-50 px-3.5 py-3">
    <p class="text-xs leading-relaxed text-foreground-600">Nếu không nhận được mã OTP sau vài phút, hãy kiểm tra thư mục Spam/Quảng cáo hoặc gọi hotline <a href="tel:<?= preg_replace('/\D/', '', HOTLINE) ?>" class="font-semibold text-primary-600"><?= HOTLINE ?></a> để được hỗ trợ.</p>
  </div>
</form>

<!-- Bước 2: Nhập mã OTP 6 số -->
<form id="otp-form" class="hidden" novalidate>
  <div class="mb-4 flex items-start gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-3">
    <i class="ri-shield-keyhole-line mt-0.5 text-lg text-primary-600" aria-hidden="true"></i>
    <p class="text-xs leading-relaxed text-primary-900">Mã OTP 6 chữ số đã được gửi tới <strong data-otp-email></strong>. Mã có hiệu lực trong <strong>10 phút</strong>.</p>
  </div>

  <div data-field="otp">
    <div class="mb-2 flex items-center justify-between">
      <label class="block text-sm font-medium text-foreground-800">Nhập mã OTP (6 số) <span class="text-accent-600">*</span></label>
      <span class="text-xs text-foreground-500">Gồm 6 chữ số</span>
    </div>
    <div class="flex items-center justify-between gap-1.5 sm:gap-2" id="otp-inputs" style="display: flex; gap: 8px; justify-content: space-between; align-items: center; width: 100%;">
      <?php for ($i = 0; $i < 6; $i++): ?>
        <input type="text"
               inputmode="numeric"
               pattern="[0-9]*"
               maxlength="1"
               data-otp-box="<?= $i ?>"
               aria-label="Chữ số OTP thứ <?= $i + 1 ?>"
               autocomplete="<?= $i === 0 ? 'one-time-code' : 'off' ?>"
               class="rounded-md border border-background-300 bg-white text-center font-mono font-bold text-foreground-950 transition-colors focus:border-primary-500 focus:outline-none"
               style="flex: 1 1 0; min-width: 0; max-width: 52px; height: 50px; text-align: center; font-size: 22px; font-weight: 700; line-height: 50px; padding: 0;">
      <?php endfor; ?>
    </div>
    <p data-error class="mt-1.5 hidden text-xs text-accent-700"></p>
  </div>

  <?php auth_alert('data-server-error', 'ri-error-warning-line', 'error'); ?>
  <?php auth_alert('data-server-ok', 'ri-checkbox-circle-line', 'ok'); ?>

  <button type="submit" class="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-70">
    <i class="ri-check-double-line" aria-hidden="true"></i>Xác nhận mã OTP
  </button>

  <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-background-200 pt-4 text-xs">
    <button type="button" data-resend-otp class="cursor-pointer font-semibold text-primary-600 hover:text-primary-700 disabled:cursor-not-allowed disabled:text-foreground-400">Gửi lại mã OTP</button>
    <button type="button" data-change-email class="cursor-pointer font-medium text-foreground-600 hover:text-foreground-900">Đổi email khác</button>
  </div>
</form>

<!-- Bước 3: Đặt mật khẩu mới -->
<form id="forgot-reset-form" class="hidden" novalidate>
  <div class="mb-4 flex items-center gap-2 rounded-md border border-primary-200 bg-primary-50/80 px-3.5 py-2.5 text-xs text-primary-900">
    <i class="ri-checkbox-circle-line text-base text-primary-600" aria-hidden="true"></i>
    <span>Đã xác thực OTP cho <strong data-reset-email></strong>. Hãy nhập mật khẩu mới.</span>
  </div>
  <div data-field="password">
    <label for="forgot-new-password" class="mb-1.5 block text-sm font-medium text-foreground-800"><span data-label>Mật khẩu mới</span> <span class="text-accent-600">*</span></label>
    <div class="relative">
      <input id="forgot-new-password" name="password" type="password" autocomplete="new-password" placeholder="Tối thiểu 6 ký tự" class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 pr-11 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
      <button type="button" data-toggle-password aria-label="Hiện mật khẩu" class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-foreground-500 transition-colors hover:bg-background-100"><i class="ri-eye-line" aria-hidden="true"></i></button>
    </div>
    <p data-error class="mt-1 hidden text-xs text-accent-700"></p>
  </div>
  <div class="mt-4" data-field="confirm">
    <label for="forgot-confirm-password" class="mb-1.5 block text-sm font-medium text-foreground-800"><span data-label>Nhập lại mật khẩu</span> <span class="text-accent-600">*</span></label>
    <div class="relative">
      <input id="forgot-confirm-password" name="confirm" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới" class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 pr-11 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
      <button type="button" data-toggle-password aria-label="Hiện mật khẩu" class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-foreground-500 transition-colors hover:bg-background-100"><i class="ri-eye-line" aria-hidden="true"></i></button>
    </div>
    <p data-error class="mt-1 hidden text-xs text-accent-700"></p>
  </div>
  <?php auth_alert('data-server-error', 'ri-error-warning-line', 'error'); ?>
  <?php auth_alert('data-server-ok', 'ri-checkbox-circle-line', 'ok'); ?>
  <button type="submit" class="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-70">Lưu mật khẩu mới</button>
</form>
<?php
        },
        'Nhớ ra mật khẩu rồi? <a href="' . url('/dang-nhap') . '" class="font-semibold text-primary-600 hover:text-primary-700">Quay lại đăng nhập</a>'
    );
});
