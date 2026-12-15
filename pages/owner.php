<?php
/**
 * KÊNH CHỦ SÂN — /chu-san?tab=...
 * PHP dựng khung (thanh bên + đầu trang), nội dung từng tab do assets/js/pages/owner.js vẽ từ API api/owner.php.
 */
$u = current_user();
// Cấu trúc thanh bên bám sát 9 nhóm của Sitemap Chủ sân
$groups = [
    ['Vận hành', [
        ['overview', 'Tổng quan', 'ri-dashboard-3-line'],
        ['courts', 'Quản lý sân', 'ri-football-line'],
        ['bookings', 'Đơn đặt sân', 'ri-calendar-check-line'],
        ['payments', 'Thanh toán', 'ri-bill-line'],
    ]],
    ['Kinh doanh', [
        ['services', 'Dịch vụ', 'ri-cup-line'],
        ['promotions', 'Khuyến mãi', 'ri-coupon-3-line'],
        ['customers', 'Khách hàng & đánh giá', 'ri-group-line'],
    ]],
    ['Hệ thống cơ sở', [
        ['staff', 'Quản lý nhân viên', 'ri-team-line'],
        ['logs', 'Nhật ký hoạt động', 'ri-history-line'],
        ['settings', 'Cài đặt', 'ri-settings-3-line'],
        ['account', 'Tài khoản', 'ri-user-settings-line'],
    ]],
];
$meta = [
    'overview' => ['Tổng quan', 'Đơn hôm nay, doanh thu, yêu cầu chờ xử lý, thống kê khung giờ và thống kê doanh thu.'],
    'courts' => ['Quản lý sân', 'Danh sách sân, chi tiết sân, thêm sân mới, bảng giá & khung giờ và khóa sân bảo trì.'],
    'bookings' => ['Đơn đặt sân', 'Lịch sân trực quan, danh sách đơn đặt, lịch cố định hằng tuần và tạo đơn tại quầy.'],
    'payments' => ['Thanh toán', 'Hóa đơn & chi tiết hóa đơn, lịch sử thanh toán tiền cọc và quản lý yêu cầu hoàn tiền.'],
    'services' => ['Dịch vụ', 'Quản lý dịch vụ bán kèm, nhập kho và theo dõi tồn kho nước uống, dụng cụ.'],
    'promotions' => ['Khuyến mãi', 'Tạo mã giảm giá và thiết lập chương trình ưu đãi giờ vàng thu hút khách.'],
    'customers' => ['Khách hàng & đánh giá', 'Danh sách khách hàng, phản hồi đánh giá công khai và tiếp nhận khiếu nại.'],
    'staff' => ['Quản lý nhân viên', 'Danh sách nhân viên cơ sở, tài khoản đăng nhập, phân quyền thao tác và kiểm soát thu ngân.'],
    'logs' => ['Nhật ký hoạt động', 'Theo dõi toàn bộ lịch sử thao tác đơn đặt sân, check-in, thu chi, quản lý sân, kho dịch vụ, nhân viên và cấu hình cơ sở.'],
    'settings' => ['Cài đặt', 'Chính sách đặt sân, tiền cọc, hủy sân và cấu hình nhận thông báo.'],
    'account' => ['Tài khoản', 'Hồ sơ chủ sân, tài khoản ngân hàng nhận tiền VietQR, đổi mật khẩu và đăng xuất.'],
];
// Giữ tương thích với các đường dẫn tab cũ
$tabAliases = [
    'schedule' => ['courts', 'schedule'],
    'invoices' => ['payments', 'invoices'],
    'deposits' => ['payments', 'refunds'],
    'reports' => ['overview', 'reports'],
    'reviews' => ['customers', 'reviews'],
];
$rawTab = $_GET['tab'] ?? 'overview';
$subTab = $_GET['sub'] ?? '';
// Chuyển hướng sub-tab staff cũ sang tab chính staff
if ($rawTab === 'settings' && $subTab === 'staff') {
    $rawTab = 'staff';
    $subTab = '';
}
if (isset($tabAliases[$rawTab])) {
    [$tab, $subTab] = $tabAliases[$rawTab];
} else {
    $tab = isset($meta[$rawTab]) ? $rawTab : 'overview';
}
$business = $u['business_name'] ?: $u['full_name'];

$staff = current_staff();
if ($staff) {
    $filteredGroups = [];
    foreach ($groups as [$grpLabel, $items]) {
        $allowedItems = [];
        foreach ($items as $item) {
            [$key] = $item;
            if (staff_can($key)) {
                $allowedItems[] = $item;
            }
        }
        if ($allowedItems) {
            $filteredGroups[] = [$grpLabel, $allowedItems];
        }
    }
    $groups = $filteredGroups;
    if (!staff_can($tab)) {
        $tab = $groups[0][1][0][0] ?? 'bookings';
    }
}

render_page([
    'title' => $meta[$tab][0] . ' · Kênh chủ sân - ' . SITE_NAME,
    'layout' => 'bare',
    'bodyClass' => 'bg-background-100',
    'script' => 'pages/owner.js',
    'data' => [
        'tab' => $tab, 'sub' => $subTab, 'meta' => $meta, 'business' => $business, 'staff' => $staff,
        'rejectReasons' => OWNER_REJECT_REASONS, 'otherReason' => CANCEL_OTHER_REASON,
        'areas' => court_areas(), 'facilityImages' => FACILITY_IMAGES,
    ],
], function () use ($u, $staff, $groups, $meta, $tab, $subTab, $business) {
    $imp = impersonating_admin();
    render_dashboard_sidebar_styles();
    ?>
<div class="min-h-screen bg-background-100" <?= $imp ? 'style="padding-top: var(--ghost-banner-height, 44px);"' : '' ?>>
  <!-- Thanh bên -->
  <div id="owner-overlay" class="fixed inset-0 z-40 hidden bg-black/40 lg:hidden"></div>
  <aside id="owner-sidebar" class="fixed inset-y-0 left-0 z-50 flex w-[264px] -translate-x-full flex-col transition-transform lg:translate-x-0" <?= $imp ? 'style="top: var(--ghost-banner-height, 44px);"' : '' ?>>
    <a href="<?= url('/') ?>" class="flex h-16 shrink-0 items-center gap-3 px-5 group" style="border-bottom:1px solid rgba(255,255,255,0.1)">
      <img src="<?= site_logo() ?>" alt="Logo Đặt Sân BMT 24H" class="h-10 w-10 rounded-xl object-contain transition-transform group-hover:scale-105" style="background:rgba(255,255,255,0.1);padding:2px">
      <div class="leading-tight">
        <div class="flex items-center gap-1.5">
          <span class="font-heading text-sm font-black" style="color:#fff">BMT 24H</span>
          <span class="rounded px-1.5 py-0.5 text-[10px] font-bold" style="background:#0B9664;color:#fff">24H</span>
        </div>
        <span class="block text-xs font-medium" style="color:rgba(167,243,208,0.78)">Đặt Sân BMT 24H</span>
      </div>
    </a>
    <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Điều hướng chủ sân">
      <?php foreach ($groups as [$label, $items]): ?>
        <p class="ow-nav-group mb-1.5 mt-4 px-3 text-[11px] font-bold uppercase tracking-wider first:mt-0"><?= $label ?></p>
        <?php foreach ($items as [$key, $text, $icon]): ?>
          <a href="<?= url('/chu-san?tab=' . $key) ?>" data-tab="<?= $key ?>" class="ow-nav-item <?= $key === $tab ? 'is-active' : '' ?> mb-0.5 flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors">
            <span class="flex items-center gap-2.5"><i class="<?= $icon ?> text-lg" aria-hidden="true"></i><?= $text ?></span>
            <span data-badge="<?= $key ?>" class="hidden min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold text-white" style="background:#FF7A41"></span>
          </a>
        <?php endforeach; ?>
      <?php endforeach; ?>
    </nav>
    <div class="p-4" style="border-top:1px solid rgba(255,255,255,0.1)">
      <div class="flex items-center gap-2.5">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style="background:<?= $staff ? '#0B9664' : 'rgba(255,255,255,0.16)' ?>"><?= e(initials_of($staff ? $staff['name'] : $u['full_name'], $staff ? $staff['email'] : $u['email'])) ?></span>
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-white"><?= e($staff ? $staff['name'] : $business) ?></p>
          <p class="truncate text-xs" style="color:<?= $staff ? '#6ee7b7' : 'rgba(167,243,208,0.75)' ?>"><?= e($staff ? ($staff['roleName'] . ' · ' . $business) : $u['email']) ?></p>
        </div>
      </div>
      <a href="<?= url('/') ?>" class="mt-3 flex items-center gap-2 text-xs font-semibold" style="color:rgba(167,243,208,0.85)"><i class="ri-arrow-left-line" aria-hidden="true"></i>Về trang khách hàng</a>
      <?php if ($imp): ?>
        <a href="<?= url('/thoat-gia-lap') ?>" class="mt-2 flex items-center gap-2 text-xs font-semibold" style="color:#FF7A41"><i class="ri-shield-user-line" aria-hidden="true"></i>Thoát giả lập & Về Quản trị</a>
      <?php endif; ?>
    </div>
  </aside>

  <div class="lg:ml-[264px]">
    <!-- Đầu trang -->
    <header class="sticky z-30 flex h-16 items-center justify-between gap-3 border-b border-background-200 bg-background-50/95 px-4 backdrop-blur-md md:px-6" <?= $imp ? 'style="top: var(--ghost-banner-height, 44px);"' : 'style="top: 0;"' ?>>
      <div class="flex min-w-0 items-center gap-3">
        <button type="button" id="owner-menu-btn" class="flex h-9 w-9 items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 hover:bg-background-200 lg:hidden" aria-label="Mở menu"><i class="ri-menu-line text-lg" aria-hidden="true"></i></button>
        <div class="min-w-0">
          <?php
          $isManager = $staff && mb_stripos($staff['roleName'], 'quản lý') !== false;
          $roleBadge = $staff
              ? ($isManager
                  ? '<span class="rounded bg-primary-100 px-1.5 py-0.5 text-xs font-bold text-primary-800 border border-primary-300">Quản lý</span>'
                  : '<span class="rounded bg-background-200 px-1.5 py-0.5 text-xs font-bold text-foreground-700">Nhân viên</span>')
              : '<span class="rounded bg-accent-100 px-1.5 py-0.5 text-xs font-bold text-accent-800">Chủ sân</span>';
          $courtSub = $staff
              ? (!empty($staff['courtName']) ? (' · ' . $staff['courtName']) : (!empty($staff['courtId']) ? (' · Sân #' . $staff['courtId']) : ' · Toàn cơ sở'))
              : '';
          ?>
          <p class="truncate text-xs font-medium text-foreground-500">Xin chào, <?= e($staff ? $staff['name'] : ($u['full_name'] ?: $business)) ?> <?= $roleBadge ?></p>
          <p class="truncate font-heading text-sm font-bold text-foreground-950"><?= e($staff ? ($staff['roleName'] . $courtSub . ' · ' . $business) : $business) ?></p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <?php if ($imp): ?>
          <a href="<?= url('/thoat-gia-lap') ?>" class="inline-flex items-center gap-1.5 rounded-md border border-accent-300 bg-accent-50 px-2.5 py-1.5 text-xs font-bold text-accent-800 hover:bg-accent-100" title="Thoát giả lập và trở lại Quản trị">
            <i class="ri-shield-user-line" aria-hidden="true"></i><span class="hidden sm:inline">Về Quản trị</span>
          </a>
        <?php endif; ?>
        <?php render_language_toggle(false); ?>
        <?php render_theme_toggle(false); ?>
        <?php
        $ssrOwnerBell = $u ? (int) q_val("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0 AND (role_scope = 'owner' OR (role_scope = 'all' AND link LIKE '/chu-san%'))", [$u['id']]) : 0;
        ?>
        <div id="owner-notif-wrap" class="relative">
          <button type="button" id="owner-bell-btn" class="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 transition-colors hover:border-primary-400 hover:bg-background-200 hover:text-primary-700" aria-label="Thông báo đơn đặt sân" aria-expanded="false" aria-controls="owner-notif-panel">
            <i class="ri-notification-3-line text-lg" aria-hidden="true"></i>
            <span id="owner-bell" class="notif-badge-red absolute -right-1 -top-1 <?= $ssrOwnerBell ? 'flex' : 'hidden' ?> h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-center text-[10px] font-extrabold leading-[18px] text-white ring-2 ring-background-100"><?= $ssrOwnerBell > 99 ? '99+' : ($ssrOwnerBell ?: '') ?></span>
          </button>
          <div id="owner-notif-panel" class="hidden absolute right-0 top-full z-50 mt-2 w-80 sm:w-96 overflow-hidden rounded-xl border border-background-300 bg-background-100 shadow-2xl">
            <div class="flex items-center justify-between gap-2 border-b border-background-200 px-3.5 py-2.5">
              <div class="min-w-0">
                <p class="font-heading text-xs font-bold uppercase tracking-wide text-foreground-900">Thông báo chủ sân</p>
                <p id="owner-notif-sub" class="text-[11px] text-foreground-500">Đang cập nhật theo thời gian thực</p>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" data-dash-read-all class="hidden cursor-pointer rounded-md border border-background-300 bg-background-50 px-2 py-1 text-[11px] font-semibold text-foreground-700 hover:border-primary-400 hover:text-primary-700" title="Đánh dấu đã đọc tất cả"><i class="ri-check-double-line" aria-hidden="true"></i></button>
                <button type="button" id="owner-push-btn" class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700 hover:bg-primary-100">
                  <i class="ri-notification-badge-line"></i><span>Bật đẩy</span>
                </button>
              </div>
            </div>
            <div data-dash-tabs class="flex gap-1 border-b border-background-200 bg-background-50 px-2.5 py-1.5"></div>
            <div id="owner-notif-list" class="max-h-80 divide-y divide-background-200 overflow-y-auto">
              <p class="p-4 text-center text-xs text-foreground-500">Không có thông báo mới.</p>
            </div>
            <div data-dash-footer class="flex items-center justify-between gap-2 border-t border-background-200 bg-background-50 px-3.5 py-2 text-xs">
              <a href="<?= url('/chu-san?tab=bookings') ?>" id="owner-notif-all" class="font-semibold text-primary-700 hover:underline">Xem đơn đặt sân &rarr;</a>
              <a href="<?= url('/tai-khoan?tab=notifications') ?>" class="font-semibold text-foreground-500 hover:text-primary-700">Trung tâm thông báo</a>
            </div>
          </div>
        </div>
        <?php if (!$staff || staff_can('bookings')): ?>
          <button type="button" id="quick-scan-btn" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100" title="Quét QR Check-in"><i class="ri-qr-scan-2-line text-base" aria-hidden="true"></i><span class="hidden sm:inline">Quét QR Check-in</span></button>
        <?php endif; ?>
        <button type="button" id="counter-btn" class="hidden items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-600 md:inline-flex"><i class="ri-add-line" aria-hidden="true"></i>Tạo đơn tại quầy</button>
        <button type="button" data-logout class="flex h-9 w-9 items-center justify-center rounded-md border border-background-300 bg-background-100 text-foreground-700 hover:border-accent-400 hover:bg-accent-50/20 hover:text-accent-600" aria-label="Đăng xuất" title="Đăng xuất"><i class="ri-logout-box-r-line text-lg" aria-hidden="true"></i></button>
      </div>
    </header>

    <main class="mx-auto w-full max-w-[1180px] px-4 py-6 md:px-6 md:py-8">
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0" style="flex: 1 1 280px;">
          <?php if ($tab === 'overview' && $subTab === 'reports'): ?>
            <h1 class="flex items-center gap-2.5 font-heading text-2xl font-extrabold text-foreground-950 md:text-3xl"><i class="ri-bar-chart-box-fill text-primary-500" aria-hidden="true"></i>Thống kê &amp; Báo cáo</h1>
            <p class="mt-1 text-sm text-foreground-600">Tổng quan hiệu quả kinh doanh</p>
          <?php else: ?>
            <h1 class="font-heading text-2xl font-extrabold text-foreground-950 md:text-3xl"><?= $meta[$tab][0] ?></h1>
            <p class="mt-1.5 text-sm leading-relaxed text-foreground-600"><?= $meta[$tab][1] ?></p>
          <?php endif; ?>
        </div>
        <div id="owner-actions" class="flex max-w-full flex-wrap items-center gap-2"></div>
      </div>
      <div id="owner-subbar"></div>
      <div id="owner-main"><?= '' ?></div>
    </main>
  </div>
</div>
<?php
});
