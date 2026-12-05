<?php
/** Khung chung cho các trang đăng nhập / đăng ký / quên mật khẩu. */
function auth_layout(string $title, string $subtitle, callable $children, string $footerHtml = '', ?array $side = null): void
{
    // Nội dung cột ảnh bên trái (mặc định dành cho khách đặt sân)
    $side = $side ?? [
        'Sân đã sẵn sàng, chỉ chờ đội của bạn',
        'Quản lý lịch đặt sân, theo dõi khung giờ trống và nhận xác nhận từ chủ sân ngay trên một nền tảng duy nhất.',
        ['Theo dõi toàn bộ lịch sử đặt sân', 'Nhận thông báo khi chủ sân xác nhận', 'Hoàn cọc 100% khi hủy trước 4 giờ'],
    ];
    ?>
<div class="flex min-h-screen flex-col bg-background-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
  <div class="relative hidden overflow-hidden bg-background-100 lg:block">
    <img src="https://readdy.ai/api/search-image?query=Floodlit%20artificial%20turf%20football%20pitch%20at%20night%20seen%20from%20a%20low%20angle%2C%20green%20grass%20glowing%20under%20stadium%20lights%2C%20dark%20moody%20sky%2C%20white%20line%20markings%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1200&height=1600&seq=bmt-auth-pitch-01&orientation=portrait" alt="Sân bóng đá ban đêm tại Buôn Ma Thuột" title="Đặt Sân BMT 24H" class="absolute inset-0 h-full w-full object-cover object-top">
    <div class="auth-photo-veil absolute inset-0"></div>
    <div class="relative flex h-full flex-col justify-between p-10 xl:p-14">
      <a href="<?= url('/') ?>" class="flex items-center gap-3">
        <img src="<?= site_logo() ?>" alt="Logo Đặt Sân BMT 24H" class="w-12 h-12 rounded-xl object-contain drop-shadow-md">
        <div class="flex flex-col justify-center leading-tight">
          <div class="flex items-center gap-1.5">
            <span data-i18n-en="BMT BOOKING" class="font-heading text-lg font-black tracking-tight text-white">ĐẶT SÂN BMT</span>
            <span class="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-primary-500 to-emerald-500 px-1.5 py-0.5 text-xs font-black tracking-wider text-white shadow-sm ring-1 ring-white/20">24H</span>
          </div>
          <span data-i18n-en="BUON MA THUOT SPORTS BOOKING" class="mt-0.5 text-xs font-semibold text-primary-400 tracking-wider">ĐẶT SÂN THỂ THAO BUÔN MA THUỘT</span>
        </div>
      </a>
      <div class="max-w-md">
        <h2 class="auth-photo-heading font-heading text-3xl font-extrabold leading-tight xl:text-4xl"><?= e($side[0]) ?></h2>
        <p class="auth-photo-text mt-4 text-sm leading-relaxed"><?= e($side[1]) ?></p>
        <ul class="mt-6 space-y-3">
          <?php foreach ($side[2] as $item): ?>
            <li class="auth-photo-text flex items-center gap-2.5 text-sm"><span class="auth-photo-mark flex h-5 w-5 shrink-0 items-center justify-center rounded-full"><i class="ri-check-line text-xs" aria-hidden="true"></i></span><?= e($item) ?></li>
          <?php endforeach; ?>
        </ul>
      </div>
      <p class="auth-photo-text-soft text-xs">© <?= date('Y') ?> Đặt Sân BMT 24H • TP. Buôn Ma Thuột, Đắk Lắk</p>
    </div>
  </div>
  <div class="flex flex-1 items-center justify-center px-4 py-10 md:px-8">
    <div class="w-full max-w-md">
      <div class="mb-6 flex items-center justify-between gap-3">
        <a href="<?= url('/') ?>" class="inline-flex items-center gap-2 text-sm font-medium text-foreground-600 hover:text-primary-600"><i class="ri-arrow-left-line" aria-hidden="true"></i>Về trang chủ</a>
        <div class="flex items-center gap-2"><?php render_language_toggle(); render_theme_toggle(); ?></div>
      </div>
      <div class="rounded-lg border border-background-200 bg-white p-6 md:p-8">
        <h1 class="font-heading text-2xl font-extrabold text-foreground-950"><?= e($title) ?></h1>
        <p class="mt-2 text-sm leading-relaxed text-foreground-600"><?= e($subtitle) ?></p>
        <div class="mt-6"><?php $children(); ?></div>
      </div>
      <?php if ($footerHtml): ?><div class="mt-5 text-center text-sm text-foreground-600"><?= $footerHtml ?></div><?php endif; ?>
      <div class="mt-6 flex items-center justify-center gap-2 text-xs text-foreground-500 lg:hidden"><i class="ri-map-pin-line" aria-hidden="true"></i>TP. Buôn Ma Thuột, Đắk Lắk</div>
    </div>
  </div>
</div>
<?php
}

function social_auth_buttons(string $action = 'login'): void
{
    $verb = $action === 'login' ? 'Đăng nhập với' : 'Đăng ký với';
    $btn = 'flex w-full cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm font-semibold text-foreground-900 transition-colors hover:border-primary-300 hover:bg-primary-50/50';
    $flash = oauth_consume_flash_error();
    $flashMsg = $flash['message'] ?? '';
    $noticeCls = $flashMsg !== ''
        ? 'mt-3 flex items-start gap-2.5 rounded-md border border-accent-300 bg-accent-50 px-3.5 py-2.5'
        : 'mt-3 hidden items-start gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2.5';
    $noticeIconCls = $flashMsg !== '' ? 'ri-error-warning-line mt-0.5 text-accent-700' : 'ri-information-line mt-0.5 text-primary-600';
    $noticeTextCls = $flashMsg !== '' ? 'text-xs leading-relaxed text-accent-900' : 'text-xs leading-relaxed text-primary-800';
    $googleReady = oauth_is_configured('google') ? '1' : '0';
    $facebookReady = oauth_is_configured('facebook') ? '1' : '0';
    ?>
<div data-social="<?= e($action) ?>">
  <div class="flex flex-col gap-3">
    <button type="button" data-provider="Google" data-oauth-key="google" data-oauth-configured="<?= $googleReady ?>" data-oauth-url="<?= e(url('/auth/google')) ?>" class="<?= $btn ?>"><span class="flex h-5 w-5 items-center justify-center text-accent-600"><i class="ri-google-fill text-base" aria-hidden="true"></i></span><?= $verb ?> Google</button>
    <button type="button" data-provider="Facebook" data-oauth-key="facebook" data-oauth-configured="<?= $facebookReady ?>" data-oauth-url="<?= e(url('/auth/facebook')) ?>" class="<?= $btn ?>"><span class="flex h-5 w-5 items-center justify-center text-primary-600"><i class="ri-facebook-circle-fill text-base" aria-hidden="true"></i></span><?= $verb ?> Facebook</button>
  </div>
  <div data-social-notice class="<?= $noticeCls ?>"><i class="<?= $noticeIconCls ?>" aria-hidden="true"></i><p class="<?= $noticeTextCls ?>"><?= e($flashMsg) ?></p></div>
</div>
<div class="my-5 flex items-center gap-3"><span class="h-px flex-1 bg-background-200"></span><span class="whitespace-nowrap text-xs text-foreground-500">hoặc dùng email</span><span class="h-px flex-1 bg-background-200"></span></div>
<?php
}

/** Ô nhập liệu có nhãn + chỗ báo lỗi. */
function auth_field(string $id, string $name, string $label, string $type = 'text', string $placeholder = '', string $autocomplete = '', string $value = ''): void
{
    ?>
<div class="min-w-0" data-field="<?= e($name) ?>">
  <label for="<?= e($id) ?>" class="mb-1.5 block text-sm font-medium text-foreground-800"><span data-label><?= e($label) ?></span> <span class="text-accent-600">*</span></label>
  <input id="<?= e($id) ?>" name="<?= e($name) ?>" type="<?= e($type) ?>" value="<?= e($value) ?>" <?= $autocomplete ? 'autocomplete="' . e($autocomplete) . '"' : '' ?> placeholder="<?= e($placeholder) ?>" class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
  <p data-error class="mt-1 hidden text-xs text-accent-700"></p>
</div>
<?php
}

function auth_alert(string $attr, string $icon, string $tone): void
{
    $cls = $tone === 'error' ? 'border-accent-300 bg-accent-50' : 'border-primary-200 bg-primary-50';
    $txt = $tone === 'error' ? 'text-accent-900' : 'text-primary-800';
    $ic = $tone === 'error' ? 'text-accent-700' : 'text-primary-600';
    echo '<div ' . $attr . ' class="mt-4 hidden items-start gap-2.5 rounded-md border ' . $cls . ' px-3.5 py-3"><i class="' . $icon . ' mt-0.5 ' . $ic . '" aria-hidden="true"></i><p class="text-xs leading-relaxed ' . $txt . '"></p></div>';
}

/** Môn thể thao, số sân, ghi chú — dùng ở form đăng ký chủ sân và form gửi yêu cầu của khách đã đăng nhập */
function owner_request_extra_fields(string $prefix): void
{
    $cls = 'w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none';
    ?>
<div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
  <div><label for="<?= $prefix ?>-sports" class="mb-1.5 block text-sm font-medium text-foreground-800">Môn thể thao</label>
    <select id="<?= $prefix ?>-sports" name="sports" class="<?= $cls ?>"><?php foreach (OWNER_REQUEST_SPORTS as $k => $v): ?><option value="<?= $k ?>"><?= $v ?></option><?php endforeach; ?></select></div>
  <div><label for="<?= $prefix ?>-count" class="mb-1.5 block text-sm font-medium text-foreground-800">Số sân hiện có</label>
    <input id="<?= $prefix ?>-count" name="courtCount" type="number" min="1" max="50" value="1" class="<?= $cls ?>"></div>
</div>

<!-- Tải nhiều hình ảnh bao quát sân -->
<div class="mt-4" data-court-images-group>
  <div class="flex flex-wrap items-center justify-between gap-1 mb-1.5">
    <label for="<?= $prefix ?>-images-input" class="block text-sm font-semibold text-foreground-800">
      <span class="flex items-center gap-1.5">
        <i class="ri-image-add-line text-primary-600 text-base" aria-hidden="true"></i>
        <span>Hình ảnh sân (Tải nhiều ảnh bao quát sân)</span>
      </span>
    </label>
    <span class="text-xs text-foreground-500 font-normal">Tối đa 10 ảnh · JPG, PNG, WEBP (&le; 8MB/ảnh)</span>
  </div>

  <div class="relative rounded-xl border-2 border-dashed border-background-300 bg-background-50/70 p-5 text-center transition-all hover:border-primary-400 hover:bg-primary-50/30 cursor-pointer group" data-dropzone>
    <input id="<?= $prefix ?>-images-input" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" data-images-input>
    <div class="flex flex-col items-center justify-center pointer-events-none">
      <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600 transition-transform group-hover:scale-110 mb-2">
        <i class="ri-upload-cloud-2-line text-2xl" aria-hidden="true"></i>
      </div>
      <p class="text-sm font-semibold text-foreground-900">
        <span class="text-primary-600 group-hover:underline">Bấm để chọn nhiều ảnh</span> hoặc kéo thả vào khung này
      </p>
      <p class="mt-1 text-xs text-foreground-500 max-w-lg leading-relaxed">
        Khuyên dùng tải từ 2 - 5 ảnh: Ảnh toàn cảnh sân, mặt cỏ/mặt thảm, khán đài, đèn chiếu sáng hoặc quầy dịch vụ để duyệt nhanh hơn.
      </p>
    </div>
  </div>

  <!-- Danh sách ảnh đã chọn (Preview Grid) -->
  <div class="mt-3 hidden" data-preview-wrapper>
    <div class="flex items-center justify-between mb-2">
      <span class="text-xs font-semibold text-foreground-700" data-img-counter>Đã chọn 0 ảnh</span>
      <button type="button" data-clear-all-images class="text-xs text-accent-600 hover:underline hover:text-accent-700">Xóa tất cả</button>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" data-images-preview></div>
  </div>
</div>

<div class="mt-4"><label for="<?= $prefix ?>-note" class="mb-1.5 block text-sm font-medium text-foreground-800">Giới thiệu ngắn <span class="font-normal text-foreground-500">(không bắt buộc)</span></label>
  <textarea id="<?= $prefix ?>-note" name="note" rows="3" maxlength="1000" placeholder="Loại sân, giờ mở cửa, tiện ích... giúp quản trị viên duyệt nhanh hơn" class="<?= $cls ?>"></textarea></div>
<?php
}