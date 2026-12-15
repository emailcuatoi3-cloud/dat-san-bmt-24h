/*
 * Module: Controller Chi tiết đơn & Vé điện tử (Mã Minh Hoan - PK04409)
 * - Render tiến trình đơn đặt, đếm ngược thời gian tới giờ ra sân
 * - Xử lý popup phóng to mã QR check-in, tải ảnh vé PNG, xuất file lịch .ics và chia sẻ link
 */
/** Chi tiết đơn: vé QR, tóm tắt, nhắc lịch (Google Calendar / .ics), link chia sẻ. */
import { $, PAGE, esc, url, openModal, statusBadge, formatVnd, api, copyText, toast } from '../core/ui.js';
import { ticketData, ticketQrUrl, downloadTicket, downloadQrImage, copyTicketCode, openQrZoomModal, openPayShareModal } from '../core/ticket.js';
import { formatLongDate, formatRelativeDay, formatShortDate, slotEndTime } from '../lib/format.js';
import { buildBookingShareUrl, buildGoogleCalendarUrl, downloadBookingIcs, formatTimeUntil, getSessionWindow } from '../lib/bookingCalendar.js';
import { cancelPolicyShort, formatCancelDeadline, isBeforeCancelCutoff } from '../lib/cancelPolicy.js';
import { copyTicketText, shareTicketNative } from '../lib/ticketShare.js';
import { HOTLINE, HOLD_MINUTES, bankAccount, buildVietQrUrl, resolveRefundQrSrc } from '../lib/payment.js?v=20261208_01';
import { formatCountdown, remainingHoldSeconds } from '../lib/booking.js?v=20261203_04';
import { subscribeSlots } from '../core/realtime.js';
import { openReviewModal } from '../core/reviewModal.js?v=20261213_01';
import { readMyBookingCodes } from '../lib/myBookings.js';

const b = PAGE.booking;
if (b) {
  const startSlotStr = b.startSlot || (b.slots && b.slots[0]) || '18:00';
  const durMin = Number(b.durationMinutes || ((b.slots && b.slots.length) || 1) * 60);
  const [sh, sm] = startSlotStr.split(':').map(Number);
  const endTotalMin = sh * 60 + (sm || 0) + durMin;
  const endTime = `${String(Math.floor(endTotalMin / 60) % 24).padStart(2, '0')}:${String(endTotalMin % 60).padStart(2, '0')}`;
  const durLabel = durMin === 90 ? '90 phút' : `${durMin / 60} giờ`;
  const isCancelled = b.status === 'cancelled';
  const isPaidOrDeposited = ['paid', 'deposit_paid'].includes(b.paymentStatus);
  const confirmed = ['confirmed', 'completed'].includes(b.status) && isPaidOrDeposited;
  const isPending = b.status === 'pending';
  const isApprovedWaitingDeposit = Boolean(b.approvedAt && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus) && !isCancelled);
  const isWaitingApproval = isPending && !b.approvedAt;
  const isActive = isPending || confirmed || isApprovedWaitingDeposit;
  const cancelActorText = b.cancelledBy === 'system'
    ? 'Hệ thống tự hủy (quá hạn cọc 15p)'
    : (b.cancelledBy === 'owner' || (!b.cancelledBy && b.rejectReason) || (b.cancelledBy && b.cancelledBy.startsWith('staff:')))
      ? (b.approvedAt ? 'Chủ sân đã hủy' : 'Chủ sân từ chối')
      : 'Khách hàng tự hủy';
  const cancelReasonText = b.rejectReason || b.cancelReason || 'Đơn đặt sân đã bị hủy';
  const secondsLeft = isApprovedWaitingDeposit ? remainingHoldSeconds(b.holdExpiresAt) : 0;
  const expired = isApprovedWaitingDeposit && secondsLeft <= 0;
  const urlParams = new URLSearchParams(location.search);
  const wantsQuickReview = urlParams.get('danh-gia') === '1';
  const presetStars = Math.max(0, Math.min(5, Number(urlParams.get('stars') || 0))) || (wantsQuickReview ? 5 : 0);
  const reviewSig = String(PAGE.reviewSig || '');
  let curReview = PAGE.review || null;
  const sessionWindowCheck = getSessionWindow({ ...b, address: b.address });
  const isFinishedForReview = b.status === 'completed' || (b.status === 'confirmed' && Boolean(sessionWindowCheck && Date.now() >= sessionWindowCheck.end.getTime()));

  const extrasSum = Array.isArray(b.extras) ? b.extras.reduce((sum, x) => sum + (Number(x.total) || ((Number(x.price) || 0) * (Number(x.quantity) || 1))), 0) : 0;
  const courtFeeOnly = Math.max(0, (b.baseTotal || b.totalPrice) - extrasSum);
  const data = ticketData(b);
  const note = (ok, text) =>
    `<p class="mt-2.5 flex items-start gap-1.5 rounded-md px-3 py-2.5 text-[11px] leading-relaxed ${ok ? 'border border-primary-300 bg-primary-50/70 text-foreground-800' : 'border border-accent-300 bg-accent-50 text-accent-900'}"><i class="mt-0.5 ${ok ? 'ri-checkbox-circle-line text-primary-600' : 'ri-error-warning-line text-accent-700'}" aria-hidden="true"></i><span>${esc(text)}</span></p>`;
  const chip = (icon, text) => `<span class="inline-flex items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs text-foreground-700"><i class="${icon}" aria-hidden="true"></i>${esc(text)}</span>`;

  const deposit = b.refundInfo?.amount || (b.paymentStatus === 'paid' ? b.totalPrice : (b.depositAmount || Math.round(b.totalPrice * 0.3)));
  const remainder = Math.max(0, b.totalPrice - deposit);
  const refundHighlightBadge = b.paymentStatus === 'refund_pending'
    ? `<span class="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800"><i class="ri-time-line" aria-hidden="true"></i>Chờ hoàn tiền cọc (${formatVnd(deposit)})</span>`
    : b.paymentStatus === 'refunded'
      ? `<span class="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800"><i class="ri-checkbox-circle-fill" aria-hidden="true"></i>Đã hoàn cọc (${formatVnd(deposit)})</span>`
      : '';

  const statusBadgeHtml = isApprovedWaitingDeposit
    ? `<span class="inline-flex items-center gap-1.5 rounded-full border border-accent-300 bg-accent-50 px-2.5 py-1 text-xs font-bold text-accent-900 animate-pulse"><span class="h-1.5 w-1.5 rounded-full bg-accent-500"></span>Chờ chuyển cọc (<span data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>)</span>`
    : statusBadge(b.status);

  $('#hero-chips').innerHTML = `${statusBadgeHtml}${chip('ri-calendar-line text-primary-400', formatLongDate(b.date))}${chip('ri-time-line text-primary-400', `${b.slots[0]} - ${endTime}`)}${chip('ri-alarm-line text-accent-400', formatRelativeDay(b.date))}`;

  // ---- Vé QR hoặc Khối thanh toán cọc ----
  $('#ticket-card').innerHTML = `<section class="rounded-lg border border-primary-200 bg-white p-5 md:p-6">
    <div class="flex flex-col items-start justify-between gap-3 sm:flex-row">
      <div class="min-w-0 flex-1">
        <h2 class="flex items-center gap-2 font-heading text-lg font-bold text-foreground-950">
          <i class="${confirmed ? 'ri-qr-code-line text-primary-600' : isCancelled ? 'ri-close-circle-line text-rose-700' : isApprovedWaitingDeposit ? 'ri-bank-card-line text-accent-600' : 'ri-time-line text-accent-600'}" aria-hidden="true"></i>
          ${confirmed ? 'Vé QR của bạn' : isCancelled ? 'Đơn đặt sân đã bị hủy' : isApprovedWaitingDeposit ? 'Chủ sân đã duyệt — Chuyển khoản cọc' : 'Yêu cầu đặt sân'}
        </h2>
        <p class="mt-1 text-sm leading-relaxed text-foreground-600">
          ${confirmed
            ? 'Mở vé ngay khi tới sân để check-in nhận sân.'
            : isCancelled
              ? `${esc(cancelActorText)}: ${esc(cancelReasonText)}`
              : isApprovedWaitingDeposit
                ? `Vui lòng chuyển cọc trong vòng <b>${HOLD_MINUTES} phút</b> để hoàn tất giữ sân. Quá ${HOLD_MINUTES} phút chưa cọc, hệ thống tự động hủy sân.`
                : 'Yêu cầu đặt sân đang chờ chủ sân duyệt. Khi chủ sân duyệt, hệ thống sẽ mở mã VietQR để bạn chuyển cọc.'}
        </p>
      </div>
      <span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold ${confirmed ? 'border-primary-200 bg-primary-50 text-primary-700' : isCancelled ? 'st-cancelled' : isApprovedWaitingDeposit ? 'border-accent-300 bg-accent-50 text-accent-900 animate-pulse' : 'border-accent-300 bg-accent-50 text-accent-900'}">
        <i class="${confirmed ? 'ri-checkbox-circle-fill' : isCancelled ? 'ri-close-circle-fill' : isApprovedWaitingDeposit ? 'ri-time-fill' : 'ri-time-line animate-pulse'}" aria-hidden="true"></i>
        ${confirmed ? 'Chủ sân đã duyệt – Sân đã giữ' : isCancelled ? esc(cancelActorText) : isApprovedWaitingDeposit ? (expired ? 'Đã hết giờ chuyển cọc' : `Chờ cọc (<span data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>)`) : 'Chờ chủ sân duyệt đơn'}
      </span>
    </div>

    ${isApprovedWaitingDeposit ? `
      <div class="mt-4 rounded-xl border-2 border-primary-300 bg-white p-4 sm:p-5">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 mb-4 border-b border-background-200">
          <div class="flex items-center gap-2">
            <i class="ri-alarm-warning-line text-lg text-accent-700 animate-pulse shrink-0"></i>
            <span class="text-xs font-bold text-foreground-900">Thời gian giữ sân để chuyển cọc:</span>
          </div>
          <span class="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold text-accent-700 bg-accent-50 px-3 py-1 rounded-md border border-accent-300">
            <i class="ri-time-line text-xs"></i><span data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>
          </span>
        </div>
        <div class="grid grid-cols-1 gap-5 md:grid-cols-[340px_1fr] md:items-stretch">
          <div class="flex flex-col items-center gap-2.5">
            <button type="button" data-zoom-vietqr aria-label="Phóng to mã VietQR" class="group relative flex h-[380px] w-full max-w-[340px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-background-200 bg-white p-1 shadow-xs transition-all hover:border-primary-400">
              <img src="${buildVietQrUrl(deposit, b.code)}" alt="VietQR cọc ${formatVnd(deposit)}" class="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02] ${expired ? 'opacity-40' : ''}">
              <span class="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-background-50/90 px-2 py-1 text-[10px] font-semibold text-foreground-700 shadow-xs border border-background-200"><i class="ri-zoom-in-line" aria-hidden="true"></i>Phóng to</span>
            </button>
            <button type="button" data-download-vietqr class="inline-flex w-full max-w-[340px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-xs font-bold text-primary-800 transition-colors hover:bg-primary-100 disabled:opacity-70">
              <i class="ri-download-2-line text-sm" aria-hidden="true"></i><span>Tải ảnh mã VietQR</span>
            </button>
          </div>
          <div class="min-w-0 space-y-3 text-xs sm:text-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
              <span class="text-xs font-medium text-foreground-700">Số tiền cần chuyển:</span>
              <span class="font-heading text-2xl font-black text-primary-600">${formatVnd(deposit)}</span>
            </div>
            <div class="divide-y divide-background-200 rounded-lg border border-background-200 bg-background-50 px-3.5 text-xs sm:text-sm">
              <div class="flex justify-between py-2.5"><span class="text-foreground-500">Ngân hàng</span><span class="font-semibold text-foreground-900">${esc(bankAccount.bankName)}</span></div>
              <div class="flex justify-between py-2.5"><span class="text-foreground-500">Số tài khoản</span><button type="button" data-copy="${esc(bankAccount.accountNumber)}" class="flex cursor-pointer items-center gap-1.5 font-mono font-bold text-foreground-900 hover:text-primary-600">${esc(bankAccount.accountNumber)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
              <div class="flex justify-between py-2.5"><span class="text-foreground-500">Chủ tài khoản</span><span class="font-semibold text-foreground-900">${esc(bankAccount.accountName)}</span></div>
              <div class="flex justify-between py-2.5"><span class="text-foreground-500">Số tiền</span><button type="button" data-copy="${deposit}" class="flex cursor-pointer items-center gap-1.5 font-bold text-primary-600 hover:text-primary-700">${formatVnd(deposit)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
              <div class="flex justify-between py-2.5"><span class="text-foreground-500">Nội dung CK</span><button type="button" data-copy="${esc(b.code)}" class="flex cursor-pointer items-center gap-1.5 font-mono font-bold text-primary-700 hover:text-primary-800">${esc(b.code)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
            </div>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" data-claim-deposit ${expired ? 'disabled' : ''} class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-accent-500 px-4 py-2.5 text-xs font-bold text-background-950 transition-colors hover:bg-accent-600 disabled:opacity-50">
                <i class="ri-check-double-line"></i>Tôi đã chuyển khoản
              </button>
              <button type="button" data-share-pay class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100">
                <i class="ri-share-forward-2-line text-sm"></i>Gửi nhờ thanh toán
              </button>
              <button type="button" data-copy-pay-link class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400">
                <i class="ri-links-line text-sm"></i>Chép link
              </button>
            </div>
          </div>
        </div>
      </div>
    ` : `
      <div class="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        ${
          confirmed
            ? `<button type="button" data-open-qr aria-label="Phóng to mã QR" class="mx-auto flex h-[190px] w-[190px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-background-200 bg-white p-2.5 transition-transform hover:scale-[1.02] sm:mx-0"><img src="${ticketQrUrl(b)}" alt="Mã QR vé đặt sân ${esc(b.code)}" class="h-full w-full object-contain"></button>`
            : isCancelled
            ? `<div class="mx-auto flex h-[190px] w-[190px] shrink-0 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-accent-300 bg-rose-50 p-4 text-center sm:mx-0">
                <i class="ri-close-circle-line text-3xl text-rose-700" aria-hidden="true"></i>
                <p class="text-xs font-bold text-rose-700">${esc(cancelActorText)}</p>
                <p class="text-[11px] leading-relaxed text-foreground-600">Đơn không còn hiệu lực</p>
               </div>`
            : `<div class="mx-auto flex h-[190px] w-[190px] shrink-0 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-accent-300 bg-accent-50/50 p-4 text-center sm:mx-0">
                <i class="ri-time-line text-3xl text-accent-600 animate-pulse" aria-hidden="true"></i>
                <p class="text-xs font-bold text-accent-900">Đang chờ chủ sân duyệt</p>
                <p class="text-[11px] leading-relaxed text-foreground-600">Khi chủ sân duyệt, hệ thống sẽ mở mã VietQR để bạn chuyển cọc trong ${HOLD_MINUTES} phút</p>
               </div>`
        }
        <div class="min-w-0 flex-1">
          <p class="text-xs font-medium text-foreground-500">Mã vé điện tử</p>
          <div class="mt-0.5 flex flex-wrap items-center gap-2">
            <p class="font-mono text-xl font-extrabold tracking-wide text-primary-700 select-all">${esc(b.code)}</p>
            <button type="button" data-copy-code class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-primary-50/70 px-2.5 py-1 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-file-copy-line text-sm" aria-hidden="true"></i><span>Sao chép mã</span></button>
          </div>
          <dl class="mt-3 space-y-2 text-sm"><div><dt class="text-xs text-foreground-500">Sân</dt><dd class="font-semibold text-foreground-950">${esc(b.courtName)}</dd></div><div><dt class="text-xs text-foreground-500">Thời gian</dt><dd class="font-semibold text-foreground-950">${startSlotStr} - ${endTime} (${durLabel}) · ${formatLongDate(b.date)}</dd></div></dl>
          <div class="mt-3 flex flex-wrap gap-2">${
            confirmed
              ? `<button type="button" data-open-qr class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-qr-scan-2-line text-sm" aria-hidden="true"></i>Mở vé QR nhanh</button>
                 <button type="button" data-download-qr class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50/70 px-3.5 py-2.5 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100 disabled:opacity-70"><i class="ri-qr-code-line text-sm" aria-hidden="true"></i>Tải mã QR</button>
                 <button type="button" data-download class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3.5 py-2.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-download-2-line text-sm" aria-hidden="true"></i>Tải ảnh vé</button>
                 <button type="button" onclick="window.print()" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3.5 py-2.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-printer-line text-sm" aria-hidden="true"></i>In vé</button>
                 ${b.status === 'completed' ? `<a href="${url(`/dat-san/${encodeURIComponent(b.courtSlug || '')}?rebook=${encodeURIComponent(b.code)}&offset=7`)}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-accent-500 px-3.5 py-2.5 text-xs font-bold text-background-950 transition-colors hover:bg-accent-600"><i class="ri-refresh-line text-sm" aria-hidden="true"></i>Đặt lại sân</a>` : ''}
                 ${isFinishedForReview ? (curReview ? `<a href="#review-card" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2.5 text-xs font-semibold text-primary-800"><i class="ri-checkbox-circle-line text-sm" aria-hidden="true"></i>Đã đánh giá (${curReview.rating}★)</a>` : `<button type="button" data-open-review class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 bg-accent-50 px-3.5 py-2.5 text-xs font-bold text-accent-900 transition-colors hover:bg-accent-100"><i class="ri-star-smile-line text-sm" aria-hidden="true"></i>Đánh giá sân</button>`) : ''}`
              : isCancelled
              ? `<div class="flex flex-col gap-2.5 w-full">
                  <div class="flex flex-wrap items-center gap-2"><span class="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700 border border-accent-200"><i class="ri-error-warning-line text-sm" aria-hidden="true"></i><b>${esc(cancelActorText)}:</b> ${esc(cancelReasonText)}</span>${refundHighlightBadge}</div>
                  <div class="flex flex-wrap gap-2">
                    <a href="${url(`/dat-san/${encodeURIComponent(b.courtSlug || '')}?rebook=${encodeURIComponent(b.code)}`)}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-accent-500 px-4 py-2.5 text-xs font-bold text-background-950 transition-colors hover:bg-accent-600"><i class="ri-refresh-line text-sm" aria-hidden="true"></i>Đặt lại sân</a>
                    <a href="${url(`/dat-san/${encodeURIComponent(b.courtSlug || '')}?rebook=${encodeURIComponent(b.code)}&offset=7`)}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-calendar-check-line text-sm" aria-hidden="true"></i>Đặt lại tuần sau</a>
                  </div>
                </div>`
              : `<span class="inline-flex items-center gap-1.5 rounded-md bg-accent-50 px-3 py-2 text-xs leading-relaxed text-accent-900 border border-accent-200"><i class="ri-time-line text-sm text-accent-700" aria-hidden="true"></i>Yêu cầu đang chờ chủ sân kiểm tra và duyệt lịch. Vé check-in sẽ mở sau khi hoàn tất cọc.</span>`
          }</div>
        </div>
      </div>
    `}
    <p class="mt-4 flex items-start gap-1.5 rounded-md bg-background-50 px-3 py-2.5 text-[11px] leading-relaxed text-foreground-600"><i class="ri-information-line mt-0.5 text-sm" aria-hidden="true"></i><span>Có mặt trước giờ chơi 10 phút. Vé QR là căn cứ check-in tại sân, chỉ chia sẻ với người cùng đội.</span></p>
    <div data-ticket-note></div>
  </section>`;

  // ---- Đánh giá 1-click sau lượt chơi ----
  function renderReviewSection() {
    const host = $('#review-card');
    if (!host) return;
    if (!isFinishedForReview) {
      host.innerHTML = '';
      return;
    }
    if (curReview) {
      const starsHtml = [1, 2, 3, 4, 5].map((s) => `<i class="text-base ${s <= Number(curReview.rating || 0) ? 'ri-star-fill text-accent-500' : 'ri-star-line text-background-300'}" aria-hidden="true"></i>`).join('');
      host.innerHTML = `<section class="rounded-lg border border-primary-200 bg-white p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="flex items-center gap-2 font-heading text-base font-bold text-foreground-950"><i class="ri-star-smile-fill text-accent-500" aria-hidden="true"></i>Đánh giá của bạn cho lượt chơi này</h2>
          <span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-primary-700"><i class="ri-verified-badge-line" aria-hidden="true"></i>Đã ghi nhận</span>
        </div>
        <div class="mt-2.5 flex items-center gap-1">${starsHtml}<span class="ml-1.5 text-xs font-bold text-foreground-800">${curReview.rating}/5 sao</span></div>
        ${curReview.comment ? `<p class="mt-2 text-sm leading-relaxed text-foreground-700">${esc(curReview.comment)}</p>` : ''}
        ${Array.isArray(curReview.tags) && curReview.tags.length ? `<div class="mt-2 flex flex-wrap gap-1.5">${curReview.tags.map((tg) => `<span class="rounded-full bg-background-100 px-2.5 py-0.5 text-[11px] font-medium text-foreground-700">${esc(tg)}</span>`).join('')}</div>` : ''}
        ${curReview.ownerReply ? `<div class="mt-3 rounded-md border border-primary-200 bg-primary-50 px-3 py-2 text-xs text-primary-900"><p class="font-bold">Phản hồi từ chủ sân:</p><p class="mt-0.5">${esc(curReview.ownerReply)}</p></div>` : ''}
      </section>`;
      return;
    }

    const QUICK_TAGS = ['Mặt sân tốt', 'Đèn sáng', 'Sạch sẽ', 'Nhân viên thân thiện', 'Giá hợp lý', 'Đặt sân nhanh'];
    const STAR_TEXT = { 1: 'Chưa tốt', 2: 'Cần cải thiện', 3: 'Bình thường', 4: 'Tốt', 5: 'Tuyệt vời' };
    const qState = { rating: presetStars || 5, tags: [] };
    host.innerHTML = `<section class="rounded-lg border border-primary-300 bg-white p-5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 class="flex items-center gap-2 font-heading text-base font-bold text-foreground-950"><i class="ri-star-smile-line text-accent-500" aria-hidden="true"></i>Đánh giá trải nghiệm tại ${esc(b.courtName)}</h2>
          <p class="mt-1 text-xs text-foreground-500">Chọn số sao và vài tiêu chí nhanh để góp ý cho chủ sân &amp; cộng đồng người chơi.</p>
        </div>
        <span class="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-700">1 chạm</span>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-1.5" data-inline-stars>
        ${[1, 2, 3, 4, 5].map((s) => `<button type="button" data-istar="${s}" aria-label="Chọn ${s} sao" class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-accent-50"><i class="text-2xl ${s <= qState.rating ? 'ri-star-fill text-accent-500' : 'ri-star-line text-background-400'}" aria-hidden="true"></i></button>`).join('')}
        <span data-istar-label class="ml-1.5 text-xs font-bold text-foreground-800">${STAR_TEXT[qState.rating] || 'Chọn số sao'}</span>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5" data-inline-tags>
        ${QUICK_TAGS.map((tg) => `<button type="button" data-itag="${esc(tg)}" class="cursor-pointer rounded-full border border-background-300 bg-white px-3 py-1 text-xs font-medium text-foreground-700 transition-colors hover:border-primary-400 hover:text-primary-700">${esc(tg)}</button>`).join('')}
      </div>
      <div class="mt-3">
        <textarea id="bd-review-comment" rows="2" maxlength="500" placeholder="Ví dụ: Sân đẹp, đèn sáng đều, nhận sân nhanh..." class="w-full rounded-md border border-background-300 bg-white px-3 py-2 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"></textarea>
        <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1.5 text-[11px]">
            ${['Sân đẹp, đèn sáng, phục vụ nhiệt tình!', 'Đặt sân nhanh, đúng giờ, sẽ quay lại.'].map((sample) => `<button type="button" data-isample="${esc(sample)}" class="cursor-pointer rounded bg-background-100 px-2 py-1 text-foreground-600 hover:bg-primary-50 hover:text-primary-700">+ ${esc(sample)}</button>`).join('')}
          </div>
          <button type="button" id="bd-review-submit" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600 disabled:opacity-70"><i class="ri-send-plane-line" aria-hidden="true"></i>Gửi đánh giá</button>
        </div>
      </div>
      <p id="bd-review-err" class="mt-2 hidden text-xs font-semibold text-accent-700"></p>
    </section>`;

    const paintInlineStars = () => {
      host.querySelectorAll('[data-istar]').forEach((btn) => {
        const s = Number(btn.dataset.istar);
        btn.firstElementChild.className = `text-2xl ${s <= qState.rating ? 'ri-star-fill text-accent-500' : 'ri-star-line text-background-400'}`;
      });
      const lbl = host.querySelector('[data-istar-label]');
      if (lbl) lbl.textContent = STAR_TEXT[qState.rating] || 'Chọn số sao';
    };

    host.addEventListener('click', async (ev) => {
      const sb = ev.target.closest('[data-istar]');
      if (sb) {
        qState.rating = Number(sb.dataset.istar);
        paintInlineStars();
        return;
      }
      const tb = ev.target.closest('[data-itag]');
      if (tb) {
        const val = tb.dataset.itag;
        if (qState.tags.includes(val)) qState.tags = qState.tags.filter((x) => x !== val);
        else if (qState.tags.length < 4) qState.tags.push(val);
        host.querySelectorAll('[data-itag]').forEach((btn) => {
          const on = qState.tags.includes(btn.dataset.itag);
          btn.className = `cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? 'border-primary-400 bg-primary-50 text-primary-800' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400 hover:text-primary-700'}`;
        });
        return;
      }
      const smp = ev.target.closest('[data-isample]');
      if (smp) {
        const ta = host.querySelector('#bd-review-comment');
        if (ta) { ta.value = smp.dataset.isample || ''; ta.focus(); }
        return;
      }
      if (ev.target.closest('#bd-review-submit')) {
        const errEl = host.querySelector('#bd-review-err');
        const btn = host.querySelector('#bd-review-submit');
        const comment = (host.querySelector('#bd-review-comment')?.value || '').trim();
        if (!qState.rating) { errEl.textContent = 'Hãy chọn số sao cho lượt chơi này.'; errEl.classList.remove('hidden'); return; }
        if (comment.length < 5) { errEl.textContent = 'Vui lòng nhập cảm nhận (tối thiểu 5 ký tự) hoặc chọn câu gợi ý nhanh.'; errEl.classList.remove('hidden'); return; }
        errEl.classList.add('hidden');
        btn.disabled = true;
        btn.innerHTML = '<i class="ri-loader-4-line animate-spin"></i> Đang gửi...';
        try {
          const rvRes = await api('reviews', 'submit', {
            courtSlug: b.courtSlug || '',
            bookingCode: b.code,
            codes: readMyBookingCodes(),
            reviewSig,
            rating: qState.rating,
            comment,
            tags: qState.tags,
          });
          curReview = rvRes;
          toast('Cảm ơn bạn đã gửi đánh giá sân!');
          renderReviewSection();
        } catch (err) {
          errEl.textContent = err.message || 'Không thể gửi đánh giá lúc này.';
          errEl.classList.remove('hidden');
          btn.disabled = false;
          btn.innerHTML = '<i class="ri-send-plane-line" aria-hidden="true"></i>Gửi đánh giá';
        }
      }
    });
  }
  renderReviewSection();

  // ---- Tóm tắt đơn ----
  const steps = [
    { title: 'Yêu cầu đặt sân đã gửi', note: `Tạo ngày ${formatShortDate((b.createdAt || b.date).slice(0, 10))}`, done: true },
    {
      title: 'Chủ sân duyệt đơn',
      note: b.status === 'cancelled' ? (b.rejectReason ? `Chủ sân từ chối: ${b.rejectReason}` : 'Đơn đã hủy') : b.approvedAt ? 'Chủ sân đã duyệt lịch đặt sân' : 'Chủ sân đang kiểm tra và duyệt lịch',
      done: Boolean(b.approvedAt || confirmed),
      pending: isWaitingApproval,
    },
    {
      title: `Thanh toán cọc giữ sân (${HOLD_MINUTES} phút)`,
      note: b.paymentStatus === 'refunded'
        ? `Chủ sân đã hoàn tiền cọc ${formatVnd(deposit)}`
        : b.paymentStatus === 'refund_pending'
          ? `Đơn đã hủy — Đang chờ chủ sân hoàn tiền cọc (${formatVnd(deposit)})`
          : confirmed ? 'Đã nhận tiền cọc thành công' : isApprovedWaitingDeposit ? (expired ? `Đã hết thời gian ${HOLD_MINUTES} phút chuyển cọc` : `Vui lòng chuyển cọc trong vòng ${HOLD_MINUTES} phút`) : 'Mở khi chủ sân duyệt đơn',
      done: confirmed || b.paymentStatus === 'refunded',
      pending: isApprovedWaitingDeposit || b.paymentStatus === 'refund_pending',
      danger: expired && isPending,
    },
    {
      title: isCancelled ? cancelActorText : 'Hoàn thành lượt chơi',
      note: isCancelled ? cancelReasonText : b.status === 'completed' ? 'Buổi chơi đã kết thúc, cảm ơn bạn đã sử dụng dịch vụ' : `Dự kiến ${formatLongDate(b.date)}`,
      done: b.status === 'completed',
      danger: b.status === 'cancelled',
    },
  ];
  const dd = (label, value, cls = 'text-foreground-900') => `<div><dt class="text-xs text-foreground-500">${label}</dt><dd class="${cls}">${value}</dd></div>`;
  $('#summary-card').innerHTML = `<section class="overflow-hidden rounded-lg border border-background-200 bg-white">
    <div class="flex flex-col sm:flex-row">
      <div class="h-[170px] w-full shrink-0 overflow-hidden bg-background-100 sm:h-auto sm:w-[240px]"><img src="${esc(b.image)}" alt="${esc(b.courtName)}" class="h-full w-full object-cover object-top"></div>
      <div class="min-w-0 flex-1 p-5">
        <div class="flex flex-wrap items-center gap-2"><h2 class="font-heading text-lg font-bold text-foreground-950">${esc(b.courtName)}</h2>${statusBadgeHtml}</div>
        <p class="mt-1 flex items-start gap-1.5 text-xs text-foreground-500"><i class="ri-map-pin-line mt-0.5" aria-hidden="true"></i><span>${esc(b.address)}</span></p>
        <dl class="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
          ${dd('Mã đơn', esc(b.code), 'font-mono text-xs font-semibold text-foreground-900')}${dd('Loại sân', esc(b.sportLabel))}
          ${dd('Ngày chơi', formatLongDate(b.date), 'font-medium text-foreground-900')}${dd('Khung giờ', `${startSlotStr} - ${endTime} (${durLabel})`, 'font-medium text-foreground-900')}
          ${dd('Giá trung bình', `${formatVnd(Math.round(courtFeeOnly / Math.max(0.5, durMin / 60)))}/giờ`)}${dd('Khu vực', esc(b.area))}
        </dl>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-3 border-t border-background-200 p-5 sm:grid-cols-2">
      <div class="rounded-md border border-background-200 bg-background-50 p-3.5"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Thông tin liên hệ</p><p class="mt-2 text-sm font-semibold text-foreground-950">${esc(b.customerName || 'Khách hàng')}</p>${b.customerPhone ? `<p class="mt-0.5 text-xs text-foreground-600">${esc(b.customerPhone)}</p>` : ''}${b.customerEmail ? `<p class="text-xs text-foreground-600">${esc(b.customerEmail)}</p>` : ''}${b.note ? `<p class="mt-2 border-t border-background-200 pt-2 text-xs leading-relaxed text-foreground-600"><span class="font-semibold text-foreground-800">Ghi chú: </span>${esc(b.note)}</p>` : ''}</div>
      <div class="rounded-md border border-background-200 bg-background-50 p-3.5"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Thanh toán</p><div class="mt-2 space-y-2 text-sm">
        <div class="flex items-start justify-between gap-3 text-foreground-600"><span>Hình thức</span><span class="text-right font-medium text-foreground-900">${refundHighlightBadge || esc(b.payment)}</span></div>
        <div class="flex items-center justify-between gap-3 text-foreground-600"><span>Tiền sân (${durLabel})</span><span class="text-right text-foreground-900">${formatVnd(courtFeeOnly)}</span></div>
        ${Array.isArray(b.extras) && b.extras.length > 0 ? `
          <div class="space-y-1 border-t border-dashed border-background-200 pt-2 text-xs">
            <span class="font-semibold text-foreground-700">Dịch vụ & Tiện ích thêm:</span>
            ${b.extras.map((x) => {
              const q = Number(x.quantity) || 1;
              const name = x.label || x.name || (typeof x === 'string' ? x : 'Dịch vụ');
              const vName = x.variantName ? ` (${esc(x.variantName)})` : '';
              const p = Number(x.price) || 0;
              return `<div class="flex justify-between pl-2 text-foreground-600">
                <span>• ${esc(name)}${vName}${q > 1 ? ` x${q}` : ''}</span>
                <span class="font-medium">${formatVnd(p * q)}</span>
              </div>`;
            }).join('')}
          </div>
        ` : ''}
        ${b.discount ? `<div class="flex items-center justify-between gap-3 text-accent-700"><span class="flex items-center gap-1"><i class="ri-coupon-3-line" aria-hidden="true"></i>Mã ${esc(b.promoCode || '')}</span><span class="text-right font-semibold">-${formatVnd(b.discount)}</span></div>` : ''}
        <div class="flex items-center justify-between gap-3 border-t border-background-200 pt-2 text-foreground-800"><span class="font-semibold">Tổng tiền sân</span><span class="font-heading font-bold text-foreground-950">${formatVnd(b.totalPrice)}</span></div>
        ${b.paymentStatus === 'refund_pending' ? `
          <div class="flex items-center justify-between gap-3 rounded border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
            <span class="font-bold"><i class="ri-time-line mr-1"></i>Chờ hoàn tiền cọc:</span>
            <span class="font-heading font-extrabold">${formatVnd(deposit)}</span>
          </div>
          ${b.refundInfo && (b.refundInfo.bankAccount || b.refundInfo.account) ? `<p class="text-[11px] text-foreground-600">TK nhận hoàn: <b>${esc(b.refundInfo.bankName || b.refundInfo.bank || '')}</b> · <span class="font-mono font-semibold">${esc(b.refundInfo.bankAccount || b.refundInfo.account)}</span> (${esc(b.refundInfo.bankHolder || b.refundInfo.name || '')})</p>` : ''}
          ${b.refundInfo?.qrImage ? `<div class="mt-1.5 flex items-center gap-2 rounded border border-background-200 bg-background-50 p-2"><img src="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" alt="Ảnh mã QR nhận hoàn" class="h-12 w-12 rounded border border-background-200 bg-white object-contain p-0.5"><div class="text-[11px]"><p class="font-semibold text-foreground-800">Ảnh mã QR nhận hoàn</p><a href="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" target="_blank" rel="noopener" class="font-semibold text-primary-700 underline">Xem ảnh phóng to</a></div></div>` : ''}`
        : b.paymentStatus === 'refunded' ? `
          <div class="flex items-center justify-between gap-3 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-xs text-emerald-900">
            <span class="font-bold"><i class="ri-checkbox-circle-fill mr-1"></i>Đã hoàn cọc:</span>
            <span class="font-heading font-extrabold">${formatVnd(deposit)}</span>
          </div>
          ${b.refundInfo?.qrImage ? `<div class="mt-1.5 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50/40 p-2"><img src="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" alt="Ảnh mã QR hoàn cọc" class="h-12 w-12 rounded border border-background-200 bg-white object-contain p-0.5"><div class="text-[11px]"><p class="font-semibold text-emerald-900">Mã QR đã dùng hoàn cọc</p><a href="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" target="_blank" rel="noopener" class="font-semibold text-emerald-700 underline">Xem ảnh phóng to</a></div></div>` : ''}`
        : `<div class="flex items-center justify-between gap-3 rounded border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-xs">
          <span class="font-medium text-accent-900">${b.paymentStatus === 'paid' ? 'Đã thanh toán (100%):' : 'Tiền cọc đã thanh toán:'}</span>
          <span class="font-heading font-bold text-accent-700">${formatVnd(deposit)}</span>
        </div>
        ${b.paymentStatus !== 'paid' && !isCancelled ? `
          <div class="flex items-center justify-between gap-3 border-t border-dashed border-background-200 pt-1.5 text-xs text-foreground-600">
            <span>Còn lại thanh toán tại sân:</span>
            <span class="font-heading text-sm font-extrabold text-primary-600">${formatVnd(remainder)}</span>
          </div>` : ''}`}
      </div></div>
    </div>
    <div class="border-t border-background-200 p-5"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Trạng thái đơn</p>
      <ol class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">${steps
        .map(
          (s) => `<li class="flex gap-2.5"><span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${s.danger ? 'bg-accent-100 text-accent-700' : s.done ? 'bg-primary-100 text-primary-700' : s.pending ? 'bg-accent-100 text-accent-700' : 'bg-background-200 text-foreground-400'}"><i class="text-[11px] ${s.danger ? 'ri-close-line' : s.done ? 'ri-check-line' : s.pending ? 'ri-time-line' : 'ri-subtract-line'}" aria-hidden="true"></i></span><div class="min-w-0"><p class="text-sm font-semibold text-foreground-900">${s.title}</p><p class="text-xs leading-relaxed text-foreground-500">${esc(s.note)}</p></div></li>`,
        )
        .join('')}</ol></div>
    <div class="border-t border-background-200 bg-background-50 p-5"><div class="flex items-start gap-2.5"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary-600"><i class="ri-shield-check-line text-lg" aria-hidden="true"></i></span><div class="min-w-0">
      <p class="text-xs font-semibold uppercase tracking-wide text-foreground-500">Chính sách hủy sân</p>
      <p class="mt-1 text-xs leading-relaxed text-foreground-600">${cancelPolicyShort} ${b.checkedInAt ? '<span class="font-semibold text-emerald-700">Đơn đã check-in nhận sân nên không thể hủy.</span>' : isActive ? (isBeforeCancelCutoff(b.date, b.slots) ? `<span class="font-semibold text-foreground-800">Hạn hủy vé của đơn này: ${formatCancelDeadline(b.date, b.slots[0])}.</span>` : '<span class="font-semibold text-amber-800">Đơn đặt sát giờ chơi (trong vòng 4 giờ) nên không áp dụng tự hủy online.</span>') : ''}</p>
      <p class="mt-1.5 text-[11px] leading-relaxed text-foreground-500">Cần đổi giờ hoặc hủy sát giờ, gọi <a href="tel:${HOTLINE.replace(/\D/g, '')}" class="font-semibold text-primary-600 hover:text-primary-700">${HOTLINE}</a> để chủ sân hỗ trợ trực tiếp.${b.checkedInAt ? '' : (isActive && !isBeforeCancelCutoff(b.date, b.slots) ? ' Hiện đã qua mốc hủy tự động trên hệ thống.' : '')}</p>
    </div></div></div>
  </section>`;

  // ---- Nhắc lịch ----
  const calBooking = { ...b, address: b.address };
  function renderReminder() {
    const session = getSessionWindow(calBooking);
    const now = Date.now();
    const startAt = session ? session.start.getTime() : 0;
    const endAt = session ? session.end.getTime() : 0;
    let box = '';
    if (isActive && session && startAt - now > 0)
      box = `<div class="mt-3 rounded-lg border border-primary-200 bg-primary-50/50 p-3.5"><p class="text-[11px] font-semibold uppercase tracking-wide text-primary-700">Còn lại tới giờ chơi</p><p class="mt-1 font-heading text-2xl font-extrabold leading-tight text-foreground-950">${formatTimeUntil(startAt - now)}</p><p class="mt-1 text-[11px] text-foreground-600">Bắt đầu ${b.slots[0]} · ${formatLongDate(b.date)}</p></div>`;
    else if (isActive && session && now >= startAt && now < endAt)
      box = `<div class="mt-3 rounded-lg border border-primary-200 bg-primary-50/50 p-3.5"><p class="text-[11px] font-semibold uppercase tracking-wide text-primary-700">Đang trong giờ chơi</p><p class="mt-1 font-heading text-xl font-extrabold leading-tight text-foreground-950">Kết thúc sau ${formatTimeUntil(endAt - now)}</p><p class="mt-1 text-[11px] text-foreground-600">Khung giờ ${b.slots[0]} - ${endTime}</p></div>`;
    else if (!isActive)
      box = `<div class="mt-3 rounded-lg border border-background-200 bg-background-50 p-3.5"><p class="text-xs leading-relaxed text-foreground-600">${b.status === 'cancelled' ? 'Đơn này đã hủy nên không còn lịch nhắc. Bạn có thể đặt lại khung giờ khác nếu cần.' : session && now >= endAt ? 'Lượt chơi đã kết thúc. Bạn có thể đặt lại sân cho tuần tới.' : 'Đơn đã hoàn thành, lịch nhắc không còn cần thiết.'}</p></div>`;
    $('#reminder-card [data-remind-box]').innerHTML = box;
  }
  $('#reminder-card').innerHTML = `<section class="rounded-lg border border-background-200 bg-white p-5">
    <h2 class="flex items-center gap-2 font-heading text-base font-bold text-foreground-950"><i class="ri-notification-3-line text-accent-500" aria-hidden="true"></i>Nhắc lịch chơi</h2>
    <p class="mt-1 text-xs leading-relaxed text-foreground-600">Thêm vào lịch điện thoại để không quên giờ ra sân.</p>
    <div data-remind-box></div>
    <div class="mt-3 flex flex-col gap-2">
      <a href="${esc(buildGoogleCalendarUrl(calBooking))}" target="_blank" rel="noopener noreferrer" class="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-google-fill" aria-hidden="true"></i>Thêm vào Google Calendar</a>
      <button type="button" data-ics class="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-calendar-check-line" aria-hidden="true"></i>Tải nhắc lịch (.ics)</button>
    </div>
    <div data-ics-note></div>
    <div class="mt-3 flex flex-wrap gap-1.5"><span class="inline-flex items-center gap-1 rounded-full bg-background-100 px-2.5 py-1 text-[10px] font-medium text-foreground-600"><i class="ri-alarm-line" aria-hidden="true"></i>Nhắc trước 2 giờ</span><span class="inline-flex items-center gap-1 rounded-full bg-background-100 px-2.5 py-1 text-[10px] font-medium text-foreground-600"><i class="ri-alarm-line" aria-hidden="true"></i>Nhắc trước 45 phút</span></div>
  </section>`;
  renderReminder();
  setInterval(renderReminder, 30000);

  // ---- Link chia sẻ ----
  const shareUrl = buildBookingShareUrl(b.code);
  $('#share-card').innerHTML = `<section class="rounded-lg border border-background-200 bg-white p-5">
    <h2 class="flex items-center gap-2 font-heading text-base font-bold text-foreground-950"><i class="ri-link text-primary-600" aria-hidden="true"></i>Link chia sẻ đơn</h2>
    <p class="mt-1 text-xs leading-relaxed text-foreground-600">Gửi đường dẫn này cho người cùng đội để họ tự mở vé QR và xem giờ chơi, không cần chụp lại vé.</p>
    <div class="mt-3 flex items-center gap-2 rounded-md border border-background-300 bg-background-50 px-3 py-2"><i class="ri-links-line shrink-0 text-foreground-400" aria-hidden="true"></i><input type="text" readonly value="${esc(shareUrl)}" onfocus="this.select()" aria-label="Đường dẫn chia sẻ của đơn đặt sân" class="min-w-0 flex-1 cursor-text bg-transparent text-xs text-foreground-800 outline-none"></div>
    <div class="mt-2.5 flex flex-col gap-2 sm:flex-row">
      <button type="button" data-copy-link class="flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-file-copy-line text-sm" aria-hidden="true"></i>Sao chép link</button>
      <button type="button" data-share-link class="flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3 py-2.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-share-forward-2-line text-sm" aria-hidden="true"></i>Chia sẻ</button>
    </div>
    <div data-share-note></div>
    <p class="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-foreground-500"><i class="ri-lock-2-line mt-0.5" aria-hidden="true"></i><span>Ai có đường dẫn đều xem được vé của đơn này. Chỉ chia sẻ trong nhóm đội của bạn và thu hồi tin nhắn khi không cần nữa.</span></p>
  </section>`;

  // ---- Modal vé QR phóng to ----
  function openQrModal() {
    const modal = openModal({
      size: 'max-w-md',
      html: `<div class="p-5">
        <div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="text-[11px] font-semibold uppercase tracking-wide text-foreground-500">Vé điện tử</p><h2 class="mt-0.5 font-heading text-base font-extrabold text-foreground-950">${esc(b.courtName)}</h2><p class="mt-0.5 font-mono text-xs font-semibold text-primary-700">${esc(b.code)}</p></div><button type="button" data-close aria-label="Đóng" class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-500 transition-colors hover:bg-background-100 hover:text-foreground-900"><i class="ri-close-line text-xl" aria-hidden="true"></i></button></div>
        <div class="mt-4 w-full rounded-xl border border-dashed border-primary-300 bg-primary-50/30 p-4"><div class="mx-auto h-[260px] w-[260px] max-w-full overflow-hidden rounded-lg bg-white p-3"><img src="${ticketQrUrl(b)}" alt="Mã QR vé đặt sân ${esc(b.code)}" class="h-full w-full object-contain"></div><p class="mt-3 text-center text-xs font-semibold text-primary-900">Đưa mã này cho nhân viên sân khi tới nhận sân</p><p class="mt-1 text-center text-[11px] leading-relaxed text-foreground-600">Mẹo: tăng độ sáng màn hình để máy quét nhận mã nhanh hơn.</p></div>
        <dl class="mt-3 grid grid-cols-1 gap-y-2 rounded-md border border-background-200 bg-background-50 p-3.5 text-sm sm:grid-cols-2"><div><dt class="text-xs text-foreground-500">Ngày chơi</dt><dd class="font-semibold text-foreground-950">${formatLongDate(b.date)}</dd></div><div><dt class="text-xs text-foreground-500">Khung giờ</dt><dd class="font-semibold text-foreground-950">${b.slots[0]} - ${endTime}</dd></div><div class="sm:col-span-2"><dt class="text-xs text-foreground-500">Địa chỉ</dt><dd class="text-foreground-800">${esc(b.address)}</dd></div></dl>
        <div class="mt-3 flex flex-col gap-2"><button type="button" data-download class="flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-download-2-line text-base" aria-hidden="true"></i>Tải ảnh vé về máy</button><button type="button" data-close class="w-full cursor-pointer whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700">Đóng vé</button></div>
      </div>`,
    });
    modal.el.querySelector('[data-download]').addEventListener('click', () => doDownload(modal.el));
  }

  async function doDownload(scope) {
    const target = scope.querySelector('[data-ticket-note]') || scope.firstElementChild;
    try {
      const msg = await downloadTicket(data);
      if (target === scope.querySelector('[data-ticket-note]')) target.innerHTML = note(true, msg);
    } catch (error) {
      $('[data-ticket-note]').innerHTML = note(false, error.message || 'Chưa tạo được ảnh vé. Vui lòng thử lại.');
    }
  }

  document.addEventListener('click', async (event) => {
    const t = event.target;
    if (t.closest('[data-claim-deposit]')) {
      const btn = t.closest('[data-claim-deposit]');
      const origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i class="ri-loader-4-line animate-spin text-sm"></i> Đang đối soát giao dịch…';
      try {
        if (window.APP?.paymentTestMode || window.__APP_CONFIG__?.paymentTestMode) {
          const resTest = await api('booking', 'confirm_test', { id: b.id });
          if (resTest?.confirmed) {
            toast('Đã xác nhận cọc thành công! Đang mở vé QR...');
            location.reload();
            return;
          }
        }
        let res = await api('booking', 'check_sepay', { id: b.id });
        for (let i = 0; i < 3 && !res?.confirmed && !res?.cancelled; i += 1) {
          await new Promise((r) => setTimeout(r, 2000));
          res = await api('booking', 'check_sepay', { id: b.id });
        }
        if (res?.confirmed) {
          toast('Đã ghi nhận tiền chuyển khoản thành công! Đang mở vé QR...');
          location.reload();
          return;
        }
        if (res?.cancelled) {
          toast('Đơn đặt sân đã bị hủy hoặc hết thời gian chuyển cọc.', 'error');
          location.reload();
          return;
        }
        btn.disabled = false;
        btn.innerHTML = origHtml;
        toast(`Chưa nhận được tiền chuyển khoản cho mã đơn ${b.code}. Nếu bạn vừa chuyển, vui lòng chờ 10–30 giây rồi bấm kiểm tra lại.`, 'warning');
      } catch (err) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
        toast(err.message || 'Không thể kiểm tra giao dịch lúc này. Vui lòng thử lại.', 'error');
      }
      return;
    }
    if (t.closest('[data-copy-code]')) return copyTicketCode(b.code, t.closest('[data-copy-code]'));
    if (t.closest('[data-copy]')) {
      const btn = t.closest('[data-copy]');
      const ok = await copyText(btn.dataset.copy);
      const icon = btn.querySelector('i');
      if (ok && icon) {
        icon.className = 'ri-check-line text-primary-600';
        setTimeout(() => (icon.className = 'ri-file-copy-line'), 1600);
      }
      if (ok) toast('Đã sao chép vào bộ nhớ tạm.');
      return;
    }
    if (t.closest('[data-download-vietqr]')) {
      return downloadQrImage(buildVietQrUrl(deposit, b.code), b.code, t.closest('[data-download-vietqr]'), 'vietqr');
    }
    if (t.closest('[data-zoom-vietqr]')) {
      return openQrZoomModal(
        buildVietQrUrl(deposit, b.code),
        `Mã VietQR thanh toán #${b.code}`,
        `${bankAccount.bankName} · STK ${bankAccount.accountNumber} · ${formatVnd(deposit)}`,
        b.code,
        'vietqr'
      );
    }
    if (t.closest('[data-copy-pay-link]')) {
      const payUrl = `${window.location.origin}${url(`/don-dat-san/${encodeURIComponent(b.code)}`)}`;
      const ok = await copyText(payUrl);
      return toast(ok ? 'Đã sao chép link thanh toán!' : 'Chưa sao chép được link.', ok ? 'success' : 'error');
    }
    if (t.closest('[data-share-pay]')) {
      return openPayShareModal({
        code: b.code,
        courtName: b.courtName,
        timeText: `${startSlotStr} - ${endTime} (${durLabel}) · ${formatLongDate(b.date)}`,
        amount: deposit,
        bankName: bankAccount.bankName,
        accountNumber: bankAccount.accountNumber,
        accountName: bankAccount.accountName,
        qrUrl: buildVietQrUrl(deposit, b.code),
      });
    }
    if (t.closest('[data-download-qr]')) return downloadQrImage(data.qrUrl, b.code, t.closest('[data-download-qr]'));
    if (t.closest('[data-open-qr]')) return openQrModal();
    if (t.closest('#ticket-card [data-download]')) return doDownload($('#ticket-card'));
    if (t.closest('[data-ics]')) {
      const ok = downloadBookingIcs(calBooking);
      $('[data-ics-note]').innerHTML = note(ok, ok ? 'Đã tải tệp nhắc lịch. Mở tệp bằng ứng dụng Lịch (iPhone/Android) để thêm sự kiện kèm 2 lần nhắc.' : 'Chưa tạo được tệp nhắc lịch. Bạn thử lại hoặc dùng nút Google Calendar bên trên.');
      return;
    }
    if (t.closest('[data-copy-link]')) {
      const ok = await copyTicketText(shareUrl);
      $('[data-share-note]').innerHTML = note(ok, ok ? 'Đã sao chép đường dẫn. Gửi vào nhóm Zalo hoặc Messenger của đội là mở được ngay.' : 'Chưa sao chép tự động được. Bấm giữ vào ô đường dẫn để chép tay.');
      return;
    }
    if (t.closest('[data-open-review]')) {
      if (curReview) return;
      return openReviewModal({
        courtName: b.courtName,
        courtSlug: b.courtSlug || '',
        bookingCode: b.code,
        initialRating: presetStars || 5,
        reviewSig,
        onSubmitted: (rvRes) => {
          curReview = rvRes;
          toast('Cảm ơn bạn đã gửi đánh giá sân!');
          renderReviewSection();
        },
      });
    }
    if (t.closest('[data-share-link]')) {
      const outcome = await shareTicketNative({ title: `Đơn đặt sân ${b.code}`, text: `${b.courtName} · ${b.slots[0]} - ${endTime} · ${formatLongDate(b.date)}\n${shareUrl}` });
      if (outcome === 'shared') $('[data-share-note]').innerHTML = note(true, 'Đã mở hộp chia sẻ của thiết bị. Chọn ứng dụng để gửi đường dẫn đơn.');
      else if (outcome === 'cancelled') $('[data-share-note]').innerHTML = '';
      else {
        const ok = await copyTicketText(shareUrl);
        $('[data-share-note]').innerHTML = note(ok, ok ? 'Thiết bị chưa hỗ trợ hộp chia sẻ. Đường dẫn đã được sao chép để bạn dán vào cuộc trò chuyện.' : 'Chưa chia sẻ được. Bạn bấm giữ vào ô đường dẫn để chép tay.');
      }
    }
  });

  if (new URLSearchParams(location.search).get('ve') === '1' && confirmed) openQrModal();
  if (wantsQuickReview && isFinishedForReview && !curReview) {
    setTimeout(() => {
      document.getElementById('review-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('bd-review-comment')?.focus();
    }, 120);
  }

  if (isPending || isApprovedWaitingDeposit) {
    let reloading = false;
    const checkLatestAndReload = async () => {
      if (reloading) return;
      try {
        if (isApprovedWaitingDeposit) {
          const sepayRes = await api('booking', 'check_sepay', { id: b.id });
          if (sepayRes?.confirmed || sepayRes?.cancelled) {
            reloading = true;
            clearInterval(detailPollInterval);
            detailWs?.unsubscribe();
            location.reload();
            return;
          }
        }
        const latest = await api('booking', 'get', { code: b.code }, 'GET');
        if (latest && (latest.approvedAt !== b.approvedAt || latest.status !== b.status || latest.paymentStatus !== b.paymentStatus)) {
          reloading = true;
          clearInterval(detailPollInterval);
          detailWs?.unsubscribe();
          location.reload();
        }
      } catch (e) {
        // ignore background poll errors
      }
    };
    const detailWs = subscribeSlots({
      date: b.date,
      courtId: b.courtId || '',
      bookingCode: b.code,
      onBookingUpdate: (ev) => {
        if (ev?.bookingCode === String(b.code || '').toUpperCase()) checkLatestAndReload();
      },
    });
    const detailPollInterval = setInterval(checkLatestAndReload, 5000);
  }

  if (isApprovedWaitingDeposit && !expired) {
    const countdownInterval = setInterval(() => {
      const sec = remainingHoldSeconds(b.holdExpiresAt);
      document.querySelectorAll('[data-countdown]').forEach((el) => {
        el.textContent = formatCountdown(sec);
      });
      if (sec <= 0) {
        clearInterval(countdownInterval);
        location.reload();
      }
    }, 1000);
  }
}
