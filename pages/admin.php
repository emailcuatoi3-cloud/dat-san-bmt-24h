<?php
/**
 * TRANG QUẢN TRỊ — /quan-tri?tab=...
 * Chỉ hiện các mục mà bộ quyền của quản trị viên được phép; nội dung do assets/js/pages/admin.js vẽ.
 */
$u = current_user();
$access = admin_access();
$meta = [
    'overview' => ['Tổng quan hệ thống', 'Doanh thu nền tảng (phí sàn), số chủ sân, khách hàng, đối soát và các yêu cầu Admin cần duyệt.'],
    'accounts' => ['Quản lý tài khoản', 'Tài khoản khách hàng, tài khoản chủ sân, duyệt đăng ký chủ sân và quản trị viên & phân quyền.'],
    'courts' => ['Quản lý sân', 'Danh sách sân, chi tiết sân, duyệt sân mới và tạm ngưng sân vi phạm.'],
    'bookings' => ['Quản lý đơn đặt sân', 'Theo dõi toàn bộ đơn đặt sân của khách, duyệt hoặc từ chối đơn còn chờ xử lý.'],
    'payments' => ['Thanh toán & đối soát', 'Giao dịch toàn hệ thống, đối soát & chuyển tiền chủ sân và xử lý yêu cầu hoàn tiền.'],
    'moderation' => ['Đánh giá, khiếu nại & liên hệ', 'Kiểm duyệt đánh giá công khai, xử lý khiếu nại vi phạm và phản hồi đơn liên hệ từ khách hàng.'],
    'content' => ['Quản lý nội dung', 'Biên tập banner, tin tức, câu hỏi thường gặp (FAQ) và chính sách hiển thị trên toàn hệ thống.'],
    'promotions' => ['Quản lý mã giảm giá', 'Quản lý mã giảm giá toàn hệ thống, theo dõi lượt sử dụng, ngân sách đã giảm và doanh thu mang lại.'],
    'wheel' => ['Quản lý vòng quay', 'Bật/tắt vòng quay ưu đãi, chọn mã giảm giá, tỷ lệ trúng và theo dõi lịch sử lượt quay.'],
    'categories' => ['Danh mục', 'Quản lý loại sân (môn thể thao), tiện ích sân và khu vực hiển thị.'],
    'reports' => ['Báo cáo doanh thu', 'Thống kê doanh thu toàn hệ thống theo thời gian, chủ sân, sân và bộ môn; xuất Excel.'],
    'ai' => ['Quản lý AI · Cấu hình chatbot', 'Thiết lập trợ lý AI tư vấn khách hàng, lời chào, gợi ý nhanh và kịch bản hỏi – đáp tự động.'],
    'settings' => ['Cấu hình hệ thống', 'Thông tin website, cấu hình Email SMTP, cổng thanh toán VietQR, chính sách chung và nhật ký thao tác quản trị.'],
];
$tabAliases = [
    'owners' => ['accounts', 'owners'],
    'invoices' => ['payments', 'transactions'],
    'audit' => ['settings', 'audit'],
];
$allowed = $access['allowed'];
$rawTab = $_GET['tab'] ?? 'overview';
$subTab = $_GET['sub'] ?? '';
if ($rawTab === 'content' && $subTab === 'promotions') {
    $rawTab = 'promotions';
    $subTab = '';
}
if ($rawTab === 'content' && $subTab === 'wheel') {
    $rawTab = 'wheel';
    $subTab = '';
}
if (isset($tabAliases[$rawTab])) {
    [$tab, $subTab] = $tabAliases[$rawTab];
} else {
    $tab = $rawTab;
}
$denied = isset($meta[$tab]) && !in_array($tab, $allowed, true);
if (!isset($meta[$tab]) || $denied) $tab = $allowed[0] ?? 'overview';
$modulesByKey = [];
foreach (ADMIN_MODULES as $m) {
    if (in_array($m['key'], $allowed, true)) {
        $modulesByKey[$m['key']] = $m;
    }
}
$adminGroupsRaw = [
    ['Vận hành', ['overview', 'accounts', 'courts', 'bookings', 'payments']],
    ['Kiểm duyệt & nội dung', ['moderation', 'content', 'promotions', 'wheel', 'categories']],
    ['Hệ thống & báo cáo', ['reports', 'ai', 'settings']],
];
$adminGroups = [];
foreach ($adminGroupsRaw as [$grpLabel, $keys]) {
    $grpItems = [];
    foreach ($keys as $k) {
        if (isset($modulesByKey[$k])) $grpItems[] = $modulesByKey[$k];
    }
    if ($grpItems) $adminGroups[] = [$grpLabel, $grpItems];
}

render_page([
    'title' => $meta[$tab][0] . ' · Quản trị - ' . SITE_NAME,
    'layout' => 'bare',
    'bodyClass' => 'bg-background-100',
    'script' => 'pages/admin.js',
    'data' => ['tab' => $tab, 'sub' => $subTab, 'access' => $access, 'denied' => $denied, 'modules' => ADMIN_MODULES],
], function () use ($u, $access, $meta, $tab, $adminGroups, $denied) {
    $imp = impersonating_admin();
    render_dashboard_sidebar_styles();
    ?>
<div class="min-h-screen bg-background-100" <?= $imp ? 'style="padding-top: var(--ghost-banner-height, 44px);"' : '' ?>>
  <div id="owner-overlay" class="fixed inset-0 z-40 hidden bg-black/40 lg:hidden"></div>
  <aside id="owner-sidebar" class="fixed inset-y-0 left-0 z-50 flex w-[264px] -translate-x-full flex-col transition-transform lg:translate-x-0" <?= $imp ? 'style="top: var(--ghost-banner-height, 44px);"' : '' ?>>
    <a href="<?= url('/') ?>" class="flex h-16 shrink-0 items-center gap-3 px-5 group" style="border-bottom:1px solid rgba(255,255,255,0.1)">
      <img src="<?= site_logo() ?>" alt="Logo Đặt Sân BMT 24H" class="h-10 w-10 rounded-xl object-contain transition-transform group-hover:scale-105" style="background:rgba(255,255,255,0.1);padding:2px">
      <div class="leading-tight">
        <div class="flex items-center gap-1.5">
          <span class="font-heading text-sm font-black" style="color:#fff">BMT 24H</span>
          <span class="rounded px-1.5 py-0.5 text-[10px] font-bold" style="background:#0B9664;color:#fff">24H</span>
        </div>
        <span class="block text-xs font-medium" style="color:rgba(167,243,208,0.78)">Trang quản trị</span>
      </div>
    </a>
    <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Điều hướng quản trị">
      <?php foreach ($adminGroups as [$grpLabel, $grpItems]): ?>
        <p class="ow-nav-group mb-1.5 mt-4 px-3 text-[11px] font-bold uppercase tracking-wider first:mt-0"><?= $grpLabel ?></p>
        <?php foreach ($grpItems as $m): ?>
          <a href="<?= url('/quan-tri?tab=' . $m['key']) ?>" class="ow-nav-item <?= $m['key'] === $tab ? 'is-active' : '' ?> mb-0.5 flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors">
            <span class="flex items-center gap-2.5"><i class="<?= $m['icon'] ?> text-lg" aria-hidden="true"></i><?= $m['label'] ?></span>
            <span data-badge="<?= $m['key'] ?>" class="hidden min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold text-white" style="background:#FF7A41"></span>
          </a>
        <?php endforeach; ?>
      <?php endforeach; ?>
    </nav>
    <div class="p-4" style="border-top:1px solid rgba(255,255,255,0.1)">
      <div class="flex items-center gap-2.5">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style="background:#0B9664"><?= e(initials_of($u['full_name'], $u['email'])) ?></span>
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-white"><?= e($access['actorName']) ?></p>
          <p class="truncate text-xs" style="color:#6ee7b7"><?= e($access['roleName']) ?></p>
        </div>
      </div>
      <a href="<?= url('/') ?>" class="mt-3 flex items-center gap-2 text-xs font-semibold" style="color:rgba(167,243,208,0.75)"><i class="ri-arrow-left-line" aria-hidden="true"></i>Về trang khách hàng</a>
    </div>
  </aside>

  <div class="lg:ml-[264px]">
    <header class="sticky z-30 flex h-16 items-center justify-between gap-3 border-b border-background-200 bg-background-50/95 px-4 backdrop-blur-md md:px-6" <?= $imp ? 'style="top: var(--ghost-banner-height, 44px);"' : 'style="top: 0;"' ?>>
      <div class="flex min-w-0 items-center gap-3">
        <button type="button" id="owner-menu-btn" class="flex h-9 w-9 items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 hover:bg-background-200 lg:hidden" aria-label="Mở menu"><i class="ri-menu-line text-lg" aria-hidden="true"></i></button>
        <div class="min-w-0">
          <p class="truncate text-xs font-medium text-foreground-500">Xin chào, <?= e($access['actorName']) ?> <span class="rounded border border-primary-300 bg-primary-100 px-1.5 py-0.5 text-xs font-bold text-primary-800">Quản trị</span></p>
          <p class="flex items-center gap-1.5 truncate font-heading text-sm font-bold text-foreground-950"><i class="ri-shield-user-line text-primary-600" aria-hidden="true"></i><?= e($access['roleName']) ?></p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <?php render_language_toggle(false); ?>
        <?php render_theme_toggle(false); ?>
        <?php
        $ssrAdminBell = $u ? (int) q_val("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0 AND (role_scope = 'admin' OR (role_scope = 'all' AND link LIKE '/quan-tri%'))", [$u['id']]) : 0;
        ?>
        <div id="admin-notif-wrap" class="relative">
          <button type="button" id="admin-bell-btn" class="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 transition-colors hover:border-primary-400 hover:bg-background-200 hover:text-primary-700" aria-label="Thông báo quản trị" aria-expanded="false" aria-controls="admin-notif-panel">
            <i class="ri-notification-3-line text-lg" aria-hidden="true"></i>
            <span id="admin-bell" class="notif-badge-red absolute -right-1 -top-1 <?= $ssrAdminBell ? 'flex' : 'hidden' ?> h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-center text-[10px] font-extrabold leading-[18px] text-white ring-2 ring-background-100"><?= $ssrAdminBell > 99 ? '99+' : ($ssrAdminBell ?: '') ?></span>
          </button>
          <div id="admin-notif-panel" class="hidden absolute right-0 top-full z-50 mt-2 w-80 sm:w-96 overflow-hidden rounded-xl border border-background-300 bg-background-100 shadow-2xl">
            <div class="flex items-center justify-between gap-2 border-b border-background-200 px-3.5 py-2.5">
              <div class="min-w-0">
                <p class="font-heading text-xs font-bold uppercase tracking-wide text-foreground-900">Thông báo quản trị</p>
                <p id="admin-notif-sub" class="text-[11px] text-foreground-500">Đang cập nhật hệ thống</p>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" data-dash-read-all class="hidden cursor-pointer rounded-md border border-background-300 bg-background-50 px-2 py-1 text-[11px] font-semibold text-foreground-700 hover:border-primary-400 hover:text-primary-700" title="Đánh dấu đã đọc tất cả"><i class="ri-check-double-line" aria-hidden="true"></i></button>
                <button type="button" id="admin-push-btn" class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700 hover:bg-primary-100">
                  <i class="ri-notification-badge-line"></i><span>Bật đẩy</span>
                </button>
              </div>
            </div>
            <div data-dash-tabs class="flex gap-1 border-b border-background-200 bg-background-50 px-2.5 py-1.5"></div>
            <div id="admin-notif-list" class="max-h-80 divide-y divide-background-200 overflow-y-auto">
              <p class="p-4 text-center text-xs text-foreground-500">Chưa có thông báo mới.</p>
            </div>
            <div data-dash-footer class="flex items-center justify-between gap-2 border-t border-background-200 bg-background-50 px-3.5 py-2 text-xs">
              <a href="<?= url('/quan-tri?tab=overview') ?>" class="font-semibold text-primary-700 hover:underline">Tổng quan vận hành &rarr;</a>
              <a href="<?= url('/tai-khoan?tab=notifications') ?>" class="font-semibold text-foreground-500 hover:text-primary-700">Trung tâm thông báo</a>
            </div>
          </div>
        </div>
        <a href="<?= url('/') ?>" target="_blank" class="hidden items-center gap-1.5 rounded-md border border-background-300 bg-background-100 px-3 py-2 text-sm font-semibold text-foreground-800 hover:border-primary-400 hover:bg-background-200 hover:text-primary-700 md:inline-flex"><i class="ri-external-link-line" aria-hidden="true"></i>Xem website</a>
        <button type="button" data-logout class="flex h-9 w-9 items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 hover:border-accent-400 hover:bg-accent-50/20 hover:text-accent-600" aria-label="Đăng xuất" title="Đăng xuất"><i class="ri-logout-box-r-line text-lg" aria-hidden="true"></i></button>
      </div>
    </header>

    <main class="mx-auto w-full max-w-[1180px] px-4 py-6 md:px-6 md:py-8">
      <?php if ($denied): ?>
        <div class="mb-5 flex items-start gap-2 rounded-lg border border-accent-300 bg-accent-50 px-4 py-3 text-sm text-accent-800"><i class="ri-lock-line mt-0.5" aria-hidden="true"></i>Bộ quyền "<?= e($access['roleName']) ?>" chưa được cấp quyền cho mục bạn vừa mở. Đã chuyển về mục được phép.</div>
      <?php endif; ?>
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0" style="flex: 1 1 280px;">
          <h1 class="font-heading text-2xl font-extrabold text-foreground-950 md:text-3xl"><?= $meta[$tab][0] ?></h1>
          <p class="mt-1.5 text-sm leading-relaxed text-foreground-600"><?= $meta[$tab][1] ?></p>
        </div>
        <div id="owner-actions" class="flex max-w-full flex-wrap items-center gap-2"></div>
      </div>
      <div id="owner-subbar"></div>
      <div id="owner-main"></div>
    </main>
  </div>
</div>
<?php
});
