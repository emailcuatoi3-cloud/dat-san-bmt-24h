<?php
/**
 * KHÁCH - GỬI KHIẾU NẠI — /khieu-nai
 * Form gửi khiếu nại và bảng theo dõi trạng thái các khiếu nại đã gửi.
 */
render_page([
    'title' => 'Gửi khiếu nại - ' . SITE_NAME,
    'script' => 'pages/complaints.js',
], function () {
    ?>
<div class="w-full px-4 py-10 md:px-8 md:py-14">
  <div class="mx-auto w-full max-w-2xl">
    <div class="mb-6">
      <h1 class="font-heading text-2xl font-extrabold text-foreground-950">Gửi khiếu nại</h1>
      <p class="mt-1 text-sm text-foreground-500">Gặp vấn đề khi đặt sân hoặc khi chơi? Hãy báo cho chúng tôi.</p>
    </div>
    <div id="customer-complaint-root"></div>
  </div>
</div>
<?php
});
