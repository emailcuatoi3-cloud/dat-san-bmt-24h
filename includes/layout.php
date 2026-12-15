<?php
/**
 * Khung trang: <head>, thanh menu, chân trang, chatbot và nạp script.
 *
 * render_page([
 *   'title' => 'Tiêu đề', 'description' => '...',
 *   'transparentHeader' => false,      // menu trong suốt khi ở đầu trang (trang chủ)
 *   'layout' => 'site' | 'bare',       // bare: không có menu/chân trang (trang đăng nhập, dashboard)
 *   'script' => 'pages/home.js',       // module JS riêng của trang
 *   'data' => [...],                   // dữ liệu nhúng cho JS: window.PAGE
 * ], function () { ...HTML... });
 */

/** In thuộc tính class đổi theo trạng thái menu trong suốt / nền đặc. */
function tcls(bool $transparent, string $t, string $s, string $base = ''): string
{
    if (!$transparent) return 'class="' . e(trim("$base $s")) . '"';
    return 'class="' . e(trim("$base $t")) . '" data-tcls="' . e($t) . '" data-scls="' . e($s) . '"';
}

function app_config(): array
{
    $cfg = system_settings_all();
    $u = current_user();
    $initialNotifs = null;
    if ($u && function_exists('sync_user_notifications')) {
        try {
            sync_user_notifications($u);
        } catch (Throwable $e) {}
    }
    if ($u && function_exists('fetch_user_notifications')) {
        try {
            $initialNotifs = fetch_user_notifications($u, 'all', 25, false, true);
        } catch (Throwable $e) {}
    }
    return [
        'base' => base_path(),
        'user' => public_profile($u),
        'initialNotifications' => $initialNotifs,
        'favoriteCourts' => ($u && !is_staff() && function_exists('favorite_courts_for')) ? favorite_courts_for(jd($u['favorites'])) : [],
        'siteName' => $cfg['site_name'] ?: SITE_NAME,
        'hotline' => $cfg['hotline'] ?: HOTLINE,
        'supportEmail' => $cfg['support_email'] ?: SUPPORT_EMAIL,
        'bank' => [
            'bin' => $cfg['bank_id'] ?: BANK_BIN,
            'name' => $cfg['bank_name'] ?: BANK_NAME,
            'account' => $cfg['bank_account'] ?: BANK_ACCOUNT,
            'accountName' => $cfg['bank_holder'] ?: BANK_ACCOUNT_NAME,
        ],
        'depositRate' => max(0.05, min(1.0, ((int) $cfg['deposit_rate'] ?: 30) / 100)),
        'holdMinutes' => max(1, (int) ($cfg['hold_minutes'] ?: HOLD_MINUTES)),
        'autoConfirmSeconds' => AUTO_CONFIRM_SECONDS,
        'cancelCutoffHours' => max(1, (int) ($cfg['cancel_cutoff_hours'] ?: CANCEL_CUTOFF_HOURS)),
        'paymentTestMode' => defined('PAYMENT_TEST_MODE') && PAYMENT_TEST_MODE,
        'ws' => [
            'port' => defined('WS_PORT') ? (int) WS_PORT : 8089,
            'url' => defined('WS_URL') ? (string) WS_URL : '',
        ],
        'today' => date('Y-m-d'),
        'ai' => [
            'enabled' => ($cfg['ai_enabled'] ?? '1') === '1',
            'botName' => $cfg['ai_bot_name'] ?: 'Trợ lý AI BMT 24H',
            'greeting' => $cfg['ai_greeting'] ?: 'Chào bạn, mình là trợ lý của Đặt Sân BMT 24H.',
            'quickReplies' => jd($cfg['ai_quick_replies'] ?? '[]'),
            'fallbackReply' => $cfg['ai_fallback_reply'] ?: '',
            'customQa' => jd($cfg['ai_custom_qa'] ?? '[]'),
        ],
    ];
}

function render_head(array $opt): void
{
    $title = $opt['title'] ?? (SITE_NAME . ' - Đặt sân bóng đá & cầu lông Buôn Ma Thuột');
    $desc = $opt['description'] ?? 'Đặt Sân BMT 24H giúp bạn tìm và đặt sân bóng đá, sân cầu lông tại Buôn Ma Thuột, Đắk Lắk. Giá thuê minh bạch, xem khung giờ trống và đặt sân chỉ trong vài thao tác.';
    ?>
<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($title) ?></title>
  <meta name="description" content="<?= e($desc) ?>">
  <meta name="keywords" content="đặt sân bóng đá Buôn Ma Thuột, sân cầu lông Buôn Ma Thuột, thuê sân thể thao Đắk Lắk, đặt sân online BMT 24H">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="<?= e(SITE_NAME) ?>">
  <meta property="og:title" content="<?= e($title) ?>">
  <meta property="og:description" content="<?= e($desc) ?>">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:image" content="<?= site_logo() ?>">
  <link rel="icon" href="<?= site_logo() ?>" type="image/png">
  <link rel="apple-touch-icon" href="<?= site_logo() ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= asset('vendor/remixicon/remixicon.css') ?>">
  <link rel="stylesheet" href="<?= asset('css/app.css') ?>">
  <style>
    .hdr-desktop-nav { display: none; overflow-x: auto; scrollbar-width: none; }
    .hdr-desktop-nav::-webkit-scrollbar { display: none; }
    .hdr-desktop-actions { display: none; }
    .hdr-mobile-actions { display: flex; }
    .hdr-mobile-cta { display: none; }
    .hdr-mobile-notif { display: none; }
    .hdr-brand-sub { display: none; }
    .hdr-search-form { display: none; }
    .hdr-search-icon { display: flex; }
    .hdr-wide-only { display: none; }
    .hdr-compact-only { display: inline; }
    .hdr-search-input { width: 96px; }
    @media (max-width: 419px) {
      #site-header .hdr-inner { padding-left: 0.5rem; padding-right: 0.5rem; gap: 0.375rem; }
      #site-header .hdr-brand { gap: 0.5rem; }
      #site-header .hdr-brand-logo { width: 2.25rem; height: 2.25rem; }
      #site-header .hdr-brand-title { font-size: 0.8125rem; }
      .hdr-mobile-actions { gap: 0.25rem; }
      .hdr-mobile-lang { height: 2rem; }
      .hdr-mobile-lang button { width: 1.5rem; font-size: 0.6875rem; }
      .hdr-mobile-theme { width: 2rem; height: 2rem; }
      .hdr-mobile-theme i { font-size: 1rem; }
      .hdr-mobile-menu-btn { width: 2.25rem; height: 2.25rem; }
    }
    @media (min-width: 440px) {
      .hdr-mobile-notif { display: flex; }
    }
    @media (min-width: 520px) {
      .hdr-mobile-cta { display: inline-flex; }
    }
    @media (min-width: 600px) {
      .hdr-brand-sub { display: block; }
    }
    @media (min-width: 1240px) {
      .hdr-desktop-nav { display: flex; }
      .hdr-desktop-actions { display: flex; gap: 0.25rem; }
      .hdr-mobile-actions { display: none; }
      .hdr-brand-sub { display: none; }
      #mobile-menu { display: none !important; }
      #site-header .hdr-inner { padding-left: 0.75rem; padding-right: 0.75rem; gap: 0.5rem; }
      #site-header .hdr-brand { gap: 0.5rem; }
      #site-header .hdr-brand-logo { width: 2.25rem; height: 2.25rem; }
      #site-header .hdr-brand-title { font-size: 0.875rem; }
      #site-header nav.hdr-desktop-nav { justify-content: flex-start; gap: 0.0625rem; }
      #site-header nav.hdr-desktop-nav > a, #site-header nav.hdr-desktop-nav > button { padding: 0.375rem 0.375rem; font-size: 0.8125rem; }
      #site-header .hdr-role-chip { padding: 0.3rem 0.55rem; font-size: 0.75rem; }
      #site-header .hdr-login-btn { padding: 0.3rem 0.45rem; gap: 0.375rem; font-size: 0.8125rem; }
      #site-header .hdr-cta-btn { padding: 0.4rem 0.65rem; font-size: 0.8125rem; }
    }
    @media (min-width: 1380px) {
      #site-header .hdr-inner { padding-left: 1rem; padding-right: 1rem; gap: 0.625rem; }
      #site-header .hdr-brand { gap: 0.625rem; }
      #site-header .hdr-brand-logo { width: 2.75rem; height: 2.75rem; }
      #site-header .hdr-brand-title { font-size: 1rem; }
      #site-header nav.hdr-desktop-nav { justify-content: flex-start; justify-content: safe center; gap: 0.125rem; }
      #site-header nav.hdr-desktop-nav > a, #site-header nav.hdr-desktop-nav > button { padding: 0.5rem 0.5rem; font-size: 0.8125rem; }
      #site-header .hdr-role-chip { padding: 0.375rem 0.625rem; font-size: 0.75rem; }
      #site-header .hdr-login-btn { padding: 0.375rem 0.625rem; gap: 0.5rem; font-size: 0.875rem; }
      #site-header .hdr-cta-btn { padding: 0.5rem 0.875rem; font-size: 0.875rem; }
    }
    @media (min-width: 1480px) {
      .hdr-search-form { display: block; }
      .hdr-search-icon { display: none; }
      .hdr-search-input { width: 110px; }
    }
    @media (min-width: 1560px) {
      .hdr-wide-only { display: inline-block; }
      .hdr-compact-only { display: none; }
      .hdr-search-input { width: 124px; }
    }
    @media (min-width: 1680px) {
      .hdr-brand-sub { display: block; }
      #site-header .hdr-brand-logo { width: 3rem; height: 3rem; }
      #site-header .hdr-brand-title { font-size: 1.125rem; }
      .hdr-search-input { width: 156px; }
      #site-header nav.hdr-desktop-nav { justify-content: flex-start; justify-content: safe center; gap: 0.25rem; }
      #site-header nav.hdr-desktop-nav > a, #site-header nav.hdr-desktop-nav > button { padding-left: 0.625rem; padding-right: 0.625rem; font-size: 0.875rem; }
    }
  </style>
  <script>
    // Áp dụng giao diện sáng/tối trước khi vẽ trang để không bị nháy màu.
    (function () {
      var theme = null;
      try { theme = localStorage.getItem('bmt24h-theme'); } catch (e) {}
      if (theme !== 'light' && theme !== 'dark') {
        theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      }
      document.documentElement.classList.toggle('light', theme === 'light');
      document.documentElement.style.colorScheme = theme;
    })();
    window.APP = <?= j_script(app_config()) ?>;
    window.PAGE = <?= j_script($opt['data'] ?? new stdClass()) ?>;
  </script>
</head>
<?php
}

function render_scripts(array $opt): void
{
    ?>
  <script type="module" src="<?= asset('js/core/app.js') ?>"></script>
<?php if (!empty($opt['script'])): ?>
  <script type="module" src="<?= asset('js/' . $opt['script']) ?>"></script>
<?php endif;
}

function render_ghost_login_banner(): void
{
    $imp = impersonating_admin();
    if (!$imp) return;
    $target = current_user();
    if (!$target) return;
    $roleLabels = [
        'customer' => 'Khách hàng',
        'owner' => 'Chủ sân',
        'admin' => 'Quản trị viên',
    ];
    $targetRole = $roleLabels[$target['role'] ?? ''] ?? $target['role'];
    ?>
    <aside id="ghost-login-banner" class="fixed top-0 left-0 right-0 z-[160] flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-600 via-rose-600 to-rose-700 px-4 py-2.5 text-xs text-white shadow-xl backdrop-blur">
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1 rounded bg-black/35 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider text-amber-200 shadow-inner">
          <i class="ri-spy-line text-sm animate-pulse" aria-hidden="true"></i> Ghost Login
        </span>
        <span class="leading-tight">
          Bạn đang xem hệ thống với tư cách: <b class="underline decoration-amber-300"><?= e($target['full_name'] ?: $target['email']) ?></b>
          <span class="rounded bg-white/20 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider"><?= e($targetRole) ?></span>
          · Thực hiện bởi Quản trị viên: <b><?= e($imp['name']) ?></b>
        </span>
      </div>
      <div class="flex items-center gap-2">
        <a href="<?= url('/thoat-gia-lap') ?>" class="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1 font-bold text-rose-700 shadow-md transition hover:bg-rose-50 hover:scale-[1.02] active:scale-95">
          <i class="ri-logout-box-r-line" aria-hidden="true"></i> Thoát Giả lập & Trở về Quản trị
        </a>
      </div>
    </aside>
    <script>
      (function(){
        var b = document.getElementById('ghost-login-banner');
        if (b) {
          var h = b.offsetHeight || 44;
          document.documentElement.style.setProperty('--ghost-banner-height', h + 'px');
        }
      })();
    </script>
    <?php
}

function render_page(array $opt, callable $content): void
{
    $layout = $opt['layout'] ?? 'site';
    $imp = impersonating_admin();
    render_head($opt);
    if ($layout === 'bare') {
        echo '<body class="' . e($opt['bodyClass'] ?? 'bg-background-50') . '">';
        render_ghost_login_banner();
        $content();
        render_toast_root();
        render_scripts($opt);
        echo "</body>\n</html>";
        return;
    }
    $transparent = !empty($opt['transparentHeader']);
    ?>
<body>
<div class="relative min-h-screen bg-background-50">
  <?php render_ghost_login_banner(); ?>
  <div class="site-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden="true"></div>
  <div class="relative z-10 flex min-h-screen flex-col">
    <?php render_site_header($transparent); ?>
    <?php if (!$transparent): ?><div style="<?= $imp ? 'height: calc(72px + var(--ghost-banner-height, 44px));' : 'height: 72px;' ?>" class="shrink-0" aria-hidden="true"></div><?php endif; ?>
    <main class="flex-1"><?php $content(); ?></main>
    <?php render_site_footer(); ?>
  </div>
  <?php render_access_notice(); ?>
  <div id="chatbot-root"></div>
</div>
<?php render_toast_root(); ?>
<?php render_scripts($opt); ?>
  <script type="module" src="<?= asset('js/core/chatbot.js') ?>&t=<?= filemtime(__DIR__ . '/../assets/js/core/chatbot.js') ?>"></script>
</body>
</html>
<?php
}

/** CSS dùng chung cho thanh bên (sidebar) của Kênh chủ sân và Trang quản trị. */
function render_dashboard_sidebar_styles(): void
{
    ?>
<style>
  #owner-sidebar {
    background: linear-gradient(180deg, #063829 0%, #05271d 55%, #041310 100%) !important;
    color: #ffffff !important;
    border-right: 1px solid rgba(255, 255, 255, 0.1) !important;
  }
  #owner-sidebar .ow-nav-group { color: rgba(167, 243, 208, 0.55); }
  #owner-sidebar .ow-nav-item { color: rgba(236, 253, 245, 0.84); }
  #owner-sidebar .ow-nav-item:hover { background: rgba(255, 255, 255, 0.1); color: #ffffff; }
  #owner-sidebar .ow-nav-item.is-active { background: #0B9664 !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(11, 150, 100, 0.3); }
</style>
<?php
}

function render_toast_root(): void
{
    echo '<div id="toast-root" class="pointer-events-none fixed inset-x-0 bottom-5 z-[130] flex flex-col items-center gap-2 px-4"></div><div id="modal-root"></div>';
}

// ---------------------------------------------------------------------------
// THANH MENU
// ---------------------------------------------------------------------------

function render_site_header(bool $tr): void
{
    $u = current_user();
    $path = current_path();
    $sport = $_GET['sport'] ?? '';
    $q = $_GET['q'] ?? '';
    $imp = impersonating_admin();
    $staff = $u ? current_staff() : null;
    $isStaff = (bool) $staff;
    $isOwner = $u && (($u['role'] === 'owner' && !$isStaff) || !empty($imp));
    $isAdmin = ($u && $u['role'] === 'admin') || !empty($imp);
    $displayName = $staff ? $staff['name'] : ($u ? $u['full_name'] : '');
    $displayEmail = $staff ? $staff['email'] : ($u ? $u['email'] : '');
    $favCount = $u && !$isStaff ? count(jd($u['favorites'])) : 0;
    $unreadNotif = $u ? (int) q_val('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0', [$u['id']]) : 0;
    $initials = $u ? initials_of($displayName, $displayEmail) : '';
    $short = $u ? short_name_of($displayName, $displayEmail) : '';

    // Cấu trúc điều hướng bám sát Sitemap Client
    $navMain = [
        ['/', 'Trang chủ', '', 'Home'],
        ['/tim-san', 'Sân bóng đá', 'football', 'Football'],
        ['/tim-san', 'Sân cầu lông', 'badminton', 'Badminton'],
    ];
    $promoMenu = [
        ['/uu-dai', 'Mã giảm giá & ưu đãi giờ vàng', 'ri-coupon-3-line', 'Săn voucher giảm giá & ưu đãi khung giờ thấp điểm'],
        ['/uu-dai#vong-quay', 'Vòng quay ưu đãi', 'ri-gift-line', 'Quay may mắn nhận mã giảm giá vào Ví voucher'],
    ];
    $toolsMenu = [
        ['/ngau-nhien', 'Ngẫu nhiên & chia đội', 'ri-shuffle-line', 'Chia đội công bằng, ghép cặp và bốc sân may mắn'],
        ['#ai-chat', 'Trợ lý AI', 'ri-robot-2-line', 'Hỏi đáp giá sân, lịch trống, chính sách 24/7'],
        ['/ban-do', 'Bản đồ sân', 'ri-map-2-line', 'Xem toàn bộ sân quanh Buôn Ma Thuột trên bản đồ'],
    ];
    $aboutMenu = [
        ['/gioi-thieu#ve-bmt', 'Về BMT 24H', 'ri-information-line', 'Câu chuyện, sứ mệnh và các cột mốc phát triển'],
        ['/gioi-thieu#chinh-sach', 'Chính sách đặt, hủy, hoàn cọc', 'ri-shield-check-line', 'Quy định đặt cọc, giữ chỗ 15 phút và hoàn cọc'],
        ['/gioi-thieu#faq', 'Câu hỏi thường gặp', 'ri-question-answer-line', 'Giải đáp nhanh thắc mắc của người chơi'],
    ];
    $isActive = function ($item) use ($path, $sport) {
        if ($item[2] === 'all') return $path === '/tim-san' && $sport === '';
        if ($item[2]) return $path === '/tim-san' && $sport === $item[2];
        if ($item[0] === '/') return $path === '/';
        return strpos($path, $item[0]) === 0;
    };
    $navLink = function (bool $active) use ($tr) {
        $base = 'shrink-0 whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium transition-colors';
        return $active
            ? tcls($tr, 'bg-white/15 text-white', 'bg-primary-50 text-primary-700', $base)
            : tcls($tr, 'text-white/85 hover:bg-white/10 hover:text-white', 'text-foreground-600 hover:bg-background-100 hover:text-foreground-950', $base);
    };
    $promoActive = strpos($path, '/uu-dai') === 0;
    $toolsActive = strpos($path, '/ngau-nhien') === 0 || strpos($path, '/ban-do') === 0;
    $aboutActive = strpos($path, '/gioi-thieu') === 0;
    $contactActive = strpos($path, '/lien-he') === 0;
    ?>
<header id="site-header" <?= tcls($tr, 'bg-transparent border-b border-white/10', 'bg-background-50/80 backdrop-blur-md border-b border-background-200', 'fixed left-0 right-0 z-50 transition-all duration-300') ?> style="<?= $imp ? 'top: var(--ghost-banner-height, 44px);' : 'top: 0;' ?>" <?= $tr ? 'data-transparent="1"' : '' ?>>
  <div class="hdr-inner w-full px-3 xl:px-4 h-[72px] flex items-center justify-between gap-2">
    <a href="<?= url('/') ?>" class="hdr-brand flex items-center gap-2.5 sm:gap-3 shrink-0 group py-1" aria-label="Đặt Sân BMT 24H - Trang chủ">
      <div class="relative flex items-center justify-center shrink-0">
        <img src="<?= site_logo() ?>" alt="Logo Đặt Sân BMT 24H" class="hdr-brand-logo w-11 h-11 md:w-12 md:h-12 rounded-xl object-contain drop-shadow-md transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-lg">
      </div>
      <div class="flex flex-col justify-center leading-tight">
        <div class="flex items-center gap-1.5">
          <span data-i18n-en="BMT BOOKING" <?= tcls($tr, 'text-white', 'text-foreground-950', 'hdr-brand-title font-heading text-sm sm:text-base md:text-lg font-black tracking-tight leading-none whitespace-nowrap group-hover:text-primary-400 transition-colors') ?>>ĐẶT SÂN BMT</span>
          <span class="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-primary-500 to-emerald-500 px-1.5 py-0.5 text-[10px] md:text-xs font-black tracking-wider text-white shadow-sm ring-1 ring-white/20">24H</span>
        </div>
        <span data-i18n-en="BUON MA THUOT SPORTS BOOKING" class="hdr-brand-sub mt-0.5 text-[10px] md:text-[11px] font-semibold text-primary-400 tracking-wider whitespace-nowrap">ĐẶT SÂN THỂ THAO BUÔN MA THUỘT</span>
      </div>
    </a>

    <nav class="hdr-desktop-nav min-w-0 flex-1 items-center justify-start gap-0.5" aria-label="Điều hướng chính">
      <?php foreach ($navMain as $item): ?>
        <a href="<?= url($item[0] . ($item[2] && $item[2] !== 'all' ? '?sport=' . $item[2] : '')) ?>" data-i18n-en="<?= e($item[3]) ?>" <?= $navLink($isActive($item)) ?>><?= e($item[1]) ?></a>
      <?php endforeach; ?>
      <a href="<?= url('/uu-dai') ?>" data-nav-toggle="nav-promo-panel" aria-expanded="false" aria-haspopup="menu" <?= $navLink($promoActive) ?>>
        <span class="flex items-center gap-0.5">Ưu đãi <i class="ri-arrow-down-s-line text-sm" aria-hidden="true"></i></span>
      </a>
      <button type="button" data-nav-toggle="nav-tools-panel" aria-expanded="false" aria-haspopup="menu" <?= $navLink($toolsActive) ?>>
        <span class="flex items-center gap-0.5">Tiện ích <i class="ri-arrow-down-s-line text-sm" aria-hidden="true"></i></span>
      </button>
      <a href="<?= url('/gioi-thieu') ?>" data-nav-toggle="nav-about-panel" aria-expanded="false" aria-haspopup="menu" <?= $navLink($aboutActive) ?>>
        <span class="flex items-center gap-0.5">Giới thiệu <i class="ri-arrow-down-s-line text-sm" aria-hidden="true"></i></span>
      </a>
      <a href="<?= url('/lien-he') ?>" <?= $navLink($contactActive) ?>>Liên hệ</a>
    </nav>

    <?php foreach ([['nav-promo-panel', $promoMenu], ['nav-tools-panel', $toolsMenu], ['nav-about-panel', $aboutMenu]] as [$pid, $mitems]): ?>
    <div id="<?= $pid ?>" data-nav-panel role="menu" class="fixed z-[60] hidden w-72 overflow-hidden rounded-lg border border-background-200 bg-background-50 p-1.5 shadow-xl">
      <?php foreach ($mitems as $x): ?>
        <?php if ($x[0] === '#ai-chat'): ?>
          <button type="button" data-open-chatbot role="menuitem" class="flex w-full cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2.5 text-left transition-colors hover:bg-background-100">
            <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-600"><i class="<?= $x[2] ?> text-base" aria-hidden="true"></i></span>
            <span class="min-w-0"><span class="block whitespace-nowrap text-sm font-semibold text-foreground-900"><?= e($x[1]) ?></span><span class="mt-0.5 block text-xs leading-snug text-foreground-500"><?= e($x[3]) ?></span></span>
          </button>
        <?php else: ?>
          <a href="<?= url($x[0]) ?>" role="menuitem" class="flex items-start gap-2.5 rounded-md px-2.5 py-2.5 transition-colors hover:bg-background-100">
            <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-600"><i class="<?= $x[2] ?> text-base" aria-hidden="true"></i></span>
            <span class="min-w-0"><span class="block whitespace-nowrap text-sm font-semibold text-foreground-900"><?= e($x[1]) ?></span><span class="mt-0.5 block text-xs leading-snug text-foreground-500"><?= e($x[3]) ?></span></span>
          </a>
        <?php endif; ?>
      <?php endforeach; ?>
    </div>
    <?php endforeach; ?>

    <div class="hdr-desktop-actions items-center gap-1 shrink-0">
      <?php $chip = 'hdr-role-chip flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-colors'; ?>
      <?php if ($isAdmin): ?>
        <a href="<?= url($imp ? '/thoat-gia-lap' : '/quan-tri') ?>" title="Quản trị hệ thống" <?= tcls($tr, 'border-white/40 text-white hover:border-white hover:bg-white/15', 'border-accent-300 bg-accent-50 text-accent-800 hover:border-accent-400 hover:bg-accent-100', $chip) ?>>
          <i class="ri-shield-user-line text-sm" aria-hidden="true"></i>
          <span><?= $imp ? 'Về Quản trị' : 'Quản trị' ?></span>
        </a>
      <?php endif; ?>
      <?php if ($isStaff): ?>
        <a href="<?= url('/chu-san') ?>" title="Kênh nhân viên" <?= tcls($tr, 'border-white/40 text-white hover:border-white hover:bg-white/15', 'border-primary-300 bg-primary-50 text-primary-800 hover:border-primary-400 hover:bg-primary-100', $chip) ?>>
          <i class="ri-user-star-line text-sm" aria-hidden="true"></i>
          <span class="hdr-wide-only">Kênh nhân viên</span><span class="hdr-compact-only">Nhân viên</span>
        </a>
      <?php elseif ($isOwner): ?>
        <a href="<?= url('/chu-san') ?>" title="Kênh chủ sân" <?= tcls($tr, 'border-white/40 text-white hover:border-white hover:bg-white/15', 'border-primary-300 bg-primary-50 text-primary-800 hover:border-primary-400 hover:bg-primary-100', $chip) ?>>
          <i class="ri-store-2-line text-sm" aria-hidden="true"></i>
          <span class="hdr-wide-only">Kênh chủ sân</span><span class="hdr-compact-only">Chủ sân</span>
        </a>
      <?php elseif (!$isAdmin): ?>
        <a href="<?= url('/dang-ky-chu-san') ?>" title="Đăng ký sân" <?= tcls($tr, 'border-white/40 text-white hover:border-white hover:bg-white/15', 'border-accent-300 bg-accent-50 text-accent-800 hover:border-accent-400 hover:bg-accent-100', $chip) ?>>
          <i class="ri-store-2-line text-sm" aria-hidden="true"></i>
          <span class="hdr-wide-only">Đăng ký sân</span><span class="hdr-compact-only">Đăng ký sân</span>
        </a>
      <?php endif; ?>
      <form action="<?= url('/tim-san') ?>" method="get" role="search" class="hdr-search-form">
        <div <?= tcls($tr, 'border-white/30 bg-white/10 focus-within:border-white/60', 'border-background-300 bg-background-100 focus-within:border-primary-400', 'flex items-center gap-1 rounded-full border px-2 py-1.5 transition-colors') ?>>
          <i <?= tcls($tr, 'text-white/70', 'text-primary-500', 'ri-search-line text-sm') ?> aria-hidden="true"></i>
          <input type="search" name="q" value="<?= e($q) ?>" placeholder="Tìm sân..." aria-label="Tìm kiếm sân thể thao" <?= tcls($tr, 'text-white placeholder:text-white/60', 'text-foreground-950 placeholder:text-foreground-500', 'hdr-search-input bg-transparent text-xs focus:outline-none') ?>>
        </div>
      </form>
      <a href="<?= url('/tim-san') ?>" title="Tìm sân" aria-label="Tìm sân" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-600 hover:text-primary-600 hover:bg-background-100', 'hdr-search-icon h-8 w-8 items-center justify-center rounded-md transition-colors') ?>><i class="ri-search-line text-lg" aria-hidden="true"></i></a>
      <a href="<?= url('/tai-khoan?tab=favorites') ?>" data-fav-toggle="desktop" aria-expanded="false" aria-haspopup="dialog" aria-label="Sân yêu thích" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-600 hover:bg-background-100 hover:text-accent-600', 'relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors') ?>>
        <i class="ri-heart-3-line text-lg" aria-hidden="true"></i>
        <span data-fav-count class="absolute -right-0.5 -top-0.5 <?= $favCount ? 'flex' : 'hidden' ?> h-4 min-w-[16px] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-background-950"><?= $favCount > 9 ? '9+' : $favCount ?></span>
      </a>
      <?php if ($u): ?>
      <button type="button" data-notif-toggle="desktop" aria-expanded="false" aria-haspopup="dialog" title="Thông báo" aria-label="Thông báo" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-600 hover:bg-background-100 hover:text-primary-600', 'relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors') ?>>
        <i class="ri-notification-3-line text-lg" aria-hidden="true"></i>
        <span data-notif-count data-notif-scope="all" class="notif-badge-red absolute -right-1 -top-1 <?= $unreadNotif ? 'flex' : 'hidden' ?> h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white"><?= $unreadNotif > 9 ? '9+' : $unreadNotif ?></span>
      </button>
      <?php endif; ?>
      <?php render_language_toggle($tr); ?>
      <?php render_theme_toggle($tr); ?>
      <?php if ($u): ?>
        <div class="relative" data-dropdown>
          <a href="<?= url($isStaff ? '/chu-san' : '/tai-khoan') ?>" data-dropdown-toggle aria-expanded="false" aria-haspopup="menu" title="<?= e($displayName ?: $short) ?>" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-800 hover:bg-background-100', 'flex cursor-pointer items-center gap-1 rounded-md py-1 px-1.5 transition-colors') ?>>
            <span class="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white"><?= e($initials) ?></span>
            <span data-i18n-romanize class="hdr-wide-only max-w-[96px] truncate whitespace-nowrap text-sm font-semibold"><?= e($short) ?></span>
            <i class="ri-arrow-down-s-line text-base" aria-hidden="true"></i>
          </a>
          <div data-dropdown-menu role="menu" class="absolute right-0 top-[calc(100%+10px)] hidden w-[272px] overflow-hidden rounded-xl border border-background-200 bg-background-50 shadow-xl">
            <a href="<?= url($isStaff ? '/chu-san' : '/tai-khoan') ?>" role="menuitem" class="flex items-center gap-2.5 border-b border-background-200 bg-background-100 px-3.5 py-3.5 transition-colors hover:bg-background-200/70 group" title="Xem thông tin tài khoản">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white transition-transform group-hover:scale-105"><?= e($initials) ?></span>
              <span class="min-w-0">
                <span data-i18n-romanize class="block truncate text-sm font-semibold text-foreground-950 transition-colors group-hover:text-primary-600"><?= e($displayName ?: $short) ?></span>
                <span class="mt-0.5 block truncate text-xs text-foreground-500"><?= e($displayEmail) ?></span>
              </span>
              <span class="ml-auto shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold <?= $isAdmin ? 'bg-accent-100 text-accent-800' : ($isStaff ? 'bg-secondary-200 text-secondary-900' : ($isOwner ? 'bg-primary-100 text-primary-800' : 'bg-secondary-200 text-secondary-900')) ?>"><?= $isAdmin ? 'Quản trị' : ($isStaff ? 'Nhân viên' : ($isOwner ? 'Chủ sân' : 'Khách hàng')) ?></span>
            </a>
            <?php if (!$isStaff): ?>
            <div class="flex flex-col p-1.5">
              <p class="px-2.5 pb-1 pt-1 text-xs font-bold uppercase tracking-[0.14em] text-foreground-400">Tài khoản của tôi</p>
              <a href="<?= url('/tai-khoan?tab=profile') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-user-line text-base text-foreground-500" aria-hidden="true"></i>Hồ sơ cá nhân</a>
              <a href="<?= url('/tai-khoan?tab=history') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-history-line text-base text-primary-600" aria-hidden="true"></i>Lịch sử đặt sân</a>
              <a href="<?= url('/tai-khoan?tab=recurring') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-calendar-2-line text-base text-secondary-600" aria-hidden="true"></i>Lịch cố định của tôi</a>
              <a href="<?= url('/tai-khoan?tab=favorites') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-heart-3-line text-base text-accent-600" aria-hidden="true"></i>Sân yêu thích<?php if ($favCount): ?><span class="ml-auto rounded-full bg-accent-500 px-1.5 py-0.5 text-xs font-bold text-background-950"><?= $favCount ?></span><?php endif; ?></a>
              <a href="<?= url('/tai-khoan?tab=vouchers') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-coupon-3-line text-base text-primary-600" aria-hidden="true"></i>Ví voucher</a>
              <a href="<?= url('/tai-khoan?tab=notifications') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-notification-3-line text-base text-foreground-500" aria-hidden="true"></i>Thông báo<?php if ($unreadNotif): ?><span data-notif-count data-notif-scope="all" class="notif-badge-red ml-auto inline-flex items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white"><?= $unreadNotif ?></span><?php else: ?><span data-notif-count data-notif-scope="all" class="notif-badge-red ml-auto hidden items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white">0</span><?php endif; ?></a>
              <a href="<?= url('/tai-khoan?tab=password') ?>" role="menuitem" class="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground-800 transition-colors hover:bg-background-100"><i class="ri-lock-password-line text-base text-foreground-500" aria-hidden="true"></i>Đổi mật khẩu</a>
            </div>
            <?php endif; ?>
            <?php if ($isStaff || $isOwner || $isAdmin): ?>
              <div class="flex flex-col gap-1 border-t border-background-200 p-1.5">
                <p class="px-2.5 pb-0.5 pt-1 text-xs font-bold uppercase tracking-[0.14em] text-foreground-400">Kênh quản lý</p>
                <?php if ($isStaff): ?>
                  <a href="<?= url('/chu-san') ?>" role="menuitem" class="flex cursor-pointer items-start gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-2.5 py-2 transition-colors hover:bg-primary-100">
                    <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-500 text-white"><i class="ri-user-star-line text-sm" aria-hidden="true"></i></span>
                    <span class="min-w-0"><span class="block whitespace-nowrap text-sm font-semibold text-primary-800">Kênh nhân viên</span><span class="mt-0.5 block text-xs leading-snug text-primary-700/80"><?= e($staff['roleName']) ?> · <?= e($u['business_name'] ?: $u['full_name']) ?></span></span>
                  </a>
                <?php elseif ($isOwner): ?>
                  <a href="<?= url('/chu-san') ?>" role="menuitem" class="flex cursor-pointer items-start gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-2.5 py-2 transition-colors hover:bg-primary-100">
                    <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-500 text-white"><i class="ri-store-2-line text-sm" aria-hidden="true"></i></span>
                    <span class="min-w-0"><span class="block whitespace-nowrap text-sm font-semibold text-primary-800">Kênh chủ sân</span><span class="mt-0.5 block text-xs leading-snug text-primary-700/80">Quản lý sân, lịch đặt và doanh thu</span></span>
                  </a>
                <?php endif; ?>
                <?php if ($isAdmin): ?>
                  <a href="<?= url($imp ? '/thoat-gia-lap' : '/quan-tri') ?>" role="menuitem" class="flex cursor-pointer items-start gap-2.5 rounded-md border border-accent-200 bg-accent-50 px-2.5 py-2 transition-colors hover:bg-accent-100">
                    <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-500 text-background-950"><i class="ri-shield-user-line text-sm" aria-hidden="true"></i></span>
                    <span class="min-w-0"><span class="block whitespace-nowrap text-sm font-semibold text-accent-800"><?= $imp ? 'Trở về Quản trị' : 'Quản trị hệ thống' ?></span><span class="mt-0.5 block text-xs leading-snug text-accent-700/80">Sân, đơn đặt, người dùng và phân quyền</span></span>
                  </a>
                <?php endif; ?>
              </div>
            <?php endif; ?>
            <div class="border-t border-background-200 p-1.5">
              <button type="button" role="menuitem" data-logout class="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-semibold text-accent-700 transition-colors hover:bg-accent-50"><i class="ri-logout-box-r-line text-base" aria-hidden="true"></i>Đăng xuất</button>
            </div>
          </div>
        </div>
      <?php else: ?>
        <?php
        $curPath = current_path();
        $authPages = ['/dang-nhap', '/dang-ky', '/dang-ky-chu-san', '/quen-mat-khau', '/dat-lai-mat-khau', '/dang-xuat'];
        $curFull = !in_array($curPath, $authPages, true) ? $curPath . (!empty($_SERVER['QUERY_STRING']) ? '?' . $_SERVER['QUERY_STRING'] : '') : '';
        $headerLoginUrl = url('/dang-nhap' . ($curFull && $curFull !== '/' ? '?redirect=' . urlencode($curFull) : ''));
        ?>
        <a href="<?= $headerLoginUrl ?>" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-800 hover:bg-background-100', 'hdr-login-btn flex items-center gap-2 rounded-md py-1.5 px-2.5 transition-colors') ?>>
          <span class="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-500 text-background-950"><i class="ri-user-line text-sm" aria-hidden="true"></i></span>
          <span class="whitespace-nowrap font-semibold">Đăng nhập</span>
        </a>
      <?php endif; ?>
      <a href="<?= url('/dat-san') ?>" class="hdr-cta-btn whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-600">Đặt sân</a>
    </div>

    <div class="hdr-mobile-actions items-center gap-1.5 shrink-0">
      <?php if ($u): ?>
      <button type="button" data-notif-toggle="mobile" aria-expanded="false" aria-haspopup="dialog" title="Thông báo" aria-label="Thông báo" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-600 hover:bg-background-100 hover:text-primary-600', 'hdr-mobile-notif relative h-9 w-9 cursor-pointer items-center justify-center rounded-md transition-colors') ?>>
        <i class="ri-notification-3-line text-lg" aria-hidden="true"></i>
        <span data-notif-count data-notif-scope="all" class="notif-badge-red absolute right-0 top-0 <?= $unreadNotif ? 'flex' : 'hidden' ?> h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white"><?= $unreadNotif > 9 ? '9+' : $unreadNotif ?></span>
      </button>
      <?php endif; ?>
      <?php render_language_toggle($tr, 'hdr-mobile-lang'); ?>
      <?php render_theme_toggle($tr, 'hdr-mobile-theme'); ?>
      <a href="<?= url('/dat-san') ?>" class="hdr-mobile-cta whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600">Đặt sân</a>
      <button type="button" data-mobile-toggle aria-label="Mở menu" aria-expanded="false" <?= tcls($tr, 'text-white hover:bg-white/15', 'text-foreground-800 hover:bg-background-100', 'hdr-mobile-menu-btn w-10 h-10 flex items-center justify-center rounded-md transition-colors') ?>>
        <i class="ri-menu-line text-2xl" aria-hidden="true"></i>
      </button>
    </div>
  </div>
  <?php if ($u): ?>
  <div id="site-notif-panel" data-notif-panel role="dialog" aria-label="Trung tâm thông báo" class="hidden fixed z-[120] sm:w-[400px] overflow-hidden rounded-xl border border-background-200 bg-background-50 text-foreground-900 shadow-2xl"></div>
  <?php endif; ?>
  <div id="site-fav-panel" data-fav-panel role="dialog" aria-label="Sân yêu thích" class="hidden fixed z-[120] sm:w-[360px] overflow-hidden rounded-xl border border-background-200 bg-background-50 text-foreground-900 shadow-2xl"></div>

  <div id="mobile-menu" class="hidden max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain bg-background-50 border-t border-background-200 animate-fade-in">
    <nav class="flex flex-col px-4 pt-3 pb-28" aria-label="Điều hướng di động">
      <form action="<?= url('/tim-san') ?>" method="get" role="search" class="mb-2">
        <div class="flex items-center gap-2 rounded-full border border-background-300 bg-background-100 px-3.5 py-2.5 transition-colors focus-within:border-primary-400">
          <i class="ri-search-line text-base text-primary-500" aria-hidden="true"></i>
          <input type="search" name="q" value="<?= e($q) ?>" placeholder="Tìm sân theo tên, đường, khu vực..." aria-label="Tìm kiếm sân thể thao" class="w-full min-w-0 bg-transparent text-sm text-foreground-950 placeholder:text-foreground-500 focus:outline-none">
          <button type="submit" class="shrink-0 whitespace-nowrap rounded-full bg-primary-500 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary-600">Tìm</button>
        </div>
      </form>
      <?php if (!$isOwner && !$isAdmin): ?>
        <a href="<?= url('/dang-ky-chu-san') ?>" class="mt-1 flex items-center justify-between rounded-full border border-accent-300 bg-accent-50 px-3 py-2.5 text-sm font-semibold text-accent-800 hover:bg-accent-100">
          <span class="flex items-center gap-2.5"><i class="ri-store-2-line text-base text-accent-600" aria-hidden="true"></i>Đăng ký sân</span><i class="ri-arrow-right-s-line text-accent-500" aria-hidden="true"></i>
        </a>
      <?php endif; ?>
      <?php foreach ($navMain as $item): ?>
        <a href="<?= url($item[0] . ($item[2] && $item[2] !== 'all' ? '?sport=' . $item[2] : '')) ?>" class="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-foreground-800 hover:bg-background-100"><span><?= e($item[1]) ?></span><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i></a>
      <?php endforeach; ?>
      <p class="px-3 pt-3 pb-1 text-xs font-bold uppercase tracking-wider text-foreground-400">Ưu đãi &amp; Tiện ích</p>
      <?php foreach (array_merge($promoMenu, $toolsMenu) as $x): ?>
        <?php if ($x[0] === '#ai-chat'): ?>
          <button type="button" data-open-chatbot class="flex items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium text-foreground-800 hover:bg-background-100"><span class="flex items-center gap-2.5"><i class="<?= $x[2] ?> text-base text-primary-600" aria-hidden="true"></i><?= e($x[1]) ?></span><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i></button>
        <?php else: ?>
          <a href="<?= url($x[0]) ?>" class="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-foreground-800 hover:bg-background-100"><span class="flex items-center gap-2.5"><i class="<?= $x[2] ?> text-base text-primary-600" aria-hidden="true"></i><?= e($x[1]) ?></span><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i></a>
        <?php endif; ?>
      <?php endforeach; ?>
      <p class="px-3 pt-3 pb-1 text-xs font-bold uppercase tracking-wider text-foreground-400">Giới thiệu &amp; Liên hệ</p>
      <?php foreach ($aboutMenu as $x): ?>
        <a href="<?= url($x[0]) ?>" class="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-foreground-800 hover:bg-background-100"><span class="flex items-center gap-2.5"><i class="<?= $x[2] ?> text-base text-primary-600" aria-hidden="true"></i><?= e($x[1]) ?></span><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i></a>
      <?php endforeach; ?>
      <a href="<?= url('/lien-he') ?>" class="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-foreground-800 hover:bg-background-100"><span class="flex items-center gap-2.5"><i class="ri-phone-line text-base text-primary-600" aria-hidden="true"></i>Liên hệ</span><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i></a>
      <div class="mt-3 flex flex-col gap-2 border-t border-background-200 pt-3">
        <a href="<?= url('/tai-khoan?tab=favorites') ?>" class="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-foreground-800 hover:bg-background-100">
          <i class="ri-heart-3-line text-base text-accent-600" aria-hidden="true"></i>Sân yêu thích
          <?php if ($favCount): ?><span class="ml-auto rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-background-950"><?= $favCount ?></span><?php endif; ?>
          <i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i>
        </a>
        <div class="flex items-center justify-between gap-2 rounded-md bg-background-100 px-3 py-2">
          <span class="flex min-w-0 items-center gap-2 truncate text-sm font-medium text-foreground-800"><i class="ri-translate-2 text-base text-primary-600" aria-hidden="true"></i>Ngôn ngữ</span>
          <div class="flex shrink-0 items-center"><?php render_language_toggle(false); ?></div>
        </div>
        <div class="flex items-center justify-between gap-2 rounded-md bg-background-100 px-3 py-2">
          <span class="flex min-w-0 items-center gap-2 truncate text-sm font-medium text-foreground-800"><i class="ri-contrast-2-line text-base text-primary-600" aria-hidden="true"></i>Giao diện sáng / tối</span>
          <div class="flex shrink-0 items-center"><?php render_theme_toggle(false); ?></div>
        </div>
        <?php if ($isStaff): ?>
          <a href="<?= url('/chu-san') ?>" class="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-foreground-800 hover:bg-background-100"><i class="ri-user-star-line text-base text-primary-600" aria-hidden="true"></i>Kênh nhân viên<i class="ri-arrow-right-s-line ml-auto text-foreground-400" aria-hidden="true"></i></a>
        <?php elseif ($isOwner): ?>
          <a href="<?= url('/chu-san') ?>" class="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-foreground-800 hover:bg-background-100"><i class="ri-store-2-line text-base text-primary-600" aria-hidden="true"></i>Kênh chủ sân<i class="ri-arrow-right-s-line ml-auto text-foreground-400" aria-hidden="true"></i></a>
        <?php endif; ?>
        <?php if ($isAdmin): ?>
          <a href="<?= url($imp ? '/thoat-gia-lap' : '/quan-tri') ?>" class="flex items-center gap-2.5 rounded-md border border-primary-300 bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary-700"><i class="ri-shield-user-line text-base" aria-hidden="true"></i><?= $imp ? 'Trở về Quản trị' : 'Quản trị hệ thống' ?><i class="ri-arrow-right-s-line ml-auto text-primary-400" aria-hidden="true"></i></a>
        <?php endif; ?>
        <?php if ($u): ?>
          <a href="<?= url($isStaff ? '/chu-san' : '/tai-khoan') ?>" class="flex items-center gap-2.5 rounded-md bg-background-100 px-3 py-2.5 transition-colors hover:bg-background-200" title="Xem thông tin tài khoản">
            <span class="flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white"><?= e($initials) ?></span>
            <span class="min-w-0"><span data-i18n-romanize class="block truncate text-sm font-semibold text-foreground-900"><?= e($displayName ?: $short) ?></span><span class="block truncate text-xs text-foreground-500"><?= e($displayEmail) ?></span></span>
            <i class="ri-arrow-right-s-line ml-auto text-foreground-400" aria-hidden="true"></i>
          </a>
          <button type="button" data-logout class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-accent-300 bg-accent-50 px-3 py-2.5 text-sm font-semibold text-accent-700 transition-colors hover:bg-accent-100"><i class="ri-logout-box-r-line text-base" aria-hidden="true"></i>Đăng xuất</button>
        <?php else: ?>
          <a href="<?= url('/tai-khoan') ?>" class="flex items-center gap-2.5 rounded-md bg-background-100 px-3 py-2.5 text-sm font-semibold text-foreground-900"><i class="ri-user-line text-base text-primary-600" aria-hidden="true"></i>Tài khoản của tôi</a>
        <?php endif; ?>
        <a href="<?= url('/dat-san') ?>" class="w-full text-center whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white">Đặt sân</a>
        <?php if (!$u): ?><a href="<?= $headerLoginUrl ?>" class="py-1 text-center text-xs font-medium text-foreground-500">Đăng nhập / Đăng ký</a><?php endif; ?>
      </div>
    </nav>
  </div>
</header>
<?php
}

function render_theme_toggle(bool $tr = false, string $extra = ''): void
{
    ?>
<button type="button" data-theme-toggle aria-label="Giao diện sáng / tối" title="Giao diện sáng / tối" <?= tcls($tr, 'border-white/35 text-white hover:bg-white/15', 'border-background-300 text-foreground-700 hover:border-primary-400 hover:bg-background-100 hover:text-primary-700', 'flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ' . $extra) ?>>
  <i class="ri-sun-line text-lg" data-theme-icon aria-hidden="true"></i>
</button>
<?php
}

function render_language_toggle(bool $tr = false, string $extra = ''): void
{
    ?>
<div role="group" aria-label="Ngôn ngữ" data-lang-group <?= $tr ? 'data-transparent="1"' : '' ?> <?= tcls($tr, 'border-white/35 bg-white/10', 'border-background-300 bg-background-100', 'flex h-9 items-center gap-0.5 rounded-md border p-0.5 transition-colors ' . $extra) ?>>
  <button type="button" data-lang="vi" title="Tiếng Việt" data-no-i18n class="flex h-full w-7 cursor-pointer items-center justify-center rounded text-xs font-bold tracking-wide transition-colors">VI</button>
  <button type="button" data-lang="en" title="English" class="flex h-full w-7 cursor-pointer items-center justify-center rounded text-xs font-bold tracking-wide transition-colors">EN</button>
</div>
<?php
}

// ---------------------------------------------------------------------------
// CHÂN TRANG
// ---------------------------------------------------------------------------

function render_site_footer(): void
{
    $cfg = system_settings_all();
    $hotline = $cfg['hotline'] ?: HOTLINE;
    $email = $cfg['support_email'] ?: SUPPORT_EMAIL;
    $address = $cfg['site_address'] ?: 'TP. Buôn Ma Thuột, Đắk Lắk, Việt Nam';
    $explore = [
        ['Sân bóng đá', '/tim-san?sport=football'],
        ['Sân cầu lông', '/tim-san?sport=badminton'],
        ['Tìm sân trống', '/tim-san'],
        ['Ưu đãi & giờ vàng', '/uu-dai'],
        ['Vòng quay ưu đãi', '/uu-dai#vong-quay'],
        ['Ngẫu nhiên & chia đội', '/ngau-nhien'],
        ['Bản đồ sân', '/ban-do'],
    ];
    $support = [
        ['Về BMT 24H', '/gioi-thieu#ve-bmt'],
        ['Chính sách đặt, hủy, hoàn cọc', '/gioi-thieu#chinh-sach'],
        ['Câu hỏi thường gặp', '/gioi-thieu#faq'],
        ['Đánh giá sân', '/danh-gia'],
        ['Gửi khiếu nại', '/khieu-nai'],
        ['Liên hệ hỗ trợ', '/lien-he'],
        ['Đăng ký sân', '/dang-ky-chu-san'],
        ['Tài khoản của tôi', '/tai-khoan'],
        ['Kênh chủ sân', '/chu-san'],
    ];
    $socials = [['ri-facebook-fill', 'Facebook'], ['ri-messenger-line', 'Messenger'], ['ri-youtube-fill', 'YouTube'], ['ri-tiktok-fill', 'TikTok']];
    ?>
<footer class="mt-auto border-t border-background-200 bg-background-100 text-foreground-600">
  <div class="w-full px-4 md:px-8 py-12 md:py-16">
    <div class="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-10 lg:grid-cols-4">
      <div class="col-span-2 sm:col-span-1">
        <a href="<?= url('/') ?>" class="flex items-center gap-3 mb-4 group">
          <img src="<?= site_logo() ?>" alt="Logo Đặt Sân BMT 24H" class="w-12 h-12 rounded-xl object-contain drop-shadow-md transition-transform group-hover:scale-105">
          <div class="flex flex-col justify-center leading-tight">
            <div class="flex items-center gap-1.5">
              <span data-i18n-en="BMT BOOKING" class="font-heading text-lg font-black tracking-tight text-foreground-950">ĐẶT SÂN BMT</span>
              <span class="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-primary-500 to-emerald-500 px-1.5 py-0.5 text-xs font-black tracking-wider text-white shadow-sm">24H</span>
            </div>
            <span data-i18n-en="BUON MA THUOT SPORTS BOOKING" class="mt-0.5 text-xs font-semibold text-primary-600 tracking-wider">ĐẶT SÂN THỂ THAO BUÔN MA THUỘT</span>
          </div>
        </a>
        <p class="text-sm leading-relaxed text-foreground-600">Nền tảng đặt sân bóng đá và sân cầu lông trực tuyến tại Buôn Ma Thuột, Đắk Lắk. Kết nối người chơi với hơn 30 sân thể thao chất lượng trong vài thao tác.</p>
        <div class="flex items-center gap-2 mt-5">
          <?php foreach ($socials as $s): ?>
            <a href="#" aria-label="<?= $s[1] ?>" class="w-9 h-9 flex items-center justify-center rounded-md bg-primary-500/15 text-foreground-700 transition-colors hover:bg-primary-500 hover:text-foreground-950"><i class="<?= $s[0] ?> text-base" aria-hidden="true"></i></a>
          <?php endforeach; ?>
        </div>
        <a href="<?= url('/dang-ky-chu-san') ?>" class="mt-6 inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-primary-300 bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"><i class="ri-store-2-line text-base" aria-hidden="true"></i>Đăng ký sân</a>
        <p class="mt-2 text-xs leading-relaxed text-foreground-500">Miễn phí đăng ký, nhận đơn đặt sân mỗi ngày.</p>
      </div>
      <div>
        <h4 class="font-heading text-sm font-bold uppercase tracking-wide text-foreground-950 mb-4"><a href="<?= url('/tim-san') ?>" class="hover:text-primary-600 transition-colors">Đặt sân &amp; Tiện ích</a></h4>
        <ul class="space-y-2.5"><?php foreach ($explore as $l): ?><li><a href="<?= url($l[1]) ?>" class="text-sm text-foreground-600 transition-colors hover:text-primary-600"><?= e($l[0]) ?></a></li><?php endforeach; ?></ul>
      </div>
      <div>
        <h4 class="font-heading text-sm font-bold uppercase tracking-wide text-foreground-950 mb-4"><a href="<?= url('/gioi-thieu') ?>" class="hover:text-primary-600 transition-colors">Giới thiệu &amp; Hỗ trợ</a></h4>
        <ul class="space-y-2.5"><?php foreach ($support as $l): ?><li><a href="<?= url($l[1]) ?>" class="text-sm text-foreground-600 transition-colors hover:text-primary-600"><?= e($l[0]) ?></a></li><?php endforeach; ?></ul>
      </div>
      <div class="col-span-2 sm:col-span-1">
        <h4 class="font-heading text-sm font-bold uppercase tracking-wide text-foreground-950 mb-4"><a href="<?= url('/lien-he') ?>" class="hover:text-primary-600 transition-colors">Liên hệ</a></h4>
        <ul class="space-y-3 text-sm text-foreground-600">
          <li class="flex items-start gap-2.5"><i class="ri-map-pin-line text-primary-600 mt-0.5" aria-hidden="true"></i><span><?= e($address) ?></span></li>
          <li class="flex items-start gap-2.5"><i class="ri-phone-line text-primary-600 mt-0.5" aria-hidden="true"></i><a href="tel:<?= preg_replace('/\D/', '', $hotline) ?>" class="hover:text-primary-600 transition-colors"><?= e($hotline) ?></a></li>
          <li class="flex items-start gap-2.5"><i class="ri-mail-line text-primary-600 mt-0.5" aria-hidden="true"></i><a href="mailto:<?= e($email) ?>" class="hover:text-primary-600 transition-colors"><?= e($email) ?></a></li>
          <li class="flex items-start gap-2.5"><i class="ri-time-line text-primary-600 mt-0.5" aria-hidden="true"></i><span>Hỗ trợ 24/7, kể cả ngày lễ</span></li>
        </ul>
      </div>
    </div>
  </div>
  <div class="border-t border-background-200">
    <div class="w-full px-4 md:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
      <p class="text-xs text-foreground-500">© <?= date('Y') ?> <span data-i18n-romanize><?= e($cfg['site_name'] ?: SITE_NAME) ?></span>. Tất cả các quyền được bảo lưu.</p>
      <div class="flex flex-wrap items-center justify-center gap-5 text-xs text-foreground-500">
        <a href="<?= url('/gioi-thieu#chinh-sach') ?>" class="hover:text-primary-600 transition-colors">Chính sách đặt, hủy, hoàn cọc</a>
        <a href="<?= url('/gioi-thieu#faq') ?>" class="hover:text-primary-600 transition-colors">Câu hỏi thường gặp</a>
        <button type="button" data-scroll-top class="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary-600 transition-colors hover:text-primary-700"><i class="ri-arrow-up-line text-sm" aria-hidden="true"></i>Lên đầu trang</button>
      </div>
    </div>
  </div>
</footer>
<?php
}

// ---------------------------------------------------------------------------
// THÔNG BÁO QUYỀN TRUY CẬP (?thong-bao=...)
// ---------------------------------------------------------------------------

function render_access_notice(): void
{
    $code = $_GET['thong-bao'] ?? '';
    if (!$code) return;
    $role = $_GET['vai-tro'] ?? '';
    $labels = ['customer' => 'khách hàng', 'owner' => 'chủ sân', 'admin' => 'quản trị viên'];
    $roleLabel = $labels[$role] ?? 'chưa xác định';
    $notices = [
        'khong-co-quyen' => ['Khu quản trị chỉ dành cho quản trị viên', $role && isset($labels[$role])
            ? "Tài khoản bạn đang đăng nhập có vai trò $roleLabel nên không mở được khu quản trị hệ thống. Bạn vẫn dùng bình thường các khu vực còn lại của website."
            : 'Tài khoản bạn đang đăng nhập chưa được cấp quyền quản trị hệ thống. Bạn vẫn dùng bình thường các khu vực còn lại của website.'],
        'khong-phai-chu-san' => ['Kênh chủ sân chỉ dành cho tài khoản đối tác', $role === 'admin'
            ? 'Tài khoản quản trị cần được cấp thêm vai trò chủ sân để mở kênh này. Vui lòng kiểm tra lại vai trò trong khu quản trị hệ thống.'
            : ($role === 'customer'
                ? 'Tài khoản bạn đang đăng nhập là tài khoản khách hàng nên không mở được kênh chủ sân. Bạn vẫn đặt sân bình thường; nếu muốn cho thuê sân, hãy đăng ký tài khoản đối tác.'
                : 'Tài khoản bạn đang đăng nhập chưa phải tài khoản chủ sân nên không mở được kênh chủ sân. Bạn vẫn đặt sân bình thường; nếu muốn cho thuê sân, hãy đăng ký tài khoản đối tác.')],
        'tai-khoan-bi-khoa' => ['Tài khoản quản trị đang bị tạm khóa', 'Tài khoản của bạn có vai trò quản trị nhưng đang ở trạng thái tạm khóa, nên khu quản trị tạm thời bị đóng. Vui lòng liên hệ người phụ trách hệ thống để mở lại.'],
        'chu-san-bi-khoa' => ['Tài khoản chủ sân đang bị tạm khóa', 'Tài khoản của bạn có vai trò chủ sân nhưng đang ở trạng thái tạm khóa, nên kênh chủ sân tạm thời bị đóng. Các đơn đặt sân đã nhận vẫn được giữ nguyên; vui lòng liên hệ bộ phận vận hành để mở lại.'],
    ];
    if (!isset($notices[$code])) return;
    [$title, $message] = $notices[$code];
    ?>
<div id="access-notice" class="pointer-events-none fixed inset-x-0 bottom-5 z-[120] flex justify-center px-4">
  <div class="pointer-events-auto w-full max-w-lg animate-fade-up rounded-lg border border-accent-300 bg-white px-4 py-3.5">
    <div class="flex items-start gap-3">
      <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-700"><i class="ri-shield-keyhole-line text-lg" aria-hidden="true"></i></span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-foreground-950"><?= e($title) ?></p>
        <p class="mt-1 text-sm leading-relaxed text-foreground-600"><?= e($message) ?></p>
      </div>
      <button type="button" data-close-notice aria-label="Đóng thông báo" class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-foreground-400 transition-colors hover:bg-background-100 hover:text-foreground-800"><i class="ri-close-line" aria-hidden="true"></i></button>
    </div>
  </div>
</div>
<?php
}

// ---------------------------------------------------------------------------
// THÀNH PHẦN DÙNG CHUNG
// ---------------------------------------------------------------------------

/** Khối tiêu đề trang có nút quay lại + breadcrumb. $crumbs = [['Trang chủ', '/'], ['Tên trang']] */
function page_hero(array $crumbs, string $title, string $description = '', ?callable $children = null): void
{
    ?>
<section class="w-full border-b border-background-200 bg-background-100 px-4 md:px-8 py-9 md:py-12">
  <div class="mx-auto w-full max-w-[1280px]">
    <button type="button" data-back class="mb-4 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-background-300 bg-white px-3 py-1.5 text-xs font-medium text-foreground-700 transition-colors hover:border-primary-300 hover:text-primary-700">
      <span class="flex h-4 w-4 items-center justify-center"><i class="ri-arrow-left-line text-sm" aria-hidden="true"></i></span>Quay lại
    </button>
    <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs text-foreground-500">
      <?php foreach ($crumbs as $i => $c): ?>
        <span class="flex items-center gap-1.5">
          <?php if ($i > 0): ?><i class="ri-arrow-right-s-line text-foreground-400" aria-hidden="true"></i><?php endif; ?>
          <?php if (!empty($c[1])): ?><a href="<?= url($c[1]) ?>" class="transition-colors hover:text-primary-600"><?= e($c[0]) ?></a>
          <?php else: ?><span class="text-foreground-900"><?= e($c[0]) ?></span><?php endif; ?>
        </span>
      <?php endforeach; ?>
    </nav>
    <h1 class="mt-3 font-heading text-2xl font-extrabold leading-tight text-foreground-950 md:text-3xl"><?= e($title) ?></h1>
    <?php if ($description): ?><p class="mt-2.5 text-sm leading-relaxed text-foreground-600"><?= e($description) ?></p><?php endif; ?>
    <?php if ($children): ?><div class="mt-6"><?php $children(); ?></div><?php endif; ?>
  </div>
</section>
<?php
}

function section_heading(string $title, string $eyebrow = '', string $description = '', string $align = 'left', string $actionHtml = ''): void
{
    $center = $align === 'center';
    ?>
<div class="flex flex-col gap-4 <?= $center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between' ?>">
  <div class="min-w-0<?= $center ? '' : ' flex-1' ?>">
    <?php if ($eyebrow): ?><span class="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700 mb-3"><span class="w-1.5 h-1.5 rounded-full bg-primary-500"></span><?= e($eyebrow) ?></span><?php endif; ?>
    <h2 class="text-2xl md:text-3xl font-bold text-foreground-950"><?= e($title) ?></h2>
    <?php if ($description): ?><p class="mt-3 text-sm md:text-base text-foreground-600 leading-relaxed"><?= e($description) ?></p><?php endif; ?>
  </div>
  <?php if ($actionHtml): ?><div class="shrink-0"><?= $actionHtml ?></div><?php endif; ?>
</div>
<?php
}

function current_path(): string
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $base = base_path();
    if ($base && strpos($path, $base) === 0) $path = substr($path, strlen($base));
    $path = '/' . trim(rawurldecode($path), '/');
    return $path === '' ? '/' : $path;
}