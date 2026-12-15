/**
 * KÊNH CHỦ SÂN — điểm vào theo 9 nhóm của Sitemap Chủ sân.
 */
import { esc, errorBlock, loadingBlock, toast } from '../core/ui.js';
import { subscribeSlots } from '../core/realtime.js?v=20261215_01';
import { mountDashboardNotificationBell, playNotifTone, triggerBrowserPush, fetchNotifications, showBellFlyoutPush } from '../core/notificationCenter.js?v=20261215_02';
import { PAGE, S, main, loadData, dateText, slotText, money } from './owner-shared.js?v=20261204_01';
import { openCounterBooking, openBookingDetail, approveBooking, resetInvoices, openQuickScanCheckIn } from './owner-ops.js?v=20261215_01';
import {
  clearSubBar,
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
  renderSitemapLogs,
} from './owner-sitemap.js?v=20261215_01';

const RENDER = {
  overview: renderSitemapOverview,
  courts: renderSitemapCourts,
  bookings: renderSitemapBookings,
  payments: renderSitemapPayments,
  services: renderSitemapServices,
  promotions: renderSitemapPromotions,
  customers: renderSitemapCustomers,
  staff: renderSitemapStaff,
  logs: renderSitemapLogs,
  settings: renderSitemapSettings,
  account: renderSitemapAccount,
};

let ownerBellCtrl = null;
const render = () => {
  resetInvoices();
  clearSubBar();
  const host = main();
  if (host) host.__sdToken = (host.__sdToken || 0) + 1;
  (RENDER[PAGE.tab] || renderSitemapOverview)();
  ownerBellCtrl?.refresh();
};
window.__ownerRender = render;
window.__refreshOwnerBell = () => ownerBellCtrl?.refresh();

// Menu thanh bên trên điện thoại
const sidebar = document.getElementById('owner-sidebar');
const overlay = document.getElementById('owner-overlay');
const toggleMenu = (open) => {
  if (sidebar) sidebar.classList.toggle('-translate-x-full', !open);
  if (overlay) overlay.classList.toggle('hidden', !open);
};
document.getElementById('owner-menu-btn')?.addEventListener('click', () => toggleMenu(true));
overlay?.addEventListener('click', () => toggleMenu(false));

document.getElementById('quick-scan-btn')?.addEventListener('click', () => openQuickScanCheckIn());
document.getElementById('counter-btn')?.addEventListener('click', () => openCounterBooking());

// ==================== THÔNG BÁO ĐẨY & HỢP NHẤT VỚI TRUNG TÂM THÔNG BÁO ====================
const notifPanel = document.getElementById('owner-notif-panel');
S.liveNotifs = S.liveNotifs || [];

function addLiveNotif(kind, title, desc, booking) {
  S.liveNotifs = [{ kind, title, desc, bookingId: booking?.id || '', bookingCode: booking?.code || '', time: new Date(), unread: true }, ...(S.liveNotifs || [])].slice(0, 12);
}

ownerBellCtrl = mountDashboardNotificationBell({
  wrapId: 'owner-notif-wrap',
  bellBtnId: 'owner-bell-btn',
  badgeId: 'owner-bell',
  panelId: 'owner-notif-panel',
  pushBtnId: 'owner-push-btn',
  listId: 'owner-notif-list',
  subId: 'owner-notif-sub',
  defaultScope: 'owner',
  getLiveSection: (dbItems = []) => {
    const bookings = S.bookings || [];
    const pending = bookings.filter((b) => b.status === 'pending' && !b.approvedAt);
    const waitingDeposit = bookings.filter((b) => b.status === 'confirmed' && b.source === 'online' && b.paymentStatus === 'unpaid' && b.holdExpiresAt);
    const rows = [];

    pending.slice(0, 6).forEach((b) => {
      rows.push(`
        <div class="nt-action-row items-center justify-between gap-2.5">
          <button type="button" data-notif-bk="${esc(b.id)}" class="min-w-0 flex-1 cursor-pointer text-left">
            <div class="flex items-center gap-1.5">
              <span class="h-2 w-2 shrink-0 rounded-full bg-amber-400 animate-pulse"></span>
              <p class="nt-action-title truncate">#${esc(b.code)} · ${esc(b.customerName)}</p>
            </div>
            <p class="nt-action-desc truncate">${esc(b.courtName)}</p>
            <p class="mt-1 text-[11px] text-foreground-500">${dateText(b.date)} · ${slotText(b)} · <b class="text-primary-600">${money(b.totalPrice)}</b></p>
          </button>
          <button type="button" data-notif-approve="${esc(b.id)}" class="shrink-0 cursor-pointer rounded-md bg-primary-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-primary-600">Duyệt</button>
        </div>`);
    });

    if (waitingDeposit.length) {
      waitingDeposit.slice(0, 3).forEach((b) => {
        rows.push(`
          <button type="button" data-notif-bk="${esc(b.id)}" class="nt-action-row nt-action-row-primary w-full cursor-pointer text-left">
            <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border nt-badge-payment"><i class="ri-time-line text-base" aria-hidden="true"></i></span>
            <div class="min-w-0 flex-1">
              <p class="nt-action-title truncate">#${esc(b.code)} · Chờ khách cọc 15p</p>
              <p class="nt-action-desc truncate">${esc(b.customerName)} · ${dateText(b.date)} · ${slotText(b)}</p>
            </div>
          </button>`);
      });
    }

    const dbCodes = new Set(dbItems.map((x) => x.meta?.bookingCode).filter(Boolean));
    (S.liveNotifs || []).slice(0, 4).forEach((n) => {
      if (n.bookingCode && dbCodes.has(n.bookingCode)) return;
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

    const subText = pending.length
      ? `${pending.length} đơn chờ duyệt · ${waitingDeposit.length} đơn chờ cọc`
      : (waitingDeposit.length ? `${waitingDeposit.length} đơn đang chờ khách chuyển cọc` : '');

    return {
      count: pending.length,
      html: rows.join(''),
      subText,
      dedupDbCodes: pending.map((b) => b.code),
    };
  },
  onDbItemClick: (item) => {
    const b = (S.bookings || []).find((x) => x.id === item.meta?.bookingId || x.code === item.meta?.bookingCode);
    if (b) {
      openBookingDetail(b);
      return true;
    }
    return false;
  },
});

notifPanel?.addEventListener('click', (e) => {
  const approveEl = e.target.closest('[data-notif-approve]');
  if (approveEl) {
    e.stopPropagation();
    const b = (S.bookings || []).find((x) => x.id === approveEl.dataset.notifApprove);
    ownerBellCtrl?.close();
    if (b) approveBooking(b);
    return;
  }
  const bkEl = e.target.closest('[data-notif-bk]');
  if (bkEl) {
    const b = (S.bookings || []).find((x) => x.id === bkEl.dataset.notifBk);
    ownerBellCtrl?.close();
    if (b) openBookingDetail(b);
  }
});

// ==================== REAL-TIME ĐỒNG BỘ ĐƠN MỚI & HỦY ĐƠN CHO CHỦ SÂN ====================
let lastBookingHash = '';
let isInitialLoaded = false;
let syncingRealtime = false;
let pendingRealtimeSync = false;

function computeBookingsHash(bookings = []) {
  return bookings.map((b) => `${b.id}:${b.status}:${b.paymentStatus}:${b.approvedAt || ''}:${b.checkedInAt || ''}:${b.cancelledBy || ''}`).join('|');
}

async function syncOwnerRealtime(forceBg = false) {
  if (!forceBg && document.hidden) return;
  if (syncingRealtime) {
    pendingRealtimeSync = true;
    return;
  }
  syncingRealtime = true;
  const isModalOpen = Boolean(document.querySelector('.modal-wrapper'));
  const isTyping = Boolean(document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName));

  try {
    const prevMap = new Map((S.bookings || []).map((b) => [b.id, b]));
    await loadData();
    const curBookings = S.bookings || [];
    const curHash = computeBookingsHash(curBookings);

    if (isInitialLoaded) {
      const ownerBell = document.getElementById('owner-bell-btn');
      curBookings.forEach((b) => {
        const prev = prevMap.get(b.id);
        const openThisBooking = () => {
          const latest = (S.bookings || []).find((x) => x.id === b.id) || b;
          openBookingDetail(latest);
        };
        if (!prev && b.status === 'pending' && !b.approvedAt) {
          const msg = `${b.customerName} đặt ${b.courtName} (${slotText(b)} · ${dateText(b.date)})`;
          showBellFlyoutPush({
            dedupFlyoutKey: `ow:new:${b.code}`,
            type: 'booking',
            title: `Đơn mới chờ duyệt #${b.code}`,
            body: msg,
            meta: { bookingCode: b.code },
          }, { anchorEl: ownerBell, onClick: openThisBooking, durationMs: 6500 });
          playNotifTone(587.33);
          triggerBrowserPush(`Đơn mới chờ duyệt #${b.code}`, msg, openThisBooking, b.id);
          addLiveNotif('new', `Đơn mới #${b.code}`, msg, b);
        } else if (!prev && b.status === 'confirmed' && b.source === 'online') {
          const msg = `${b.customerName} đặt ${b.courtName} (${slotText(b)} · ${dateText(b.date)})`;
          showBellFlyoutPush({
            dedupFlyoutKey: `ow:new:${b.code}`,
            type: 'booking',
            title: `Đơn đặt sân mới #${b.code}`,
            body: msg,
            meta: { bookingCode: b.code },
          }, { anchorEl: ownerBell, onClick: openThisBooking, durationMs: 6500 });
          playNotifTone(587.33);
          triggerBrowserPush(`Đơn đặt sân mới #${b.code}`, msg, openThisBooking, b.id);
          addLiveNotif('new', `Đơn mới #${b.code}`, msg, b);
        } else if (prev && prev.status !== 'cancelled' && b.status === 'cancelled' && b.cancelledBy !== 'owner') {
          const who = b.cancelledBy === 'system' ? 'Hệ thống tự hủy (quá hạn cọc 15p)' : 'Khách hàng vừa hủy đơn';
          const msg = `${who}: ${b.customerName} · ${b.courtName} (${slotText(b)})`;
          showBellFlyoutPush({
            dedupFlyoutKey: `ow:cancel:${b.code}`,
            type: 'booking',
            title: `${who} #${b.code}`,
            body: msg,
            meta: { bookingCode: b.code },
          }, { anchorEl: ownerBell, onClick: openThisBooking, durationMs: 6500 });
          playNotifTone(392.0);
          triggerBrowserPush(`${who} #${b.code}`, msg, openThisBooking, b.id);
          addLiveNotif('cancel', `${who} #${b.code}`, msg, b);
        } else if (prev && prev.paymentStatus === 'unpaid' && b.paymentStatus === 'deposit_claimed') {
          const msg = `${b.customerName} vừa báo đã chuyển khoản ${money(b.depositAmount || b.totalPrice)} cho #${b.code}`;
          showBellFlyoutPush({
            dedupFlyoutKey: `ow:claim:${b.code}`,
            type: 'payment',
            title: `Khách báo đã chuyển cọc #${b.code}`,
            body: msg,
            meta: { bookingCode: b.code },
          }, { anchorEl: ownerBell, onClick: openThisBooking, durationMs: 6500 });
          playNotifTone(622.25);
          triggerBrowserPush(`Khách báo đã chuyển cọc #${b.code}`, msg, openThisBooking, b.id);
          addLiveNotif('paid', `Khách báo chuyển cọc #${b.code}`, msg, b);
        } else if (prev && !['deposit_paid', 'paid'].includes(prev.paymentStatus) && ['deposit_paid', 'paid'].includes(b.paymentStatus)) {
          const msg = `${b.customerName} đã chuyển khoản ${money(b.depositAmount || b.totalPrice)} cho #${b.code}`;
          showBellFlyoutPush({
            dedupFlyoutKey: `ow:paid:${b.code}`,
            type: 'payment',
            title: `Đã nhận thanh toán #${b.code}`,
            body: msg,
            meta: { bookingCode: b.code },
          }, { anchorEl: ownerBell, onClick: openThisBooking, durationMs: 6500 });
          playNotifTone(659.25);
          triggerBrowserPush(`Đã nhận thanh toán #${b.code}`, msg, openThisBooking, b.id);
          addLiveNotif('paid', `Đã nhận cọc #${b.code}`, msg, b);
        }
      });
    }

    if (isInitialLoaded && curHash !== lastBookingHash) {
      fetchNotifications({ scope: 'owner', limit: 40, force: true, quiet: true });
      window.dispatchEvent(new CustomEvent('bmt24h-owner-data-updated'));
      if (!isModalOpen && !isTyping) render();
    }

    ownerBellCtrl?.refresh();
    lastBookingHash = curHash;
    isInitialLoaded = true;
  } catch (err) { } finally {
    syncingRealtime = false;
    if (pendingRealtimeSync) {
      pendingRealtimeSync = false;
      setTimeout(() => syncOwnerRealtime(true), 120);
    }
  }
}

(async () => {
  main().innerHTML = loadingBlock('Đang tải dữ liệu kênh chủ sân...');
  try {
    await loadData();
    lastBookingHash = computeBookingsHash(S.bookings || []);
    isInitialLoaded = true;
    render();
    const openCode = new URLSearchParams(window.location.search).get('booking');
    if (openCode) {
      const target = (S.bookings || []).find((b) => b.code === openCode || b.id === openCode);
      if (target) openBookingDetail(target);
    }
    // Đồng bộ tức thì qua WebSocket khi có đơn mới / khách chuyển khoản / hủy đơn / thông báo + polling dự phòng 60s
    subscribeSlots({
      channel: 'owner',
      userId: S.user?.id || window.APP?.user?.id || '',
      onBookingUpdate: (ev) => {
        const myId = S.user?.id || window.APP?.user?.id || '';
        if (ev?.ownerId && myId && String(ev.ownerId) !== String(myId)) return;
        syncOwnerRealtime(true);
      },
      onNotifUpdate: (d) => {
        const myId = S.user?.id || window.APP?.user?.id || '';
        if (!d?.userId || !myId || String(d.userId) === String(myId)) {
          fetchNotifications({ scope: 'owner', limit: 40, force: true, quiet: false });
          syncOwnerRealtime(true);
        }
      },
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncOwnerRealtime(false);
    });
    setInterval(() => syncOwnerRealtime(false), 60000);
  } catch (e) {
    main().innerHTML = errorBlock(e.message);
  }
})();
