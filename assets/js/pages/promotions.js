/** Trang ưu đãi: mã giảm giá & ưu đãi giờ vàng + Vòng quay ưu đãi + lưu vào Ví voucher. */
import { $, APP, PAGE, api, esc, url, copyText, toast } from '../core/ui.js';
import { broadcastNotificationPulse } from '../core/notificationCenter.js?v=20261212_03';
import { WEEKDAY_SHORT, describeConditions, describeDiscount, promotionState } from '../lib/promotions.js';

const items = (PAGE.promotions || []).filter((p) => ['active', 'upcoming'].includes(promotionState(p)));
const st = { filter: 'all', keyword: '', copied: '', saved: new Set() };
const savedMap = new Map();
let lastCheckedPromo = null;

export function formatVoucherCountdown(expiresAt) {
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

function tickVoucherCountdowns() {
  const nodes = document.querySelectorAll('[data-voucher-countdown]');
  nodes.forEach((el) => {
    const exp = el.getAttribute('data-voucher-countdown');
    if (exp) {
      el.textContent = formatVoucherCountdown(exp);
    }
  });
}
setInterval(tickVoucherCountdowns, 1000);

async function loadSavedVouchers() {
  if (!APP.user) return;
  try {
    const list = await api('account', 'vouchers');
    if (Array.isArray(list)) {
      list.forEach((v) => {
        const c = (v.code || '').toUpperCase();
        st.saved.add(c);
        savedMap.set(c, v);
      });
      render();
    }
  } catch (e) {}
}
loadSavedVouchers();
const meta = {
  active: ['Đang áp dụng', 'bg-primary-50 text-primary-800', 'bg-primary-500'],
  upcoming: ['Sắp mở', 'bg-secondary-100 text-secondary-900', 'bg-secondary-500'],
  expired: ['Đã kết thúc', 'bg-background-200 text-foreground-600', 'bg-foreground-400'],
  paused: ['Tạm dừng', 'bg-accent-100 text-accent-900', 'bg-accent-500'],
};
const day = (iso) => iso.split('-').reverse().join('/');
const isGoldenHour = (p) => Boolean(p.startTime && p.endTime);

function formatCompactVnd(val) {
  const n = Number(val) || 0;
  if (n >= 1000 && n % 1000 === 0) return `${n / 1000}K`;
  return `${n.toLocaleString('vi-VN')}đ`;
}

function formatShortDateRange(startIso, endIso) {
  if (!startIso && !endIso) return 'Không thời hạn';
  if (!startIso) return `Hạn sử dụng ${day(endIso)}`;
  if (!endIso) return `Từ ${day(startIso)}`;
  const [sy, sm, sd] = startIso.split('-');
  const [ey, em, ed] = endIso.split('-');
  return sy === ey ? `${sd}/${sm} – ${ed}/${em}/${ey}` : `${sd}/${sm}/${sy} – ${ed}/${em}/${ey}`;
}

const WEEKDAY_FULL = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  7: 'Chủ nhật',
};

function formatWeekdayCompact(weekdays) {
  if (!Array.isArray(weekdays) || weekdays.length === 0 || weekdays.length >= 7) return '';
  const sorted = [...weekdays].map(Number).sort((a, b) => a - b);
  const contiguous = sorted.every((v, i) => i === 0 || v === sorted[i - 1] + 1);
  if (contiguous && sorted.length >= 3) {
    return `${WEEKDAY_FULL[sorted[0]] || WEEKDAY_SHORT[sorted[0]]} – ${WEEKDAY_FULL[sorted[sorted.length - 1]] || WEEKDAY_SHORT[sorted[sorted.length - 1]]}`;
  }
  return sorted.map((d) => WEEKDAY_FULL[d] || WEEKDAY_SHORT[d]).join(', ');
}

function card(p) {
  const state = promotionState(p);
  const [label, , dot] = meta[state];
  const copied = st.copied === p.code;
  const saved = st.saved.has(p.code);
  const golden = isGoldenHour(p);
  const headline = p.discountType === 'percent' ? `${p.discountValue}%` : formatCompactVnd(p.discountValue);
  const capHint = p.discountType === 'percent'
    ? (p.maxDiscount > 0 ? `Tối đa ${formatCompactVnd(p.maxDiscount)}` : 'Giảm trực tiếp')
    : (p.minOrder > 0 ? `Đơn từ ${formatCompactVnd(p.minOrder)}` : 'Áp dụng mọi đơn');
  const claimed = p.claimedCount !== undefined && p.claimedCount !== null ? p.claimedCount : (p.savedCount || 0);
  const remaining = p.usageLimit ? (p.remainingCount !== undefined && p.remainingCount !== null ? p.remainingCount : Math.max(0, p.usageLimit - claimed)) : null;
  const isSoldOut = remaining !== null && remaining <= 0;
  const isUrgent = remaining !== null && remaining > 0 && remaining <= 5;
  const remainPct = p.usageLimit ? Math.max(0, Math.min(100, Math.round((remaining / p.usageLimit) * 100))) : 100;
  const savedExp = (savedMap.get(p.code) && savedMap.get(p.code).expiresAt) || '';
  const isSavedExpired = Boolean(saved && savedExp && new Date(savedExp).getTime() <= Date.now());
  const hoursValid = p.countdownHours || 24;
  const heroTone = isSoldOut || state !== 'active'
    ? (state === 'upcoming' ? 'promo-hero-std opacity-90' : 'promo-hero-muted')
    : (golden ? 'promo-hero-gold' : 'promo-hero-std');
  const weekdayLabel = formatWeekdayCompact(p.weekdays);
  const chipCls = 'inline-flex items-center gap-1 rounded-md border border-background-200 bg-background-50 px-2 py-1 text-[11px] font-medium text-foreground-700';

  const countdownHtml = saved
    ? `<div class="promo-cd-active rounded-lg border px-3 py-2">
        <div class="flex items-center justify-between gap-2">
          <span class="flex items-center gap-1.5 text-[11px] font-bold text-accent-800">
            <i class="ri-timer-flash-fill animate-pulse text-sm text-accent-600" aria-hidden="true"></i>Hiệu lực còn lại
          </span>
          <span data-voucher-countdown="${esc(savedExp)}" class="rounded-md bg-accent-500 px-2 py-0.5 font-mono text-xs font-black tracking-tight text-[#041310] shadow-sm">${formatVoucherCountdown(savedExp)}</span>
        </div>
        ${p.usageLimit ? `
          <div class="mt-2 flex items-center gap-2 text-[10px] font-semibold text-foreground-600">
            <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-background-200">
              <div data-remaining-bar="${esc(p.code)}" class="h-full rounded-full bg-accent-500 transition-all duration-300" style="width:${remainPct}%"></div>
            </div>
            <span data-remaining-code="${esc(p.code)}" class="shrink-0 font-mono font-bold text-foreground-800">Còn ${remaining}/${p.usageLimit}</span>
          </div>
        ` : ''}
      </div>`
    : (p.usageLimit
      ? `<div class="${isSoldOut || isUrgent ? 'promo-cd-urgent' : 'promo-cd-quota'} rounded-lg border px-3 py-2">
          <div class="flex items-center justify-between gap-2">
            <span class="flex items-center gap-1.5 text-[11px] font-bold ${isSoldOut || isUrgent ? 'text-accent-800' : 'text-foreground-800'}">
              <i class="${isSoldOut ? 'ri-error-warning-fill text-accent-600' : isUrgent ? 'ri-fire-fill animate-pulse text-accent-600' : 'ri-fire-fill text-amber-500'} text-sm" aria-hidden="true"></i>
              <span data-remaining-code="${esc(p.code)}" class="font-mono font-extrabold">${isSoldOut ? 'Hết lượt' : `Còn ${remaining}/${p.usageLimit} lượt`}</span>
            </span>
            <span class="inline-flex items-center gap-1 rounded-full ${isSoldOut ? 'bg-accent-200 text-accent-900' : isUrgent ? 'bg-accent-500 text-[#041310] font-extrabold' : 'promo-cd-pill'} px-2 py-0.5 text-[10px] font-bold" title="Có hiệu lực trong ${hoursValid} giờ sau khi lưu vào ví">
              <i class="ri-timer-line" aria-hidden="true"></i>${isSoldOut ? 'Đã hết' : isUrgent ? 'Sắp hết!' : `Dùng trong ${hoursValid} giờ`}
            </span>
          </div>
          <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-background-200">
            <div data-remaining-bar="${esc(p.code)}" class="h-full rounded-full ${isSoldOut ? 'bg-accent-600' : isUrgent ? 'bg-accent-500' : 'bg-primary-500'} transition-all duration-300" style="width:${remainPct}%"></div>
          </div>
        </div>`
      : `<div class="promo-cd-quota flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px]">
          <span class="flex items-center gap-1.5 font-bold text-foreground-800"><i class="ri-timer-flash-line text-sm text-amber-500" aria-hidden="true"></i>Sau khi lưu ví</span>
          <span class="inline-flex items-center gap-1 rounded-full promo-cd-pill px-2 py-0.5 text-[10px] font-bold" title="Có hiệu lực trong ${hoursValid} giờ sau khi lưu vào ví"><i class="ri-timer-line" aria-hidden="true"></i>Dùng trong ${hoursValid} giờ</span>
        </div>`);

  return `<article class="promo-card flex h-full flex-col overflow-hidden rounded-xl border border-background-200 bg-white">
    <div class="${heroTone} relative px-4 py-3.5 text-white">
      <div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1 rounded-full ${golden ? 'bg-amber-400/20 text-amber-300' : 'bg-white/10 text-white/85'} px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          <i class="${golden ? 'ri-sun-fill text-amber-300' : 'ri-price-tag-3-fill text-amber-400'}" aria-hidden="true"></i>${golden ? `Giờ vàng ${p.startTime}–${p.endTime}` : 'Mã ưu đãi'}
        </span>
        <span class="inline-flex shrink-0 items-center gap-1 rounded-full ${state === 'active' && !isSoldOut ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/15 text-white/90'} px-2 py-0.5 text-[10px] font-bold">
          <span class="h-1.5 w-1.5 rounded-full ${isSoldOut ? 'bg-rose-400' : dot}"></span>${isSoldOut ? 'Hết lượt' : label}
        </span>
      </div>
      <div class="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
        <div class="flex items-baseline gap-2">
          <span class="font-heading text-3xl font-black leading-none tracking-tight text-white">${headline}</span>
          <span class="text-xs font-bold uppercase tracking-wider text-amber-300">GIẢM</span>
        </div>
        <span class="rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold text-white/90">${esc(capHint)}</span>
      </div>
    </div>

    <div class="promo-tear flex flex-1 flex-col border-t border-dashed border-background-300 px-4 pb-4">
      <button type="button" data-copy-code="${esc(p.code)}" title="Sao chép mã giảm giá" class="promo-code-strip ${copied ? 'is-copied' : ''} mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 transition-colors">
        <span class="flex min-w-0 items-center gap-2">
          <i class="promo-code-icon ri-coupon-3-fill shrink-0 text-base" aria-hidden="true"></i>
          <span class="promo-code-text truncate font-mono text-sm font-black tracking-widest">${esc(p.code)}</span>
        </span>
        <span class="promo-code-btn inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold">
          <i class="${copied ? 'ri-check-line' : 'ri-file-copy-line'}" aria-hidden="true"></i>${copied ? 'Đã chép' : 'Sao chép'}
        </span>
      </button>

      <div class="mt-3">
        <h3 class="font-heading text-[15px] font-extrabold leading-snug text-foreground-950 line-clamp-1" title="${esc(p.title)}">${esc(p.title)}</h3>
        <p class="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-foreground-600">${esc(p.description || describeConditions(p))}</p>
      </div>

      <div class="mt-2.5 flex flex-wrap gap-1.5">
        <span class="${chipCls}"><i class="ri-calendar-line text-foreground-400" aria-hidden="true"></i>${formatShortDateRange(p.startDate, p.endDate)}</span>
        ${weekdayLabel ? `<span class="${chipCls}"><i class="ri-calendar-event-line text-amber-500" aria-hidden="true"></i>${weekdayLabel}</span>` : ''}
        ${p.minOrder > 0 && p.discountType === 'percent' ? `<span class="${chipCls}"><i class="ri-shopping-bag-3-line text-foreground-400" aria-hidden="true"></i>Từ ${formatCompactVnd(p.minOrder)}</span>` : ''}
        <span class="${chipCls} max-w-full"><i class="ri-store-2-line shrink-0 text-foreground-400" aria-hidden="true"></i><span class="truncate">${esc(p.ownerName || 'Hệ thống BMT 24H')}</span></span>
      </div>

      <div class="mt-auto pt-3 space-y-2.5">
        ${countdownHtml}
        <div class="flex items-center gap-2">
          ${isSoldOut && !saved
            ? `<button type="button" disabled class="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-background-200 bg-background-100 px-3 py-2 text-xs font-semibold text-foreground-400"><i class="ri-close-circle-line"></i>Hết lượt</button>`
            : saved
              ? `<a href="${url('/tai-khoan?tab=vouchers')}" class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primary-300 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-coupon-3-line" aria-hidden="true"></i>Xem voucher</a>`
              : `<button type="button" data-save-voucher="${esc(p.code)}" class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-background-300 bg-white px-3 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-wallet-3-line" aria-hidden="true"></i>Lưu ví</button>`
          }
          ${state === 'active' && !isSoldOut && !isSavedExpired
            ? `<a href="${url(`/dat-san?promo=${encodeURIComponent(p.code)}`)}" class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-[#422006] transition-colors hover:bg-amber-500">Đặt sân ngay<i class="ri-arrow-right-line" aria-hidden="true"></i></a>`
            : `<span class="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-background-200 px-3 py-2 text-xs font-bold text-foreground-500">${isSavedExpired ? 'Đã hết hạn' : isSoldOut ? 'Hết số lượng' : state === 'upcoming' ? 'Chưa tới ngày' : 'Tạm dừng'}</span>`
          }
        </div>
      </div>
    </div>
  </article>`;
}

function render() {
  const countOf = (k) => {
    if (k === 'all') return items.length;
    if (k === 'golden') return items.filter(isGoldenHour).length;
    return items.filter((p) => promotionState(p) === k).length;
  };
  $('#promo-filters').innerHTML = [
    ['all', 'Tất cả ưu đãi', 'ri-coupon-3-line'],
    ['golden', 'Ưu đãi giờ vàng', 'ri-sun-line'],
    ['active', 'Dùng được ngay', 'ri-flashlight-line'],
    ['upcoming', 'Sắp mở', 'ri-time-line'],
  ]
    .map(
      ([k, label, icon]) => `<button type="button" data-filter="${k}" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${st.filter === k ? 'bg-white text-foreground-950 shadow-sm' : 'text-foreground-600 hover:text-foreground-950'}"><i class="${icon}" aria-hidden="true"></i>${label}<span class="text-[10px] font-bold text-foreground-400">${countOf(k)}</span></button>`,
    )
    .join('');
  const text = st.keyword.trim().toLowerCase();
  const order = { active: 0, upcoming: 1 };
  const list = items
    .filter((p) => (st.filter === 'all' ? true : st.filter === 'golden' ? isGoldenHour(p) : promotionState(p) === st.filter))
    .filter((p) => !text || `${p.code} ${p.title} ${p.ownerName}`.toLowerCase().includes(text))
    .sort((a, b) => order[promotionState(a)] - order[promotionState(b)] || (b.discountType === 'percent' ? b.discountValue : b.discountValue / 1000) - (a.discountType === 'percent' ? a.discountValue : a.discountValue / 1000));
  $('#promo-list').innerHTML = list.length
    ? `<div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">${list.map(card).join('')}</div>`
    : `<div class="mt-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-background-200 bg-white px-6 py-12 text-center"><span class="flex h-12 w-12 items-center justify-center rounded-full bg-background-100 text-foreground-500"><i class="ri-coupon-3-line text-2xl" aria-hidden="true"></i></span>
      <p class="text-sm font-semibold text-foreground-950">${items.length === 0 ? 'Hiện chưa có mã giảm giá nào' : 'Không có mã khớp với bộ lọc'}</p>
      <p class="text-xs leading-relaxed text-foreground-500">${items.length === 0 ? 'Các chủ sân đang chuẩn bị chương trình mới. Bạn vẫn có thể thử Vòng quay ưu đãi bên dưới nhé.' : 'Thử xoá từ khoá tìm kiếm hoặc chuyển sang nhóm “Tất cả ưu đãi” để xem toàn bộ mã.'}</p>
      ${items.length ? '<button type="button" data-clear class="mt-1 cursor-pointer whitespace-nowrap rounded-md border border-background-300 px-4 py-2 text-xs font-semibold text-foreground-700 transition-colors hover:border-primary-400 hover:text-primary-700">Xoá bộ lọc</button>' : ''}</div>`;
}

// ---------------- VÒNG QUAY ƯU ĐÃI ----------------
const WHEEL_PALETTE = [
  ['#15803d', '#166534'],
  ['#ea580c', '#c2410c'],
  ['#0f766e', '#115e59'],
  ['#d97706', '#b45309'],
  ['#2563eb', '#1d4ed8'],
  ['#7c3aed', '#6d28d9'],
  ['#dc2626', '#b91c1c'],
  ['#0891b2', '#0e7490'],
  ['#db2777', '#be185d'],
  ['#65a30d', '#4d7c0f'],
  ['#4f46e5', '#4338ca'],
  ['#ca8a04', '#a16207'],
  ['#059669', '#047857'],
  ['#e11d48', '#be123c'],
  ['#0284c7', '#0369a1'],
  ['#9333ea', '#7e22ce'],
  ['#16a34a', '#15803d'],
  ['#c026d3', '#a21caf'],
];

function hslToHex(h, s, l) {
  const sN = s / 100;
  const lN = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sN * Math.min(lN, 1 - lN);
  const f = (n) => Math.round(255 * (lN - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `#${f(0)}${f(8)}${f(4)}`;
}

function assignRandomUniqueWheelColors(prizes) {
  const pool = [...WHEEL_PALETTE];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const used = new Set();
  return prizes.map((p) => {
    let pair = pool.find(([c]) => !used.has(c.toUpperCase()));
    if (!pair) {
      for (let t = 0; t < 60; t++) {
        const hue = Math.floor(Math.random() * 360);
        const sat = 66 + Math.floor(Math.random() * 16);
        const light = 42 + Math.floor(Math.random() * 10);
        const c = hslToHex(hue, sat, light);
        if (!used.has(c)) {
          pair = [c, hslToHex(hue, sat, Math.max(28, light - 11))];
          break;
        }
      }
      if (!pair) pair = ['#15803D', '#166534'];
    }
    used.add(pair[0].toUpperCase());
    return { ...p, color: pair[0], colorDark: pair[1] };
  });
}

const WHEEL_CONFIG = PAGE.wheel || {};
const WHEEL_PRIZES = assignRandomUniqueWheelColors(Array.isArray(WHEEL_CONFIG.prizes) ? WHEEL_CONFIG.prizes : []);
let wheelDeg = 0;
let wheelBusy = false;
let wheelWinnerIdx = -1;
let wheelNextAt = 0;
let wheelTimer = null;
const WHEEL_ENABLED = WHEEL_CONFIG.enabled !== false;
const WHEEL_COOLDOWN_HOURS = Number(WHEEL_CONFIG.cooldownHours || 168);
const WHEEL_COOLDOWN_MS = WHEEL_COOLDOWN_HOURS * 3600 * 1000;
const wheelStoreKey = () => `bmt24h_wheel_v4_${APP.user ? APP.user.id : 'guest'}`;
const cooldownLabel = WHEEL_COOLDOWN_HOURS % 24 === 0
  ? `${WHEEL_COOLDOWN_HOURS / 24} ngày`
  : `${WHEEL_COOLDOWN_HOURS} giờ`;

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function readLocalWheel() {
  try {
    const raw = localStorage.getItem(wheelStoreKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalWheel(nextAt, prize) {
  try {
    localStorage.setItem(wheelStoreKey(), JSON.stringify({ nextSpinAt: nextAt, lastPrize: prize || null }));
  } catch { /* ignore */ }
}

function renderWinBanner(prize, savedNote, isHistory = false) {
  const box = $('#promo-spin-result');
  if (!box || !prize) return;
  box.innerHTML = `<div class="rounded-lg border border-primary-300 bg-primary-50 p-4">
    <p class="text-xs font-bold uppercase tracking-wide text-primary-700"><i class="ri-trophy-line mr-1"></i>${isHistory ? 'Phần thưởng lượt quay gần nhất của bạn' : 'Chúc mừng bạn trúng thưởng!'}</p>
    <p class="mt-1 font-heading text-lg font-extrabold text-foreground-950">${esc(prize.title)} <span class="ml-1 inline-block rounded border border-primary-200 bg-white px-2 py-0.5 font-mono text-sm text-primary-700">${esc(prize.code)}</span></p>
    <p class="mt-1 text-xs text-foreground-600">${esc(prize.desc || '')}${savedNote ? ` · <b>${esc(savedNote)}</b>` : ''}</p>
    <div class="mt-3 flex flex-wrap gap-2">
      <button type="button" data-copy-code="${esc(prize.code)}" class="cursor-pointer rounded-md border border-primary-300 bg-white px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-100"><i class="ri-file-copy-line mr-1"></i>Sao chép mã</button>
      <a href="${url(`/dat-san?promo=${encodeURIComponent(prize.code)}`)}" class="rounded-md bg-primary-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-600">Đặt sân dùng ngay</a>
    </div>
  </div>`;
}

function buildWheelSvg() {
  const n = WHEEL_PRIZES.length;
  const slice = 360 / n;
  const cx = 160;
  const cy = 160;
  const r = 158;
  const toRad = (deg) => ((deg - 90) * Math.PI) / 180;

  const defs = WHEEL_PRIZES.map(
    (p, i) => `<radialGradient id="wgrad-${i}" cx="50%" cy="50%" r="65%">
      <stop offset="25%" stop-color="${p.color}"/>
      <stop offset="100%" stop-color="${p.colorDark}"/>
    </radialGradient>`,
  ).join('');

  const slices = n === 1
    ? `<g>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#wgrad-0)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
        <g transform="translate(${cx}, ${cy - 104})">
          <text x="0" y="-4" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="17" font-weight="800" style="text-shadow:0 1px 3px rgba(0,0,0,0.45)">${esc(WHEEL_PRIZES[0].short)}</text>
          <text x="0" y="13" text-anchor="middle" fill="rgba(255,255,255,0.9)" font-family="Inter, sans-serif" font-size="10.5" font-weight="600">${esc(WHEEL_PRIZES[0].sub)}</text>
        </g>
      </g>`
    : WHEEL_PRIZES.map((p, i) => {
    const startDeg = i * slice;
    const endDeg = (i + 1) * slice;
    const midDeg = startDeg + slice / 2;
    const x1 = cx + r * Math.cos(toRad(startDeg));
    const y1 = cy + r * Math.sin(toRad(startDeg));
    const x2 = cx + r * Math.cos(toRad(endDeg));
    const y2 = cy + r * Math.sin(toRad(endDeg));
    const largeArc = slice > 180 ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

    const tx = cx + 104 * Math.cos(toRad(midDeg));
    const ty = cy + 104 * Math.sin(toRad(midDeg));
    return `<g>
      <path d="${d}" fill="url(#wgrad-${i})" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
      <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) rotate(${midDeg})">
        <text x="0" y="-4" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="17" font-weight="800" style="text-shadow:0 1px 3px rgba(0,0,0,0.45)">${esc(p.short)}</text>
        <text x="0" y="13" text-anchor="middle" fill="rgba(255,255,255,0.9)" font-family="Inter, sans-serif" font-size="10.5" font-weight="600">${esc(p.sub)}</text>
      </g>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 320 320" role="img" aria-label="Vòng quay ưu đãi ${n} phần thưởng">
    <defs>${defs}</defs>
    ${slices}
    <circle cx="${cx}" cy="${cy}" r="${r - 1}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="45" fill="rgba(0,0,0,0.18)"/>
  </svg>`;
}

function renderPrizeList() {
  const listEl = $('#promo-prize-list');
  if (!listEl) return;
  listEl.innerHTML = WHEEL_PRIZES.map((p, i) => {
    const won = i === wheelWinnerIdx;
    return `<li class="promo-prize-item ${won ? 'is-winner bg-primary-50/60' : 'bg-background-50'} flex items-center gap-3 rounded-lg border border-background-200 px-3 py-2.5 text-xs">
      <span class="flex h-10 w-12 shrink-0 items-center justify-center rounded-md font-heading text-xs font-extrabold text-white shadow-sm" style="background:linear-gradient(135deg,${p.color},${p.colorDark})">${esc(p.badge)}</span>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <p class="font-bold text-foreground-950 truncate">${esc(p.title)}</p>
          ${won ? '<span class="shrink-0 rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">Trúng</span>' : !p.active ? '<span class="shrink-0 rounded-full bg-background-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-foreground-500">Tạm dừng</span>' : ''}
        </div>
        <p class="mt-0.5 text-[11px] text-foreground-500 truncate">${esc(p.desc)}</p>
      </div>
    </li>`;
  }).join('');
}

function updateWheelCooldownUI() {
  const spinBtn = $('#promo-spin-btn');
  const spinCta = $('#promo-spin-cta');
  const cdBox = $('#promo-wheel-countdown');
  const statusEl = $('#promo-wheel-status');
  const disabledNote = $('#promo-wheel-disabled');
  if (!WHEEL_ENABLED) {
    if (wheelTimer) {
      clearInterval(wheelTimer);
      wheelTimer = null;
    }
    if (spinBtn) spinBtn.disabled = true;
    spinCta?.classList.add('hidden');
    cdBox?.classList.add('hidden');
    disabledNote?.classList.remove('hidden');
    if (statusEl) statusEl.innerHTML = '<i class="ri-pause-circle-line" aria-hidden="true"></i>Vòng quay tạm dừng';
    return;
  }
  disabledNote?.classList.add('hidden');
  const remMs = wheelNextAt - Date.now();

  if (wheelBusy) return;

  if (remMs > 0) {
    const totalSec = Math.ceil(remMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const dStr = pad2(days);
    const hStr = pad2(hrs);
    const mStr = pad2(mins);
    const sStr = pad2(secs);
    const statusText = days > 0 ? `${days} ngày ${hStr}:${mStr}:${sStr}` : `${hStr}:${mStr}:${sStr}`;

    if ($('#cd-days')) $('#cd-days').textContent = dStr;
    if ($('#cd-hours')) $('#cd-hours').textContent = hStr;
    if ($('#cd-mins')) $('#cd-mins').textContent = mStr;
    if ($('#cd-secs')) $('#cd-secs').textContent = sStr;
    cdBox?.classList.remove('hidden');
    spinCta?.classList.add('hidden');
    if (spinBtn) {
      spinBtn.disabled = true;
      spinBtn.classList.add('is-locked');
      if (!spinBtn.dataset.lockedRendered) {
        spinBtn.innerHTML = '<i class="ri-lock-line text-lg leading-none" aria-hidden="true"></i><span class="text-[10px] font-extrabold uppercase tracking-wider leading-none mt-0.5">Đã quay</span>';
        spinBtn.dataset.lockedRendered = '1';
      }
    }
    if (statusEl) {
      let statusTime = statusEl.querySelector('[data-wheel-status-time]');
      if (!statusTime) {
        statusEl.innerHTML = '<i class="ri-hourglass-2-line" aria-hidden="true"></i><span>Quay lại sau</span><span data-wheel-status-time style="font-variant-numeric:tabular-nums"></span>';
        statusTime = statusEl.querySelector('[data-wheel-status-time]');
      }
      if (statusTime && statusTime.textContent !== statusText) {
        statusTime.textContent = statusText;
      }
    }
  } else {
    if (wheelTimer) {
      clearInterval(wheelTimer);
      wheelTimer = null;
    }
    wheelNextAt = 0;
    cdBox?.classList.add('hidden');
    spinCta?.classList.remove('hidden');
    if (spinCta) {
      spinCta.disabled = false;
      spinCta.innerHTML = '<i class="ri-sparkling-2-line text-sm" aria-hidden="true"></i><span>Quay ngay miễn phí</span>';
    }
    if (spinBtn) {
      spinBtn.disabled = false;
      spinBtn.classList.remove('is-locked');
      delete spinBtn.dataset.lockedRendered;
      spinBtn.innerHTML = '<i class="ri-play-fill text-xl leading-none" aria-hidden="true"></i><span class="text-[11px] font-extrabold uppercase tracking-wider leading-none">Quay</span>';
    }
    if (statusEl) {
      statusEl.innerHTML = `<i class="ri-time-line" aria-hidden="true"></i>1 lượt quay / ${esc(cooldownLabel)} · Sẵn sàng`;
    }
  }
}

function startWheelCountdown(nextAt) {
  wheelNextAt = nextAt;
  if (wheelTimer) clearInterval(wheelTimer);
  updateWheelCooldownUI();
  if (wheelNextAt > Date.now()) {
    wheelTimer = setInterval(updateWheelCooldownUI, 1000);
  }
}

function initPromoWheel() {
  const stage = $('#promo-wheel-stage');
  const wheel = $('#promo-wheel');
  const pegsEl = $('#promo-wheel-pegs');
  const spinBtn = $('#promo-spin-btn');
  const spinCta = $('#promo-spin-cta');
  if (!wheel || !spinBtn) return;

  wheel.innerHTML = buildWheelSvg();
  if (pegsEl) {
    pegsEl.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const rad = ((i * 30 - 90) * Math.PI) / 180;
      const x = 50 + 48.1 * Math.cos(rad);
      const y = 50 + 48.1 * Math.sin(rad);
      return `<span class="promo-wheel-peg" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;transform:translate(-50%,-50%)"></span>`;
    }).join('');
  }

  // Khôi phục trạng thái đếm ngược (ưu tiên dữ liệu server khi đã đăng nhập)
  const serverWheel = PAGE.wheel || {};
  if (!WHEEL_ENABLED) {
    renderPrizeList();
    updateWheelCooldownUI();
    return;
  }
  const localWheel = readLocalWheel();
  let initialNext = 0;
  if (APP.user) {
    const serverRem = Number(serverWheel.remainingSec || 0);
    initialNext = serverRem > 0 ? Date.now() + serverRem * 1000 : Number(serverWheel.nextSpinAt || 0);
  } else {
    const localNext = Number((localWheel && localWheel.nextSpinAt) || 0);
    initialNext = localNext > Date.now() ? Math.min(localNext, Date.now() + WHEEL_COOLDOWN_MS) : 0;
  }
  const initialPrize = APP.user
    ? serverWheel.lastPrize
    : (localWheel && localWheel.lastPrize);

  if (initialNext > Date.now()) {
    if (initialPrize) {
      wheelWinnerIdx = WHEEL_PRIZES.findIndex((p) => p.code === initialPrize.code);
      renderWinBanner(
        initialPrize,
        APP.user ? 'Đã lưu trong Tài khoản → Ví voucher' : 'Đăng nhập để lưu mã vào Ví voucher',
        true,
      );
    }
    renderPrizeList();
    startWheelCountdown(initialNext);
  } else {
    renderPrizeList();
    updateWheelCooldownUI();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wheelNextAt > 0) {
      updateWheelCooldownUI();
    }
  });

  const slice = 360 / WHEEL_PRIZES.length;
  const doSpin = async () => {
    if (!WHEEL_ENABLED || wheelBusy || wheelNextAt > Date.now()) return;
    wheelBusy = true;
    wheelWinnerIdx = -1;
    renderPrizeList();
    const resBox = $('#promo-spin-result');
    if (resBox) resBox.innerHTML = '';
    spinBtn.disabled = true;
    if (spinCta) {
      spinCta.disabled = true;
      spinCta.innerHTML = '<i class="ri-loader-4-line animate-spin text-sm" aria-hidden="true"></i><span>Đang quay...</span>';
    }

    let idx;
    let prize;
    let nextAt = Date.now() + WHEEL_COOLDOWN_MS;
    let spinId = '';
    let savedNote = 'Đăng nhập để tự động lưu phần thưởng vào Ví voucher.';

    if (APP.user) {
      try {
        const res = await api('account', 'wheel_spin', {
          deferNotify: 1,
        });
        idx = WHEEL_PRIZES.findIndex((item) => item.code === res.code);
        if (idx < 0) throw new Error('Phần thưởng vừa được cập nhật. Vui lòng tải lại trang và thử lại.');
        prize = WHEEL_PRIZES[idx];
        prize.title = res.title;
        prize.desc = res.desc;
        if (res && res.spinId) spinId = String(res.spinId);
        if (res && res.remainingSec) {
          nextAt = Date.now() + Number(res.remainingSec) * 1000;
        } else if (res && res.nextSpinAt) {
          nextAt = Number(res.nextSpinAt);
        }
        savedNote = 'Đã tự động lưu vào Tài khoản → Ví voucher!';
      } catch (err) {
        wheelBusy = false;
        toast(err.message || 'Bạn đã quay lượt trong tuần này rồi.', 'error');
        const payload = err && err.payload;
        if (payload && (payload.remainingSec || payload.nextSpinAt)) {
          const syncNext = payload.remainingSec
            ? Date.now() + Number(payload.remainingSec) * 1000
            : Number(payload.nextSpinAt);
          startWheelCountdown(syncNext);
        } else {
          updateWheelCooldownUI();
        }
        return;
      }
    } else {
      const available = WHEEL_PRIZES.map((item, index) => ({ item, index }))
        .filter(({ item }) => item.active && Number(item.weight) > 0);
      const totalWeight = available.reduce((sum, { item }) => sum + Number(item.weight), 0);
      if (!totalWeight) {
        wheelBusy = false;
        toast('Vòng quay hiện chưa có phần thưởng khả dụng.', 'error');
        updateWheelCooldownUI();
        return;
      }
      let roll = Math.random() * totalWeight;
      const picked = available.find(({ item }) => (roll -= Number(item.weight)) < 0) || available[available.length - 1];
      idx = picked.index;
      prize = picked.item;
    }

    saveLocalWheel(nextAt, { code: prize.code, title: prize.title, desc: prize.desc });
    stage?.classList.add('is-spinning');

    const jitter = (Math.random() - 0.5) * 14;
    const targetMod = ((360 - (idx * slice + slice / 2) + jitter) % 360 + 360) % 360;
    const curMod = ((wheelDeg % 360) + 360) % 360;
    const delta = (targetMod - curMod + 360) % 360;
    wheelDeg += 360 * 5 + delta;

    let finished = false;
    let fallbackTimer = 0;
    const finishSpin = () => {
      if (finished) return;
      finished = true;
      clearTimeout(fallbackTimer);
      wheel.removeEventListener('transitionend', onTransitionEnd);
      // Chờ nhẹ 120ms sau khi transition dừng hẳn rồi mới hiện thông báo thưởng
      setTimeout(() => {
        wheelBusy = false;
        wheelWinnerIdx = idx;
        stage?.classList.remove('is-spinning');
        renderPrizeList();
        renderWinBanner(prize, savedNote, false);
        if (APP.user) {
          toast(`Chúc mừng! Đã lưu mã ${prize.code} vào Ví voucher.`);
          api('account', 'wheel_notify', { spinId })
            .then(() => broadcastNotificationPulse('wheel_reward'))
            .catch(() => {});
        } else {
          toast(`Chúc mừng bạn trúng ${prize.title} (${prize.code})!`);
        }
        startWheelCountdown(nextAt);
      }, 120);
    };

    const onTransitionEnd = (e) => {
      if (e.target === wheel && e.propertyName === 'transform') {
        finishSpin();
      }
    };

    wheel.addEventListener('transitionend', onTransitionEnd);
    fallbackTimer = setTimeout(finishSpin, 4600);

    requestAnimationFrame(() => {
      wheel.style.transform = `rotate(${wheelDeg}deg)`;
    });
  };

  spinBtn.addEventListener('click', doSpin);
  spinCta?.addEventListener('click', doSpin);
}

document.addEventListener('click', async (event) => {
  const f = event.target.closest('[data-filter]');
  if (f) {
    st.filter = f.dataset.filter;
    return render();
  }
  if (event.target.closest('[data-clear]')) {
    st.filter = 'all';
    st.keyword = '';
    $('#promo-search').value = '';
    return render();
  }
  const sv = event.target.closest('[data-save-voucher]');
  if (sv) {
    const code = sv.dataset.saveVoucher;
    const p = items.find((x) => x.code === code) || (lastCheckedPromo && lastCheckedPromo.code === code ? lastCheckedPromo : null);
    if (!p) return;
    if (!APP.user) {
      toast('Vui lòng đăng nhập để lưu mã vào Ví voucher.', 'info');
      return;
    }
    try {
      const res = await api('account', 'voucher_save', {
        code: p.code,
        title: p.title,
        description: p.description || describeConditions(p),
        discountType: p.discountType,
        discountValue: p.discountValue,
        minOrder: p.minOrder || 0,
        expiresAt: p.endDate || null,
        source: p.isWheelPrize ? 'wheel' : 'promo',
      });
      st.saved.add(code);
      if (res && res.expiresAt) {
        savedMap.set(code, { code, expiresAt: res.expiresAt });
      }
      if (res && res.remainingCount !== undefined && res.remainingCount !== null) {
        p.remainingCount = res.remainingCount;
        p.claimedCount = res.claimedCount;
      } else if (p.usageLimit) {
        const curClaimed = p.claimedCount || 0;
        p.claimedCount = curClaimed + 1;
        p.remainingCount = Math.max(0, p.usageLimit - p.claimedCount);
      }
      toast(p.usageLimit
        ? `Đã lưu mã ${code} vào ví! Số lượt còn lại: ${p.remainingCount}/${p.usageLimit}.`
        : `Đã lưu mã ${code} vào ví! Hiệu lực sử dụng đã được kích hoạt.`
      );
      render();
      const btnInResult = $(`#promo-checker-result [data-save-voucher="${code}"]`);
      if (btnInResult) {
        const viewLink = document.createElement('a');
        viewLink.href = url('/tai-khoan?tab=vouchers');
        viewLink.className = 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100';
        viewLink.innerHTML = '<i class="ri-coupon-3-line text-sm"></i><span>Xem voucher</span>';
        btnInResult.replaceWith(viewLink);
      }
    } catch (e) {
      toast(e.message, 'error');
    }
    return;
  }
  const c = event.target.closest('[data-copy-code]');
  if (c && (await copyText(c.dataset.copyCode))) {
    st.copied = c.dataset.copyCode;
    toast(`Đã sao chép mã ${c.dataset.copyCode}`);
    render();
    const btnInResult = $(`#promo-checker-result [data-copy-code="${c.dataset.copyCode}"]`);
    if (btnInResult) {
      btnInResult.innerHTML = '<i class="ri-check-line text-sm"></i><span>Đã chép mã</span>';
      setTimeout(() => {
        if (btnInResult) btnInResult.innerHTML = '<i class="ri-file-copy-line text-sm"></i><span>Sao chép mã</span>';
      }, 1800);
    }
    setTimeout(() => {
      st.copied = '';
      render();
    }, 1800);
  }
});

// ---------------- MỤC NHẬP & TRA CỨU MÃ ƯU ĐÃI MỚI ----------------
function renderCheckResult(promo, state, message) {
  const resultBox = $('#promo-checker-result');
  if (!resultBox) return;
  resultBox.classList.remove('hidden');

  const isExhausted = state === 'exhausted';
  const isExpired = state === 'expired';
  const isPaused = state === 'paused';
  const isUpcoming = state === 'upcoming';
  const isActive = state === 'active';

  const badgeCls = isActive
    ? 'bg-primary-50 text-primary-800 border-primary-200'
    : isUpcoming
      ? 'bg-secondary-50 text-secondary-900 border-secondary-200'
      : isExhausted
        ? 'bg-accent-100 text-accent-900 border-accent-300'
        : 'bg-accent-50 text-accent-800 border-accent-200';

  const badgeText = isActive ? 'Khả dụng & Dùng được ngay' : isUpcoming ? 'Sắp mở áp dụng' : isPaused ? 'Đang tạm dừng' : isExhausted ? 'Đã hết lượt dùng' : 'Đã hết hạn';

  const headline = promo.discountType === 'percent'
    ? `${promo.discountValue}%`
    : promo.discountType === 'gift'
      ? 'QUÀ TẶNG'
      : `${Math.round(promo.discountValue / 1000)}K`;

  const isSaved = st.saved.has(promo.code);

  resultBox.innerHTML = `
    <div class="rounded-lg border border-primary-300 bg-background-50 p-4 sm:p-5 shadow-sm transition-all duration-300">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-background-200 pb-3">
        <div class="flex items-center gap-2">
          <span class="flex h-6 w-6 items-center justify-center rounded-full ${isExhausted || isExpired ? 'bg-accent-500 text-white' : 'bg-primary-500 text-white'} text-xs">
            <i class="${isExhausted || isExpired ? 'ri-error-warning-line' : 'ri-check-line'} font-bold"></i>
          </span>
          <span class="text-xs font-bold uppercase tracking-wider ${isExhausted || isExpired ? 'text-accent-800' : 'text-primary-800'}">${isExhausted ? 'Mã ưu đãi đã hết lượt dùng' : isExpired ? 'Mã ưu đãi đã hết hạn' : 'Mã ưu đãi hợp lệ'}</span>
        </div>
        <span class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeCls}">
          <span class="h-1.5 w-1.5 rounded-full ${isActive ? 'bg-primary-500' : isUpcoming ? 'bg-secondary-500' : 'bg-accent-500'}"></span>
          ${badgeText}
        </span>
      </div>

      <div class="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-3">
            <span class="promo-code-strip ${isExhausted ? 'border-accent-400 opacity-80' : ''} inline-flex items-center gap-2 rounded-md border-2 border-dashed px-3 py-1 font-mono text-base sm:text-lg font-extrabold tracking-widest">
              <i class="promo-code-icon ri-coupon-3-fill text-base" aria-hidden="true"></i>
              <span class="promo-code-text">${esc(promo.code)}</span>
            </span>
            <span class="font-heading text-xl sm:text-2xl font-extrabold text-foreground-950">
              <span class="text-amber-500">${headline}</span> <span class="text-xs sm:text-sm font-semibold text-foreground-500">${promo.discountType === 'percent' ? 'giảm giá' : promo.discountType === 'gift' ? '' : 'đ'}</span>
            </span>
          </div>

          <h3 class="mt-2 font-heading text-base font-bold text-foreground-950">${esc(promo.title)}</h3>
          ${promo.description ? `<p class="mt-1 text-xs text-foreground-600 leading-relaxed">${esc(promo.description)}</p>` : ''}

          <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-600">
            <span class="flex items-center gap-1.5"><i class="ri-calendar-line text-foreground-400"></i>Hạn sử dụng: <b>${promo.endDate ? promo.endDate.split('-').reverse().join('/') : 'Không thời hạn'}</b></span>
            ${promo.minOrder > 0 ? `<span class="flex items-center gap-1.5"><i class="ri-shopping-bag-3-line text-foreground-400"></i>Đơn tối thiểu: <b>${Number(promo.minOrder).toLocaleString('vi-VN')}đ</b></span>` : ''}
            ${promo.startTime && promo.endTime ? `<span class="flex items-center gap-1.5 text-accent-700 font-semibold"><i class="ri-time-line"></i>Giờ vàng: ${promo.startTime} - ${promo.endTime}</span>` : ''}
            ${promo.ownerName ? `<span class="flex items-center gap-1.5"><i class="ri-store-2-line text-foreground-400"></i>Áp dụng: ${esc(promo.ownerName)}</span>` : ''}
          </div>
          ${promo.usageLimit ? `
            <div class="mt-2 text-xs font-semibold flex items-center gap-1.5 ${promo.remainingCount !== null && promo.remainingCount <= 0 ? 'text-accent-700' : 'text-primary-700'}">
              <i class="ri-numbers-line"></i>
              Số lượng phát hành: <b class="font-mono">Còn ${promo.remainingCount !== null && promo.remainingCount !== undefined ? promo.remainingCount : promo.usageLimit}/${promo.usageLimit} lượt</b>
            </div>
          ` : ''}
          ${isSaved ? `
            <div class="promo-cd-active mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs text-accent-900">
              <span class="font-bold flex items-center gap-1.5"><i class="ri-timer-flash-fill animate-pulse text-accent-600"></i>Hiệu lực còn lại</span>
              <span data-voucher-countdown="${(savedMap.get(promo.code) && savedMap.get(promo.code).expiresAt) || ''}" class="rounded-md bg-accent-500 px-2 py-0.5 font-mono text-xs font-black text-[#041310]">${formatVoucherCountdown((savedMap.get(promo.code) && savedMap.get(promo.code).expiresAt) || '')}</span>
            </div>
          ` : `
            <div class="promo-cd-quota mt-2.5 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold text-foreground-800"><i class="ri-timer-flash-line text-amber-500"></i>Có hiệu lực trong <b>${promo.countdownHours || 24} giờ</b> sau khi lưu vào ví</div>
          `}
          <p class="mt-2 text-xs font-semibold ${isExhausted ? 'text-accent-700' : 'text-primary-700'} flex items-center gap-1.5"><i class="${isExhausted ? 'ri-error-warning-line text-accent-600' : 'ri-checkbox-circle-line text-primary-600'}"></i>${esc(message || (isExhausted ? 'Mã ưu đãi này đã hết lượt sử dụng.' : 'Mã ưu đãi sẵn sàng áp dụng!'))}</p>
        </div>

        <div class="flex flex-wrap shrink-0 items-center gap-2 md:flex-col md:items-stretch">
          <button type="button" data-copy-code="${esc(promo.code)}" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary-300 bg-white px-3.5 py-2 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-50">
            <i class="ri-file-copy-line text-sm"></i><span>Sao chép mã</span>
          </button>
          ${isSaved
            ? `<a href="${url('/tai-khoan?tab=vouchers')}" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100">
                <i class="ri-coupon-3-line text-sm"></i><span>Xem voucher</span>
              </a>`
            : !isExpired && !isExhausted
              ? `<button type="button" data-save-voucher="${esc(promo.code)}" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-background-300 bg-white px-3.5 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400">
                  <i class="ri-wallet-3-line text-sm"></i><span>Lưu vào ví</span>
                </button>`
              : ''}
          ${isActive ? `<a href="${url(`/dat-san?promo=${encodeURIComponent(promo.code)}`)}" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-primary-600">
            <i class="ri-calendar-check-line text-sm"></i><span>Đặt sân dùng ngay</span>
          </a>` : isExhausted || isExpired ? `<span class="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-md bg-background-200 px-3.5 py-2 text-xs font-semibold text-foreground-500"><i class="ri-forbid-2-line"></i><span>${isExpired ? 'Đã hết hạn' : 'Đã hết lượt dùng'}</span></span>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderCheckNotFound(code, customMessage) {
  const resultBox = $('#promo-checker-result');
  if (!resultBox) return;
  resultBox.classList.remove('hidden');

  resultBox.innerHTML = `
    <div class="rounded-lg border border-accent-300 bg-accent-50/80 p-4 sm:p-5 shadow-sm transition-all duration-300">
      <div class="flex items-start gap-3.5">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-700">
          <i class="ri-close-circle-line text-2xl" aria-hidden="true"></i>
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="font-heading text-sm sm:text-base font-bold text-accent-950">
            Mã ưu đãi không tồn tại hoặc đã được sử dụng!
          </h3>
          <p class="mt-1 text-xs leading-relaxed text-accent-800 sm:text-sm">
            ${customMessage ? esc(customMessage) : `Mã ưu đãi không tồn tại hoặc đã được sử dụng.`} Vui lòng kiểm tra lại chính xác các ký tự của mã hoặc tham khảo danh sách các mã đang hoạt động bên dưới.
          </p>
          <div class="mt-3.5 flex flex-wrap items-center gap-2">
            <button type="button" id="promo-retype-btn" class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-accent-300 bg-white px-3 py-1.5 text-xs font-semibold text-accent-900 transition-colors hover:bg-accent-100">
              <i class="ri-edit-line"></i>Nhập lại mã khác
            </button>
            <a href="#promo-filters" class="inline-flex items-center gap-1.5 rounded-md bg-accent-500 px-3.5 py-1.5 text-xs font-bold text-background-950 transition-colors hover:bg-accent-600">
              <i class="ri-list-check-2"></i>Xem các mã đang chạy
            </a>
            <a href="#vong-quay" class="inline-flex items-center gap-1.5 rounded-md border border-background-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400">
              <i class="ri-gift-line"></i>Quay nhận voucher miễn phí
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  $('#promo-retype-btn')?.addEventListener('click', () => {
    const input = $('#promo-input-code');
    if (input) {
      input.value = '';
      input.focus();
    }
    resultBox.classList.add('hidden');
    resultBox.innerHTML = '';
  });
}

function initPromoChecker() {
  const form = $('#promo-checker-form');
  const input = $('#promo-input-code');
  const clearBtn = $('#promo-clear-input');
  const checkBtn = $('#promo-check-btn');
  const resultBox = $('#promo-checker-result');
  if (!form || !input || !checkBtn || !resultBox) return;

  const toggleClearBtn = () => {
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !input.value.trim());
    }
  };

  input.addEventListener('input', () => {
    toggleClearBtn();
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      toggleClearBtn();
      resultBox.classList.add('hidden');
      resultBox.innerHTML = '';
      lastCheckedPromo = null;
      input.focus();
    });
  }

  const performCheck = async (rawCode) => {
    const code = (rawCode || input.value).trim().toUpperCase();
    if (!code) {
      toast('Vui lòng nhập mã ưu đãi cần kiểm tra.', 'info');
      input.focus();
      return;
    }
    input.value = code;
    toggleClearBtn();

    const origBtnHtml = checkBtn.innerHTML;
    checkBtn.disabled = true;
    checkBtn.innerHTML = '<i class="ri-loader-4-line animate-spin text-sm"></i><span>Đang kiểm tra...</span>';

    try {
      const data = await api('booking', 'lookup_promo', { code });
      if (data && data.found && data.promotion) {
        lastCheckedPromo = data.promotion;
        renderCheckResult(data.promotion, data.state, data.message);
      } else {
        lastCheckedPromo = null;
        renderCheckNotFound(code, 'Mã ưu đãi không có hoặc không tồn tại trên hệ thống.');
      }
    } catch (err) {
      lastCheckedPromo = null;
      renderCheckNotFound(code, err.message || 'Mã ưu đãi không có hoặc không tồn tại trên hệ thống.');
    } finally {
      checkBtn.disabled = false;
      checkBtn.innerHTML = origBtnHtml;
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    performCheck();
  });

  // Tự động kiểm tra nếu có tham số trên URL (?promo=... hoặc ?code=...)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const queryCode = urlParams.get('promo') || urlParams.get('code');
    if (queryCode) {
      input.value = queryCode;
      toggleClearBtn();
      performCheck(queryCode);
    }
  } catch (e) {}
}

$('#promo-search').addEventListener('input', (e) => {
  st.keyword = e.target.value;
  render();
});
render();
initPromoWheel();
initPromoChecker();
