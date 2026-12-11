<?php
/**
 * KHÁCH - VIẾT ĐÁNH GIÁ — /danh-gia
 * Cho phép khách hàng chọn đơn đã hoàn thành chưa đánh giá, chấm số sao và viết nhận xét.
 */
render_page([
    'title' => 'Đánh giá sân - ' . SITE_NAME,
    'script' => 'pages/reviews.js',
], function () {
    ?>
<div class="w-full px-4 py-10 md:px-8 md:py-14">
  <div class="mx-auto w-full max-w-2xl">
    <div class="mb-6">
      <h1 class="font-heading text-2xl font-extrabold text-foreground-950">Đánh giá sân</h1>
      <p class="mt-1 text-sm text-foreground-500">Cho chúng tôi biết trải nghiệm của bạn sau khi chơi.</p>
    </div>
    <div id="customer-review-root"></div>
  </div>
</div>
<?php
});
