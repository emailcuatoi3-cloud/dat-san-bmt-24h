/** Trang tài khoản khách hàng: tổng quan, đơn sắp tới, lịch sử, hóa đơn, sân yêu thích, hồ sơ. */
import { $, $$, APP, PAGE, api, esc, url, toast, openModal, confirmBox, statusBadge, setBusy, formatVnd, loadingBlock, copyText, formatDateTime } from '../core/ui.js';
import {
  ntStore, NOTIF_TYPE_META, SCOPE_LABEL, fetchNotifications, markNotificationRead, clearReadNotifications,
  saveNotifyPrefs, formatRelativeTime, updatePushBtnElement, handlePushPermissionClick, sortActionableNotifications,
} from '../core/notificationCenter.js?v=20261215_02';
import { bindFavoriteButtons, courtCard, getFavorites } from '../core/components.js';
import { openReviewModal } from '../core/reviewModal.js';
import { openReportModal } from '../core/reportModal.js';
import { ticketData, ticketQrUrl, downloadTicket } from '../core/ticket.js';
import { invoiceBadge, openInvoiceModal, exportInvoices, slotRange } from '../core/invoice.js';
import { formatLongDate, formatRelativeDay, formatShortDate, isTodayOrLater, parseIsoDate, slotEndTime } from '../lib/format.js';
import { formatCountdown, remainingHoldSeconds } from '../lib/booking.js?v=20261203_04';
import { readMyBookingCodes, rememberBookingCode } from '../lib/myBookings.js';
import { CANCEL_CUTOFF_HOURS, cancelLockedNotice, cancelPolicyFull, formatCancelDeadline, isBeforeCancelCutoff } from '../lib/cancelPolicy.js';
import { HOTLINE, HOLD_MINUTES, VIETQR_BANKS, readQrImageFile, resolveRefundQrSrc } from '../lib/payment.js?v=20261208_01';
import { WEEKDAY_SHORT } from '../lib/promotions.js';

const user = APP.user;
const initTab = PAGE.tab === 'upcoming' || PAGE.tab === 'overview' ? 'history' : PAGE.tab;
const st = {
  tab: initTab,
  bookings: [],
  reviewed: new Set(),
  reports: {},
  loading: true,
  error: '',
  historyFilter: PAGE.tab === 'upcoming' ? 'upcoming' : 'all',
  historySort: 'created_desc',
  historyQuery: '',
  invoices: null,
  invoiceFilter: 'all',
  recurring: null,
  vouchers: null,
  notifications: null,
  notifScope: 'all',
  notifFilter: 'all',
  notifSearch: '',
  notifPrefsOpen: false,
};
const main = $('#account-main');

// ---------------- Dữ liệu ----------------
async function load() {
  st.loading = true;
  render();
  try {
    const data = await api('account', 'bookings', { codes: readMyBookingCodes() });
    st.bookings = data.bookings;
    st.reviewed = new Set(data.reviewed);
    st.reports = data.reports || {};
    st.error = '';
  } catch {
    st.error = 'Chưa tải được các đơn đã đặt trên thiết bị này. Vui lòng thử lại.';
  }
  st.loading = false;
  if (user) {
    fetchNotifications({ scope: 'all', limit: 60, force: true, quiet: true }).then((store) => {
      st.notifications = store.items || [];
      render();
    });
  }
  render();
  // Tự động mở hộp thoại đánh giá nếu đi từ thông báo ?tab=history&review=CODE
  const reviewCode = new URLSearchParams(window.location.search).get('review');
  if (reviewCode) {
    const cleanParams = new URLSearchParams(window.location.search);
    cleanParams.delete('review');
    const qs = cleanParams.toString();
    history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
    const target = st.bookings.find((b) => b.code === reviewCode);
    if (target && !st.reviewed.has(target.code)) {
      review(target);
    }
  }
}

const isUpcoming = (b) => (b.status === 'pending' || b.status === 'confirmed') && isTodayOrLater(b.date);
function groups() {
  const upcoming = st.bookings.filter(isUpcoming).sort((a, b) => parseIsoDate(a.date) - parseIsoDate(b.date) || a.startSlot.localeCompare(b.startSlot));
  const history = st.bookings.filter((b) => !isUpcoming(b)).sort((a, b) => parseIsoDate(b.date) - parseIsoDate(a.date));
  const completed = st.bookings.filter((b) => b.status === 'completed');
  return {
    upcoming,
    history,
    completedCount: completed.length,
    totalHours: completed.reduce((s, b) => s + b.slots.length, 0),
    totalSpent: completed.reduce((s, b) => s + b.totalPrice, 0),
  };
}

// ---------------- Thành phần ----------------
const btn = (attrs, icon, label, cls) => `<button type="button" ${attrs} class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors ${cls}"><i class="${icon}" aria-hidden="true"></i>${label}</button>`;
const emptyState = (icon, title, desc) => `<div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-background-300 bg-white px-6 py-12 text-center"><span class="flex h-14 w-14 items-center justify-center rounded-full bg-background-100 text-foreground-400"><i class="${icon} text-2xl" aria-hidden="true"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">${title}</p><p class="mt-1.5 text-sm leading-relaxed text-foreground-600">${desc}</p><a href="${url('/tim-san')}" class="mt-5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-600">Tìm sân ngay</a></div>`;

function bookingMinutes(b) {
  return Number(b.durationMinutes || ((b.slots && b.slots.length) || 1) * 60);
}
function bookingRangeText(b) {
  const start = b.startSlot || (b.slots && b.slots[0]) || '00:00';
  const [h, m] = start.split(':').map(Number);
  const endTotal = (h * 60 + (m || 0)) + bookingMinutes(b);
  const end = `${String(Math.floor(endTotal / 60) % 24).padStart(2, '0')}:${String(endTotal % 60).padStart(2, '0')}`;
  return `${start} - ${end}`;
}
function bookingDurationText(b) {
  const mins = bookingMinutes(b);
  return mins === 90 ? '90 phút' : `${mins / 60} giờ`;
}
function cancelActorText(b) {
  if (b.cancelledBy === 'system') return 'Hệ thống tự hủy (quá hạn cọc 15p)';
  if (b.cancelledBy === 'owner' || (!b.cancelledBy && b.rejectReason) || (b.cancelledBy && b.cancelledBy.startsWith('staff:'))) {
    return b.approvedAt ? 'Chủ sân đã hủy' : 'Chủ sân từ chối';
  }
  return 'Khách hàng tự hủy';
}

function refundStatusBadge(b, compact = false) {
  const amt = formatVnd(b.refundInfo?.amount || (b.paymentStatus === 'paid' ? b.totalPrice : (b.depositAmount || b.totalPrice)));
  if (b.paymentStatus === 'refund_pending') {
    return `<span class="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'} font-bold text-amber-800"><i class="ri-time-line" aria-hidden="true"></i>Chờ hoàn tiền cọc (${amt})</span>`;
  }
  if (b.paymentStatus === 'refunded') {
    return `<span class="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'} font-bold text-emerald-800"><i class="ri-checkbox-circle-fill" aria-hidden="true"></i>Đã hoàn cọc (${amt})</span>`;
  }
  return '';
}

function bookingItem(b) {
  const isApprovedWaitingDeposit = Boolean(b.approvedAt && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus) && b.status !== 'cancelled');
  const isPaidOrDeposited = b.status !== 'cancelled' && ['paid', 'deposit_paid'].includes(b.paymentStatus);
  const refundBadge = refundStatusBadge(b, true);
  const active = (b.status === 'pending' || b.status === 'confirmed') && !isApprovedWaitingDeposit;
  const isCheckedIn = Boolean(b.checkedInAt);
  const canCancel = !isCheckedIn && (active || isApprovedWaitingDeposit) && isBeforeCancelCutoff(b.date, b.slots);
  const locked = !isCheckedIn && active && isTodayOrLater(b.date) && !canCancel;
  const secondsLeft = isApprovedWaitingDeposit ? remainingHoldSeconds(b.holdExpiresAt) : 0;
  return `<article class="overflow-hidden rounded-lg border border-background-200 bg-white transition-colors hover:border-primary-200"><div class="flex flex-col sm:flex-row">
    <div class="relative h-[160px] w-full shrink-0 overflow-hidden bg-background-100 sm:h-auto sm:min-h-[150px] sm:w-[190px]"><img src="${esc(b.image)}" alt="${esc(b.courtName)}" loading="lazy" class="h-full w-full object-cover object-top">
      <span class="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-background-50/90 px-2 py-0.5 text-[11px] font-semibold text-foreground-950 backdrop-blur-sm"><i class="${b.sport === 'football' ? 'ri-football-line' : 'ri-ping-pong-line'} text-primary-600" aria-hidden="true"></i>${esc(b.sportLabel)}</span></div>
    <div class="flex min-w-0 flex-1 flex-col gap-2.5 p-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><h3 class="font-heading text-base font-bold text-foreground-950">${esc(b.courtName)}</h3>
          ${isApprovedWaitingDeposit
            ? `<span class="inline-flex items-center gap-1.5 rounded-full border border-accent-300 bg-accent-50 px-2.5 py-0.5 text-[11px] font-bold text-accent-900 animate-pulse"><span class="h-1.5 w-1.5 rounded-full bg-accent-500"></span>Chờ chuyển cọc (<span data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>)</span>`
            : statusBadge(b.status)}
        </div><p class="mt-1 flex items-start gap-1.5 text-xs text-foreground-500"><i class="ri-map-pin-line mt-0.5" aria-hidden="true"></i><span class="line-clamp-1">${esc(b.address)}</span></p></div>
        <a href="${url(`/don-dat-san/${b.code}`)}" title="Mở trang chi tiết đơn" class="inline-flex items-center gap-1 rounded-md bg-background-100 px-2 py-1 font-mono text-[11px] font-semibold text-foreground-600 transition-colors hover:bg-primary-50 hover:text-primary-800">${esc(b.code)}<i class="ri-arrow-right-up-line text-[11px]" aria-hidden="true"></i></a>
      </div>
      <dl class="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
        <div class="flex items-center gap-1.5 text-xs text-foreground-700"><i class="ri-calendar-line text-foreground-400" aria-hidden="true"></i><dd class="font-medium">${formatLongDate(b.date)}</dd></div>
        <div class="flex items-center gap-1.5 text-xs text-foreground-700"><i class="ri-time-line text-foreground-400" aria-hidden="true"></i><dd class="font-medium">${bookingRangeText(b)} (${bookingDurationText(b)})</dd></div>
        <div class="flex items-center gap-1.5 text-xs text-foreground-700"><i class="ri-wallet-3-line text-foreground-400" aria-hidden="true"></i><dd class="font-semibold text-primary-700">${formatVnd(b.totalPrice)}</dd></div>
        <div class="flex items-center gap-1.5 text-xs text-foreground-700"><i class="ri-bank-card-line text-foreground-400" aria-hidden="true"></i><dd>${refundBadge || esc(b.payment)}</dd></div>
      </dl>
      ${isApprovedWaitingDeposit ? `
        <div class="rounded-lg border border-accent-300 bg-accent-50/90 p-3 text-xs text-accent-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div class="flex items-center gap-2">
            <i class="ri-alarm-warning-line text-lg text-accent-700 animate-pulse shrink-0" aria-hidden="true"></i>
            <div>
              <p class="font-bold text-accent-950">Chủ sân đã duyệt! Vui lòng chuyển cọc để hoàn tất giữ sân.</p>
              <p class="text-[11px] text-accent-800">Quá thời gian giữ sân, đơn sẽ tự động hủy nếu chưa thanh toán.</p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0 rounded-md bg-white px-3 py-1.5 border border-accent-300 shadow-sm">
            <span class="text-[11px] font-semibold text-accent-800">Thời gian giữ sân:</span>
            <span class="font-mono text-sm font-extrabold text-accent-700" data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>
          </div>
        </div>` : active && isTodayOrLater(b.date) ? `<p class="flex items-center gap-1.5 rounded-md bg-accent-50 px-2.5 py-1.5 text-[11px] font-semibold text-accent-800"><i class="ri-alarm-line" aria-hidden="true"></i>${formatRelativeDay(b.date)} • ${b.status === 'pending' ? 'Đang chờ chủ sân xác nhận' : 'Chủ sân đã xác nhận'}</p>` : ''}
      ${isCheckedIn && b.status !== 'cancelled' ? '<p class="flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700"><i class="ri-qr-scan-2-line" aria-hidden="true"></i>Đã check-in nhận sân · Không thể hủy đơn</p>' : ''}
      ${locked ? `<p class="flex items-start gap-1.5 rounded-md bg-background-100 px-2.5 py-1.5 text-[11px] font-medium text-foreground-600"><i class="ri-lock-2-line mt-0.5" aria-hidden="true"></i>${cancelLockedNotice}</p>` : ''}
      ${isPaidOrDeposited ? `<p class="flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700"><i class="ri-checkbox-circle-line" aria-hidden="true"></i>${b.paymentStatus === 'paid' ? `Đã thanh toán đủ ${formatVnd(b.totalPrice)}` : `Đã nhận cọc ${formatVnd(b.depositAmount)}`}</p>` : ''}
      ${b.status === 'cancelled' && (b.rejectReason || b.cancelReason || b.cancelledBy || b.paymentStatus === 'refund_pending' || b.paymentStatus === 'refunded') ? `<div class="flex flex-wrap items-center justify-between gap-2 rounded-md ${b.paymentStatus === 'refund_pending' ? 'border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-900' : b.paymentStatus === 'refunded' ? 'border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11px] text-emerald-900' : 'bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700'}"><span class="flex items-start gap-1.5"><i class="ri-information-line mt-0.5" aria-hidden="true"></i><span><b>${esc(cancelActorText(b))}:</b> ${esc(b.rejectReason || b.cancelReason || 'Không có lý do chi tiết')}${b.refundInfo?.bankAccount ? ` · TK nhận: <b>${esc(b.refundInfo.bankName || '')} ${esc(b.refundInfo.bankAccount)}</b>` : ''}${b.refundInfo?.qrImage ? ` · <a href="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" target="_blank" rel="noopener" class="font-bold underline">Xem ảnh QR hoàn cọc</a>` : ''}</span></span>${refundBadge}</div>` : ''}
      <div class="mt-auto flex flex-wrap items-center gap-2 pt-1">
        ${isApprovedWaitingDeposit ? `<a href="${url(`/don-dat-san/${b.code}`)}" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-accent-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-accent-600 animate-pulse"><i class="ri-bank-card-line text-sm"></i>Chuyển cọc ngay (<span data-countdown="${esc(b.holdExpiresAt || '')}">${formatCountdown(secondsLeft)}</span>)</a>` : ''}
        ${btn(`data-view="${b.id}"`, 'ri-file-list-3-line', 'Xem chi tiết', 'border border-background-300 bg-background-200 text-foreground-950 hover:border-primary-400')}
        ${isPaidOrDeposited ? btn(`data-view="${b.id}"`, 'ri-qr-code-line', 'Vé QR', 'border border-primary-200 bg-primary-50 text-primary-800 hover:border-primary-400') : ''}
        ${canCancel ? btn(`data-cancel="${b.id}"`, 'ri-close-circle-line', 'Hủy đơn', 'border border-accent-300 text-accent-800 hover:bg-accent-50') : ''}
        ${b.status === 'completed' ? (st.reviewed.has(b.code) ? '<span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700"><i class="ri-checkbox-circle-line" aria-hidden="true"></i>Đã đánh giá</span>' : btn(`data-review="${b.id}"`, 'ri-star-smile-line', 'Đánh giá sân', 'border border-accent-300 bg-accent-50 text-accent-800 hover:bg-accent-100')) : ''}
        ${b.status === 'completed' || b.status === 'cancelled' ? `<a href="${url(`/dat-san/${encodeURIComponent(b.courtSlug || '')}?rebook=${encodeURIComponent(b.code)}`)}" class="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-refresh-line" aria-hidden="true"></i>Đặt lại sân</a>` : ''}
      </div>
    </div></div></article>`;
}

const lookupHtml = `<div class="rounded-lg border border-background-200 bg-white p-5">
  <div class="flex items-start gap-2.5"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary-50 text-secondary-800"><i class="ri-search-eye-line text-lg" aria-hidden="true"></i></span><div class="min-w-0"><h3 class="font-heading text-sm font-bold text-foreground-950">Không thấy đơn của bạn?</h3><p class="mt-1 text-xs leading-relaxed text-foreground-600">Nhập mã đơn trên vé điện tử và số điện thoại đã dùng khi đặt sân để mở lại đơn trên thiết bị này.</p></div></div>
  <form data-lookup class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
    <div class="min-w-0"><label class="mb-1.5 block text-xs font-semibold text-foreground-800">Mã đơn</label><input name="code" type="text" placeholder="BMT20261106-1234" class="w-full rounded-md border border-background-300 bg-background-50 px-3 py-2.5 font-mono text-sm uppercase text-foreground-950 placeholder:font-sans placeholder:normal-case placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"></div>
    <div class="min-w-0"><label class="mb-1.5 block text-xs font-semibold text-foreground-800">Số điện thoại đặt sân</label><input name="phone" type="tel" inputmode="numeric" placeholder="0912345678" class="w-full rounded-md border border-background-300 bg-background-50 px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"></div>
    <div class="flex items-end"><button type="submit" class="inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-search-line text-base" aria-hidden="true"></i>Tra cứu</button></div>
  </form><div data-lookup-result></div></div>`;

const loadState = (empty) =>
  (st.error ? `<div class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent-200 bg-accent-50 px-4 py-3"><p class="flex items-center gap-2 text-xs text-accent-900"><i class="ri-error-warning-line" aria-hidden="true"></i>${esc(st.error)}</p><button type="button" data-reload class="cursor-pointer whitespace-nowrap rounded-md border border-accent-300 bg-white px-3 py-1.5 text-xs font-semibold text-accent-900 transition-colors hover:bg-accent-100">Thử lại</button></div>` : '') +
  (st.loading && empty ? `<div class="flex items-center gap-2 rounded-md border border-background-200 bg-white px-4 py-3 text-xs text-foreground-600"><i class="ri-loader-4-line animate-spin text-base text-primary-600" aria-hidden="true"></i>Đang tải các đơn bạn vừa đặt...</div>` : '');

// ---------------- Các tab ----------------
function renderOverview(g) {
  const next = g.upcoming[0];
  const pendingReview = st.bookings.filter((bk) => bk.status === 'completed' && !st.reviewed.has(bk.code));
  const first = user ? (user.fullName || '').split(' ').slice(-2).join(' ') || 'bạn' : 'bạn';
  const stats = [
    ['ri-calendar-event-line', 'Đơn sắp tới', `${g.upcoming.length}`, g.upcoming.length ? `Gần nhất ${formatRelativeDay(g.upcoming[0].date).toLowerCase()}` : 'Chưa có lịch chơi', 'bg-primary-50 text-primary-700'],
    ['ri-checkbox-circle-line', 'Lượt chơi hoàn thành', `${g.completedCount}`, `${g.totalHours} giờ trên sân`, 'bg-secondary-50 text-secondary-800'],
    ['ri-wallet-3-line', 'Tổng chi cho sân', formatVnd(g.totalSpent), 'Đã thanh toán tại sân', 'bg-accent-50 text-accent-800'],
  ];
  return `<div class="flex flex-col gap-4">
    ${pendingReview.length ? `
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <div class="flex items-start gap-2.5 min-w-0 flex-1">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-amber-600 border border-amber-200"><i class="ri-star-smile-fill text-lg" aria-hidden="true"></i></span>
          <div class="min-w-0">
            <p class="text-xs font-bold text-foreground-950">Bạn có ${pendingReview.length} lượt chơi vừa hoàn thành chưa đánh giá</p>
            <p class="mt-0.5 truncate text-[11px] text-foreground-600">Gần nhất: <b>${esc(pendingReview[0].courtName)}</b> (${formatLongDate(pendingReview[0].date)} · #${esc(pendingReview[0].code)})</p>
          </div>
        </div>
        <button type="button" data-review="${esc(pendingReview[0].id)}" class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-star-line mr-1" aria-hidden="true"></i>Đánh giá ngay</button>
      </div>` : ''}
    <section class="overflow-hidden rounded-lg border border-background-200 bg-white"><div class="grid grid-cols-1 lg:grid-cols-[1fr_320px]">
      <div class="p-5 md:p-6"><span class="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-700"><i class="ri-shake-hands-line" aria-hidden="true"></i>Chào mừng trở lại</span>
        <h2 class="mt-3 font-heading text-xl font-extrabold leading-snug text-foreground-950 md:text-2xl">Xin chào, ${esc(first)}!</h2>
        <p class="mt-2 text-sm leading-relaxed text-foreground-600">${g.upcoming.length ? `Bạn có ${g.upcoming.length} lượt đặt sân sắp diễn ra. Hãy có mặt trước giờ chơi 10 phút và mang theo mã đơn để chủ sân đối chiếu.` : 'Bạn chưa có lịch chơi nào sắp tới. Chọn ngay một sân bóng đá hoặc sân cầu lông gần bạn tại Buôn Ma Thuột.'}</p>
        <div class="mt-4 flex flex-wrap gap-2"><a href="${url('/tai-khoan?tab=upcoming')}" data-goto="upcoming" class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600">Xem đơn sắp tới</a><a href="${url('/tim-san')}" class="whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700">Đặt sân mới</a></div>
      </div>
      <div class="relative h-[150px] w-full overflow-hidden bg-background-100 lg:h-full"><img src="${esc(PAGE.accountImage)}" alt="Đội bóng phong trào tại Buôn Ma Thuột" class="h-full w-full object-cover object-top"></div>
    </div></section>
    <section class="grid grid-cols-1 gap-3 sm:grid-cols-3">${stats.map((s) => `<div class="rounded-lg border border-background-200 bg-white p-4"><div class="flex items-center justify-between gap-2"><p class="text-xs font-medium text-foreground-500">${s[1]}</p><span class="flex h-8 w-8 items-center justify-center rounded-md ${s[4]}"><i class="${s[0]} text-base" aria-hidden="true"></i></span></div><p class="mt-2 font-heading text-2xl font-extrabold text-foreground-950">${s[2]}</p><p class="mt-0.5 text-[11px] text-foreground-500">${s[3]}</p></div>`).join('')}</section>
    <section class="rounded-lg border border-background-200 bg-white p-5">
      <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-heading text-base font-bold text-foreground-950">Lượt chơi gần nhất</h2><a href="${url('/tai-khoan?tab=upcoming')}" data-goto="upcoming" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold text-primary-600 hover:text-primary-700">Xem tất cả đơn<i class="ri-arrow-right-line" aria-hidden="true"></i></a></div>
      ${
        next
          ? `<div class="mt-3 rounded-md border border-primary-200 bg-primary-50/60 p-4"><div class="flex flex-wrap items-center justify-between gap-2"><span class="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-primary-700"><i class="ri-alarm-line" aria-hidden="true"></i>${formatRelativeDay(next.date)} • ${next.slots[0]}</span><span class="text-[11px] font-medium text-primary-800">${esc(next.code)}</span></div>
            <div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center"><div class="h-[86px] w-full shrink-0 overflow-hidden rounded-md bg-background-100 sm:w-[130px]"><img src="${esc(next.image)}" alt="${esc(next.courtName)}" class="h-full w-full object-cover object-top"></div>
            <div class="min-w-0 flex-1"><p class="font-heading text-sm font-bold text-foreground-950">${esc(next.courtName)}</p><p class="mt-0.5 text-xs text-foreground-600">${formatLongDate(next.date)}</p><p class="text-xs text-foreground-600">${bookingRangeText(next)} • ${bookingDurationText(next)} • ${formatVnd(next.totalPrice)}</p></div>
            <div class="flex shrink-0 gap-2"><button type="button" data-view="${next.id}" class="cursor-pointer whitespace-nowrap rounded-md border border-primary-300 bg-white px-3 py-2 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-50">Chi tiết</button>${isBeforeCancelCutoff(next.date, next.slots) ? `<button type="button" data-cancel="${next.id}" class="cursor-pointer whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold text-accent-800 transition-colors hover:bg-accent-50">Hủy đơn</button>` : ''}</div></div></div>`
          : `<div class="mt-3">${st.loading ? loadingBlock('Đang tải các đơn của bạn...') : emptyState('ri-calendar-line', 'Chưa có lượt chơi nào sắp tới', 'Đặt sân bóng đá hoặc cầu lông gần bạn để giữ chỗ trước giờ cao điểm.')}</div>`
      }
      <div class="mt-4"><div class="flex items-center justify-between gap-2"><h3 class="text-xs font-bold uppercase tracking-wide text-foreground-500">Lịch sử gần đây</h3><a href="${url('/tai-khoan?tab=history')}" data-goto="history" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold text-foreground-600 hover:text-primary-700">Toàn bộ lịch sử<i class="ri-arrow-right-line" aria-hidden="true"></i></a></div>
        <ul class="mt-2 divide-y divide-background-200">${
          g.history
            .slice(0, 3)
            .map((b) => `<li class="flex flex-wrap items-center justify-between gap-2 py-2.5"><div class="min-w-0"><p class="truncate text-sm font-medium text-foreground-900">${esc(b.courtName)}</p><p class="text-[11px] text-foreground-500">${formatLongDate(b.date)} • ${bookingDurationText(b)}</p></div><div class="flex items-center gap-2"><span class="text-xs font-semibold text-foreground-700">${formatVnd(b.totalPrice)}</span><button type="button" data-view="${b.id}" aria-label="Xem chi tiết" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-foreground-500 transition-colors hover:bg-background-100 hover:text-primary-700"><i class="ri-arrow-right-s-line text-lg" aria-hidden="true"></i></button></div></li>`)
            .join('') || '<li class="py-4 text-center text-xs text-foreground-500">Chưa có lịch sử đặt sân.</li>'
        }</ul></div>
    </section></div>`;
}

function renderUpcoming(g) {
  return `<div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between"><div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Đơn sắp tới</h2><p class="mt-1 text-sm text-foreground-600">${g.upcoming.length ? `Bạn có ${g.upcoming.length} lượt chơi đã lên lịch. Đơn chỉ hủy được khi còn cách giờ chơi từ ${CANCEL_CUTOFF_HOURS} giờ.` : 'Các đơn đã xác nhận và đang chờ xác nhận sẽ hiển thị tại đây.'}</p></div><a href="${url('/tim-san')}" class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-add-line" aria-hidden="true"></i>Đặt sân mới</a></div>
    ${loadState(!g.upcoming.length)}
    ${g.upcoming.length ? `<div class="flex flex-col gap-3">${g.upcoming.map(bookingItem).join('')}</div>` : st.loading ? '' : emptyState('ri-calendar-line', 'Chưa có đơn sắp tới', 'Bạn chưa có lịch chơi nào. Tìm sân bóng đá hoặc sân cầu lông tại Buôn Ma Thuột và giữ chỗ ngay hôm nay.')}
    ${lookupHtml}
    <div class="rounded-lg border border-accent-200 bg-accent-50 p-4"><p class="flex items-start gap-2 text-xs leading-relaxed text-accent-900"><i class="ri-information-line mt-0.5 text-base" aria-hidden="true"></i><span><span class="font-semibold">Chính sách hủy sân:</span> chỉ hủy và hoàn 100% tiền cọc khi còn cách giờ chơi từ ${CANCEL_CUTOFF_HOURS} giờ trở lên. Trong ${CANCEL_CUTOFF_HOURS} giờ cuối, nút hủy sẽ khóa — bạn gọi ${HOTLINE} để chủ sân xử lý. Đơn đã hủy không thể khôi phục, vui lòng đặt lại sân nếu cần.</span></p></div>
  </div>`;
}

function renderHistory(g) {
  const allOrdered = [...g.upcoming, ...g.history];
  const counts = {
    all: allOrdered.length,
    upcoming: g.upcoming.length,
    deposited: allOrdered.filter((b) => ['deposit_paid', 'paid'].includes(b.paymentStatus)).length,
    pending: allOrdered.filter((b) => b.status === 'pending' && !b.approvedAt).length,
    awaiting_deposit: allOrdered.filter((b) => Boolean(b.approvedAt && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus) && b.status !== 'cancelled')).length,
    completed: allOrdered.filter((b) => b.status === 'completed').length,
    cancelled: allOrdered.filter((b) => b.status === 'cancelled').length,
  };
  let list =
    st.historyFilter === 'upcoming'
      ? g.upcoming
      : st.historyFilter === 'all'
        ? allOrdered
        : st.historyFilter === 'deposited'
          ? allOrdered.filter((b) => ['deposit_paid', 'paid'].includes(b.paymentStatus))
          : st.historyFilter === 'pending'
            ? allOrdered.filter((b) => b.status === 'pending' && !b.approvedAt)
            : st.historyFilter === 'awaiting_deposit'
              ? allOrdered.filter((b) => Boolean(b.approvedAt && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus) && b.status !== 'cancelled'))
              : allOrdered.filter((b) => b.status === st.historyFilter);

  const q = (st.historyQuery || '').trim().toLowerCase();
  if (q) {
    list = list.filter((b) => `${b.code} ${b.courtName} ${b.area} ${b.address}`.toLowerCase().includes(q));
  }
  list = [...list].sort((a, b) => {
    if (st.historySort === 'play_asc') return `${a.date} ${a.startSlot}`.localeCompare(`${b.date} ${b.startSlot}`);
    if (st.historySort === 'play_desc') return `${b.date} ${b.startSlot}`.localeCompare(`${a.date} ${a.startSlot}`);
    if (st.historySort === 'price_desc') return (b.totalPrice || 0) - (a.totalPrice || 0);
    if (st.historySort === 'price_asc') return (a.totalPrice || 0) - (b.totalPrice || 0);
    return (b.createdAt || b.date || '').localeCompare(a.createdAt || a.date || '');
  });

  const filterTabs = [
    ['all', 'Tất cả'],
    ['upcoming', 'Sắp tới'],
    ['deposited', 'Đã cọc'],
    ['pending', 'Chờ duyệt'],
    ['awaiting_deposit', 'Chờ cọc'],
    ['completed', 'Hoàn thành'],
    ['cancelled', 'Đã hủy'],
  ];
  const chip = (icon, label, value) => `<div class="flex items-center gap-2 rounded-md bg-background-50 px-3 py-2"><i class="${icon}" aria-hidden="true"></i><span class="text-xs text-foreground-600">${label}: <span class="font-semibold text-foreground-950">${value}</span></span></div>`;
  return `<div class="flex flex-col gap-4">
    <div class="rounded-lg border border-background-200 bg-white p-5">
      <div class="flex flex-col gap-3">
        <div><h2 class="font-heading text-lg font-bold text-foreground-950">Lịch sử đặt sân</h2><p class="mt-1 text-sm text-foreground-600">Tổng ${allOrdered.length} đơn (${g.upcoming.length} sắp tới, ${g.history.length} lịch sử). Bấm từng đơn để xem chi tiết &amp; vé QR.</p></div>
        <div class="inline-flex flex-wrap items-center gap-1 rounded-xl bg-background-100 p-1">${filterTabs.map(([v, l]) => `<button type="button" data-hfilter="${v}" class="cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${st.historyFilter === v ? 'bg-white text-foreground-950 shadow-2xs' : 'text-foreground-600 hover:text-foreground-950'}">${l} <span class="opacity-65">(${counts[v] ?? 0})</span></button>`).join('')}</div>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px]">
          <div class="relative">
            <i class="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400" aria-hidden="true"></i>
            <input id="hk-q" type="search" value="${esc(st.historyQuery || '')}" placeholder="Tìm theo mã đơn, tên sân, khu vực..." class="w-full rounded-md border border-background-300 bg-background-50 py-2 pl-9 pr-3 text-xs text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:bg-white focus:outline-none">
          </div>
          <select id="hk-sort" aria-label="Sắp xếp lịch sử đặt sân" class="cursor-pointer rounded-md border border-background-300 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-900 focus:border-primary-400 focus:outline-none">
            <option value="created_desc" ${st.historySort === 'created_desc' ? 'selected' : ''}>Sắp xếp: Mới đặt gần nhất</option>
            <option value="play_asc" ${st.historySort === 'play_asc' ? 'selected' : ''}>Sắp xếp: Ngày chơi gần nhất</option>
            <option value="play_desc" ${st.historySort === 'play_desc' ? 'selected' : ''}>Sắp xếp: Ngày chơi xa nhất</option>
            <option value="price_desc" ${st.historySort === 'price_desc' ? 'selected' : ''}>Sắp xếp: Tiền cao đến thấp</option>
            <option value="price_asc" ${st.historySort === 'price_asc' ? 'selected' : ''}>Sắp xếp: Tiền thấp đến cao</option>
          </select>
        </div>
      </div>
      <div class="mt-4 flex flex-wrap gap-2 border-t border-background-200 pt-4">${chip('ri-calendar-event-line text-primary-600', 'Đơn sắp tới', `${g.upcoming.length} đơn`)}${chip('ri-bank-card-line text-emerald-600', 'Đã cọc / TT', `${counts.deposited} đơn`)}${chip('ri-checkbox-circle-line text-primary-600', 'Hoàn thành', `${g.completedCount} đơn`)}${chip('ri-time-line text-secondary-700', 'Tổng giờ chơi', `${g.totalHours} giờ`)}${chip('ri-wallet-3-line text-foreground-500', 'Tổng chi', formatVnd(g.totalSpent))}</div>
    </div>
    ${lookupHtml}
    ${loadState(!list.length)}
    ${list.length ? `<div class="flex flex-col gap-3">${list.map(bookingItem).join('')}</div>` : st.loading ? '' : emptyState('ri-history-line', 'Không có đơn phù hợp', 'Chưa có đơn nào ở trạng thái này. Hãy chọn bộ lọc khác hoặc đặt sân mới nhé.')}
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-background-200 bg-white p-4"><p class="text-xs text-foreground-600">Cần xem bảng kê chi tiết tiền sân, tiền cọc và tải file CSV? Mở mục Hóa đơn của tôi.</p><a href="${url('/tai-khoan?tab=invoices')}" data-goto="invoices" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3.5 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-receipt-line" aria-hidden="true"></i>Xem hóa đơn của tôi</a></div>
  </div>`;
}

function renderInvoices() {
  if (st.invoices === null) {
    api('account', 'invoices', { codes: readMyBookingCodes() })
      .then((list) => (st.invoices = list))
      .catch(() => (st.invoices = []))
      .finally(render);
    return loadingBlock('Đang tải hóa đơn của bạn...');
  }
  const all = st.invoices;
  const list = all.filter((i) => st.invoiceFilter === 'all' || (st.invoiceFilter === 'debt' ? i.debt > 0 : i.debt === 0));
  const sum = (k) => all.reduce((s, i) => s + i[k], 0);
  const card = (icon, tone, label, value) => `<div class="rounded-lg border border-background-200 bg-white p-4"><div class="flex items-center justify-between"><p class="text-xs font-medium text-foreground-500">${label}</p><span class="flex h-8 w-8 items-center justify-center rounded-md ${tone}"><i class="${icon}" aria-hidden="true"></i></span></div><p class="mt-2 font-heading text-xl font-extrabold text-foreground-950">${value}</p></div>`;
  return `<div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between"><div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Hóa đơn của tôi</h2><p class="mt-1 text-sm text-foreground-600">Mỗi lượt chơi đã hoàn thành có một hóa đơn: tiền sân, tiền cọc và khoản còn phải trả.</p></div>
      <button type="button" data-export ${all.length ? '' : 'disabled'} class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3.5 py-2 text-xs font-semibold text-foreground-800 hover:border-primary-400 hover:text-primary-700 disabled:opacity-50"><i class="ri-file-excel-2-line" aria-hidden="true"></i>Xuất CSV</button></div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">${card('ri-receipt-line', 'bg-primary-50 text-primary-700', 'Tổng tiền sân', formatVnd(sum('total')))}${card('ri-checkbox-circle-line', 'bg-secondary-50 text-secondary-800', 'Đã thanh toán', formatVnd(sum('paid')))}${card('ri-error-warning-line', 'bg-accent-50 text-accent-800', 'Còn phải trả', formatVnd(sum('debt')))}</div>
    <div class="inline-flex w-fit items-center gap-1 rounded-full bg-background-100 p-1">${[['all', 'Tất cả'], ['debt', 'Còn phải trả'], ['paid', 'Đã thanh toán']].map(([v, l]) => `<button type="button" data-ifilter="${v}" class="cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${st.invoiceFilter === v ? 'bg-white text-foreground-950' : 'text-foreground-600 hover:text-foreground-950'}">${l}</button>`).join('')}</div>
    ${
      list.length
        ? `<div class="overflow-hidden rounded-lg border border-background-200 bg-white"><ul class="divide-y divide-background-200">${list
            .map(
              (i) => `<li class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"><div class="min-w-0"><p class="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground-950"><span class="font-mono">${esc(i.code)}</span>${invoiceBadge(i.status)}</p><p class="mt-0.5 text-xs text-foreground-600">${esc(i.courtName)} · ${formatShortDate(i.bookingDate)} · ${slotRange(i.slots)}</p></div>
              <div class="flex items-center gap-4"><div class="text-right"><p class="text-sm font-bold text-foreground-950">${formatVnd(i.total)}</p><p class="text-[11px] ${i.debt ? 'text-accent-700' : 'text-primary-700'}">${i.debt ? `Còn ${formatVnd(i.debt)}` : 'Đã thanh toán đủ'}</p></div><button type="button" data-invoice="${i.id}" class="cursor-pointer whitespace-nowrap rounded-md border border-background-300 px-3 py-2 text-xs font-semibold text-foreground-800 hover:border-primary-400 hover:text-primary-700">Xem</button></div></li>`,
            )
            .join('')}</ul></div>`
        : emptyState('ri-receipt-line', all.length ? 'Không có hóa đơn ở trạng thái này' : 'Chưa có hóa đơn nào', 'Hóa đơn được tạo tự động sau khi lượt chơi của bạn kết thúc.')
    }
  </div>`;
}

function renderFavorites() {
  const favs = getFavorites();
  const list = (PAGE.courts || []).filter((c) => favs.includes(c.slug));
  return `<div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between"><div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Sân yêu thích</h2><p class="mt-1 text-sm text-foreground-600">${list.length ? `Bạn đang lưu ${list.length} sân. Bấm vào trái tim trên thẻ sân để bỏ lưu.` : 'Bấm vào biểu tượng trái tim trên thẻ sân để lưu lại những sân bạn hay chơi.'}</p></div><a href="${url('/tim-san')}" class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-search-line" aria-hidden="true"></i>Tìm thêm sân</a></div>
    ${!user ? `<div class="flex flex-col gap-3 rounded-lg border border-accent-200 bg-accent-50 p-4 sm:flex-row sm:items-center sm:justify-between"><p class="flex min-w-0 flex-1 items-start gap-2 text-xs leading-relaxed text-accent-900"><i class="ri-information-line mt-0.5 text-base" aria-hidden="true"></i><span>Danh sách yêu thích được lưu theo tài khoản. Bạn đăng nhập để xem và đồng bộ trên mọi thiết bị.</span></p><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=favorites'))}" class="shrink-0 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600">Đăng nhập</a></div>` : ''}
    ${list.length ? `<div class="grid grid-cols-1 gap-4 sm:grid-cols-2" data-fav-grid>${list.map(courtCard).join('')}</div>` : emptyState('ri-heart-3-line', 'Chưa có sân yêu thích', 'Hãy dạo qua danh sách sân và lưu lại những sân có mặt cỏ đẹp, đèn sáng hoặc gần nhà để lần sau đặt nhanh hơn.')}
  </div>`;
}

function renderProfile() {
  if (!user)
    return `<div class="rounded-lg border border-background-200 bg-white p-6 text-center"><span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><i class="ri-user-settings-line text-2xl" aria-hidden="true"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">Đăng nhập để cập nhật hồ sơ cá nhân</p><p class="mt-1.5 text-sm text-foreground-600">Tạo tài khoản giúp đồng bộ lịch sử đặt sân, lịch cố định, ví voucher và thông báo trên mọi thiết bị.</p><div class="mt-5 flex justify-center gap-2"><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=profile'))}" class="rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Đăng nhập</a><a href="${url('/dang-ky')}" class="rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 hover:border-primary-400">Tạo tài khoản</a></div></div>`;
  const input = 'w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 focus:border-primary-400 focus:outline-none';
  const field = (name, label, value, type = 'text', req = true, span = '') => `<div class="min-w-0 ${span}" data-field="${name}"><label class="mb-1.5 block text-sm font-medium text-foreground-800">${label}${req ? ' <span class="text-accent-600">*</span>' : ''}</label><input name="${name}" type="${type}" value="${esc(value || '')}" class="${input}"><p data-error class="mt-1 hidden text-xs text-accent-700"></p></div>`;
  return `<form data-profile novalidate class="rounded-lg border border-background-200 bg-white p-5 md:p-6">
    <div class="flex flex-col items-start justify-between gap-3 sm:flex-row"><div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Hồ sơ cá nhân</h2><p class="mt-1 text-sm text-foreground-600">Thông tin này được dùng để chủ sân liên hệ xác nhận khi bạn đặt sân.</p></div><span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700"><i class="ri-verified-badge-line" aria-hidden="true"></i>Tài khoản đang hoạt động</span></div>
    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
      ${field('name', 'Họ và tên', user.fullName)}${field('phone', 'Số điện thoại', user.phone, 'tel')}
      ${field('email', 'Email', user.email, 'email')}${user.role === 'owner' ? field('businessName', 'Tên sân / cơ sở', user.businessName, 'text', false) : '<div></div>'}
      ${field('address', 'Địa chỉ liên hệ', user.address, 'text', false, 'sm:col-span-2')}
    </div>
    <div class="mt-6 flex flex-col-reverse gap-2.5 border-t border-background-200 pt-5 sm:flex-row sm:items-center sm:justify-between"><p class="text-xs text-foreground-500">Tham gia từ ${formatShortDate((user.createdAt || '').slice(0, 10))}</p><button type="submit" class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600">Lưu thay đổi</button></div>
  </form>`;
}

function renderPassword() {
  if (!user)
    return `<div class="rounded-lg border border-background-200 bg-white p-6 text-center"><span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><i class="ri-lock-password-line text-2xl"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">Đăng nhập để đổi mật khẩu</p><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=password'))}" class="mt-4 inline-block rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Đăng nhập ngay</a></div>`;
  const input = 'w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 focus:border-primary-400 focus:outline-none';
  const field = (name, label) => `<div class="min-w-0" data-field="${name}"><label class="mb-1.5 block text-sm font-medium text-foreground-800">${label} <span class="text-accent-600">*</span></label><input name="${name}" type="password" class="${input}"><p data-error class="mt-1 hidden text-xs text-accent-700"></p></div>`;
  return `<form data-password class="rounded-lg border border-background-200 bg-white p-5 md:p-6">
    <h2 class="font-heading text-lg font-bold text-foreground-950">Đổi mật khẩu</h2>
    <p class="mt-1 text-sm text-foreground-600">Mật khẩu mới cần ít nhất 6 ký tự. Nên thay đổi định kỳ để bảo vệ tài khoản.</p>
    <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">${field('current', 'Mật khẩu hiện tại')}${field('password', 'Mật khẩu mới')}${field('confirm', 'Nhập lại mật khẩu mới')}</div>
    <div class="mt-5 flex justify-end border-t border-background-200 pt-4"><button type="submit" class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Cập nhật mật khẩu</button></div>
  </form>`;
}

function renderRecurring() {
  if (!user)
    return `<div class="rounded-lg border border-background-200 bg-white p-6 text-center"><span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><i class="ri-calendar-2-line text-2xl"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">Đăng nhập để quản lý lịch cố định</p><p class="mt-1 text-sm text-foreground-600">Giữ sân cố định hằng tuần cho đội bóng hoặc nhóm cầu lông của bạn.</p><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=recurring'))}" class="mt-4 inline-block rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Đăng nhập</a></div>`;
  if (st.recurring === null) {
    api('account', 'recurring_list').then((r) => (st.recurring = r)).catch(() => (st.recurring = [])).finally(render);
    return loadingBlock('Đang tải lịch cố định...');
  }
  const stBadge = { active: ['Đang giữ lịch', 'bg-primary-50 text-primary-700'], paused: ['Tạm dừng', 'bg-accent-50 text-accent-800'], cancelled: ['Đã hủy', 'bg-background-200 text-foreground-600'] };
  const input = 'w-full rounded-md border border-background-300 bg-white px-3 py-2 text-sm text-foreground-950 focus:border-primary-400 focus:outline-none';
  return `<div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Lịch cố định của tôi</h2><p class="mt-1 text-sm text-foreground-600">Đặt cố định theo các thứ trong tuần để giữ đúng khung giờ đẹp cho đội bóng / nhóm cầu lông.</p></div>
      <button type="button" data-rec-new class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-600"><i class="ri-add-line"></i>Đăng ký lịch cố định</button>
    </div>
    ${st.recurring.length ? `<div class="flex flex-col gap-3">${st.recurring.map((r) => {
      const [lbl, cls] = stBadge[r.status] || stBadge.active;
      return `<article class="rounded-lg border border-background-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2"><h3 class="font-heading text-base font-bold text-foreground-950">${esc(r.courtName)}</h3><span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}">${lbl}</span></div>
          <p class="mt-1.5 text-xs text-foreground-700"><i class="ri-calendar-2-line mr-1 text-primary-600"></i><b>${(r.weekdays || []).map((d) => WEEKDAY_SHORT[d] || `T${d + 1}`).join(', ')}</b> · Khung <b>${esc(r.startSlot)}</b> (${r.durationMinutes} phút)</p>
          <p class="mt-1 text-xs text-foreground-500">Hiệu lực: ${formatShortDate(r.startDate)} – ${formatShortDate(r.endDate)} · Dự kiến ${formatVnd(r.pricePerSession)}/buổi</p>
          ${r.note ? `<p class="mt-1 text-xs text-foreground-600 italic">${esc(r.note)}</p>` : ''}
        </div>
        <div class="flex shrink-0 items-center gap-2">
          ${r.status === 'active' ? `<button type="button" data-rec-st="${r.id}:paused" class="cursor-pointer rounded-md border border-background-300 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:border-primary-400">Tạm dừng</button>` : r.status === 'paused' ? `<button type="button" data-rec-st="${r.id}:active" class="cursor-pointer rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-600">Tiếp tục</button>` : ''}
          ${r.status !== 'cancelled' ? `<button type="button" data-rec-st="${r.id}:cancelled" class="cursor-pointer rounded-md border border-accent-300 px-3 py-1.5 text-xs font-semibold text-accent-700 hover:bg-accent-50">Hủy lịch</button>` : ''}
        </div>
      </article>`;
    }).join('')}</div>` : emptyState('ri-calendar-2-line', 'Chưa có lịch cố định nào', 'Bấm "Đăng ký lịch cố định" để chọn sân và khung giờ lặp lại hằng tuần cho đội của bạn.')}
  </div>`;
}

function isVoucherExpired(v) {
  if (!v || !v.expiresAt) return false;
  const target = new Date(v.expiresAt).getTime();
  return !Number.isNaN(target) && target <= Date.now();
}

function formatVoucherCountdown(expiresAt) {
  if (!expiresAt) return '';
  const now = Date.now();
  const target = new Date(expiresAt).getTime();
  const diffSec = Math.max(0, Math.floor((target - now) / 1000));
  if (diffSec <= 0) return 'Đã hết hạn';
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (d > 0) return `${d} ngày ${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function renderVouchers() {
  if (!user)
    return `<div class="rounded-lg border border-background-200 bg-white p-6 text-center"><span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><i class="ri-coupon-3-line text-2xl"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">Đăng nhập để mở Ví voucher</p><p class="mt-1 text-sm text-foreground-600">Lưu trữ mọi mã giảm giá và quà trúng từ Vòng quay ưu đãi.</p><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=vouchers'))}" class="mt-4 inline-block rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Đăng nhập</a></div>`;
  if (st.vouchers === null) {
    api('account', 'vouchers').then((v) => (st.vouchers = v)).catch(() => (st.vouchers = [])).finally(render);
    return loadingBlock('Đang tải ví voucher...');
  }
  const srcLabel = { wheel: 'Vòng quay ưu đãi', promo: 'Trang ưu đãi', system: 'Hệ thống' };
  st.voucherTab = st.voucherTab || 'all';
  const availableVouchers = st.vouchers.filter((v) => v.status !== 'used' && !isVoucherExpired(v));
  const usedVouchers = st.vouchers.filter((v) => v.status === 'used');
  const expiredVouchers = st.vouchers.filter((v) => v.status !== 'used' && isVoucherExpired(v));
  const displayedVouchers = st.voucherTab === 'used'
    ? usedVouchers
    : st.voucherTab === 'available'
      ? availableVouchers
      : st.vouchers;

  return `<div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0 flex-1"><h2 class="font-heading text-lg font-bold text-foreground-950">Ví voucher</h2><p class="mt-1 text-sm text-foreground-600">Các mã ưu đãi đã lưu hoặc quay trúng. Sao chép và áp dụng ngay khi đặt sân.</p></div>
      <div class="flex shrink-0 flex-wrap gap-2">
        <a href="${url('/uu-dai#vong-quay')}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-accent-500 px-3.5 py-2 text-xs font-bold text-background-950 hover:bg-accent-600"><i class="ri-gift-line"></i>Quay thêm voucher</a>
        <a href="${url('/uu-dai')}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-3.5 py-2 text-xs font-semibold text-foreground-800 hover:border-primary-400">Săn ưu đãi</a>
      </div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-2">
        <button type="button" data-voucher-tab="all" class="cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${st.voucherTab === 'all' ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Tất cả (${st.vouchers.length})</button>
        <button type="button" data-voucher-tab="available" class="cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${st.voucherTab === 'available' ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Khả dụng (${availableVouchers.length})</button>
        <button type="button" data-voucher-tab="used" class="cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${st.voucherTab === 'used' ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Đã được sử dụng (${usedVouchers.length})</button>
      </div>
      ${expiredVouchers.length ? `<button type="button" data-clear-expired-vouchers class="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-background-300 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:border-accent-400 hover:text-accent-700"><i class="ri-delete-bin-6-line"></i>Xóa voucher hết hạn (${expiredVouchers.length})</button>` : ''}
    </div>
    ${displayedVouchers.length ? `<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">${displayedVouchers.map((v) => {
      const isUsed = v.status === 'used';
      const isExpired = !isUsed && isVoucherExpired(v);
      const isInactive = isUsed || isExpired;
      return `<article class="flex flex-col rounded-lg border border-background-200 ${isInactive ? 'bg-background-50 opacity-80' : 'bg-white'} p-4">
      <div class="flex items-start justify-between gap-2">
        <span class="rounded ${isInactive ? 'bg-background-200 text-foreground-600 border-background-300' : 'bg-primary-50 text-primary-700 border-primary-200'} px-2 py-0.5 font-mono text-xs font-extrabold border">${esc(v.code)}</span>
        <div class="flex items-center gap-1.5">
          ${isUsed ? `<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold text-accent-800">Đã được sử dụng</span>` : isExpired ? `<span class="rounded-full bg-background-200 px-2 py-0.5 text-[10px] font-bold text-foreground-600">Đã hết hạn</span>` : ''}
          <span class="rounded-full bg-background-100 px-2 py-0.5 text-[10px] font-semibold text-foreground-600">${srcLabel[v.source] || 'Ưu đãi'}</span>
        </div>
      </div>
      <h3 class="mt-2.5 font-heading text-sm font-bold text-foreground-950">${esc(v.title)}</h3>
      <p class="mt-1 text-xs text-foreground-600">${esc(v.description || '')}</p>
      ${!isInactive && v.expiresAt ? `
        <div class="mt-2.5 flex items-center justify-between rounded-md border border-accent-200 bg-accent-50/80 px-2.5 py-1.5 text-xs text-accent-900">
          <span class="flex items-center gap-1.5 font-bold"><i class="ri-timer-flash-line animate-pulse text-accent-600"></i>Hiệu lực còn lại:</span>
          <span data-voucher-countdown="${v.expiresAt}" class="font-mono text-xs font-extrabold text-accent-700">${formatVoucherCountdown(v.expiresAt)}</span>
        </div>
      ` : isExpired ? `
        <div class="mt-2.5 flex items-center justify-between rounded-md border border-background-200 bg-background-100 px-2.5 py-1.5 text-xs text-foreground-600">
          <span class="flex items-center gap-1.5 font-semibold"><i class="ri-time-line text-foreground-500"></i>Trạng thái:</span>
          <span class="font-mono text-xs font-bold text-foreground-600">Đã hết hạn</span>
        </div>
      ` : !isUsed ? `<p class="mt-2 text-[11px] text-foreground-500">Không giới hạn hạn dùng</p>` : ''}
      <p class="mt-1.5 text-[11px] text-foreground-500">${v.expiresAt ? `Hạn sử dụng: ${formatShortDate(String(v.expiresAt).slice(0, 10))}` : ''}${v.minOrder ? `${v.expiresAt ? ' · ' : ''}Đơn từ ${formatVnd(v.minOrder)}` : ''}</p>
      <div class="mt-auto flex gap-2 pt-3">
        ${isUsed
          ? `<span class="w-full text-center rounded-md bg-background-200 px-3 py-2 text-xs font-semibold text-foreground-400 cursor-not-allowed">Đã được sử dụng</span>`
          : isExpired
            ? `<button type="button" data-delete-voucher="${esc(v.id)}" class="w-full cursor-pointer rounded-md border border-accent-300 bg-accent-50 px-3 py-2 text-xs font-semibold text-accent-800 transition-colors hover:bg-accent-100"><i class="ri-delete-bin-6-line mr-1"></i>Xóa voucher hết hạn</button>`
            : `<button type="button" data-copy-voucher="${esc(v.code)}" class="flex-1 cursor-pointer rounded-md border border-background-300 px-3 py-2 text-xs font-semibold text-foreground-800 hover:border-primary-400"><i class="ri-file-copy-line mr-1"></i>Sao chép</button>
               <a href="${url(`/dat-san?promo=${encodeURIComponent(v.code)}`)}" class="flex-1 text-center rounded-md bg-primary-500 px-3 py-2 text-xs font-bold text-white hover:bg-primary-600">Dùng ngay</a>`
        }
      </div>
    </article>`;
    }).join('')}</div>` : emptyState('ri-coupon-3-line', st.voucherTab === 'used' ? 'Chưa có voucher nào đã sử dụng' : 'Ví voucher đang trống', st.voucherTab === 'used' ? 'Khi bạn áp dụng mã giảm giá để đặt sân, các mã đã sử dụng sẽ nằm tại đây.' : 'Hãy ghé trang Ưu đãi hoặc Vòng quay ưu đãi để săn mã giảm giá lưu vào ví nhé.')}
  </div>`;
}

function renderNotifications() {
  if (!user)
    return `<div class="rounded-lg border border-background-200 bg-white p-6 text-center"><span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><i class="ri-notification-3-line text-2xl"></i></span><p class="mt-4 font-heading text-base font-bold text-foreground-950">Đăng nhập để xem thông báo</p><a href="${url('/dang-nhap?redirect=' + encodeURIComponent('/tai-khoan?tab=notifications'))}" class="mt-4 inline-block rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600">Đăng nhập</a></div>`;
  if (st.notifications === null) {
    if (ntStore.loaded) {
      st.notifications = ntStore.items || [];
    } else {
      fetchNotifications({ scope: 'all', limit: 60, force: true, quiet: true })
        .then((s) => (st.notifications = s.items || []))
        .catch(() => (st.notifications = []))
        .finally(render);
      return loadingBlock('Đang tải thông báo...');
    }
  }

  const allItems = st.notifications || [];
  const role = user.role || 'customer';
  const showRoles = role === 'owner' || role === 'admin';
  const byScope = allItems.filter((n) => st.notifScope === 'all' || n.roleScope === st.notifScope);
  const unreadInScope = byScope.filter((n) => !n.isRead).length;
  const readCount = byScope.filter((n) => n.isRead).length;
  const q = st.notifSearch.trim().toLowerCase();
  const list = sortActionableNotifications(
    byScope.filter((n) => {
      if (st.notifFilter === 'unread' && n.isRead) return false;
      if (st.notifFilter !== 'all' && st.notifFilter !== 'unread' && n.type !== st.notifFilter) return false;
      if (q && !`${n.title} ${n.body} ${n.meta?.bookingCode || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }),
  );

  const roleTabs = showRoles
    ? [
        ['all', `Tất cả (${allItems.length})`],
        ['customer', 'Khách hàng'],
        ...(role === 'owner' ? [['owner', 'Chủ sân']] : []),
        ...(role === 'admin' ? [['admin', 'Quản trị']] : []),
      ]
    : [];

  const filterChips = [
    ['all', 'Tất cả'],
    ['unread', `Chưa đọc${unreadInScope ? ` (${unreadInScope})` : ''}`],
    ['booking', 'Đơn sân'],
    ['payment', 'Đặt cọc'],
    ['reminder', 'Nhắc lịch'],
    ['review', 'Đánh giá'],
    ['promo', 'Ưu đãi'],
    ['system', 'Hệ thống'],
  ];

  const prefs = ntStore.prefs || {};
  const prefsBox = st.notifPrefsOpen ? `
    <div class="rounded-lg border border-background-200 bg-background-50 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-background-200">
        <div>
          <p class="text-sm font-bold text-foreground-950">Cài đặt nhận thông báo</p>
          <p class="text-xs text-foreground-500">Tùy chọn được lưu đồng bộ theo tài khoản của bạn.</p>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        ${[
          ['sound', 'Âm thanh thông báo'],
          ['reminder', 'Nhắc lịch chơi (2h / 30p)'],
          ['review', 'Mời đánh giá sau trận'],
          ['promo', 'Ưu đãi & voucher sắp hết hạn'],
        ].map(([k, lbl]) => `
          <label class="flex cursor-pointer items-center gap-2 rounded-md border border-background-200 bg-white px-3 py-2 text-xs font-medium text-foreground-800">
            <input type="checkbox" data-acct-pref="${k}" ${prefs[k] !== false ? 'checked' : ''} class="accent-primary-500">
            <span>${lbl}</span>
          </label>`).join('')}
      </div>
    </div>` : '';

  return `<div class="flex flex-col gap-4">
    <div class="rounded-lg border border-background-200 bg-white p-5 space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div class="min-w-0 flex-1">
          <h2 class="font-heading text-lg font-bold text-foreground-950">Trung tâm thông báo</h2>
          <p class="mt-1 text-sm text-foreground-600">Theo dõi duyệt đơn, đếm ngược cọc ${HOLD_MINUTES} phút, nhắc lịch trước giờ chơi, đánh giá sân và tin hệ thống.</p>
        </div>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" data-nt-prefs-toggle class="cursor-pointer rounded-md border ${st.notifPrefsOpen ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-background-300 text-foreground-700 hover:border-primary-400'} px-3 py-2 text-xs font-semibold"><i class="ri-settings-3-line mr-1"></i>Tùy chọn</button>
          ${readCount ? `<button type="button" data-nt-clear-read class="cursor-pointer rounded-md border border-background-300 px-3 py-2 text-xs font-semibold text-foreground-700 hover:border-accent-400 hover:text-accent-700"><i class="ri-delete-bin-6-line mr-1"></i>Xóa tin đã đọc (${readCount})</button>` : ''}
          ${unreadInScope ? `<button type="button" data-nt-read="all" class="cursor-pointer rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600"><i class="ri-check-double-line mr-1"></i>Đọc tất cả (${unreadInScope})</button>` : ''}
        </div>
      </div>
      ${prefsBox}
      ${roleTabs.length ? `<div class="flex flex-wrap gap-1.5 border-t border-background-200 pt-3">${roleTabs.map(([k, l]) => `<button type="button" data-nt-page-scope="${k}" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${st.notifScope === k ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-700 hover:bg-background-200'}">${l}</button>`).join('')}</div>` : ''}
      <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-t border-background-200 pt-3">
        <div class="flex flex-wrap gap-1.5">${filterChips.map(([k, l]) => `<button type="button" data-nt-page-filter="${k}" class="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${st.notifFilter === k ? 'bg-primary-50 text-primary-700 ring-1 ring-primary-300' : 'bg-background-100 text-foreground-600 hover:text-foreground-900'}">${l}</button>`).join('')}</div>
        <input type="search" id="nt-page-search" value="${esc(st.notifSearch)}" placeholder="Tìm theo tiêu đề hoặc mã đơn..." class="w-full sm:w-56 rounded-md border border-background-300 bg-background-50 px-3 py-1.5 text-xs text-foreground-900 focus:border-primary-400 focus:outline-none">
      </div>
    </div>
    ${list.length ? `<div class="overflow-hidden rounded-lg border border-background-200 bg-white divide-y divide-background-200">${list.map((n) => {
      const meta = NOTIF_TYPE_META[n.type] || NOTIF_TYPE_META.system;
      const holdExp = n.meta?.kind === 'hold_5m' && n.meta?.holdActive !== false ? n.meta?.holdExpiresAt : null;
      const holdLeft = holdExp ? remainingHoldSeconds(holdExp) : 0;
      const activeHold = Boolean(holdExp && holdLeft > 0);
      const reviewCode = n.meta?.kind === 'review_invite' ? n.meta?.bookingCode : '';
      const canReviewHere = Boolean(reviewCode && st.bookings.some((b) => b.code === reviewCode) && !st.reviewed.has(reviewCode));
      return `<div class="nt-item ${n.isRead ? 'nt-item-read' : 'nt-item-unread'} flex items-start gap-3 p-4">
        <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.badgeCls}"><i class="${meta.icon} text-lg" aria-hidden="true"></i></span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="nt-item-title text-sm font-bold">${esc(n.title)}</p>
            ${!n.isRead ? `<span class="h-2.5 w-2.5 rounded-full ${activeHold ? 'bg-amber-400 animate-pulse' : meta.dotCls}"></span>` : ''}
            <span class="rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeCls}">${meta.label}</span>
            ${showRoles && n.roleScope ? `<span class="rounded-full bg-background-200/80 px-2 py-0.5 text-[10px] font-semibold text-foreground-700">${SCOPE_LABEL[n.roleScope] || n.roleScope}</span>` : ''}
            ${activeHold ? `<span class="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#1c1917] animate-pulse"><i class="ri-time-line"></i>Còn <span data-countdown="${esc(holdExp)}">${formatCountdown(holdLeft)}</span></span>` : ''}
          </div>
          ${n.body ? `<p class="nt-item-body mt-1 text-xs leading-relaxed">${esc(n.body)}</p>` : ''}
          <div class="nt-item-time mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
            <span title="${formatDateTime(n.createdAt)}">${formatRelativeTime(n.createdAt)} (${formatDateTime(n.createdAt)})</span>
            ${canReviewHere ? `<button type="button" data-nt-review="${esc(reviewCode)}" data-nt-id="${esc(n.id)}" class="cursor-pointer rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary-600"><i class="ri-star-line mr-1"></i>Đánh giá ngay</button>` : ''}
            ${n.link ? `<a href="${url(n.link)}" data-nt-follow="${esc(n.id)}" class="font-semibold ${activeHold ? 'text-accent-700' : 'text-primary-600'} hover:underline">${activeHold ? 'Chuyển cọc ngay' : n.meta?.kind === 'reminder' ? 'Mở vé QR' : 'Xem chi tiết'} &rarr;</a>` : ''}
            ${!n.isRead ? `<button type="button" data-nt-read="${n.id}" class="cursor-pointer font-semibold text-foreground-600 hover:text-primary-700">Đánh dấu đã đọc</button>` : ''}
          </div>
        </div>
      </div>`;
    }).join('')}</div>` : emptyState('ri-notification-off-line', 'Không có thông báo phù hợp', `Các cập nhật về đơn sân, giữ chỗ ${HOLD_MINUTES}p, nhắc lịch chơi, đánh giá và ưu đãi sẽ hiện tại đây.`)}
  </div>`;
}

function openRecurringModal() {
  const courts = (PAGE.courts || []).filter((c) => c.status === 'active');
  const today = APP.today || new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const input = 'w-full rounded-md border border-background-300 bg-white px-3 py-2 text-sm text-foreground-950 focus:border-primary-400 focus:outline-none';
  const m = openModal({
    size: 'max-w-lg',
    html: `<div class="flex items-center justify-between border-b border-background-200 px-5 py-4"><h2 class="font-heading text-base font-extrabold text-foreground-950">Đăng ký lịch cố định</h2><button type="button" data-close class="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"><i class="ri-close-line text-lg"></i></button></div>
    <form id="rec-form" class="space-y-3.5 p-5">
      <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Chọn sân</label><select name="courtId" class="${input}">${courts.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${formatVnd(c.pricePerHour)}/giờ)</option>`).join('')}</select></div>
      <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Các ngày chơi trong tuần</label><div class="flex flex-wrap gap-2">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-background-300 px-2.5 py-1.5 text-xs font-semibold"><input type="checkbox" name="wd" value="${d}" ${d === 2 || d === 5 ? 'checked' : ''} class="accent-primary-500">${WEEKDAY_SHORT[d]}</label>`).join('')}</div></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Giờ bắt đầu</label><select name="startSlot" class="${input}">${['06:00','07:00','16:00','17:00','18:00','19:00','20:00','21:00'].map((t) => `<option ${t === '18:00' ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Thời lượng</label><select name="durationMinutes" class="${input}"><option value="60">60 phút</option><option value="90">90 phút</option><option value="120" selected>120 phút</option></select></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Từ ngày</label><input type="date" name="startDate" value="${today}" min="${today}" class="${input}"></div>
        <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Đến ngày</label><input type="date" name="endDate" value="${nextMonth}" min="${today}" class="${input}"></div>
      </div>
      <div><label class="mb-1 block text-xs font-semibold text-foreground-700">Ghi chú cho chủ sân</label><input name="note" class="${input}" placeholder="VD: Đội FC Ea Tam, cần thêm áo bib..."></div>
      <div class="flex justify-end gap-2 border-t border-background-200 pt-4"><button type="button" data-close class="rounded-md border border-background-300 px-4 py-2 text-xs font-semibold">Hủy</button><button type="submit" class="rounded-md bg-primary-500 px-4 py-2 text-xs font-bold text-white hover:bg-primary-600">Gửi đăng ký</button></div>
    </form>`,
  });
  m.el.querySelector('#rec-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const weekdays = [...f.querySelectorAll('[name=wd]:checked')].map((i) => Number(i.value));
    if (!weekdays.length) return toast('Chọn ít nhất 1 ngày trong tuần.', 'error');
    try {
      await api('account', 'recurring_create', {
        courtId: f.courtId.value, weekdays, startSlot: f.startSlot.value,
        durationMinutes: Number(f.durationMinutes.value), startDate: f.startDate.value, endDate: f.endDate.value, note: f.note.value,
      });
      toast('Đã đăng ký lịch cố định thành công!');
      st.recurring = null;
      m.close();
      render();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

// ---------------- Bộ đếm ngược giữ sân & ví voucher ----------------
let countdownInterval = null;
function tickCountdowns() {
  const nodes = document.querySelectorAll('[data-countdown]');
  const voucherNodes = document.querySelectorAll('[data-voucher-countdown]');
  if (!nodes.length && !voucherNodes.length) {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    return;
  }
  let hasExpired = false;
  nodes.forEach((el) => {
    const expiresAt = el.getAttribute('data-countdown');
    if (!expiresAt) return;
    const sec = remainingHoldSeconds(expiresAt);
    el.textContent = formatCountdown(sec);
    if (sec <= 0) hasExpired = true;
  });
  let voucherExpired = false;
  voucherNodes.forEach((el) => {
    const exp = el.getAttribute('data-voucher-countdown');
    if (exp) {
      el.textContent = formatVoucherCountdown(exp);
      const t = new Date(exp).getTime();
      if (!Number.isNaN(t) && t <= Date.now()) voucherExpired = true;
    }
  });
  if (hasExpired) {
    clearInterval(countdownInterval);
    countdownInterval = null;
    load();
  } else if (voucherExpired) {
    render();
  }
}

function startCountdownTicker() {
  if (countdownInterval) clearInterval(countdownInterval);
  const nodes = document.querySelectorAll('[data-countdown], [data-voucher-countdown]');
  if (nodes.length) {
    countdownInterval = setInterval(tickCountdowns, 1000);
  }
}

// ---------------- Vẽ trang ----------------
function render() {
  const g = groups();
  $('#hero-stats').innerHTML = [
    ['ri-calendar-check-line text-primary-400', `<span class="font-semibold text-foreground-950">${g.upcoming.length}</span> đơn sắp tới`],
    ['ri-history-line text-primary-400', `<span class="font-semibold text-foreground-950">${g.history.length}</span> đơn trong lịch sử`],
    ['ri-wallet-3-line text-accent-400', `Đã chi <span class="font-semibold text-foreground-950">${formatVnd(g.totalSpent)}</span>`],
  ]
    .map(([i, t]) => `<div class="flex items-center gap-2 rounded-md border border-background-200 bg-background-50 px-3.5 py-2"><i class="${i}" aria-hidden="true"></i><span class="text-xs text-foreground-700">${t}</span></div>`)
    .join('');
  $$('#account-nav [data-tab]').forEach((a) => {
    const active = a.dataset.tab === st.tab || (st.tab === 'invoices' && a.dataset.tab === 'history');
    a.className = `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium transition-colors lg:justify-between ${active ? 'bg-primary-50 text-primary-700' : 'text-foreground-600 hover:bg-background-100 hover:text-foreground-950'}`;
    const unreadNt = Array.isArray(st.notifications) ? st.notifications.filter((n) => !n.isRead).length : 0;
    const count = a.dataset.tab === 'history' ? g.upcoming.length + g.history.length : a.dataset.tab === 'notifications' ? unreadNt : a.dataset.tab === 'vouchers' && Array.isArray(st.vouchers) ? st.vouchers.length : 0;
    const isNotifBadge = a.dataset.tab === 'notifications' && count > 0;
    $('[data-count]', a).innerHTML = count ? `<span class="rounded-full px-1.5 py-0.5 text-[11px] font-bold ${isNotifBadge ? 'notif-badge-red bg-red-500 text-white' : active ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-700'}">${count}</span>` : '';
  });
  const views = {
    overview: renderOverview,
    upcoming: renderUpcoming,
    history: renderHistory,
    invoices: renderInvoices,
    recurring: renderRecurring,
    favorites: renderFavorites,
    vouchers: renderVouchers,
    notifications: renderNotifications,
    profile: renderProfile,
    password: renderPassword,
  };
  main.innerHTML = (views[st.tab] || renderHistory)(g);
  const grid = $('[data-fav-grid]');
  if (grid) bindFavoriteButtons(grid);
  const acctPush = $('#acct-push-perm-btn');
  if (acctPush) updatePushBtnElement(acctPush);
  startCountdownTicker();
}

function goTab(tab) {
  st.tab = tab;
  history.replaceState(null, '', url(`/tai-khoan?tab=${tab}`));
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------- Hộp thoại ----------------
function openDetail(b) {
  const isApprovedWaitingDeposit = Boolean(b.approvedAt && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus) && b.status !== 'cancelled');
  const confirmed = ['confirmed', 'completed'].includes(b.status) && ['paid', 'deposit_paid'].includes(b.paymentStatus);
  const active = (b.status === 'pending' || b.status === 'confirmed') && !isApprovedWaitingDeposit;
  const canCancel = (active || isApprovedWaitingDeposit) && isBeforeCancelCutoff(b.date, b.slots);
  const refundStepTitle = b.paymentStatus === 'refunded'
    ? 'Đã hoàn tiền cọc'
    : b.paymentStatus === 'refund_pending'
      ? 'Chờ chủ sân hoàn tiền cọc'
      : cancelActorText(b);
  const refundStepDesc = b.paymentStatus === 'refunded'
    ? `Chủ sân đã hoàn ${formatVnd(b.refundInfo?.amount || b.depositAmount || b.totalPrice)}`
    : b.paymentStatus === 'refund_pending'
      ? `Chờ chủ sân hoàn ${formatVnd(b.refundInfo?.amount || b.depositAmount || b.totalPrice)} thủ công`
      : (b.rejectReason || b.cancelReason || 'Đơn đã bị hủy');
  const steps = [
    ['Yêu cầu đặt sân đã gửi', `Tạo ngày ${formatShortDate((b.createdAt || b.date).slice(0, 10))}`, true],
    ['Chủ sân xác nhận', b.status === 'cancelled' && !b.approvedAt ? (b.rejectReason ? 'Chủ sân từ chối đơn' : 'Đơn đã hủy trước khi xác nhận') : b.status === 'pending' ? 'Đang chờ chủ sân phản hồi (trong 15 phút)' : 'Chủ sân đã xác nhận và duyệt đơn', Boolean(b.approvedAt || ['confirmed', 'completed'].includes(b.status))],
    [b.status === 'cancelled' ? refundStepTitle : 'Hoàn thành lượt chơi', b.status === 'cancelled' ? refundStepDesc : b.status === 'completed' ? 'Buổi chơi đã kết thúc, cảm ơn bạn đã sử dụng dịch vụ' : `Dự kiến ${formatLongDate(b.date)}`, b.status === 'completed' || b.paymentStatus === 'refunded'],
  ];
  const dd = (l, v) => `<div><dt class="text-xs text-foreground-500">${l}</dt><dd class="text-sm font-medium text-foreground-900">${v}</dd></div>`;
  const modal = openModal({
    size: 'max-w-2xl',
    html: `<div class="flex items-start justify-between gap-3 border-b border-background-200 px-5 py-4"><div><h2 class="font-heading text-lg font-extrabold text-foreground-950">Chi tiết đơn đặt sân</h2><p class="mt-0.5 font-mono text-xs text-foreground-500">${esc(b.code)}</p></div><button type="button" data-close aria-label="Đóng" class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"><i class="ri-close-line text-xl" aria-hidden="true"></i></button></div>
    <div class="px-5 py-4">
      <div class="flex flex-col gap-4 rounded-lg border border-primary-200 bg-primary-50/40 p-4 sm:flex-row sm:items-center">
        ${confirmed
          ? `<div class="mx-auto h-[150px] w-[150px] shrink-0 overflow-hidden rounded-md border border-background-200 bg-white p-2 sm:mx-0"><img src="${ticketQrUrl(b)}" alt="Vé QR ${esc(b.code)}" class="h-full w-full object-contain"></div>`
          : isApprovedWaitingDeposit
          ? `<div class="mx-auto flex h-[150px] w-[150px] shrink-0 flex-col items-center justify-center gap-2 rounded-md border border-accent-300 bg-accent-50/50 px-3 text-center sm:mx-0"><i class="ri-bank-card-line text-3xl text-accent-600 animate-pulse" aria-hidden="true"></i><p class="text-[11px] font-bold text-accent-900">Chờ chuyển cọc</p></div>`
          : `<div class="mx-auto flex h-[150px] w-[150px] shrink-0 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-accent-300 bg-white px-3 text-center sm:mx-0"><i class="ri-qr-scan-2-line text-3xl text-accent-500" aria-hidden="true"></i><p class="text-[11px] text-foreground-600">Vé QR mở khi hoàn tất chuyển cọc</p></div>`}
        <div class="min-w-0 flex-1"><p class="text-xs font-semibold uppercase tracking-wide text-primary-700">Vé điện tử của bạn</p><p class="mt-1 font-heading text-lg font-extrabold text-foreground-950">${esc(b.courtName)}</p><p class="mt-0.5 text-sm text-foreground-700">${bookingRangeText(b)} · ${formatLongDate(b.date)}</p><p class="mt-1 text-xs text-foreground-500">${confirmed ? 'Đưa mã này cho nhân viên sân khi tới nhận sân.' : isApprovedWaitingDeposit ? 'Chủ sân đã duyệt! Vui lòng chuyển cọc để nhận vé điện tử check-in.' : 'Chủ sân đang duyệt đơn. Vé QR sẽ mở sau khi hoàn tất cọc.'}</p>
          ${confirmed ? `<button type="button" data-dl class="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600"><i class="ri-download-2-line" aria-hidden="true"></i>Tải vé về máy</button>` : isApprovedWaitingDeposit ? `<a href="${url(`/don-dat-san/${b.code}`)}" class="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-accent-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-accent-600 animate-pulse"><i class="ri-bank-card-line" aria-hidden="true"></i>Chuyển cọc ngay</a>` : ''}</div>
      </div>
      <dl class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">${dd('Mã đơn', `<span class="font-mono text-xs">${esc(b.code)}</span>`)}${dd('Loại sân', esc(b.sportLabel))}${dd('Ngày chơi', formatLongDate(b.date))}${dd('Khung giờ', bookingRangeText(b))}${dd('Thời lượng', bookingDurationText(b))}${dd('Giá trung bình', `${formatVnd(Math.round(b.totalPrice / Math.max(0.5, bookingMinutes(b) / 60)))}/giờ`)}</dl>
      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-md border border-background-200 bg-background-50 p-3.5"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Thông tin liên hệ</p><p class="mt-2 text-sm font-semibold text-foreground-950">${esc(b.customerName)}</p><p class="text-xs text-foreground-600">${esc(b.customerPhone)}</p>${b.note ? `<p class="mt-2 border-t border-background-200 pt-2 text-xs text-foreground-600"><span class="font-semibold text-foreground-800">Ghi chú: </span>${esc(b.note)}</p>` : ''}<p class="mt-2 text-xs text-foreground-600"><span class="font-semibold text-foreground-800">Địa chỉ sân: </span>${esc(b.address)}</p></div>
        <div class="rounded-md border border-background-200 bg-background-50 p-3.5"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Thanh toán</p><div class="mt-2 space-y-1.5 text-sm"><div class="flex justify-between gap-3"><span class="text-foreground-600">Trạng thái cọc</span><span class="text-right font-medium text-foreground-900">${refundStatusBadge(b, true) || esc(b.payment)}</span></div>${b.refundInfo && (b.refundInfo.bankAccount || b.refundInfo.account) ? `<div class="rounded border border-background-200 bg-white px-2.5 py-1.5 text-[11px] text-foreground-600">STK nhận hoàn: <b>${esc(b.refundInfo.bankName || b.refundInfo.bank || '')}</b> · <span class="font-mono font-semibold">${esc(b.refundInfo.bankAccount || b.refundInfo.account)}</span> (${esc(b.refundInfo.bankHolder || b.refundInfo.name || '')})</div>` : ''}<div class="flex justify-between gap-3 border-t border-background-200 pt-1.5"><span class="font-semibold text-foreground-700">Tổng cộng</span><span class="font-heading text-base font-extrabold text-primary-700">${formatVnd(b.totalPrice)}</span></div></div></div>
      </div>
      <p class="mt-4 text-xs font-bold uppercase tracking-wide text-foreground-500">Trạng thái đơn</p>
      <ol class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">${steps.map(([t, n, done], i) => `<li class="flex gap-2.5"><span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${b.status === 'cancelled' && i === 2 ? 'bg-accent-100 text-accent-700' : done ? 'bg-primary-100 text-primary-700' : 'bg-background-200 text-foreground-400'}"><i class="text-[11px] ${b.status === 'cancelled' && i === 2 ? 'ri-close-line' : done ? 'ri-check-line' : 'ri-time-line'}" aria-hidden="true"></i></span><div class="min-w-0"><p class="text-sm font-semibold text-foreground-900">${t}</p><p class="text-xs leading-relaxed text-foreground-500">${esc(n)}</p></div></li>`).join('')}</ol>
      ${active ? `<p class="mt-4 rounded-md bg-background-50 px-3 py-2 text-xs text-foreground-600"><span class="font-semibold">${canCancel ? 'Hạn hủy vé: ' : 'Chính sách hủy: '}</span>${canCancel ? (formatCancelDeadline(b.date, b.slots[0]) || 'Đã qua mốc hủy vé') : 'Đơn đặt sát giờ chơi (trong vòng 4 giờ) — không áp dụng tự hủy online, vui lòng gọi hotline để được hỗ trợ.'}</p>` : ''}
      ${st.reports && st.reports[b.code] ? `
        <div class="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
          <div class="flex items-center justify-between font-bold">
            <span class="flex items-center gap-1.5"><i class="ri-alarm-warning-line text-amber-600"></i> Khiếu nại của bạn: ${esc(st.reports[b.code].reason)}</span>
            <span class="rounded-full px-2 py-0.5 text-[10px] ${st.reports[b.code].status === 'resolved' ? 'bg-primary-100 text-primary-800' : (st.reports[b.code].status === 'rejected' ? 'bg-background-200 text-foreground-700' : 'bg-amber-200 text-amber-800')}">${st.reports[b.code].status === 'resolved' ? 'Đã giải quyết' : (st.reports[b.code].status === 'rejected' ? 'Bị từ chối' : 'Đang xử lý')}</span>
          </div>
          ${st.reports[b.code].resolutionNote ? `<p class="mt-1.5 text-foreground-800"><b>Phản hồi từ Ban Quản trị:</b> ${esc(st.reports[b.code].resolutionNote)}</p>` : `<p class="mt-1 text-foreground-600">Ban Quản trị đang đối soát và sẽ liên hệ hỗ trợ bạn.</p>`}
        </div>` : ''}
    </div>
    <div class="flex flex-col-reverse gap-2 border-t border-background-200 px-5 py-4 sm:flex-row sm:justify-end">
      <a href="${url(`/don-dat-san/${b.code}`)}" class="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 hover:border-primary-400 hover:text-primary-700"><i class="ri-external-link-line" aria-hidden="true"></i>Mở trang đơn</a>
      ${!st.reports?.[b.code] ? `<button type="button" data-dispute class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 px-4 py-2.5 text-sm font-semibold text-accent-700 hover:bg-accent-50"><i class="ri-flag-line" aria-hidden="true"></i>Khiếu nại</button>` : ''}
      ${b.status === 'completed' && !st.reviewed.has(b.code) ? `<button type="button" data-rv class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 bg-accent-50 px-4 py-2.5 text-sm font-semibold text-accent-800 hover:bg-accent-100"><i class="ri-star-smile-line" aria-hidden="true"></i>Đánh giá lượt chơi</button>` : ''}
      ${canCancel ? `<button type="button" data-cx class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 px-4 py-2.5 text-sm font-semibold text-accent-800 hover:bg-accent-50"><i class="ri-close-circle-line" aria-hidden="true"></i>Hủy đơn</button>` : ''}
    </div>`,
  });
  modal.el.querySelector('[data-dl]')?.addEventListener('click', () => downloadTicket(ticketData(b)).catch((e) => toast(e.message, 'error')));
  modal.el.querySelector('[data-dispute]')?.addEventListener('click', () => {
    modal.close();
    openReportModal({
      targetType: 'booking',
      targetId: b.code,
      targetLabel: `Đơn ${b.code} (${b.courtName})`,
      onSubmitted: () => {
        st.reports[b.code] = { status: 'open', reason: 'Đang gửi khiếu nại' };
        render();
      },
    });
  });
  modal.el.querySelector('[data-cx]')?.addEventListener('click', () => {
    modal.close();
    openCancel(b);
  });
  modal.el.querySelector('[data-rv]')?.addEventListener('click', () => {
    modal.close();
    review(b);
  });
}

function openCancel(b) {
  const reasons = PAGE.cancelReasons || [];
  const other = PAGE.cancelOther;
  const allowed = isBeforeCancelCutoff(b.date, b.slots);
  const isPaidOrDeposited = ['paid', 'deposit_paid'].includes(b.paymentStatus);
  const refundAmount = b.paymentStatus === 'paid' ? b.totalPrice : (b.depositAmount || Math.round(b.totalPrice * 0.3));

  const refundSectionHtml = isPaidOrDeposited && allowed ? `
    <div class="mt-4 rounded-lg border border-primary-200 bg-primary-50/70 p-3.5">
      <div class="flex items-center gap-2">
        <i class="ri-bank-card-line text-lg text-primary-700" aria-hidden="true"></i>
        <div>
          <p class="font-heading text-xs font-bold text-primary-950">Thông tin nhận hoàn tiền cọc (${formatVnd(refundAmount)})</p>
          <p class="text-[11px] text-primary-800">Đơn đủ điều kiện hoàn 100% tiền cọc. Bạn có thể <b>tải ảnh mã QR nhận tiền</b> hoặc nhập số tài khoản bên dưới.</p>
        </div>
      </div>

      <div class="mt-3 rounded-lg border border-dashed border-primary-300 bg-white p-3">
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-refund-qr-file class="hidden">
        <div data-refund-qr-empty class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex items-center gap-2 min-w-0">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700"><i class="ri-qr-code-line text-lg" aria-hidden="true"></i></span>
            <div class="min-w-0">
              <p class="text-xs font-bold text-foreground-900">Tải ảnh mã QR ngân hàng / ví</p>
              <p class="text-[11px] text-foreground-500">Chủ sân quét trực tiếp, không cần nhập tay STK (PNG/JPG ≤ 5MB)</p>
            </div>
          </div>
          <button type="button" data-refund-qr-pick class="cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-400 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 transition-colors hover:bg-primary-100">
            <i class="ri-upload-2-line" aria-hidden="true"></i>Chọn ảnh QR
          </button>
        </div>
        <div data-refund-qr-preview-wrap class="hidden">
          <div class="flex flex-col items-center gap-2.5 sm:flex-row">
            <img data-refund-qr-img alt="Ảnh mã QR nhận hoàn" class="h-24 w-24 shrink-0 rounded-md border border-background-200 bg-white object-contain p-1">
            <div class="min-w-0 flex-1 text-center sm:text-left">
              <p class="text-xs font-bold text-emerald-800"><i class="ri-checkbox-circle-fill mr-1"></i>Đã tải ảnh mã QR nhận hoàn</p>
              <p data-refund-qr-status class="mt-0.5 text-[11px] text-foreground-600">Chủ sân sẽ quét trực tiếp mã QR này để hoàn tiền cho bạn.</p>
              <div class="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button type="button" data-refund-qr-pick class="cursor-pointer rounded border border-primary-300 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-800 hover:bg-primary-100"><i class="ri-refresh-line mr-1"></i>Đổi ảnh</button>
                <button type="button" data-refund-qr-clear class="cursor-pointer rounded border border-background-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-foreground-600 hover:border-accent-400 hover:text-accent-700"><i class="ri-delete-bin-line mr-1"></i>Xóa ảnh</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
        <div>
          <label class="block font-semibold text-foreground-700 mb-1">Ngân hàng nhận hoàn <span data-refund-req class="text-accent-600">*</span></label>
          <select data-refund-bank class="w-full cursor-pointer rounded border border-background-300 bg-white px-2.5 py-2 text-xs text-foreground-950 focus:border-primary-400 focus:outline-none">
            <option value="">-- Chọn ngân hàng --</option>
            ${VIETQR_BANKS.map((bk) => `<option value="${esc(bk.bin)}|${esc(bk.name)}">${esc(bk.name)} (${esc(bk.code)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block font-semibold text-foreground-700 mb-1">Số tài khoản <span data-refund-req class="text-accent-600">*</span></label>
          <input type="text" data-refund-acc placeholder="VD: 0388888888" class="w-full rounded border border-background-300 bg-white px-2.5 py-2 font-mono focus:border-primary-400 focus:outline-none">
        </div>
        <div class="sm:col-span-2">
          <label class="block font-semibold text-foreground-700 mb-1">Tên chủ tài khoản <span data-refund-req class="text-accent-600">*</span></label>
          <input type="text" data-refund-name placeholder="VD: NGUYEN VAN A" class="w-full rounded border border-background-300 bg-white px-2.5 py-2 uppercase focus:border-primary-400 focus:outline-none">
        </div>
      </div>
    </div>
  ` : '';

  const modal = openModal({
    size: 'max-w-lg',
    html: `<div class="flex items-start justify-between gap-3 border-b border-background-200 px-5 py-4"><div><h2 class="font-heading text-lg font-extrabold text-foreground-950">Hủy đơn đặt sân</h2><p class="mt-1 text-xs text-foreground-500">Mã đơn ${esc(b.code)}</p></div><button type="button" data-close aria-label="Đóng" class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-foreground-500 transition-colors hover:bg-background-100 hover:text-foreground-900"><i class="ri-close-line text-xl" aria-hidden="true"></i></button></div>
    <div class="px-5 py-4">
      <div class="rounded-md border border-background-200 bg-background-50 p-3.5"><p class="font-heading text-sm font-bold text-foreground-950">${esc(b.courtName)}</p><p class="mt-1 text-xs text-foreground-600">${formatLongDate(b.date)}</p><p class="text-xs text-foreground-600">${bookingRangeText(b)} • ${bookingDurationText(b)} • ${formatVnd(b.totalPrice)}</p></div>
      <div class="mt-4 flex items-start gap-2.5 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-3"><i class="ri-error-warning-line mt-0.5 text-accent-700" aria-hidden="true"></i><p class="text-xs leading-relaxed text-accent-900">Đơn đã hủy sẽ không thể khôi phục và khung giờ này sẽ được mở lại cho người chơi khác. ${cancelPolicyFull}</p></div>
      ${!allowed ? `<div class="mt-3 flex items-start gap-2.5 rounded-md border border-accent-300 bg-accent-100 px-3.5 py-3"><i class="ri-lock-2-line mt-0.5 text-accent-800" aria-hidden="true"></i><div class="text-xs leading-relaxed text-accent-900"><p>Đơn này đã vào ${CANCEL_CUTOFF_HOURS} giờ cuối nên không hủy tự động được. Bạn liên hệ hotline để chủ sân hỗ trợ đổi giờ hoặc xử lý.</p><a href="tel:${HOTLINE.replace(/\D/g, '')}" class="mt-1 inline-flex font-semibold underline">Gọi ${HOTLINE}</a></div></div>` : ''}
      <fieldset class="mt-4"><legend class="text-sm font-semibold text-foreground-900">Lý do hủy <span class="text-accent-600">*</span></legend><div class="mt-2 space-y-1.5">${reasons.map((r) => `<label class="flex cursor-pointer items-center gap-2.5 rounded-md border border-background-200 px-3 py-2.5 text-sm text-foreground-700 hover:border-background-300 has-[:checked]:border-primary-400 has-[:checked]:bg-primary-50"><input type="radio" name="reason" value="${esc(r)}" class="h-4 w-4 cursor-pointer accent-primary-500">${esc(r)}</label>`).join('')}</div></fieldset>
      <div data-other class="mt-3 hidden"><label class="mb-1.5 block text-sm font-semibold text-foreground-900">Lý do cụ thể <span class="text-accent-600">*</span></label><textarea rows="3" maxlength="200" placeholder="Ví dụ: đội mình có người bị ốm đột xuất..." class="w-full resize-none rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"></textarea></div>
      ${refundSectionHtml}
      <p data-err class="mt-2 hidden items-center gap-1.5 text-xs font-medium text-accent-700"></p>
    </div>
    <div class="flex flex-col-reverse gap-2.5 border-t border-background-200 px-5 py-4 sm:flex-row sm:justify-end"><button type="button" data-close class="cursor-pointer whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700">Giữ lại đơn</button>${allowed ? '<button type="button" data-ok class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600">Xác nhận hủy đơn</button>' : ''}</div>`,
  });
  const el = modal.el;
  const err = (m) => {
    const p = el.querySelector('[data-err]');
    p.innerHTML = m ? `<i class="ri-error-warning-line" aria-hidden="true"></i>${esc(m)}` : '';
    p.classList.toggle('hidden', !m);
    p.classList.toggle('flex', Boolean(m));
  };
  let refundQrImage = '';
  const qrFileInput = el.querySelector('[data-refund-qr-file]');
  const qrEmptyEl = el.querySelector('[data-refund-qr-empty]');
  const qrWrapEl = el.querySelector('[data-refund-qr-preview-wrap]');
  const qrImgEl = el.querySelector('[data-refund-qr-img]');
  const qrStatusEl = el.querySelector('[data-refund-qr-status]');
  const syncRefundQrUi = (statusText = '') => {
    const hasQr = Boolean(refundQrImage);
    qrEmptyEl?.classList.toggle('hidden', hasQr);
    qrWrapEl?.classList.toggle('hidden', !hasQr);
    if (qrImgEl) {
      if (hasQr) qrImgEl.src = resolveRefundQrSrc(refundQrImage);
      else qrImgEl.removeAttribute('src');
    }
    if (qrStatusEl && statusText) qrStatusEl.textContent = statusText;
    el.querySelectorAll('[data-refund-req]').forEach((star) => star.classList.toggle('hidden', hasQr));
  };
  el.querySelectorAll('[data-refund-qr-pick]').forEach((btn) => {
    btn.addEventListener('click', () => qrFileInput?.click());
  });
  el.querySelector('[data-refund-qr-clear]')?.addEventListener('click', () => {
    refundQrImage = '';
    if (qrFileInput) qrFileInput.value = '';
    syncRefundQrUi('Chủ sân sẽ quét trực tiếp mã QR này để hoàn tiền cho bạn.');
  });
  qrFileInput?.addEventListener('change', async () => {
    const file = qrFileInput.files?.[0];
    if (!file) return;
    err('');
    try {
      const { dataUrl, decoded } = await readQrImageFile(file);
      refundQrImage = dataUrl;
      let statusMsg = 'Chủ sân sẽ quét trực tiếp mã QR này để hoàn tiền cho bạn.';
      if (decoded) {
        const bankSel = el.querySelector('[data-refund-bank]');
        const accInp = el.querySelector('[data-refund-acc]');
        const nameInp = el.querySelector('[data-refund-name]');
        if (bankSel && decoded.bankBin) {
          const opt = [...bankSel.options].find((o) => o.value.startsWith(`${decoded.bankBin}|`));
          if (opt) bankSel.value = opt.value;
        }
        if (accInp && decoded.bankAccount && !accInp.value.trim()) accInp.value = decoded.bankAccount;
        if (nameInp && decoded.bankHolder && !nameInp.value.trim()) nameInp.value = decoded.bankHolder;
        statusMsg = `Đã tự nhận diện VietQR: ${decoded.bankName || decoded.bankBin} · STK ${decoded.bankAccount}.`;
      }
      syncRefundQrUi(statusMsg);
    } catch (e) {
      if (qrFileInput) qrFileInput.value = '';
      err(e.message || 'Không thể đọc ảnh mã QR.');
    }
  });

  el.addEventListener('change', (ev) => {
    if (ev.target?.name === 'reason') {
      el.querySelector('[data-other]').classList.toggle('hidden', el.querySelector('input[name=reason]:checked')?.value !== other);
    }
  });
  el.querySelector('[data-ok]')?.addEventListener('click', async (e) => {
    const picked = el.querySelector('input[name=reason]:checked')?.value;
    const note = el.querySelector('textarea').value.trim();
    if (!picked) return err('Vui lòng chọn lý do hủy đơn để chúng tôi hỗ trợ tốt hơn.');
    if (picked === other && note.length < 3) return err('Vui lòng ghi rõ lý do bạn hủy sân (ít nhất 3 ký tự).');

    let refundBankBin = '';
    let refundBank = '';
    let refundAccount = '';
    let refundName = '';
    if (isPaidOrDeposited && allowed) {
      const bankVal = (el.querySelector('[data-refund-bank]')?.value || '').trim();
      const [bBin, bName] = bankVal.includes('|') ? bankVal.split('|') : ['', bankVal];
      refundBankBin = (bBin || '').trim();
      refundBank = (bName || '').trim();
      refundAccount = (el.querySelector('[data-refund-acc]')?.value || '').trim();
      refundName = (el.querySelector('[data-refund-name]')?.value || '').trim();
      if (!refundQrImage && (!refundBank || !refundAccount || !refundName)) {
        return err('Vui lòng tải ảnh mã QR nhận tiền hoặc điền đầy đủ ngân hàng, số tài khoản và tên chủ tài khoản.');
      }
    }

    setBusy(e.currentTarget, true, 'Đang hủy...');
    try {
      const updated = await api('account', 'cancel', {
        id: b.id,
        reason: picked === other ? `${other}: ${note}` : picked,
        codes: readMyBookingCodes(),
        refundBankBin,
        refundBank,
        refundAccount,
        refundName,
        refundQrImage,
      });
      st.bookings = st.bookings.map((x) => (x.id === b.id ? updated : x));
      st.invoices = null;
      modal.close();
      toast(isPaidOrDeposited ? `Đã hủy đơn ${b.code}. Trạng thái chuyển sang Chờ hoàn tiền cọc (${formatVnd(refundAmount)}) tới khi chủ sân xác nhận hoàn tiền.` : `Đã hủy đơn ${b.code}. Khung giờ vừa hủy đã được mở lại cho người chơi khác.`);
      render();
    } catch (error) {
      setBusy(e.currentTarget, false);
      err(error.message);
    }
  });
}

function review(b) {
  openReviewModal({
    courtName: b.courtName,
    courtSlug: b.courtSlug || '',
    bookingCode: b.code,
    onSubmitted: (r) => {
      st.reviewed.add(b.code);
      toast(`Cảm ơn bạn đã đánh giá ${r.rating} sao! Đánh giá vừa gửi đã được hiển thị trên trang chi tiết sân.`);
      render();
    },
  });
}

// ---------------- Sự kiện ----------------
const byId = (id) => st.bookings.find((b) => b.id === id);
document.addEventListener('click', (e) => {
  const t = e.target;
  const tabLink = t.closest('#account-nav [data-tab], [data-goto]');
  if (tabLink) {
    e.preventDefault();
    return goTab(tabLink.dataset.tab || tabLink.dataset.goto);
  }
  if (!main.contains(t)) return;
  const v = t.closest('[data-view]');
  if (v) return openDetail(byId(v.dataset.view));
  const c = t.closest('[data-cancel]');
  if (c) return openCancel(byId(c.dataset.cancel));
  const r = t.closest('[data-review]');
  if (r) return review(byId(r.dataset.review));
  if (t.closest('[data-reload]')) return load();
  const hf = t.closest('[data-hfilter]');
  if (hf) {
    st.historyFilter = hf.dataset.hfilter;
    return render();
  }
  const ifl = t.closest('[data-ifilter]');
  if (ifl) {
    st.invoiceFilter = ifl.dataset.ifilter;
    return render();
  }
  const vtb = t.closest('[data-voucher-tab]');
  if (vtb) {
    st.voucherTab = vtb.dataset.voucherTab;
    return render();
  }
  if (t.closest('[data-export]')) return exportInvoices(st.invoices, 'hoa-don-cua-toi.csv');
  const inv = t.closest('[data-invoice]');
  if (inv) openInvoiceModal(st.invoices.find((i) => i.id === inv.dataset.invoice));
  if (t.closest('[data-rec-new]')) return openRecurringModal();
  const rst = t.closest('[data-rec-st]');
  if (rst) {
    const [id, status] = rst.dataset.recSt.split(':');
    api('account', 'recurring_status', { id, status }).then(() => {
      toast('Đã cập nhật trạng thái lịch cố định.');
      st.recurring = null;
      render();
    }).catch((err) => toast(err.message, 'error'));
    return;
  }
  const cv = t.closest('[data-copy-voucher]');
  if (cv) {
    copyText(cv.dataset.copyVoucher).then((ok) => ok && toast(`Đã sao chép mã ${cv.dataset.copyVoucher}`));
    return;
  }
  const dv = t.closest('[data-delete-voucher]');
  if (dv) {
    const v = (st.vouchers || []).find((x) => String(x.id) === String(dv.dataset.deleteVoucher));
    if (!v) return;
    confirmBox({
      title: `Xóa voucher ${esc(v.code)}?`,
      message: 'Voucher đã hết hạn này sẽ bị xóa khỏi Ví voucher của bạn.',
      confirmText: 'Xóa voucher',
      danger: true,
      icon: 'ri-delete-bin-6-line',
    }).then((ok) => {
      if (!ok) return;
      api('account', 'voucher_delete', { id: v.id }).then(() => {
        st.vouchers = (st.vouchers || []).filter((x) => String(x.id) !== String(v.id));
        toast(`Đã xóa voucher ${v.code}.`);
        render();
      }).catch((err) => toast(err.message, 'error'));
    });
    return;
  }
  if (t.closest('[data-clear-expired-vouchers]')) {
    confirmBox({
      title: 'Xóa toàn bộ voucher đã hết hạn?',
      message: 'Tất cả voucher đã hết hạn trong Ví voucher sẽ bị xóa và không thể khôi phục.',
      confirmText: 'Xóa tất cả',
      danger: true,
      icon: 'ri-delete-bin-6-line',
    }).then((ok) => {
      if (!ok) return;
      api('account', 'voucher_clear_expired').then(() => {
        st.vouchers = (st.vouchers || []).filter((v) => v.status === 'used' || !isVoucherExpired(v));
        toast('Đã xóa toàn bộ voucher hết hạn.');
        render();
      }).catch((err) => toast(err.message, 'error'));
    });
    return;
  }
  const nr = t.closest('[data-nt-read]');
  if (nr) {
    markNotificationRead(nr.dataset.ntRead, st.notifScope).catch((err) => toast(err.message, 'error'));
    return;
  }
  const nFollow = t.closest('[data-nt-follow]');
  if (nFollow) {
    markNotificationRead(nFollow.dataset.ntFollow, st.notifScope);
    return;
  }
  const nRev = t.closest('[data-nt-review]');
  if (nRev) {
    if (nRev.dataset.ntId) markNotificationRead(nRev.dataset.ntId, st.notifScope);
    const target = st.bookings.find((b) => b.code === nRev.dataset.ntReview);
    if (target) review(target);
    return;
  }
  const nScope = t.closest('[data-nt-page-scope]');
  if (nScope) {
    st.notifScope = nScope.dataset.ntPageScope;
    return render();
  }
  const nFilt = t.closest('[data-nt-page-filter]');
  if (nFilt) {
    st.notifFilter = nFilt.dataset.ntPageFilter;
    return render();
  }
  if (t.closest('[data-nt-clear-read]')) {
    confirmBox({
      title: 'Xóa toàn bộ thông báo đã đọc?',
      message: 'Tất cả thông báo đã đọc sẽ bị xóa vĩnh viễn và không thể khôi phục.',
      confirmText: 'Xóa đã đọc',
      danger: true,
      icon: 'ri-delete-bin-6-line',
    }).then((ok) => {
      if (!ok) return;
      clearReadNotifications(st.notifScope).then(() => toast('Đã dọn sạch thông báo đã đọc.'));
    });
    return;
  }
  if (t.closest('[data-nt-prefs-toggle]')) {
    st.notifPrefsOpen = !st.notifPrefsOpen;
    return render();
  }
  if (t.closest('#acct-push-perm-btn')) {
    handlePushPermissionClick($('#acct-push-perm-btn'));
  }
});

main.addEventListener('input', (e) => {
  if (e.target.id === 'hk-q') {
    const pos = e.target.selectionStart;
    st.historyQuery = e.target.value;
    render();
    const el = $('#hk-q');
    if (el) {
      el.focus();
      try { el.setSelectionRange(pos, pos); } catch {}
    }
    return;
  }
  if (e.target.id === 'nt-page-search') {
    const pos = e.target.selectionStart;
    st.notifSearch = e.target.value;
    render();
    const el = $('#nt-page-search');
    if (el) {
      el.focus();
      try { el.setSelectionRange(pos, pos); } catch {}
    }
  }
});

main.addEventListener('change', (e) => {
  if (e.target.id === 'hk-sort') {
    st.historySort = e.target.value;
    return render();
  }
  const prefChk = e.target.closest('[data-acct-pref]');
  if (prefChk) saveNotifyPrefs({ [prefChk.dataset.acctPref]: prefChk.checked });
});

main.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const submit = form.querySelector('button[type=submit]');
  if (form.matches('[data-lookup]')) {
    const code = form.code.value.trim().toUpperCase();
    const phone = form.phone.value.replace(/\s/g, '');
    const box = form.parentElement.querySelector('[data-lookup-result]');
    const show = (ok, msg) => (box.innerHTML = `<p class="mt-3 flex items-start gap-2 rounded-md px-3 py-2.5 text-xs leading-relaxed ${ok ? 'bg-primary-50 text-primary-800' : 'bg-accent-50 text-accent-900'}"><i class="mt-0.5 ${ok ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'}" aria-hidden="true"></i><span>${esc(msg)}</span></p>`);
    if (!code) return show(false, 'Vui lòng nhập mã đơn in trên vé điện tử.');
    if (!/^0\d{9}$/.test(phone)) return show(false, 'Số điện thoại phải gồm 10 số và bắt đầu bằng 0.');
    setBusy(submit, true, 'Đang tra...');
    try {
      const found = await api('account', 'lookup', { code, phone });
      rememberBookingCode(found.code);
      if (!st.bookings.some((b) => b.id === found.id)) st.bookings.unshift(found);
      st.invoices = null;
      render();
      toast(`Đã mở lại đơn ${found.code} trong lịch sử đặt sân của bạn.`);
    } catch (error) {
      setBusy(submit, false);
      show(false, error.message);
    }
    return;
  }
  const setErr = (errors) =>
    $$('[data-field]', form).forEach((f) => {
      const m = errors[f.dataset.field];
      const p = $('[data-error]', f);
      p.textContent = m || '';
      p.classList.toggle('hidden', !m);
    });
  if (form.matches('[data-profile]')) {
    setBusy(submit, true, 'Đang lưu...');
    try {
      const data = Object.fromEntries(new FormData(form));
      const profile = await api('account', 'update_profile', data);
      Object.assign(user, profile);
      setErr({});
      toast('Đã lưu thông tin cá nhân của bạn.');
    } catch (error) {
      toast(error.message, 'error');
    }
    setBusy(submit, false);
  }
  if (form.matches('[data-password]')) {
    if (form.password.value !== form.confirm.value) return setErr({ confirm: 'Mật khẩu nhập lại không khớp.' });
    setBusy(submit, true, 'Đang lưu...');
    try {
      await api('account', 'change_password', { current: form.current.value, password: form.password.value });
      form.reset();
      setErr({});
      toast('Đã đổi mật khẩu.');
    } catch (error) {
      setErr({ current: error.message });
    }
    setBusy(submit, false);
  }
});

window.addEventListener('bmt24h-favorites', () => st.tab === 'favorites' && render());
window.addEventListener('bmt24h-notifications', () => {
  st.notifications = ntStore.items || [];
  const countEl = document.querySelector('#account-nav [data-tab="notifications"] [data-count]');
  const unreadNt = ntStore.unreadCount || st.notifications.filter((n) => !n.isRead).length;
  if (countEl) {
    const active = st.tab === 'notifications';
    countEl.innerHTML = unreadNt ? `<span class="notif-badge-red rounded-full bg-red-500 px-1.5 py-0.5 text-[11px] font-bold text-white">${unreadNt}</span>` : '';
  }
  if (st.tab === 'notifications' && document.activeElement?.id !== 'nt-page-search') {
    render();
  }
});
load();
