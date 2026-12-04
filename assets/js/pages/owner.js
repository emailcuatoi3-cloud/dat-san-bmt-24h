/**
 * KÊNH CHỦ SÂN — điểm vào theo 9 nhóm của Sitemap Chủ sân.
 */
import { api, errorBlock, loadingBlock, toast } from '../core/ui.js';
import { S, PAGE, main, actions, loadData } from './owner-shared.js?v=20261204_01';
import { openCounterBooking, resetInvoices } from './owner-ops.js?v=20261204_01';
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
} from './owner-sitemap.js?v=20261204_01';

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
  if (actions()) actions().innerHTML = '';
  (RENDER[PAGE.tab] || renderSitemapOverview)();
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

document.querySelectorAll('#counter-btn, [data-open-counter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    toggleMenu(false);
    openCounterBooking();
  });
});

// =====================================================================
// REALTIME SYNC ENGINE (đồng bộ trực tiếp mỗi 5 giây + âm báo + không làm gián đoạn form)
// =====================================================================
let lastSyncVersion = '';
let syncing = false;
let pendingRerender = false;
let soundEnabled = localStorage.getItem('owner_rt_sound') !== '0';

const liveTextEl = () => document.getElementById('owner-live-text');
const liveDotEl = () => document.getElementById('owner-live-dot');
const livePingEl = () => document.getElementById('owner-live-ping');
const soundBtnEl = () => document.getElementById('owner-sound-toggle');

function updateSoundIcon() {
  const btn = soundBtnEl();
  if (!btn) return;
  btn.innerHTML = soundEnabled
    ? '<i class="ri-volume-up-line text-sm" aria-hidden="true"></i>'
    : '<i class="ri-volume-mute-line text-sm text-foreground-400" aria-hidden="true"></i>';
  btn.title = soundEnabled ? 'Đang bật âm báo đơn mới (bấm để tắt)' : 'Đang tắt âm báo (bấm để bật)';
}

function playNotificationChime() {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch (_) {}
}

function setLiveStatus(state, timeStr = '') {
  const txt = liveTextEl();
  const dot = liveDotEl();
  const ping = livePingEl();
  if (!txt || !dot || !ping) return;
  if (state === 'syncing') {
    txt.textContent = 'Đang đồng bộ...';
    dot.className = 'relative inline-flex h-2 w-2 rounded-full bg-amber-500';
    ping.className = 'absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75';
  } else if (state === 'offline') {
    txt.textContent = 'Mất kết nối';
    dot.className = 'relative inline-flex h-2 w-2 rounded-full bg-rose-500';
    ping.className = 'hidden';
  } else {
    txt.textContent = timeStr ? `Live · ${timeStr}` : 'Live';
    dot.className = 'relative inline-flex h-2 w-2 rounded-full bg-emerald-500';
    ping.className = 'absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75';
  }
}

function isUserBusyEditing() {
  if (document.querySelector('[data-close]')) return true;
  const active = document.activeElement;
  if (active && main()?.contains(active) && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) {
    return true;
  }
  return false;
}

function flushDeferredRender() {
  if (!pendingRerender || isUserBusyEditing()) return;
  pendingRerender = false;
  if (['overview', 'courts', 'bookings', 'payments', 'customers'].includes(PAGE.tab)) {
    render();
  }
}

document.addEventListener('click', () => setTimeout(flushDeferredRender, 150));
document.addEventListener('focusout', () => setTimeout(flushDeferredRender, 200));

soundBtnEl()?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  localStorage.setItem('owner_rt_sound', soundEnabled ? '1' : '0');
  updateSoundIcon();
  if (soundEnabled) playNotificationChime();
  toast(soundEnabled ? 'Đã bật âm báo realtime.' : 'Đã tắt âm báo realtime.');
});
updateSoundIcon();

async function runRealtimeSync(force = false) {
  if (syncing || (!force && document.hidden)) return;
  syncing = true;
  if (force) setLiveStatus('syncing');
  try {
    const check = await api('owner', 'sync_check', { since: force ? '' : lastSyncVersion });
    const changed = check.changed || force;
    lastSyncVersion = check.version || lastSyncVersion;

    if (changed && S.bookings.length >= 0) {
      const prevMap = new Map(S.bookings.map((b) => [b.id, b]));
      await loadData();

      // Phân tích thay đổi để thông báo chính xác cho chủ sân
      const newlyCreated = S.bookings.filter((b) => !prevMap.has(b.id));
      const newlyClaimedDeposit = S.bookings.filter((b) => {
        const prev = prevMap.get(b.id);
        return prev && prev.paymentStatus !== b.paymentStatus && ['deposit_claimed', 'deposit_paid', 'paid'].includes(b.paymentStatus);
      });
      const newlyCancelled = S.bookings.filter((b) => {
        const prev = prevMap.get(b.id);
        return prev && prev.status !== 'cancelled' && b.status === 'cancelled';
      });

      if (!force && prevMap.size > 0) {
        if (newlyCreated.length > 0) {
          playNotificationChime();
          const first = newlyCreated[0];
          const msg = newlyCreated.length === 1
            ? `Đơn mới #${first.code} từ ${first.customerName} (${first.courtName} · ${first.startSlot})!`
            : `Có ${newlyCreated.length} đơn đặt sân mới vừa được tạo!`;
          toast(msg, 'info');
        } else if (newlyClaimedDeposit.length > 0) {
          playNotificationChime();
          const first = newlyClaimedDeposit[0];
          toast(`Khách vừa cập nhật thanh toán cho đơn #${first.code} (${first.customerName}).`, 'info');
        } else if (newlyCancelled.length > 0) {
          const first = newlyCancelled[0];
          toast(`Đơn #${first.code} (${first.customerName}) vừa bị hủy.`, 'info');
        }
      }

      if (['overview', 'courts', 'bookings', 'payments', 'customers'].includes(PAGE.tab)) {
        if (isUserBusyEditing()) {
          pendingRerender = true;
        } else {
          render();
        }
      }
      if (force) toast('Đã đồng bộ dữ liệu mới nhất.');
    }
    setLiveStatus('online', check.serverTime || new Date().toTimeString().slice(0, 8));
  } catch (_) {
    setLiveStatus('offline');
  } finally {
    syncing = false;
  }
}

document.getElementById('owner-sync-now')?.addEventListener('click', () => runRealtimeSync(true));

(async () => {
  main().innerHTML = loadingBlock('Đang tải dữ liệu kênh chủ sân...');
  try {
    await loadData();
    render();
    // Khởi tạo mốc version ban đầu ngay sau khi load xong
    const initCheck = await api('owner', 'sync_check', { since: '' }).catch(() => null);
    if (initCheck?.version) {
      lastSyncVersion = initCheck.version;
      setLiveStatus('online', initCheck.serverTime || new Date().toTimeString().slice(0, 8));
    }
  } catch (e) {
    main().innerHTML = errorBlock(e.message);
  }
})();

// Đồng bộ realtime mỗi 5 giây khi tab đang mở
setInterval(() => runRealtimeSync(false), 5000);

// Đồng bộ ngay lập tức khi quay lại tab hoặc cửa sổ
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) runRealtimeSync(false);
});
window.addEventListener('focus', () => runRealtimeSync(false));
