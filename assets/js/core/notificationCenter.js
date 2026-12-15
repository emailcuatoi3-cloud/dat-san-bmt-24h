/**
 * TRUNG TÂM THÔNG BÁO 3 VAI TRÒ (Khách hàng · Chủ sân · Quản trị)
 * - Dùng chung cho Header chung (layout.php), Kênh chủ sân (owner.js), Trang quản trị (admin.js) và Tab Thông báo (account.js).
 * - Hỗ trợ: Popover xem nhanh (hover + click), lọc theo vai trò & loại, đếm ngược giữ chỗ 15p realtime, polling tự động,
 *   âm thanh thông báo, Web Push Notification và lưu tùy chọn nhận thông báo.
 */
import { $, $$, APP, api, esc, toast, url } from './ui.js';
import { subscribeSlots } from './realtime.js?v=20261215_01';
import { formatCountdown, remainingHoldSeconds } from '../lib/booking.js?v=20261203_04';

export const NOTIF_TYPE_META = {
  booking: { icon: 'ri-calendar-check-line', badgeCls: 'nt-badge-booking', dotCls: 'bg-primary-500', label: 'Đơn sân' },
  payment: { icon: 'ri-bank-card-line', badgeCls: 'nt-badge-payment', dotCls: 'bg-accent-500', label: 'Thanh toán' },
  reminder: { icon: 'ri-alarm-line', badgeCls: 'nt-badge-reminder', dotCls: 'bg-amber-500', label: 'Nhắc lịch' },
  review: { icon: 'ri-star-smile-line', badgeCls: 'nt-badge-review', dotCls: 'bg-amber-400', label: 'Đánh giá' },
  promo: { icon: 'ri-coupon-3-line', badgeCls: 'nt-badge-promo', dotCls: 'bg-rose-500', label: 'Ưu đãi' },
  system: { icon: 'ri-shield-check-line', badgeCls: 'nt-badge-system', dotCls: 'bg-sky-500', label: 'Hệ thống' },
};

const ACTIONABLE_NOTIF_KINDS = new Set([
  'hold_5m',
  'new_booking',
  'deposit_claimed',
  'refund_pending',
  'owner_request',
  'court_pending',
  'report',
  'checkin_open',
  'reminder',
  'review_invite',
]);

export function isNotifActiveHold(n) {
  return Boolean(
    n?.meta?.kind === 'hold_5m'
    && n?.meta?.holdActive !== false
    && n?.meta?.holdExpiresAt
    && remainingHoldSeconds(n.meta.holdExpiresAt) > 0,
  );
}

export function sortActionableNotifications(items = []) {
  const rank = (n) => {
    if (isNotifActiveHold(n)) return 0;
    const kind = String(n?.meta?.kind || '');
    if (!n?.isRead && ACTIONABLE_NOTIF_KINDS.has(kind)) return 1;
    if (!n?.isRead) return 2;
    return 3;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

export const SCOPE_LABEL = {
  all: 'Tất cả',
  customer: 'Cá nhân',
  owner: 'Chủ sân',
  admin: 'Quản trị',
};

const DEFAULT_PREFS = {
  browserPush: true,
  sound: true,
  booking: true,
  payment: true,
  reminder: true,
  review: true,
  promo: true,
};

export const ntStore = {
  items: [],
  unreadCount: 0,
  scopeCounts: { all: 0, customer: 0, owner: 0, admin: 0 },
  prefs: { ...DEFAULT_PREFS },
  loaded: false,
  loading: false,
  error: '',
  seenIds: new Set(),
};

/** Nạp ngay danh sách thông báo đã nhúng sẵn từ SSR (window.APP.initialNotifications) để mở chuông tức thì 0ms. */
export function hydrateInitialNotifications() {
  if (ntStore.loaded || !APP.user) return ntStore.loaded;
  const init = APP.initialNotifications;
  if (!init || !Array.isArray(init.items)) return false;
  ntStore.items = init.items;
  ntStore.unreadCount = Number(init.unreadCount ?? init.items.filter((n) => !n.isRead).length);
  ntStore.scopeCounts = init.scopeCounts || { ...ntStore.scopeCounts, all: ntStore.unreadCount };
  ntStore.prefs = { ...DEFAULT_PREFS, ...(init.prefs || {}) };
  init.items.forEach((it) => {
    if (it && it.id) ntStore.seenIds.add(it.id);
  });
  ntStore.loaded = true;
  ntStore.error = '';
  return true;
}

hydrateInitialNotifications();

let pollTimer = 0;
let pollScope = 'all';
let fetchInFlight = null;
let queuedRefetch = false;
let wsNotifSub = null;
let visibilityBound = false;
let lastToneAt = 0;

const FLYOUT_STORAGE_KEY = 'bmt24h_flyout_ids';
const activeBellCtx = {
  getAnchor: null,
  isOpen: () => false,
  onItemClick: null,
};

function getShownFlyouts() {
  try {
    const raw = sessionStorage.getItem(FLYOUT_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function wasFlyoutShown(key) {
  return key ? getShownFlyouts().has(key) : false;
}

export function markFlyoutShown(key) {
  if (!key) return;
  try {
    const arr = Array.from(getShownFlyouts());
    if (!arr.includes(key)) arr.push(key);
    sessionStorage.setItem(FLYOUT_STORAGE_KEY, JSON.stringify(arr.slice(-80)));
  } catch { }
}

function flyoutDedupKeys(item) {
  if (!item) return [];
  const base = APP.user?.id ? `u${APP.user.id}` : 'guest';
  const prefix = APP.user?.staff?.id ? `${base}:s${APP.user.staff.id}:` : `${base}:`;
  const keys = [];
  if (item.id) keys.push(`${prefix}${item.id}`);
  else if (item.dedupFlyoutKey) keys.push(`${prefix}${item.dedupFlyoutKey}`);
  let kind = item.meta?.kind || '';
  if (!kind && item.dedupFlyoutKey) {
    if (item.dedupFlyoutKey.startsWith('ow:new:')) kind = 'new_booking';
    else if (item.dedupFlyoutKey.startsWith('ow:cancel:')) kind = 'booking_cancelled';
    else if (item.dedupFlyoutKey.startsWith('ow:claim:')) kind = 'deposit_claimed';
    else if (item.dedupFlyoutKey.startsWith('ow:paid:')) kind = 'deposit_paid';
  }
  if (item.meta?.bookingCode && kind) keys.push(`${prefix}code:${item.meta.bookingCode}:${kind}`);
  return keys;
}

function findDefaultBellAnchor() {
  const candidates = [
    document.getElementById('owner-bell-btn'),
    document.getElementById('admin-bell-btn'),
    ...$$('[data-notif-toggle]'),
  ].filter(Boolean);
  return candidates.find((el) => el.offsetParent !== null) || candidates[0] || null;
}

let flyoutTimer = 0;
let flyoutRemoveTimer = 0;

/**
 * Hiển thị thẻ thông báo đẩy nhỏ ngay bên dưới biểu tượng chuông thông báo.
 */
export function showBellFlyoutPush(item, { anchorEl = null, onClick = null, durationMs = 6500 } = {}) {
  if (!item) return;
  const keys = flyoutDedupKeys(item);
  if (keys.some((k) => wasFlyoutShown(k))) return;
  keys.forEach((k) => markFlyoutShown(k));

  const anchor = anchorEl || activeBellCtx.getAnchor?.() || findDefaultBellAnchor();
  if (!anchor) return;

  const iconEl = anchor.querySelector('i') || anchor;
  iconEl.classList.remove('notif-bell-shake');
  void iconEl.offsetWidth;
  iconEl.classList.add('notif-bell-shake');
  setTimeout(() => iconEl.classList.remove('notif-bell-shake'), 750);

  if (activeBellCtx.isOpen?.()) return;

  const prev = document.getElementById('bmt-notif-flyout');
  if (prev) prev.remove();
  clearTimeout(flyoutTimer);
  clearTimeout(flyoutRemoveTimer);

  const rect = anchor.getBoundingClientRect();
  if (!rect.width && !rect.height) return;

  const meta = NOTIF_TYPE_META[item.type] || NOTIF_TYPE_META.system;
  const bellCenterX = rect.left + rect.width / 2;
  const narrow = window.innerWidth < 420;
  const rightPx = narrow ? 12 : Math.max(12, Math.round(window.innerWidth - rect.right - 8));
  const topPx = Math.round(rect.bottom + 10);
  const caretRight = Math.max(14, Math.min(280, Math.round((window.innerWidth - rightPx) - bellCenterX - 6)));

  const box = document.createElement('div');
  box.id = 'bmt-notif-flyout';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  box.style.cssText = `position:fixed;top:${topPx}px;${narrow ? 'left:12px;' : 'width:328px;'}right:${rightPx}px;z-index:140;opacity:0;transform:translateY(-8px) scale(0.97);transition:opacity 180ms ease,transform 180ms ease;`;
  box.innerHTML = `
    <div style="right:${caretRight}px" class="pointer-events-none absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-red-300 bg-background-50"></div>
    <div class="relative overflow-hidden rounded-xl border border-red-300 bg-background-50 text-foreground-900 shadow-2xl">
      <button type="button" data-flyout-click class="flex w-full cursor-pointer items-start gap-2.5 p-3 pr-8 text-left transition-colors hover:bg-background-100/70">
        <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.badgeCls}">
          <i class="${meta.icon} text-base" aria-hidden="true"></i>
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="h-2 w-2 shrink-0 rounded-full bg-red-500 animate-pulse"></span>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-red-600">Thông báo mới</span>
          </div>
          <p class="mt-0.5 text-xs font-bold text-foreground-950 leading-snug">${esc(item.title || '')}</p>
          ${item.body ? `<p class="mt-0.5 text-[11px] leading-snug text-foreground-600">${esc(item.body)}</p>` : ''}
        </div>
      </button>
      <button type="button" data-flyout-close aria-label="Đóng thông báo" class="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-foreground-400 transition-colors hover:bg-background-200 hover:text-foreground-800">
        <i class="ri-close-line text-sm" aria-hidden="true"></i>
      </button>
      <div class="h-[3px] w-full bg-background-200/70">
        <div class="notif-flyout-bar h-full bg-red-500" style="animation-duration:${durationMs}ms"></div>
      </div>
    </div>`;

  document.body.appendChild(box);
  requestAnimationFrame(() => {
    box.style.opacity = '1';
    box.style.transform = 'translateY(0) scale(1)';
  });

  const dismiss = () => {
    clearTimeout(flyoutTimer);
    box.style.opacity = '0';
    box.style.transform = 'translateY(-6px) scale(0.97)';
    flyoutRemoveTimer = setTimeout(() => box.remove(), 220);
  };

  flyoutTimer = setTimeout(dismiss, durationMs);

  box.addEventListener('mouseenter', () => {
    clearTimeout(flyoutTimer);
    box.classList.add('notif-flyout-paused');
  });
  box.addEventListener('mouseleave', () => {
    box.classList.remove('notif-flyout-paused');
    flyoutTimer = setTimeout(dismiss, 2200);
  });
  box.querySelector('[data-flyout-close]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });
  box.querySelector('[data-flyout-click]')?.addEventListener('click', async () => {
    dismiss();
    if (item.id) await markNotificationRead(item.id, pollScope);
    const clickFn = onClick || activeBellCtx.onItemClick;
    if (typeof clickFn === 'function') {
      const handled = clickFn(item);
      if (handled) return;
    }
    if (item.link) window.location.href = url(item.link);
  });
}

let notifChannel = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    notifChannel = new BroadcastChannel('bmt24h_notif_bus');
    notifChannel.onmessage = () => {
      if (APP.user) fetchNotifications({ scope: pollScope, limit: 35, force: true, quiet: false });
    };
  }
} catch { }

window.addEventListener('storage', (e) => {
  if (e.key === 'bmt24h_notif_ping' && APP.user) {
    fetchNotifications({ scope: pollScope, limit: 35, force: true, quiet: false });
  }
});

/** Phát tín hiệu đồng bộ ngay lập tức cho tab hiện tại & các tab khác trong trình duyệt. */
export function broadcastNotificationPulse(reason = 'update') {
  try {
    notifChannel?.postMessage({ reason, at: Date.now() });
  } catch { }
  try {
    localStorage.setItem('bmt24h_notif_ping', `${reason}:${Date.now()}`);
  } catch { }
  if (APP.user) {
    setTimeout(() => {
      fetchNotifications({ scope: pollScope, limit: 35, force: true, quiet: false });
    }, 60);
  }
}

export function formatRelativeTime(isoStr) {
  if (!isoStr) return '';
  const ts = new Date(isoStr).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Vừa xong';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function playNotifTone(pitch = 587.33, ignorePref = false) {
  if (!ignorePref && ntStore.prefs && ntStore.prefs.sound === false) return;
  const now = Date.now();
  if (!ignorePref && now - lastToneAt < 1200) return;
  lastToneAt = now;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch { /* trình duyệt chưa mở khóa AudioContext */ }
}

export function triggerBrowserPush(title, body, onClick, tag) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  if (ntStore.prefs && ntStore.prefs.browserPush === false) return;
  try {
    const n = new Notification(title, { body: body || '', tag: tag || undefined });
    n.onclick = () => {
      try { window.focus(); } catch { }
      if (typeof onClick === 'function') onClick();
      n.close();
    };
  } catch { }
}

export function updatePushBtnElement(btn) {
  if (!btn) return;
  if (typeof Notification === 'undefined') {
    btn.classList.add('hidden');
    return;
  }
  const perm = Notification.permission;
  if (perm === 'granted') {
    btn.innerHTML = '<i class="ri-checkbox-circle-line" aria-hidden="true"></i><span>Đã bật đẩy</span>';
    btn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700';
  } else if (perm === 'denied') {
    btn.innerHTML = '<i class="ri-notification-off-line" aria-hidden="true"></i><span>Đang bị chặn</span>';
    btn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-background-300 bg-background-50 px-2 py-1 text-[11px] font-medium text-foreground-500';
  } else {
    btn.innerHTML = '<i class="ri-notification-badge-line" aria-hidden="true"></i><span>Bật đẩy</span>';
    btn.className = 'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-accent-300 bg-accent-50 px-2 py-1 text-[11px] font-semibold text-accent-800 hover:bg-accent-100';
  }
}

export async function handlePushPermissionClick(btn) {
  if (typeof Notification === 'undefined') return toast('Trình duyệt không hỗ trợ thông báo đẩy.', 'error');
  if (Notification.permission === 'denied') {
    return toast('Thông báo đẩy đang bị chặn trong cài đặt trình duyệt. Hãy bật lại quyền Thông báo cho trang này.', 'error');
  }
  const res = await Notification.requestPermission();
  updatePushBtnElement(btn);
  if (res === 'granted') {
    saveNotifyPrefs({ browserPush: true }).catch(() => { });
    toast('Đã bật thông báo đẩy trên trình duyệt thành công!');
    try {
      new Notification('Đã bật thông báo Đặt Sân BMT 24H', { body: 'Bạn sẽ nhận thông báo kịp thời khi có biến động đơn sân, giữ chỗ 15p và nhắc lịch.' });
    } catch { }
  } else {
    toast('Bạn chưa cấp quyền thông báo đẩy.', 'info');
  }
}

function ensureNotifBadgeStyles() {
  if (document.getElementById('bmt-notif-badge-styles')) return;
  const st = document.createElement('style');
  st.id = 'bmt-notif-badge-styles';
  st.textContent = `
    .notif-badge-yellow {
      background-color: #f59e0b !important;
      color: #1c1917 !important;
      box-shadow: 0 2px 6px rgba(245, 158, 11, 0.45);
    }
    .notif-chip-yellow {
      background-color: rgba(245, 158, 11, 0.16);
      color: #fbbf24;
      border: 1px solid rgba(251, 191, 36, 0.45);
    }
    .notif-chip-yellow:hover {
      background-color: rgba(245, 158, 11, 0.26);
    }
    .notif-chip-yellow-active {
      background-color: #f59e0b;
      color: #1c1917;
      border: 1px solid #f59e0b;
    }

    /* Panel thông báo nổi bật, tách nền rõ ở cả Dark & Light mode */
    .nt-panel-shell {
      background-color: #0b1f19 !important;
      border: 1px solid rgba(52, 211, 153, 0.30) !important;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.05) !important;
      width: min(410px, calc(100vw - 24px)) !important;
    }
    .nt-panel-shell .nt-panel-header {
      background: linear-gradient(180deg, rgba(16, 185, 129, 0.10) 0%, rgba(11, 31, 25, 0) 100%);
      border-bottom: 1px solid rgba(148, 163, 184, 0.16) !important;
    }
    .nt-panel-shell .nt-panel-tabs {
      background-color: rgba(4, 19, 16, 0.65) !important;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16) !important;
    }
    .nt-panel-shell .nt-panel-footer {
      background-color: rgba(4, 19, 16, 0.78) !important;
      border-top: 1px solid rgba(148, 163, 184, 0.18) !important;
    }

    /* Thanh cuộn mảnh, gọn gàng */
    .nt-scroll-list {
      max-height: min(440px, 68vh) !important;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.35) transparent;
    }
    .nt-scroll-list::-webkit-scrollbar {
      width: 6px;
    }
    .nt-scroll-list::-webkit-scrollbar-track {
      background: transparent;
    }
    .nt-scroll-list::-webkit-scrollbar-thumb {
      background-color: rgba(148, 163, 184, 0.32);
      border-radius: 9999px;
    }
    .nt-scroll-list::-webkit-scrollbar-thumb:hover {
      background-color: rgba(148, 163, 184, 0.55);
    }

    /* Nhãn phân nhóm Cần xử lý / Thông báo gần đây */
    .nt-section-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 14px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      background-color: rgba(255, 255, 255, 0.03);
      color: #94a3b8;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }
    .nt-section-hdr-urgent {
      background-color: rgba(245, 158, 11, 0.11);
      color: #fbbf24;
      border-bottom: 1px solid rgba(251, 191, 36, 0.22);
    }

    /* Dòng việc cần xử lý ưu tiên */
    .nt-action-row {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 11px;
      padding: 12px 14px;
      background-color: rgba(245, 158, 11, 0.075);
      border-left: 3px solid #f59e0b;
      transition: background-color 140ms ease;
    }
    .nt-action-row:hover {
      background-color: rgba(245, 158, 11, 0.15);
    }
    .nt-action-row-primary {
      background-color: rgba(16, 185, 129, 0.09);
      border-left-color: #10b981;
    }
    .nt-action-row-primary:hover {
      background-color: rgba(16, 185, 129, 0.17);
    }
    .nt-action-title {
      color: #f8fafc;
      font-size: 13px;
      font-weight: 700;
      line-height: 1.35;
    }
    .nt-action-desc {
      color: #cbd5e1;
      font-size: 12px;
      line-height: 1.45;
      margin-top: 2px;
    }
    .nt-action-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border-radius: 9999px;
      padding: 1px 7px;
      font-size: 10px;
      font-weight: 700;
      background-color: rgba(245, 158, 11, 0.20);
      color: #fcd34d;
      border: 1px solid rgba(251, 191, 36, 0.35);
    }

    /* Dòng thông báo thường: phân biệt rõ Chưa đọc vs Đã đọc */
    .nt-item {
      border-left: 3px solid transparent;
      transition: background-color 140ms ease;
    }
    .nt-item-unread {
      background-color: rgba(16, 185, 129, 0.11);
      border-left-color: #10b981;
    }
    .nt-item-unread:hover {
      background-color: rgba(16, 185, 129, 0.18);
    }
    .nt-item-read {
      background-color: transparent;
    }
    .nt-item-read:hover {
      background-color: rgba(255, 255, 255, 0.045);
    }
    .nt-item-title {
      color: #f8fafc;
    }
    .nt-item-read .nt-item-title {
      color: #e2e8f0;
      font-weight: 600;
    }
    .nt-item-body {
      color: #cbd5e1;
    }
    .nt-item-read .nt-item-body {
      color: #94a3b8;
    }
    .nt-item-time {
      color: #94a3b8;
    }

    /* Bảng màu badge & icon rõ nét theo từng loại thông báo (Dark mode) */
    .nt-badge-booking { background-color: rgba(16, 185, 129, 0.18); color: #34d399; border-color: rgba(52, 211, 153, 0.38); }
    .nt-badge-payment { background-color: rgba(255, 122, 65, 0.18); color: #fb923c; border-color: rgba(251, 146, 60, 0.40); }
    .nt-badge-reminder { background-color: rgba(245, 158, 11, 0.18); color: #fbbf24; border-color: rgba(251, 191, 36, 0.40); }
    .nt-badge-review { background-color: rgba(250, 204, 21, 0.16); color: #fde047; border-color: rgba(250, 204, 21, 0.38); }
    .nt-badge-promo { background-color: rgba(244, 63, 94, 0.18); color: #fda4af; border-color: rgba(251, 113, 133, 0.38); }
    .nt-badge-system { background-color: rgba(56, 189, 248, 0.16); color: #7dd3fc; border-color: rgba(56, 189, 248, 0.36); }

    /* Chế độ sáng (Light mode) */
    html.light .notif-chip-yellow {
      background-color: #fffbeb;
      color: #b45309;
      border-color: #fcd34d;
    }
    html.light .nt-panel-shell {
      background-color: #ffffff !important;
      border: 1px solid #cbd5e1 !important;
      box-shadow: 0 20px 44px rgba(15, 23, 42, 0.16) !important;
    }
    html.light .nt-panel-shell .nt-panel-header {
      background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%);
      border-bottom: 1px solid #e2e8f0 !important;
    }
    html.light .nt-panel-shell .nt-panel-tabs {
      background-color: #f8fafc !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }
    html.light .nt-panel-shell .nt-panel-footer {
      background-color: #f8fafc !important;
      border-top: 1px solid #e2e8f0 !important;
    }
    html.light .nt-section-hdr {
      background-color: #f8fafc;
      color: #475569;
      border-bottom-color: #e2e8f0;
    }
    html.light .nt-section-hdr-urgent {
      background-color: #fffbeb;
      color: #b45309;
      border-bottom-color: #fde68a;
    }
    html.light .nt-action-row {
      background-color: #fffbeb;
      border-left-color: #f59e0b;
    }
    html.light .nt-action-row:hover {
      background-color: #fef3c7;
    }
    html.light .nt-action-row-primary {
      background-color: #ecfdf5;
      border-left-color: #059669;
    }
    html.light .nt-action-row-primary:hover {
      background-color: #d1fae5;
    }
    html.light .nt-action-title { color: #0f172a; }
    html.light .nt-action-desc { color: #475569; }
    html.light .nt-action-pill {
      background-color: #fef3c7;
      color: #92400e;
      border-color: #fcd34d;
    }
    html.light .nt-item-unread {
      background-color: #ecfdf5;
      border-left-color: #059669;
    }
    html.light .nt-item-unread:hover { background-color: #d1fae5; }
    html.light .nt-item-read:hover { background-color: #f8fafc; }
    html.light .nt-item-title { color: #0f172a; }
    html.light .nt-item-read .nt-item-title { color: #334155; }
    html.light .nt-item-body { color: #475569; }
    html.light .nt-item-read .nt-item-body { color: #64748b; }
    html.light .nt-item-time { color: #64748b; }
    html.light .nt-badge-booking { background-color: #ecfdf5; color: #047857; border-color: #a7f3d0; }
    html.light .nt-badge-payment { background-color: #fff7ed; color: #c2410c; border-color: #fed7aa; }
    html.light .nt-badge-reminder { background-color: #fffbeb; color: #b45309; border-color: #fde68a; }
    html.light .nt-badge-review { background-color: #fefce8; color: #a16207; border-color: #fde047; }
    html.light .nt-badge-promo { background-color: #fff1f2; color: #be123c; border-color: #fecdd3; }
    html.light .nt-badge-system { background-color: #f0f9ff; color: #0369a1; border-color: #bae6fd; }
  `;
  document.head.appendChild(st);
}

export function syncHeaderBadges() {
  ensureNotifBadgeStyles();
  const counts = ntStore.scopeCounts || { all: ntStore.unreadCount || 0 };
  const activeHoldCount = (ntStore.items || []).filter(
    (n) => n.meta?.kind === 'hold_5m' && n.meta?.holdActive !== false && n.meta?.holdExpiresAt && remainingHoldSeconds(n.meta.holdExpiresAt) > 0
  ).length;

  $$('[data-notif-count]').forEach((badge) => {
    const scope = badge.dataset.notifScope || 'all';
    const unread = Number(counts[scope] ?? ntStore.unreadCount ?? 0);
    const pendingOnly = unread <= 0 && (scope === 'all' || scope === 'customer') && activeHoldCount > 0;
    const count = unread > 0 ? unread : (pendingOnly ? activeHoldCount : 0);
    badge.textContent = count > 9 ? '9+' : `${count}`;
    const isMenuInline = badge.closest('[role="menuitem"]');
    badge.classList.toggle('hidden', count <= 0);
    badge.classList.toggle(isMenuInline ? 'inline-flex' : 'flex', count > 0);
    badge.classList.toggle('notif-badge-yellow', pendingOnly);
    badge.classList.toggle('notif-badge-red', !pendingOnly);
    badge.classList.toggle('bg-red-500', !pendingOnly);
    badge.classList.toggle('text-white', !pendingOnly);
    badge.title = pendingOnly ? `Đã đọc hết thông báo · Còn ${activeHoldCount} việc chưa xử lý` : '';
  });
}

function emitUpdate() {
  syncHeaderBadges();
  window.dispatchEvent(new CustomEvent('bmt24h-notifications', { detail: ntStore }));
}

async function fetchNotifApi(action, body, timeoutMs = 12000) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(url(`/api/account.php?action=${encodeURIComponent(action)}`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body || {}),
      signal: controller ? controller.signal : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!json || json.ok === false) {
      throw new Error((json && json.error) || 'Không thể tải thông báo.');
    }
    return json.data;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Máy chủ phản hồi chậm. Nhấn Tải lại để thử lại.');
    }
    throw err;
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

export async function fetchNotifications({ scope = 'all', limit = 40, force = false, quiet = true } = {}) {
  if (!APP.user) return ntStore;
  if (fetchInFlight) {
    if (force && !quiet) queuedRefetch = true;
    return fetchInFlight;
  }

  ntStore.loading = true;
  fetchInFlight = (async () => {
    try {
      const action = force ? 'notifications' : 'notifications_poll';
      const data = await fetchNotifApi(action, { scope, limit }, 12000);
      const items = Array.isArray(data) ? data : (data?.items || []);
      const hadLoaded = ntStore.loaded;
      const nowMs = Date.now();
      const newlyArrived = [];
      const freshOnFirstLoad = [];

      items.forEach((it) => {
        if (!ntStore.seenIds.has(it.id)) {
          ntStore.seenIds.add(it.id);
          if (!it.isRead) {
            if (hadLoaded) {
              newlyArrived.push(it);
            } else if (it.createdAt) {
              const ageMs = nowMs - new Date(it.createdAt).getTime();
              if (ageMs >= -5000 && ageMs <= 180000 && !flyoutDedupKeys(it).some((k) => wasFlyoutShown(k))) {
                freshOnFirstLoad.push(it);
              }
            }
          }
        }
      });

      ntStore.items = items;
      ntStore.unreadCount = Number(data?.unreadCount ?? items.filter((n) => !n.isRead).length);
      ntStore.scopeCounts = data?.scopeCounts || { ...ntStore.scopeCounts, all: ntStore.unreadCount };
      ntStore.prefs = { ...DEFAULT_PREFS, ...(data?.prefs || {}) };
      ntStore.loaded = true;
      ntStore.error = '';

      const alertList = !quiet && newlyArrived.length ? newlyArrived : freshOnFirstLoad;
      if (alertList.length > 0) {
        const top = alertList[0];
        showBellFlyoutPush(top, { durationMs: 6500 });
        playNotifTone(top.meta?.kind === 'hold_5m' ? 659.25 : 587.33);
        triggerBrowserPush(top.title, top.body, () => {
          if (top.link) window.location.href = url(top.link);
        }, `nt-${top.id}`);
      }

      ntStore.loading = false;
      emitUpdate();
      return ntStore;
    } catch (err) {
      ntStore.loading = false;
      ntStore.error = err?.message || 'Không thể tải thông báo.';
      window.dispatchEvent(new CustomEvent('bmt24h-notifications', { detail: ntStore }));
      return ntStore;
    } finally {
      ntStore.loading = false;
      fetchInFlight = null;
      if (queuedRefetch) {
        queuedRefetch = false;
        setTimeout(() => {
          fetchNotifications({ scope: pollScope || scope, limit: 35, force: true, quiet: false });
        }, 20);
      }
    }
  })();
  return fetchInFlight;
}

export async function markNotificationRead(id, scope = 'all') {
  if (!APP.user || !id) return;
  if (id === 'all') {
    ntStore.items = ntStore.items.map((n) => {
      if (scope === 'all' || n.roleScope === scope) return { ...n, isRead: true };
      return n;
    });
  } else {
    ntStore.items = ntStore.items.map((n) => (n.id === id ? { ...n, isRead: true } : n));
  }
  try {
    const res = await api('account', 'notification_read', { id, scope });
    if (res && typeof res.unreadCount === 'number') {
      ntStore.unreadCount = res.unreadCount;
      ntStore.scopeCounts = res.scopeCounts || ntStore.scopeCounts;
    } else {
      ntStore.unreadCount = ntStore.items.filter((n) => !n.isRead).length;
    }
  } catch { }
  emitUpdate();
}

export async function clearReadNotifications(scope = 'all') {
  if (!APP.user) return;
  try {
    const res = await api('account', 'notification_clear_read', { scope });
    ntStore.items = res?.items || ntStore.items.filter((n) => !n.isRead);
    ntStore.unreadCount = Number(res?.unreadCount ?? ntStore.items.filter((n) => !n.isRead).length);
    ntStore.scopeCounts = res?.scopeCounts || ntStore.scopeCounts;
    emitUpdate();
  } catch (err) {
    toast(err.message || 'Không thể xóa thông báo đã đọc.', 'error');
  }
}

export async function saveNotifyPrefs(patch) {
  if (!APP.user) return ntStore.prefs;
  ntStore.prefs = { ...ntStore.prefs, ...patch };
  try {
    const saved = await api('account', 'notification_prefs_save', ntStore.prefs);
    ntStore.prefs = { ...DEFAULT_PREFS, ...(saved || ntStore.prefs) };
    emitUpdate();
  } catch (err) {
    toast(err.message || 'Không lưu được tùy chọn thông báo.', 'error');
  }
  return ntStore.prefs;
}

export function startNotificationPolling(scope = 'all', intervalMs = 60000) {
  pollScope = scope;
  if (pollTimer) clearInterval(pollTimer);
  if (!APP.user) {
    if (wsNotifSub) {
      wsNotifSub.unsubscribe();
      wsNotifSub = null;
    }
    return;
  }

  const userId = String(APP.user.id || '');
  if (!wsNotifSub) {
    wsNotifSub = subscribeSlots({
      channel: 'notifications',
      userId,
      onNotifUpdate: () => {
        fetchNotifications({ scope: pollScope, limit: 35, force: true, quiet: false });
      },
    });
  } else {
    wsNotifSub.setUserId(userId);
  }

  if (!visibilityBound) {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && APP.user) {
        fetchNotifications({ scope: pollScope, limit: 35, force: true, quiet: false });
      }
    });
  }

  pollTimer = setInterval(() => {
    if (document.hidden) return;
    fetchNotifications({ scope: pollScope, limit: 30, force: false, quiet: false });
  }, intervalMs);
}

/** Tạo phần tử hiển thị từng dòng thông báo dùng chung giữa Popover & các Dashboard. */
export function renderNotifItemHtml(n, { showScopeTag = false, compact = true } = {}) {
  ensureNotifBadgeStyles();
  const meta = NOTIF_TYPE_META[n.type] || NOTIF_TYPE_META.system;
  const holdExp = n.meta?.kind === 'hold_5m' && n.meta?.holdActive !== false ? n.meta?.holdExpiresAt : null;
  const holdLeft = holdExp ? remainingHoldSeconds(holdExp) : 0;
  const activeHold = Boolean(holdExp && holdLeft > 0);
  const actionLabel = activeHold
    ? `Chuyển cọc ngay (<span data-notif-countdown="${esc(holdExp)}">${formatCountdown(holdLeft)}</span>)`
    : n.meta?.kind === 'review_invite'
      ? 'Đánh giá sao'
      : n.meta?.kind === 'reminder'
        ? 'Mở vé QR'
        : '';

  return `<div class="nt-item ${n.isRead ? 'nt-item-read' : 'nt-item-unread'} group flex items-start gap-3 ${compact ? 'px-3.5 py-3' : 'p-4'}">
    <span class="mt-0.5 flex ${compact ? 'h-9 w-9' : 'h-10 w-10'} shrink-0 items-center justify-center rounded-lg border ${meta.badgeCls}">
      <i class="${meta.icon} ${compact ? 'text-base' : 'text-lg'}" aria-hidden="true"></i>
    </span>
    <button type="button" data-nt-open="${esc(n.id)}" class="min-w-0 flex-1 cursor-pointer text-left">
      <div class="flex items-start justify-between gap-2">
        <p class="nt-item-title ${compact ? 'text-[13px]' : 'text-sm'} font-bold ${n.isRead ? '' : 'pr-1'} leading-snug">${esc(n.title)}</p>
        ${!n.isRead ? `<span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${activeHold ? 'bg-amber-400 animate-pulse' : meta.dotCls}" title="Chưa đọc"></span>` : ''}
      </div>
      ${n.body ? `<p class="nt-item-body mt-1 ${compact ? 'line-clamp-2 text-xs' : 'text-xs'} leading-relaxed">${esc(n.body)}</p>` : ''}
      <div class="nt-item-time mt-2 flex flex-wrap items-center gap-2 text-[11px]">
        <span class="inline-flex items-center gap-1"><i class="ri-time-line text-xs opacity-75" aria-hidden="true"></i>${formatRelativeTime(n.createdAt)}</span>
        <span class="rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeCls}">${meta.label}</span>
        ${showScopeTag && n.roleScope ? `<span class="rounded-full bg-background-200/80 px-2 py-0.5 text-[10px] font-semibold text-foreground-700">${SCOPE_LABEL[n.roleScope] || n.roleScope}</span>` : ''}
        ${actionLabel ? `<span class="ml-auto inline-flex items-center gap-1 rounded-md ${activeHold ? 'bg-amber-400 text-[#1c1917] font-bold animate-pulse' : 'bg-primary-500 text-white font-semibold'} px-2 py-0.5 text-[10px]">${actionLabel}</span>` : ''}
      </div>
    </button>
  </div>`;
}

function tickHoldCountdowns(rootEl) {
  if (!rootEl) return;
  $$('[data-notif-countdown]', rootEl).forEach((el) => {
    const left = remainingHoldSeconds(el.dataset.notifCountdown);
    el.textContent = left > 0 ? formatCountdown(left) : '00:00';
  });
}

// =====================================================================
// 1. HEADER CHUNG (TRANG CÔNG KHAI + TÀI KHOẢN)
// =====================================================================
export function mountSiteNotificationBell() {
  if (!APP.user) return;
  // Các trang Dashboard có chuông chuyên biệt riêng
  if (document.getElementById('owner-notif-wrap') || document.getElementById('admin-notif-wrap')) return;

  const panel = document.getElementById('site-notif-panel');
  const toggles = $$('[data-notif-toggle]');
  if (!panel || !toggles.length) return;

  const role = APP.user.role || 'customer';
  const ui = {
    open: false,
    pinned: false,
    hoverTimer: 0,
    scope: 'all',
    filter: 'all', // all | unread | booking | payment | reminder | review | promo
    showPrefs: false,
    countdownTimer: 0,
  };

  function positionPanel(anchorEl) {
    if (window.innerWidth < 640) {
      panel.style.left = '12px';
      panel.style.right = '12px';
      panel.style.top = '72px';
      return;
    }
    const visibleAnchor = anchorEl && anchorEl.offsetParent !== null
      ? anchorEl
      : toggles.find((b) => b.offsetParent !== null) || toggles[0];
    const rect = visibleAnchor ? visibleAnchor.getBoundingClientRect() : null;
    if (rect) {
      const rightOffset = Math.max(12, window.innerWidth - rect.right);
      panel.style.left = 'auto';
      panel.style.right = `${rightOffset}px`;
      panel.style.top = `${Math.round(rect.bottom + 8)}px`;
    }
  }

  function isActiveHold(n) {
    return Boolean(n?.meta?.kind === 'hold_5m' && n?.meta?.holdActive !== false && n?.meta?.holdExpiresAt && remainingHoldSeconds(n.meta.holdExpiresAt) > 0);
  }

  function renderPanel() {
    const itemsAll = ntStore.items || [];
    const byScope = itemsAll.filter((n) => ui.scope === 'all' || n.roleScope === ui.scope);
    const unreadInScope = byScope.filter((n) => !n.isRead).length;
    const activeHolds = byScope.filter(isActiveHold);
    const activeHoldCount = activeHolds.length;
    if (ui.filter === 'pending' && activeHoldCount === 0) {
      ui.filter = 'all';
    }
    const filtered = byScope.filter((n) => {
      if (ui.filter === 'unread') return !n.isRead;
      if (ui.filter === 'pending') return isActiveHold(n);
      if (ui.filter !== 'all') return n.type === ui.filter;
      return true;
    });
    // Ưu tiên đưa các thông báo cần xử lý (chờ đặt cọc, đơn chờ duyệt, chưa đọc...) lên đầu
    const sortedFiltered = sortActionableNotifications(filtered);

    const roleTabs = [];
    if (role === 'owner' || role === 'admin') {
      roleTabs.push(['all', `Tất cả (${ntStore.scopeCounts.all || 0})`]);
      roleTabs.push(['customer', `Cá nhân (${ntStore.scopeCounts.customer || 0})`]);
      if (role === 'owner') roleTabs.push(['owner', `Chủ sân (${ntStore.scopeCounts.owner || 0})`]);
      if (role === 'admin') roleTabs.push(['admin', `Quản trị (${ntStore.scopeCounts.admin || 0})`]);
    }

    const filterChips = [
      ['all', 'Tất cả'],
      ...(activeHoldCount ? [['pending', `Cần xử lý (${activeHoldCount})`, 'yellow']] : []),
      ['unread', `Chưa đọc${unreadInScope ? ` (${unreadInScope})` : ''}`],
      ['payment', `Đặt cọc${activeHoldCount ? ` (${activeHoldCount})` : ''}`, activeHoldCount ? 'yellow' : ''],
      ['reminder', 'Nhắc lịch'],
      ['review', 'Đánh giá'],
      ['promo', 'Ưu đãi'],
    ];

    const prefsHtml = ui.showPrefs ? `
      <div class="border-b border-background-200 bg-background-100/90 px-3.5 py-2.5 text-xs">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-bold text-foreground-900">Tùy chọn thông báo</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          ${[
        ['sound', 'Âm thanh nhắc'],
        ['reminder', 'Nhắc lịch 2h/30p'],
        ['review', 'Mời đánh giá sân'],
        ['promo', 'Ưu đãi & voucher'],
      ].map(([k, lbl]) => `
            <label class="flex cursor-pointer items-center gap-1.5 rounded border border-background-200 bg-background-50 px-2 py-1 text-[11px] font-medium text-foreground-800">
              <input type="checkbox" data-nt-pref="${k}" ${ntStore.prefs?.[k] !== false ? 'checked' : ''} class="accent-primary-500">
              <span>${lbl}</span>
            </label>`).join('')}
        </div>
      </div>` : '';

    ensureNotifBadgeStyles();
    panel.classList.add('nt-panel-shell');
    panel.innerHTML = `
      <div class="nt-panel-header flex items-center justify-between gap-2 px-4 py-3">
        <div class="min-w-0">
          <p class="font-heading text-sm font-extrabold text-foreground-950">Thông báo</p>
          <p class="text-xs ${!unreadInScope && activeHoldCount ? 'font-semibold text-amber-400' : 'text-foreground-600'}">${ntStore.loading && !ntStore.loaded ? 'Đang tải thông báo...' : (unreadInScope ? `${unreadInScope} thông báo chưa đọc` : (activeHoldCount ? `Còn ${activeHoldCount} đơn chờ đặt cọc` : 'Bạn đã xem hết thông báo mới'))}</p>
        </div>
        <div class="flex items-center gap-1.5">
          ${unreadInScope ? `<button type="button" data-nt-read-all class="cursor-pointer rounded-md border border-background-300 bg-background-50 px-2.5 py-1 text-[11px] font-semibold text-foreground-800 hover:border-primary-400 hover:text-primary-600" title="Đánh dấu đã đọc tất cả"><i class="ri-check-double-line mr-0.5" aria-hidden="true"></i>Đọc hết</button>` : ''}
          <button type="button" data-nt-gear class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border ${ui.showPrefs ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-background-300 bg-background-50 text-foreground-700'} hover:border-primary-400" title="Cài đặt thông báo"><i class="ri-settings-3-line text-sm" aria-hidden="true"></i></button>
        </div>
      </div>
      ${prefsHtml}
      ${roleTabs.length ? `
        <div class="nt-panel-tabs flex gap-1 px-3 py-2">
          ${roleTabs.map(([k, l]) => `<button type="button" data-nt-scope="${k}" class="flex-1 cursor-pointer whitespace-nowrap rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${ui.scope === k ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-700 hover:bg-background-200/70'}">${l}</button>`).join('')}
        </div>` : ''}
      <div class="flex flex-wrap gap-1.5 border-b border-background-200 px-3.5 py-2">
        ${filterChips.map(([k, l, tone]) => {
      const active = ui.filter === k;
      const cls = tone === 'yellow'
        ? (active ? 'notif-chip-yellow-active' : 'notif-chip-yellow')
        : (active ? 'bg-primary-500 text-white font-bold' : 'bg-background-200/60 text-foreground-700 hover:bg-background-200');
      return `<button type="button" data-nt-filter="${k}" class="cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${cls}">${l}</button>`;
    }).join('')}
      </div>
      <div class="nt-scroll-list divide-y divide-background-200/70 overflow-y-auto">
        ${ntStore.loading && !ntStore.loaded
        ? '<p class="p-6 text-center text-xs text-foreground-500">Đang tải thông báo...</p>'
        : ntStore.error && !ntStore.loaded
          ? `<div class="p-6 text-center text-xs text-foreground-500 space-y-2"><p>Không thể tải danh sách thông báo.</p><button type="button" data-nt-retry class="cursor-pointer rounded-md bg-primary-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-600">Tải lại</button></div>`
          : sortedFiltered.length
            ? sortedFiltered.slice(0, 15).map((n) => renderNotifItemHtml(n, { showScopeTag: roleTabs.length > 0 && ui.scope === 'all', compact: true })).join('')
            : '<p class="p-6 text-center text-xs text-foreground-500">Không có thông báo nào trong mục này.</p>'}
      </div>
      <div class="nt-panel-footer flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
        <a href="${url('/tai-khoan?tab=notifications')}" class="font-bold text-primary-600 hover:underline">Xem tất cả thông báo &rarr;</a>
        ${role === 'admin'
        ? `<a href="${url('/quan-tri')}" class="font-bold text-accent-600 hover:underline">Trang quản trị</a>`
        : role === 'owner'
          ? `<a href="${url('/chu-san')}" class="font-bold text-primary-600 hover:underline">Kênh chủ sân</a>`
          : ''}
      </div>
    `;

    tickHoldCountdowns(panel);
  }

  function setOpen(nextOpen, anchorEl = null) {
    ui.open = nextOpen;
    if (nextOpen) {
      document.getElementById('bmt-notif-flyout')?.remove();
      window.dispatchEvent(new CustomEvent('bmt24h-close-header-popovers', { detail: { except: 'notif' } }));
    }
    panel.classList.toggle('hidden', !nextOpen);
    toggles.forEach((b) => b.setAttribute('aria-expanded', nextOpen ? 'true' : 'false'));
    if (nextOpen) {
      positionPanel(anchorEl);
      renderPanel();
      if (!ntStore.loaded && !ntStore.loading) fetchNotifications({ scope: 'all', limit: 40, force: false, quiet: true });
      if (!ui.countdownTimer) {
        ui.countdownTimer = setInterval(() => tickHoldCountdowns(panel), 1000);
      }
    } else if (ui.countdownTimer) {
      clearInterval(ui.countdownTimer);
      ui.countdownTimer = 0;
    }
  }

  activeBellCtx.getAnchor = () => toggles.find((b) => b.offsetParent !== null) || toggles[0] || null;
  activeBellCtx.isOpen = () => ui.open;
  activeBellCtx.onItemClick = null;

  toggles.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      if (window.innerWidth < 1024) return;
      clearTimeout(ui.hoverTimer);
      setOpen(true, btn);
    });
    btn.addEventListener('mouseleave', () => {
      if (window.innerWidth < 1024 || ui.pinned) return;
      ui.hoverTimer = setTimeout(() => setOpen(false), 200);
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !ui.open || !ui.pinned;
      ui.pinned = willOpen;
      setOpen(willOpen, btn);
    });
  });

  panel.addEventListener('mouseenter', () => clearTimeout(ui.hoverTimer));
  panel.addEventListener('mouseleave', () => {
    if (window.innerWidth < 1024 || ui.pinned) return;
    ui.hoverTimer = setTimeout(() => setOpen(false), 200);
  });

  panel.addEventListener('click', async (e) => {
    e.stopPropagation();
    const openBtn = e.target.closest('[data-nt-open]');
    if (openBtn) {
      const item = ntStore.items.find((x) => x.id === openBtn.dataset.ntOpen);
      if (item) {
        await markNotificationRead(item.id, ui.scope);
        ui.pinned = false;
        setOpen(false);
        if (item.link) window.location.href = url(item.link);
      }
      return;
    }
    if (e.target.closest('[data-nt-retry]')) {
      ntStore.error = '';
      renderPanel();
      fetchNotifications({ scope: 'all', limit: 40, force: true, quiet: true });
      return;
    }
    if (e.target.closest('[data-nt-read-all]')) {
      await markNotificationRead('all', ui.scope);
      renderPanel();
      return;
    }
    if (e.target.closest('[data-nt-gear]')) {
      ui.showPrefs = !ui.showPrefs;
      renderPanel();
      return;
    }
    const pushPermBtn = e.target.closest('[data-nt-push-perm]');
    if (pushPermBtn) {
      handlePushPermissionClick(pushPermBtn);
      return;
    }
    const scopeBtn = e.target.closest('[data-nt-scope]');
    if (scopeBtn) {
      ui.scope = scopeBtn.dataset.ntScope;
      renderPanel();
      return;
    }
    const fltBtn = e.target.closest('[data-nt-filter]');
    if (fltBtn) {
      ui.filter = fltBtn.dataset.ntFilter;
      renderPanel();
    }
  });

  panel.addEventListener('change', (e) => {
    const chk = e.target.closest('[data-nt-pref]');
    if (chk) saveNotifyPrefs({ [chk.dataset.ntPref]: chk.checked });
  });

  document.addEventListener('click', (e) => {
    if (!ui.open) return;
    if (panel.contains(e.target) || e.target.closest('[data-notif-toggle]')) return;
    ui.pinned = false;
    setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.open) {
      ui.pinned = false;
      setOpen(false);
    }
  });
  const dismissReviewKey = (code) => `bmt_rv_prompt_dismissed_${String(code || '').toUpperCase()}`;
  function syncFloatingReviewPrompt() {
    const existing = document.getElementById('bmt-review-prompt');
    if (window.location.pathname.includes('/don-dat-san/')) {
      existing?.remove();
      return;
    }
    if (ntStore.prefs?.review === false) {
      existing?.remove();
      return;
    }
    const candidate = ntStore.items.find((n) => {
      if (n.isRead || n.type !== 'review' || n.meta?.kind !== 'review_invite') return false;
      const code = n.meta?.bookingCode || '';
      try {
        if (code && sessionStorage.getItem(dismissReviewKey(code)) === '1') return false;
      } catch { }
      return true;
    });
    if (!candidate) {
      existing?.remove();
      return;
    }
    const code = String(candidate.meta?.bookingCode || '').toUpperCase();
    const courtName = candidate.meta?.courtName || 'sân thể thao';
    if (existing && existing.dataset.rvId === String(candidate.id)) return;
    existing?.remove();

    const box = document.createElement('div');
    box.id = 'bmt-review-prompt';
    box.dataset.rvId = String(candidate.id);
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Nhắc đánh giá sân sau trận');
    box.style.cssText = 'position:fixed;left:16px;bottom:16px;width:min(340px,calc(100vw - 92px));z-index:115;';
    const targetBase = code ? `/don-dat-san/${encodeURIComponent(code)}?danh-gia=1` : (candidate.link || '/tai-khoan?tab=history');
    box.innerHTML = `
      <div class="relative overflow-hidden rounded-xl border border-primary-300 bg-background-50 p-3.5 text-foreground-900 shadow-2xl">
        <button type="button" data-rv-dismiss aria-label="Đóng nhắc đánh giá" style="position:absolute;top:8px;right:8px;" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-foreground-400 hover:bg-background-200 hover:text-foreground-800"><i class="ri-close-line text-base"></i></button>
        <div class="flex items-start gap-2.5 pr-6">
          <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600"><i class="ri-star-smile-fill text-base" aria-hidden="true"></i></span>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-extrabold text-foreground-950">Trận đấu đã kết thúc — Đánh giá ngay!</p>
            <p class="mt-0.5 text-[11px] leading-relaxed text-foreground-600">Bạn thấy <b>${esc(courtName)}</b>${code ? ` (#${esc(code)})` : ''} hôm nay thế nào?</p>
          </div>
        </div>
        <div class="mt-2.5 flex items-center justify-between gap-2 border-t border-background-200 pt-2.5">
          <div class="flex items-center gap-0.5" title="Chọn nhanh số sao để đánh giá">
            ${[1, 2, 3, 4, 5].map((s) => `<button type="button" data-rv-star="${s}" aria-label="Đánh giá ${s} sao" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-amber-500 transition-colors hover:bg-accent-50"><i class="ri-star-fill text-base" aria-hidden="true"></i></button>`).join('')}
          </div>
          <button type="button" data-rv-go class="cursor-pointer whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-600">Viết đánh giá →</button>
        </div>
      </div>`;
    box.addEventListener('click', async (ev) => {
      if (ev.target.closest('[data-rv-dismiss]')) {
        try { if (code) sessionStorage.setItem(dismissReviewKey(code), '1'); } catch { }
        box.remove();
        return;
      }
      const starBtn = ev.target.closest('[data-rv-star]');
      const goBtn = ev.target.closest('[data-rv-go]');
      if (starBtn || goBtn) {
        const starVal = Number(starBtn?.dataset.rvStar || 5);
        await markNotificationRead(candidate.id, 'customer');
        const sep = targetBase.includes('?') ? '&' : '?';
        window.location.href = url(`${targetBase}${sep}stars=${starVal}#review-card`);
      }
    });
    document.body.appendChild(box);
  }

  window.addEventListener('resize', () => ui.open && positionPanel(null));
  window.addEventListener('bmt24h-notifications', () => {
    if (ui.open) renderPanel();
    syncFloatingReviewPrompt();
  });
  window.addEventListener('bmt24h-close-header-popovers', (e) => {
    if (e.detail?.except !== 'notif' && ui.open) {
      ui.pinned = false;
      setOpen(false);
    }
  });

  const hydrated = hydrateInitialNotifications();
  if (hydrated) {
    syncHeaderBadges();
    syncFloatingReviewPrompt();
    setTimeout(() => {
      fetchNotifications({ scope: 'all', limit: 35, force: false, quiet: true });
    }, 1500);
  } else {
    fetchNotifications({ scope: 'all', limit: 35, force: false, quiet: true });
  }
  startNotificationPolling('all', 60000);
}

// =====================================================================
// 2. DASHBOARD BELL CONTROLLER (DÙNG CHUNG CHO CHỦ SÂN & QUẢN TRỊ)
// =====================================================================
export function mountDashboardNotificationBell({
  wrapId,
  bellBtnId,
  badgeId,
  panelId,
  pushBtnId,
  listId,
  subId,
  defaultScope = 'owner',
  footerHtml = '',
  getLiveSection = null,
  onDbItemClick = null,
  onAfterRender = null,
}) {
  const wrap = document.getElementById(wrapId);
  const bellBtn = document.getElementById(bellBtnId);
  const badgeEl = document.getElementById(badgeId);
  const panel = document.getElementById(panelId);
  if (!wrap || !bellBtn || !panel) return { refresh: () => { } };

  let pinned = false;
  let hoverTimer = 0;
  let activeTab = 'all'; // all | unread | action

  function setOpen(open) {
    if (open) document.getElementById('bmt-notif-flyout')?.remove();
    panel.classList.toggle('hidden', !open);
    bellBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && !ntStore.loaded && !ntStore.loading) {
      fetchNotifications({ scope: defaultScope, limit: 40, force: false, quiet: true });
    }
  }

  activeBellCtx.getAnchor = () => bellBtn;
  activeBellCtx.isOpen = () => !panel.classList.contains('hidden');
  activeBellCtx.onItemClick = onDbItemClick;

  function render() {
    const pushBtn = document.getElementById(pushBtnId);
    if (pushBtn) pushBtn.classList.add('hidden');

    const listEl = document.getElementById(listId);
    const subEl = document.getElementById(subId);
    const dbItems = (ntStore.items || []).filter((n) => defaultScope === 'all' || n.roleScope === defaultScope);
    const live = typeof getLiveSection === 'function' ? (getLiveSection(dbItems) || { count: 0, html: '', subText: '', dedupDbCodes: [] }) : { count: 0, html: '', subText: '', dedupDbCodes: [] };

    ensureNotifBadgeStyles();
    panel.classList.add('nt-panel-shell');
    const hdrEl = panel.firstElementChild;
    if (hdrEl) hdrEl.classList.add('nt-panel-header');
    const tabsEl = panel.querySelector('[data-dash-tabs]');
    if (tabsEl) tabsEl.classList.add('nt-panel-tabs');
    const footEl = panel.querySelector('[data-dash-footer]');
    if (footEl) footEl.classList.add('nt-panel-footer');
    if (listEl) listEl.classList.add('nt-scroll-list');

    const dedupSet = new Set(live.dedupDbCodes || []);
    const dbUnreadAll = dbItems.filter((n) => !n.isRead).length;
    const dbUnread = dbItems.filter((n) => !n.isRead && !(n.meta?.bookingCode && dedupSet.has(n.meta.bookingCode))).length;
    const pendingCount = Number(live.count || 0) || Number(live.actionCount || 0);
    const hasUnreadNotifs = dbUnreadAll > 0;
    const totalCount = hasUnreadNotifs
      ? (Number(live.count || 0) + dbUnread)
      : pendingCount;
    const isPendingOnly = !hasUnreadNotifs && pendingCount > 0;

    if (badgeEl) {
      badgeEl.textContent = totalCount > 99 ? '99+' : String(totalCount);
      badgeEl.classList.toggle('hidden', totalCount <= 0);
      badgeEl.classList.toggle('flex', totalCount > 0);
      badgeEl.classList.toggle('notif-badge-yellow', isPendingOnly);
      badgeEl.classList.toggle('notif-badge-red', !isPendingOnly);
      badgeEl.classList.toggle('bg-red-500', !isPendingOnly);
      badgeEl.classList.toggle('text-white', !isPendingOnly);
      badgeEl.title = isPendingOnly
        ? `Đã đọc hết thông báo · Còn ${pendingCount} việc chưa xử lý`
        : (totalCount > 0 ? `${totalCount} thông báo chưa đọc` : '');
    }

    if (!listEl) return;
    if (subEl) {
      subEl.textContent = live.subText || (dbUnread ? `${dbUnread} thông báo chưa đọc` : 'Đang cập nhật theo thời gian thực');
    }

    const tabsContainer = panel.querySelector('[data-dash-tabs]');
    if (tabsContainer) {
      const dbUnreadAll = dbItems.filter((n) => !n.isRead).length;
      const actionTabCount = live.actionCount ?? live.count ?? 0;
      tabsContainer.innerHTML = [
        ['all', 'Tất cả'],
        ['action', `Cần xử lý${actionTabCount ? ` (${actionTabCount})` : ''}`],
        ['unread', `Chưa đọc${dbUnreadAll ? ` (${dbUnreadAll})` : ''}`],
      ].map(([k, lbl]) => {
        const isActive = activeTab === k;
        const isUrgentTab = k === 'action' && actionTabCount > 0 && !isActive;
        const cls = isActive
          ? 'bg-primary-500 text-white shadow-sm'
          : isUrgentTab
            ? 'notif-chip-yellow'
            : 'text-foreground-700 hover:bg-background-200/70';
        return `<button type="button" data-dash-tab="${k}" class="flex-1 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-colors ${cls}">${lbl}</button>`;
      }).join('');
    }

    const readAllBtn = panel.querySelector('[data-dash-read-all]');
    if (readAllBtn) {
      const hasUnread = dbItems.some((n) => !n.isRead);
      readAllBtn.classList.toggle('hidden', !hasUnread);
    }

    const chunks = [];
    const hasLive = Boolean((activeTab === 'all' || activeTab === 'action') && live.html);
    const sortedDb = activeTab !== 'action' ? sortActionableNotifications(dbItems) : [];
    const shownDb = activeTab === 'unread' ? sortedDb.filter((n) => !n.isRead) : sortedDb.slice(0, 14);
    const actionCountDisplay = live.actionCount ?? live.count ?? 0;

    if (hasLive) {
      if (activeTab === 'all') {
        chunks.push(`<div class="nt-section-hdr nt-section-hdr-urgent"><span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-amber-400 animate-pulse"></span>Cần xử lý ngay</span>${actionCountDisplay ? `<span>${actionCountDisplay} mục</span>` : ''}</div>`);
      }
      chunks.push(live.html);
    }
    if (activeTab !== 'action' && shownDb.length) {
      if (activeTab === 'all' && hasLive) {
        chunks.push(`<div class="nt-section-hdr"><span>Thông báo gần đây</span><span>${shownDb.length}</span></div>`);
      }
      shownDb.forEach((n) => chunks.push(renderNotifItemHtml(n, { showScopeTag: false, compact: true })));
    }

    listEl.innerHTML = chunks.length
      ? chunks.join('')
      : '<p class="p-5 text-center text-xs text-foreground-500">Hiện không có thông báo hoặc mục nào cần xử lý.</p>';

    if (footerHtml) {
      const foot = panel.querySelector('[data-dash-footer]');
      if (foot) foot.innerHTML = footerHtml;
    }
    if (typeof onAfterRender === 'function') onAfterRender({ panel, totalCount, dbItems });
  }

  document.getElementById(pushBtnId)?.addEventListener('click', (e) => {
    e.stopPropagation();
    handlePushPermissionClick(e.currentTarget);
  });

  wrap.addEventListener('mouseenter', () => {
    clearTimeout(hoverTimer);
    render();
    setOpen(true);
  });
  wrap.addEventListener('mouseleave', () => {
    if (pinned) return;
    hoverTimer = setTimeout(() => setOpen(false), 180);
  });
  bellBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    pinned = !pinned;
    render();
    setOpen(pinned);
  });

  panel.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-dash-tab]');
    if (tabBtn) {
      e.stopPropagation();
      activeTab = tabBtn.dataset.dashTab;
      render();
      return;
    }
    if (e.target.closest('[data-dash-read-all]')) {
      e.stopPropagation();
      await markNotificationRead('all', defaultScope);
      render();
      return;
    }
    const dbOpen = e.target.closest('[data-nt-open]');
    if (dbOpen) {
      e.stopPropagation();
      const item = ntStore.items.find((x) => x.id === dbOpen.dataset.ntOpen);
      if (item) {
        await markNotificationRead(item.id, defaultScope);
        pinned = false;
        setOpen(false);
        const handled = typeof onDbItemClick === 'function' ? onDbItemClick(item) : false;
        if (!handled && item.link) window.location.href = url(item.link);
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (pinned && !wrap.contains(e.target)) {
      pinned = false;
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pinned) {
      pinned = false;
      setOpen(false);
    }
  });

  window.addEventListener('bmt24h-notifications', render);

  hydrateInitialNotifications();
  render();
  fetchNotifications({ scope: defaultScope, limit: 40, force: false, quiet: true }).then(render);
  startNotificationPolling(defaultScope, 60000);

  return {
    refresh: render,
    close: () => {
      pinned = false;
      setOpen(false);
    },
  };
}
