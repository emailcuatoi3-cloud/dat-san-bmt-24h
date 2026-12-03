/**
 * KÊNH CHỦ SÂN — điểm vào theo 9 nhóm của Sitemap Chủ sân.
 */
import { esc, errorBlock, loadingBlock, toast } from '../core/ui.js';
import { PAGE, S, main, loadData, refreshBadges, dateText, slotText, money } from './owner-shared.js';
import { openCounterBooking, openBookingDetail, approveBooking, resetInvoices } from './owner-ops.js';
import {
  renderSitemapOverview,
  renderSitemapCourts,
  renderSitemapBookings,
  renderSitemapPayments,
  renderSitemapServices,
  renderSitemapPromotions,
  renderSitemapCustomers,
  renderSitemapStaff,
  renderSitemapSettings,
  renderSitemapAccount,
} from './owner-sitemap.js?v=20261202_02';

const RENDER = {
  overview: renderSitemapOverview,
  courts: renderSitemapCourts,
  bookings: renderSitemapBookings,
  payments: renderSitemapPayments,
  services: renderSitemapServices,
  promotions: renderSitemapPromotions,
  customers: renderSitemapCustomers,
  staff: renderSitemapStaff,
  settings: renderSitemapSettings,
  account: renderSitemapAccount,
};

const render = () => {
  resetInvoices();
  (RENDER[PAGE.tab] || renderSitemapOverview)();
  renderOwnerNotifPanel();
};
window.__ownerRender = render;

// Menu thanh bên trên điện thoại
const sidebar = document.getElementById('owner-sidebar');
const overlay = document.getElementById('owner-overlay');
const toggleMenu = (open) => {
  if (sidebar) sidebar.classList.toggle('-translate-x-full', !open);
  if (overlay) overlay.classList.toggle('hidden', !open);
};
document.getElementById('owner-menu-btn')?.addEventListener('click', () => toggleMenu(true));
overlay?.addEventListener('click', () => toggleMenu(false));

document.getElementById('counter-btn')?.addEventListener('click', () => openCounterBooking());

// ==================== THÔNG BÁO ĐẨY & HOVER DROPDOWN ====================
const notifWrap = document.getElementById('owner-notif-wrap');
const bellBtn = document.getElementById('owner-bell-btn');
const notifPanel = document.getElementById('owner-notif-panel');
const pushBtn = document.getElementById('owner-push-btn');
S.liveNotifs = S.liveNotifs || [];
let notifPinned = false;
let notifHoverTimer = 0;

function updatePushBtnState() {
  if (!pushBtn) return;
  if (typeof Notification === 'undefined') {
    pushBtn.classList.add('hidden');
    return;
  }
  const perm = Notification.permission;
  if (perm === 'granted') {
    pushBtn.innerHTML = '<i class="ri-checkbox-circle-line"></i><span>Đã bật đẩy</span>';
    pushBtn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700';
  } else if (perm === 'denied') {
    pushBtn.innerHTML = '<i class="ri-notification-off-line"></i><span>Đang bị chặn</span>';
    pushBtn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-background-300 bg-background-50 px-2 py-1 text-[11px] font-medium text-foreground-500';
  } else {
    pushBtn.innerHTML = '<i class="ri-notification-badge-line"></i><span>Bật thông báo đẩy</span>';
    pushBtn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-accent-300 bg-accent-50 px-2 py-1 text-[11px] font-semibold text-accent-800 hover:bg-accent-100';
  }
}

pushBtn?.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (typeof Notification === 'undefined') return toast('Trình duyệt không hỗ trợ thông báo đẩy.', 'error');
  if (Notification.permission === 'denied') {
    return toast('Thông báo đẩy đang bị chặn trong cài đặt trình duyệt. Hãy bật lại quyền Thông báo cho trang này.', 'error');
  }
  const res = await Notification.requestPermission();
  updatePushBtnState();
  if (res === 'granted') {
    toast('Đã bật thông báo đẩy trên trình duyệt thành công!');
    try {
      new Notification('Đã bật thông báo Đặt Sân BMT 24H', { body: 'Bạn sẽ nhận thông báo ngay khi có đơn mới hoặc khách hủy sân.' });
    } catch { }
  } else {
    toast('Bạn chưa cấp quyền thông báo đẩy.', 'info');
  }
});

function playNotifSound(pitch = 587.33) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch { }
}

function sendBrowserPush(title, body, booking) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag: booking?.id || undefined });
    n.onclick = () => {
      window.focus();
      if (booking) {
        const latest = (S.bookings || []).find((x) => x.id === booking.id) || booking;
        openBookingDetail(latest);
      }
      n.close();
    };
  } catch { }
}

function addLiveNotif(kind, title, desc, booking) {
  S.liveNotifs = [{ kind, title, desc, bookingId: booking?.id || '', time: new Date(), unread: true }, ...(S.liveNotifs || [])].slice(0, 12);
}

function setNotifOpen(open) {
  if (!notifPanel || !bellBtn) return;
  notifPanel.classList.toggle('hidden', !open);
  bellBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

notifWrap?.addEventListener('mouseenter', () => {
  clearTimeout(notifHoverTimer);
  renderOwnerNotifPanel();
  setNotifOpen(true);
});

notifWrap?.addEventListener('mouseleave', () => {
  if (notifPinned) return;
  notifHoverTimer = setTimeout(() => setNotifOpen(false), 180);
});

bellBtn?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  notifPinned = !notifPinned;
  (S.liveNotifs || []).forEach((n) => (n.unread = false));
  renderOwnerNotifPanel();
  setNotifOpen(notifPinned);
});

document.addEventListener('click', (e) => {
  if (notifPinned && notifWrap && !notifWrap.contains(e.target)) {
    notifPinned = false;
    setNotifOpen(false);
  }
});

function renderOwnerNotifPanel() {
  updatePushBtnState();
  const listEl = document.getElementById('owner-notif-list');
  const subEl = document.getElementById('owner-notif-sub');
  const bellBadge = document.getElementById('owner-bell');
  if (!listEl) return;

  const bookings = S.bookings || [];
  const pending = bookings.filter((b) => b.status === 'pending' && !b.approvedAt);
  const waitingDeposit = bookings.filter((b) => b.status === 'confirmed' && b.source === 'online' && b.paymentStatus === 'unpaid' && b.holdExpiresAt);
  const unreadLive = (S.liveNotifs || []).filter((n) => n.unread).length;
  const totalCount = pending.length + unreadLive;

  if (bellBadge) {
    bellBadge.textContent = totalCount > 99 ? '99+' : String(totalCount);
    bellBadge.classList.toggle('hidden', totalCount <= 0);
  }
  if (subEl) {
    subEl.textContent = pending.length
      ? `${pending.length} đơn chờ duyệt · ${waitingDeposit.length} đơn chờ cọc`
      : (waitingDeposit.length ? `${waitingDeposit.length} đơn đang chờ khách chuyển cọc` : 'Chưa có đơn chờ duyệt');
  }

  const rows = [];
  pending.slice(0, 6).forEach((b) => {
    rows.push(`
      <div class="flex items-start justify-between gap-2.5 px-3.5 py-2.5 hover:bg-background-200/70 transition-colors">
        <button type="button" data-notif-bk="${esc(b.id)}" class="min-w-0 flex-1 cursor-pointer text-left">
          <div class="flex items-center gap-1.5">
            <span class="h-2 w-2 shrink-0 rounded-full st-dot-pending"></span>
            <p class="truncate text-xs font-bold text-foreground-950">#${esc(b.code)} · ${esc(b.customerName)}</p>
          </div>
          <p class="mt-0.5 truncate text-[11px] text-foreground-600">${esc(b.courtName)}</p>
          <p class="mt-0.5 text-[11px] text-foreground-500">${dateText(b.date)} · ${slotText(b)} · <b class="text-primary-700">${money(b.totalPrice)}</b></p>
        </button>
        <button type="button" data-notif-approve="${esc(b.id)}" class="shrink-0 cursor-pointer rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary-600">Duyệt</button>
      </div>`);
  });

  (S.liveNotifs || []).slice(0, 5).forEach((n) => {
    const icon = n.kind === 'cancel' ? 'ri-close-circle-line text-rose-700' : n.kind === 'paid' ? 'ri-money-dollar-circle-line text-primary-600' : 'ri-notification-3-line text-accent-600';
    rows.push(`
      <button type="button" ${n.bookingId ? `data-notif-bk="${esc(n.bookingId)}"` : ''} class="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-background-200/70 transition-colors">
        <i class="${icon} mt-0.5 text-base shrink-0"></i>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold text-foreground-950">${esc(n.title)}</p>
          <p class="mt-0.5 line-clamp-2 text-[11px] text-foreground-500">${esc(n.desc)}</p>
        </div>
      </button>`);
  });

  if (!rows.length && waitingDeposit.length) {
    waitingDeposit.slice(0, 4).forEach((b) => {
      rows.push(`
        <button type="button" data-notif-bk="${esc(b.id)}" class="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-background-200/70 transition-colors">
          <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full st-dot-hold animate-pulse"></span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-semibold text-foreground-950">#${esc(b.code)} · Chờ khách cọc 15p</p>
            <p class="mt-0.5 truncate text-[11px] text-foreground-500">${esc(b.customerName)} · ${dateText(b.date)} · ${slotText(b)}</p>
          </div>
        </button>`);
    });
  }

  listEl.innerHTML = rows.length ? rows.join('') : '<p class="p-4 text-center text-xs text-foreground-500">Hiện không có đơn chờ duyệt hoặc biến động mới.</p>';
}

notifPanel?.addEventListener('click', (e) => {
  const approveEl = e.target.closest('[data-notif-approve]');
  if (approveEl) {
    e.stopPropagation();
    const b = (S.bookings || []).find((x) => x.id === approveEl.dataset.notifApprove);
    notifPinned = false;
    setNotifOpen(false);
    if (b) approveBooking(b);
    return;
  }
  const bkEl = e.target.closest('[data-notif-bk]');
  if (bkEl) {
    const b = (S.bookings || []).find((x) => x.id === bkEl.dataset.notifBk);
    notifPinned = false;
    setNotifOpen(false);
    if (b) openBookingDetail(b);
  }
});

// ==================== REAL-TIME ĐỒNG BỘ ĐƠN MỚI & HỦY ĐƠN CHO CHỦ SÂN ====================
let lastBookingHash = '';
let isInitialLoaded = false;

function computeBookingsHash(bookings = []) {
  return bookings.map((b) => `${b.id}:${b.status}:${b.paymentStatus}:${b.approvedAt || ''}:${b.cancelledBy || ''}`).join('|');
}

async function syncOwnerRealtime() {
  if (document.hidden) return;
  const isModalOpen = Boolean(document.querySelector('.modal-wrapper'));
  const isTyping = Boolean(document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName));

  try {
    const prevMap = new Map((S.bookings || []).map((b) => [b.id, b]));
    await loadData();
    const curBookings = S.bookings || [];
    const curHash = computeBookingsHash(curBookings);

    if (isInitialLoaded) {
      curBookings.forEach((b) => {
        const prev = prevMap.get(b.id);
        if (!prev && b.status === 'pending' && !b.approvedAt) {
          const msg = `${b.customerName} đặt ${b.courtName} (${slotText(b)} · ${dateText(b.date)})`;
          toast(`🔔 Có đơn mới chờ duyệt: #${b.code}!`, 'info');
          playNotifSound(587.33);
          sendBrowserPush(`Đơn mới chờ duyệt #${b.code}`, msg, b);
          addLiveNotif('new', `Đơn mới #${b.code}`, msg, b);
        } else if (prev && prev.status !== 'cancelled' && b.status === 'cancelled' && b.cancelledBy !== 'owner') {
          const who = b.cancelledBy === 'system' ? 'Hệ thống tự hủy (quá hạn cọc 15p)' : 'Khách hàng vừa hủy đơn';
          const msg = `${who}: ${b.customerName} · ${b.courtName} (${slotText(b)})`;
          toast(`⚠️ #${b.code}: ${who}`, 'error');
          playNotifSound(392.0);
          sendBrowserPush(`${who} #${b.code}`, msg, b);
          addLiveNotif('cancel', `${who} #${b.code}`, msg, b);
        } else if (prev && prev.paymentStatus === 'unpaid' && ['deposit_paid', 'paid'].includes(b.paymentStatus)) {
          const msg = `${b.customerName} đã chuyển khoản ${money(b.depositAmount || b.totalPrice)} cho #${b.code}`;
          toast(`💰 #${b.code}: Khách đã thanh toán!`, 'success');
          playNotifSound(659.25);
          sendBrowserPush(`Đã nhận thanh toán #${b.code}`, msg, b);
          addLiveNotif('paid', `Đã nhận cọc #${b.code}`, msg, b);
        }
      });
    }

    renderOwnerNotifPanel();
    if (isInitialLoaded && curHash !== lastBookingHash && !isModalOpen && !isTyping) {
      render();
    }

    lastBookingHash = curHash;
    isInitialLoaded = true;
  } catch (err) { }
}

(async () => {
  main().innerHTML = loadingBlock('Đang tải dữ liệu kênh chủ sân...');
  try {
    await loadData();
    lastBookingHash = computeBookingsHash(S.bookings || []);
    isInitialLoaded = true;
    render();
    // Tự động kiểm tra đơn mới mỗi 2.5 giây (Realtime)
    setInterval(syncOwnerRealtime, 2500);
  } catch (e) {
    main().innerHTML = errorBlock(e.message);
  }
})();
