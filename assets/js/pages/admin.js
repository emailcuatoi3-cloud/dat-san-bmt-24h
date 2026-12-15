/**
 * TRANG QUẢN TRỊ — vẽ từng mục theo ?tab=, dữ liệu lấy từ api/admin.php.
 */
import { api, esc, toast, confirmBox, setBusy, formData, on, statusBadge, emptyState, loadingBlock, errorBlock, formatDateTime, downloadCsv, url } from '../core/ui.js?v=20261123_04';
import { subscribeSlots } from '../core/realtime.js?v=20261215_01';
import { mountDashboardNotificationBell } from '../core/notificationCenter.js?v=20261215_02';
import { openInvoiceModal, invoiceBadge, filterByDate, exportInvoices } from '../core/invoice.js';
import { mountStatsDashboard } from '../core/statsDashboard.js?v=20261213_01';
import { describeDiscount, describeConditions, promotionState } from '../lib/promotions.js';
import { mountSubCourtsOption, mountCourtImagesOption } from '../lib/courtFormFields.js?v=20261213_01';
import {
  PAGE, TODAY, main, actions, BTN, BTN_OUT, BTN_SM, BTN_SM_PRI, BTN_SM_DANGER, INPUT, LABEL, CARD,
  chip, statCard, sectionTitle, modal, slotText, dateText, longDate, money, sourceBadge,
} from './owner-shared.js?v=20261204_01';

const ROLE = { customer: 'Khách hàng', owner: 'Chủ sân', admin: 'Quản trị viên' };
const C = {}; // bộ nhớ đệm dữ liệu từng mục
const F = {}; // bộ lọc từng mục
const filter = (k, def) => (F[k] = F[k] || def);
const reload = (k) => { delete C[k]; render(); };
const table = (head, rows, min = 720) =>
  `<div class="overflow-x-auto"><table class="w-full text-sm" style="min-width:${min}px"><thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500"><tr>${head.map((h) => `<th class="px-4 py-3 ${h.startsWith('>') ? 'text-right' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody class="divide-y divide-background-200">${rows}</tbody></table></div>`;
const td = (html, cls = '') => `<td class="px-4 py-3 ${cls}">${html}</td>`;
const search = (id, value, ph) => `<input id="${id}" value="${esc(value)}" class="${INPUT}" placeholder="${ph}">`;

async function get(key, action, payload) {
  if (!C[key]) C[key] = await api('admin', action, payload);
  return C[key];
}

/** Hộp nhập lý do / ghi chú: trả về chuỗi hoặc null nếu bỏ qua. Có singleton guard chống chồng popup. */
let activeNotePromise = null;
function askNote(title, label, { min = 0, value = '', confirm = 'Xác nhận', danger = false } = {}) {
  if (activeNotePromise) {
    return activeNotePromise;
  }
  activeNotePromise = new Promise((resolve) => {
    let done = false;
    const m = modal(title, `<label class="${LABEL}">${label}</label><textarea rows="3" class="${INPUT}">${esc(value)}</textarea>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN} ${danger ? '!bg-accent-600 hover:!bg-accent-700' : ''}">${confirm}</button>`);
    const origClose = m.close;
    const finish = (result) => {
      if (done) return;
      done = true;
      activeNotePromise = null;
      origClose();
      resolve(result);
    };
    m.close = () => finish(null);
    m.el.querySelector('[data-ok]').addEventListener('click', () => {
      const v = m.el.querySelector('textarea').value.trim();
      if (v.length < min) return toast(`Vui lòng nhập ít nhất ${min} ký tự.`, 'error');
      finish(v);
    });
    m.el.addEventListener('click', (e) => {
      if (!done && e.target.closest('[data-close]')) finish(null);
    });
  });
  return activeNotePromise;
}

function promptSudoModal() {
  return new Promise((resolve) => {
    let done = false;
    const m = modal(
      '<span class="flex items-center gap-2 text-accent-700 font-heading"><i class="ri-shield-keyhole-line text-xl"></i> Xác thực Quản trị viên (Sudo Mode)</span>',
      `<div class="space-y-3">
         <p class="text-sm leading-relaxed text-foreground-700">
           Thao tác bạn vừa thực hiện thuộc danh mục <b class="text-accent-700">bảo mật nhạy cảm</b>. Vui lòng nhập mật khẩu quản trị viên để mở khóa phiên làm việc (có hiệu lực 15 phút).
         </p>
         <div>
           <label class="${LABEL}">Mật khẩu quản trị của bạn</label>
           <div class="relative">
             <input type="password" id="sudo-pwd-input" class="${INPUT} pr-10" placeholder="••••••••" autocomplete="current-password">
             <button type="button" id="toggle-sudo-pwd" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground-400 hover:text-foreground-700 p-1" title="Hiện/ẩn mật khẩu">
               <i class="ri-eye-line"></i>
             </button>
           </div>
         </div>
       </div>`,
      `<button type="button" data-close class="${BTN_OUT}">Hủy</button>
       <button type="button" id="sudo-btn-ok" class="${BTN_SM_PRI} !px-4 !py-2 text-xs font-semibold"><i class="ri-lock-unlock-line"></i> Xác thực phiên làm việc</button>`,
      'max-w-md'
    );

    const input = m.el.querySelector('#sudo-pwd-input');
    const toggle = m.el.querySelector('#toggle-sudo-pwd');
    const btn = m.el.querySelector('#sudo-btn-ok');

    setTimeout(() => input?.focus(), 120);

    toggle?.addEventListener('click', () => {
      const isPwd = input.type === 'password';
      input.type = isPwd ? 'text' : 'password';
      toggle.innerHTML = isPwd ? '<i class="ri-eye-off-line"></i>' : '<i class="ri-eye-line"></i>';
    });

    const submit = async () => {
      const pwd = input.value;
      if (!pwd) return toast('Vui lòng nhập mật khẩu.', 'error');
      setBusy(btn, true, 'Đang xác thực...');
      try {
        await api('admin', 'verify_sudo', { password: pwd });
        toast('Đã xác thực thành công. Phiên Sudo có hiệu lực 15 phút.', 'success');
        done = true;
        m.close();
        resolve(true);
      } catch (err) {
        setBusy(btn, false);
        toast(err.message, 'error');
      }
    };

    btn?.addEventListener('click', submit);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });

    m.el.closest('.fixed').addEventListener('click', (e) => {
      if (!done && e.target.closest('[data-close]')) resolve(false);
    });
  });
}

async function run(op, msg, key) {
  const execute = async () => (typeof op === 'function' ? await op() : await op);
  try {
    const res = await execute();
    if (msg) toast(msg);
    if (key) reload(key);
    return res ?? true;
  } catch (e) {
    if (e.requireSudo && typeof op === 'function') {
      const sudoOk = await promptSudoModal();
      if (sudoOk) {
        try {
          const res = await op();
          if (msg) toast(msg);
          if (key) reload(key);
          return res ?? true;
        } catch (retryErr) {
          toast(retryErr.message, 'error');
          return false;
        }
      }
      return false;
    }
    toast(e.message, 'error');
    return false;
  }
}

// =====================================================================
// TỔNG QUAN
// =====================================================================
function growthBadge(cur, prev) {
  if (!prev && !cur) return '<span class="inline-flex items-center gap-0.5 rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-500">0%</span>';
  if (!prev) return '<span class="inline-flex items-center gap-0.5 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700"><i class="ri-arrow-up-line"></i>Mới</span>';
  const pct = Math.round(((cur - prev) / prev) * 100);
  const up = pct >= 0;
  return `<span class="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${up ? 'bg-primary-50 text-primary-700' : 'bg-accent-50 text-accent-700'}"><i class="${up ? 'ri-arrow-up-line' : 'ri-arrow-down-line'}"></i>${Math.abs(pct)}%</span>`;
}

function shortMoney(v) {
  if (!v) return '0đ';
  if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (v >= 1000) return `${Math.round(v / 1000)}k`;
  return `${v}đ`;
}

function smoothLinePath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

function landingChartHtml(days, mode, maxRev, metric = 'platform') {
  const list = days || [];
  if (!list.length) return '<p class="py-12 text-center text-sm text-foreground-500">Chưa có dữ liệu.</p>';
  const fbKey = metric === 'gmv' ? 'footballRevenue' : 'footballPlatformRevenue';
  const bmKey = metric === 'gmv' ? 'badmintonRevenue' : 'badmintonPlatformRevenue';
  const labelEvery = list.length > 14 ? Math.ceil(list.length / 7) : (list.length > 10 ? 2 : 1);

  const W = 680;
  const H = 235;
  const padL = 48;
  const padR = 16;
  const padT = 22;
  const padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const gridLines = [0.25, 0.5, 0.75, 1].map((ratio) => {
    const gy = padT + plotH * (1 - ratio);
    return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="#e5e7eb" stroke-dasharray="4 4"/>
      <text x="${padL - 8}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748b">${shortMoney(Math.round(maxRev * ratio))}</text>`;
  }).join('') + `<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#cbd5e1"/>`;

  if (mode === 'bar') {
    const slotW = plotW / Math.max(1, list.length);
    const bw = Math.min(14, Math.max(3, slotW * 0.36));
    const gap = Math.min(3, slotW * 0.08);
    const bars = list.map((s, idx) => {
      const cx = padL + (idx + 0.5) * slotW;
      const fb = s[fbKey] || 0;
      const bm = s[bmKey] || 0;
      const hFb = fb > 0 ? Math.max(3, (fb / maxRev) * plotH) : 2;
      const hBm = bm > 0 ? Math.max(3, (bm / maxRev) * plotH) : 2;
      const isToday = s.date === TODAY;
      const show = idx === 0 || idx === list.length - 1 || idx % labelEvery === 0;
      return `<g data-ov-idx="${idx}" style="cursor:pointer">
        <rect x="${(cx - bw - gap / 2).toFixed(1)}" y="${padT}" width="${(bw * 2 + gap).toFixed(1)}" height="${plotH}" fill="transparent"/>
        <rect x="${(cx - bw - gap / 2).toFixed(1)}" y="${(padT + plotH - hFb).toFixed(1)}" width="${bw.toFixed(1)}" height="${hFb.toFixed(1)}" rx="2.5" fill="${fb > 0 ? '#0B9664' : '#e2e8f0'}"/>
        <rect x="${(cx + gap / 2).toFixed(1)}" y="${(padT + plotH - hBm).toFixed(1)}" width="${bw.toFixed(1)}" height="${hBm.toFixed(1)}" rx="2.5" fill="${bm > 0 ? '#FF7A41' : '#e2e8f0'}"/>
        ${show ? `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="${isToday ? '700' : '500'}" fill="${isToday ? '#FF7A41' : '#64748b'}">${s.date.slice(8)}/${s.date.slice(5, 7)}</text>` : ''}
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="h-64 w-full overflow-visible select-none" role="img" aria-label="Biểu đồ doanh thu Bóng đá và Cầu lông">${gridLines}${bars}</svg>`;
  }

  const toPts = (key) => list.map((s, idx) => [
    padL + (idx / Math.max(1, list.length - 1)) * plotW,
    padT + plotH - (((s[key] || 0) / maxRev) * plotH),
  ]);
  const fbPts = toPts(fbKey);
  const bmPts = toPts(bmKey);
  const fbLine = smoothLinePath(fbPts);
  const bmLine = smoothLinePath(bmPts);
  const fbArea = fbPts.length ? `${fbLine} L ${fbPts[fbPts.length - 1][0].toFixed(1)},${padT + plotH} L ${fbPts[0][0].toFixed(1)},${padT + plotH} Z` : '';
  const bmArea = bmPts.length ? `${bmLine} L ${bmPts[bmPts.length - 1][0].toFixed(1)},${padT + plotH} L ${bmPts[0][0].toFixed(1)},${padT + plotH} Z` : '';

  const comboBars = mode === 'combo' ? list.map((s, idx) => {
    const [fx, fy] = fbPts[idx];
    const [, by] = bmPts[idx];
    const bw = Math.min(11, (plotW / Math.max(1, list.length)) * 0.28);
    const bhF = Math.max(3, (padT + plotH) - fy);
    const bhB = Math.max(3, (padT + plotH) - by);
    return `<rect x="${(fx - bw - 1).toFixed(1)}" y="${fy.toFixed(1)}" width="${bw.toFixed(1)}" height="${bhF.toFixed(1)}" rx="3" fill="rgba(11,150,100,0.22)"/>
      <rect x="${(fx + 1).toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bhB.toFixed(1)}" rx="3" fill="rgba(255,122,65,0.22)"/>`;
  }).join('') : '';

  const circles = list.map((s, idx) => {
    const [fx, fy] = fbPts[idx];
    const [bx, by] = bmPts[idx];
    const isToday = s.date === TODAY;
    const show = idx === 0 || idx === list.length - 1 || idx % labelEvery === 0;
    return `<g data-ov-idx="${idx}" class="cursor-pointer">
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="4" fill="#0B9664" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" fill="#FF7A41" stroke="#ffffff" stroke-width="1.8"/>
      ${show ? `<text x="${fx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="${isToday ? '700' : '500'}" fill="${isToday ? '#FF7A41' : '#64748b'}">${s.date.slice(8)}/${s.date.slice(5, 7)}</text>` : ''}
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="h-64 w-full overflow-visible select-none" role="img" aria-label="Biểu đồ doanh thu Bóng đá và Cầu lông">
    <defs>
      <linearGradient id="revAreaFb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0B9664" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#0B9664" stop-opacity="0.01"/>
      </linearGradient>
      <linearGradient id="revAreaBm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF7A41" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#FF7A41" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${gridLines}
    ${comboBars}
    ${fbArea ? `<path d="${fbArea}" fill="url(#revAreaFb)"/>` : ''}
    ${bmArea ? `<path d="${bmArea}" fill="url(#revAreaBm)"/>` : ''}
    ${fbLine ? `<path d="${fbLine}" fill="none" stroke="#0B9664" stroke-width="2.6" stroke-linecap="round"/>` : ''}
    ${bmLine ? `<path d="${bmLine}" fill="none" stroke="#FF7A41" stroke-width="2.6" stroke-linecap="round"/>` : ''}
    ${circles}
  </svg>`;
}

async function openQuickPayoutModal(preselectedOwnerId = 0) {
  let data;
  try {
    data = await get('payouts', 'payouts');
  } catch (err) {
    return toast(err.message, 'error');
  }
  const owners = data.owners || [];
  if (!owners.length) return toast('Chưa có chủ sân nào để tạo phiếu đối soát.', 'error');
  const selectedOwner = owners.find((o) => Number(o.id) === Number(preselectedOwnerId)) || owners[0];
  const m = modal('Tạo phiếu đối soát chuyển tiền chủ sân', `<form id="ov-po-form" class="space-y-3">
    <div><label class="${LABEL}">Chủ sân</label><select name="ownerId" class="${INPUT}">${owners.map((o) => `<option value="${o.id}" data-rev="${o.onlineRevenue}" ${Number(o.id) === Number(selectedOwner.id) ? 'selected' : ''}>${esc(o.name)} (Online: ${money(o.onlineRevenue)})</option>`).join('')}</select></div>
    <div class="grid grid-cols-2 gap-3">
      <div><label class="${LABEL}">Kỳ đối soát</label><input name="periodLabel" data-i18n-value value="Tháng ${TODAY.slice(5, 7)}/${TODAY.slice(0, 4)}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Phí nền tảng (%)</label><input type="number" name="commissionRate" min="0" max="50" value="5" class="${INPUT}"></div>
    </div>
    <div><label class="${LABEL}">Doanh thu đối soát (đ)</label><input type="number" name="grossAmount" min="10000" step="10000" value="${selectedOwner?.onlineRevenue || 1000000}" class="${INPUT}"></div>
    <div><label class="${LABEL}">Ghi chú</label><input name="note" class="${INPUT}" placeholder="Số tài khoản nhận, mã giao dịch..."></div>
  </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Tạo phiếu đối soát</button>`, 'max-w-lg');
  const sel = m.el.querySelector('[name=ownerId]');
  sel.onchange = () => { m.el.querySelector('[name=grossAmount]').value = sel.selectedOptions[0]?.dataset.rev || 0; };
  m.el.querySelector('[data-ok]').onclick = async () => {
    const fd = formData(m.el.querySelector('#ov-po-form'));
    const ok = await run(api('admin', 'payout_create', { ...fd, ownerId: Number(fd.ownerId), grossAmount: Number(fd.grossAmount), commissionRate: Number(fd.commissionRate) }), 'Đã tạo phiếu đối soát.', 'payouts');
    if (ok) {
      delete C.overview_7d; delete C.overview_30d; delete C.overview_month;
      m.close();
      render();
    }
  };
}

async function renderOverview() {
  const f = filter('overview', { range: '30d', from: '', to: TODAY, mode: 'line', metric: 'platform' });
  const cacheKey = f.range === 'custom' ? `overview_custom_${f.from || 'auto'}_${f.to || TODAY}` : `overview_${f.range}`;
  const existingPanel = main().querySelector('#ov-chart-panel');
  const existingControls = main().querySelector('#ov-chart-controls');
  const savedScrollY = window.scrollY;
  const savedCtrlTop = existingControls ? existingControls.getBoundingClientRect().top : null;
  if (!C[cacheKey]) {
    if (existingPanel) {
      existingPanel.style.opacity = '0.6';
      const spinIco = main().querySelector('#ov-refresh i');
      if (spinIco) spinIco.classList.add('animate-spin');
    } else {
      main().innerHTML = `<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">${Array(4).fill('<div class="h-24 animate-pulse rounded-xl bg-white border border-background-200"></div>').join('')}</div><div class="mt-5 h-72 animate-pulse rounded-xl bg-white border border-background-200"></div>`;
    }
  }
  const ovParams = f.range === 'custom' ? { range: 'custom', from: f.from, to: f.to } : { range: f.range };
  const d = await get(cacheKey, 'overview', ovParams);
  const t = d.totals;
  const p = d.period || {};
  const pp = d.prevPeriod || {};
  const plat = d.platform || {};
  const live = d.liveSummary || { nowHour: '--:00', busy: 0, free: 0, blocked: 0, closed: 0 };
  const liveOwners = d.liveOwners || [];
  const commRate = Number(plat.commissionRate ?? 5);
  const days = d.days || [];
  const curFrom = d.from || f.from || days[0]?.date || TODAY;
  const curTo = d.to || f.to || days[days.length - 1]?.date || TODAY;
  if (!f.from) f.from = curFrom;
  if (!f.to) f.to = curTo;
  const rangeLabel = f.range === 'custom'
    ? `${dateText(curFrom)} – ${dateText(curTo)}`
    : ({ '7d': '7 ngày', '30d': '30 ngày', month: 'Tháng này' }[f.range] || '30 ngày');
  const canAcc = PAGE.access.allowed.includes('accounts');
  const canCourts = PAGE.access.allowed.includes('courts');
  const canBook = PAGE.access.allowed.includes('bookings');
  const canPay = PAGE.access.allowed.includes('payments');
  const canRep = PAGE.access.allowed.includes('reports');

  actions().innerHTML = '';

  const onlineRev = p.onlineRevenue || 0;
  const counterRev = p.counterRevenue || 0;
  const sumChannel = Math.max(1, onlineRev + counterRev);
  const onlinePct = Math.round((onlineRev / sumChannel) * 100);
  const counterPct = Math.max(0, 100 - onlinePct);
  const avgPerOrder = (p.completed || 0) > 0 ? Math.round((p.revenue || 0) / p.completed) : 0;
  const maxRev = f.metric === 'gmv'
    ? Math.max(300000, ...days.map((x) => Math.max(x.footballRevenue || 0, x.badmintonRevenue || 0)))
    : Math.max(30000, ...days.map((x) => Math.max(x.footballPlatformRevenue || 0, x.badmintonPlatformRevenue || 0)));
  const lvl = { info: 'bg-secondary-500', success: 'bg-primary-500', warning: 'bg-accent-400', danger: 'bg-accent-600' };
  const issueCount = (t.openReports || 0) + (t.pendingReviews || 0) + (t.openContacts || 0);
  const pendingTotalAlert = (t.pendingOwnerRequests || 0) + (t.pendingCourts || 0) + (plat.pendingPayoutCount || 0) + (d.statuses.pending || 0);
  const peakSorted = [...(d.peakHours || [])].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));
  const maxPeakCnt = Math.max(1, ...(d.peakHours || []).map((x) => Number(x.count || 0)));

  main().innerHTML = `
  <!-- Thanh tác vụ nhanh (Quick Actions giống bên Chủ sân) -->
  <div class="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-background-200 bg-white p-3">
    <span class="mr-1 text-xs font-bold uppercase tracking-wider text-foreground-500"><i class="ri-flashlight-line text-accent-500"></i> Thao tác nhanh:</span>
    ${canAcc ? `<button type="button" id="ov-qa-add-owner" class="${BTN_SM_PRI}"><i class="ri-user-add-line"></i>Thêm chủ sân / TK</button>` : ''}
    ${canPay ? `<button type="button" id="ov-qa-payout" class="${BTN_SM}"><i class="ri-exchange-dollar-line text-primary-600"></i>Tạo phiếu đối soát</button>` : ''}
    ${canAcc ? `<a href="?tab=accounts&sub=owners" class="${BTN_SM}"><i class="ri-store-2-line text-accent-600"></i>Duyệt chủ sân (${t.pendingOwnerRequests || 0})</a>` : ''}
    ${canCourts ? `<a href="?tab=courts" class="${BTN_SM}"><i class="ri-football-line text-primary-600"></i>Duyệt sân (${t.pendingCourts || 0})</a>` : ''}
    ${canBook ? `<a href="?tab=bookings" class="${BTN_SM}"><i class="ri-calendar-check-line text-secondary-600"></i>Đơn chờ duyệt (${d.statuses.pending || 0})</a>` : ''}
    ${canRep ? `<a href="?tab=reports" class="${BTN_SM}"><i class="ri-bar-chart-2-line text-foreground-600"></i>Báo cáo khung giờ</a>` : ''}
  </div>

  ${pendingTotalAlert > 0 ? `
    <div class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent-300 bg-accent-50 px-4 py-2.5 text-xs text-accent-900">
      <div class="flex items-center gap-2">
        <i class="ri-notification-3-line text-base text-accent-600"></i>
        <span>Hệ thống đang có <b>${d.statuses.pending || 0} đơn đặt sân</b>, <b>${plat.pendingPayoutCount || 0} phiếu đối soát</b>, <b>${t.pendingOwnerRequests || 0} ĐK chủ sân</b> và <b>${t.pendingCourts || 0} sân mới</b> chờ Admin xử lý ngay bên dưới.</span>
      </div>
      <a href="#ov-action-queues" class="font-bold underline hover:text-accent-700">Xử lý ngay ↓</a>
    </div>` : ''}

  <!-- Trạng thái toàn hệ thống trực tiếp lúc này (Realtime) -->
  <section class="${CARD} mb-5 p-4">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-background-200 pb-3">
      <div>
        <h3 class="flex items-center gap-2 font-heading text-sm font-bold text-foreground-950">
          <span class="relative flex h-2.5 w-2.5">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75"></span>
            <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary-500"></span>
          </span>
          Trạng thái toàn hệ thống lúc này (${esc(live.nowHour)})
        </h3>
        <p class="mt-0.5 text-xs text-foreground-500">Theo dõi trực tiếp tình trạng hoạt động từng chủ sân đối tác, số sân đang có khách, trống hoặc bảo trì</p>
      </div>
      <div class="flex flex-wrap items-center gap-3 text-xs text-foreground-700">
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-primary-500"></span> Có khách (${live.busy || 0})</span>
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-secondary-500"></span> Sẵn sàng (${live.free || 0})</span>
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-accent-500"></span> Bảo trì/Khóa (${live.blocked || 0})</span>
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-background-300"></span> Đóng/Ngưng (${live.closed || 0})</span>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 ${liveOwners.length >= 3 ? 'lg:grid-cols-3' : ''}">
      ${liveOwners.map((ow) => `
        <div class="rounded-lg border ${ow.busyNow > 0 ? 'border-primary-200 bg-primary-50/70' : 'border-background-200 bg-background-50'} p-3.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="truncate text-sm font-bold text-foreground-950">${esc(ow.name)}</p>
              <p class="truncate text-[11px] text-foreground-500">Chủ sân: ${esc(ow.ownerName)} · ${ow.activeCourts}/${ow.totalCourts} sân mở</p>
            </div>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${ow.busyNow > 0 ? 'bg-primary-100 text-primary-800' : (ow.status === 'active' ? 'bg-secondary-100 text-secondary-800' : 'bg-accent-100 text-accent-800')}">${ow.busyNow > 0 ? `${ow.busyNow} sân đang đá` : (ow.status === 'active' ? 'Sẵn sàng' : 'Tạm khóa')}</span>
          </div>
          <div class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground-600">
            <span><b class="text-primary-700">${ow.busyNow}</b> có khách</span>
            <span><b class="text-secondary-700">${ow.freeNow}</b> trống</span>
            <span><b class="text-accent-700">${ow.blockedNow}</b> khóa</span>
            <span class="ml-auto font-semibold text-foreground-800">Hôm nay: ${ow.todayBookings} đơn · <b class="text-primary-700">+${money(ow.todayPlatformRevenue)}</b> phí</span>
          </div>
          ${(ow.activeMatches || []).length ? `
            <div class="mt-2 space-y-1">
              ${ow.activeMatches.map((m) => `<p class="truncate rounded bg-white px-2 py-1 text-[11px] text-primary-800 border border-primary-200"><i class="ri-play-circle-fill mr-1"></i><b>${esc(m.courtName)}</b> (${esc(m.timeRange)}) · ${esc(m.customerName)}</p>`).join('')}
            </div>` : ''}
          <div class="mt-3 flex flex-wrap gap-1.5">
            ${canCourts ? `<a href="?tab=courts" class="${BTN_SM} flex-1 justify-center !py-1 !text-xs"><i class="ri-football-line"></i>Xem sân</a>` : ''}
            ${canPay ? `<button type="button" data-ov-payout-owner="${ow.id}" class="${BTN_SM_PRI} flex-1 justify-center !py-1 !text-xs"><i class="ri-exchange-dollar-line"></i>Đối soát</button>` : ''}
            ${canAcc ? `<a href="?tab=accounts&sub=owners" class="${BTN_SM} !py-1 !text-xs" title="Chi tiết chủ sân"><i class="ri-user-settings-line"></i></a>` : ''}
          </div>
        </div>`).join('') || '<p class="col-span-2 py-4 text-center text-xs text-foreground-500">Chưa có chủ sân nào trong hệ thống.</p>'}
    </div>
  </section>

  <!-- 4 thẻ KPI trọng tâm của Admin -->
  <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <a href="?tab=payments&sub=payouts" class="${CARD} p-4 transition-all hover:-translate-y-0.5 hover:border-primary-300">
      <div class="flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Doanh thu Admin (${rangeLabel})</span>
        <span class="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700">Phí ${commRate}%</span>
      </div>
      <p class="mt-2 font-heading text-2xl font-extrabold text-primary-700">${money(p.platformRevenue || 0)}</p>
      <div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Đã thu đối soát: <b class="text-foreground-800">${shortMoney(plat.settledCommission || 0)}</b></span>${growthBadge(p.platformRevenue || 0, pp.platformRevenue || 0)}
      </div>
      <p class="mt-1 truncate text-[11px] text-foreground-500">Từ ${shortMoney(onlineRev)} đơn online · GMV sàn ${shortMoney(p.revenue || 0)}</p>
    </a>

    <a href="?tab=accounts&sub=owners" class="${CARD} p-4 transition-all hover:-translate-y-0.5 hover:border-primary-300">
      <div class="flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Số chủ sân đối tác</span>
        <i class="ri-store-2-line text-base text-primary-600"></i>
      </div>
      <p class="mt-2 font-heading text-2xl font-extrabold text-foreground-950">${t.owners || 0} chủ sân</p>
      <div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>${t.activeCourts}/${t.courts} sân hoạt động</span>
        <span class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${(t.pendingOwnerRequests || 0) > 0 ? 'bg-accent-50 text-accent-700' : 'bg-primary-50 text-primary-700'}">${(t.pendingOwnerRequests || 0) > 0 ? `${t.pendingOwnerRequests} ĐK chờ duyệt` : `${t.activeOwners ?? t.owners ?? 0} đang mở`}</span>
      </div>
      <p class="mt-1 truncate text-[11px] text-foreground-500">${t.pendingCourts || 0} sân chờ duyệt · ${t.suspendedOwners || 0} chủ sân tạm khóa</p>
    </a>

    <a href="?tab=accounts" class="${CARD} p-4 transition-all hover:-translate-y-0.5 hover:border-primary-300">
      <div class="flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Khách hàng hệ thống</span>
        <i class="ri-user-3-line text-base text-primary-600"></i>
      </div>
      <p class="mt-2 font-heading text-2xl font-extrabold text-foreground-950">${t.customers || 0} khách</p>
      <div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>+${t.newCustomers ?? t.newUsers ?? 0} mới (${rangeLabel})</span>${growthBadge(t.newCustomers ?? t.newUsers ?? 0, t.prevNewCustomers ?? t.prevNewUsers ?? 0)}
      </div>
      <p class="mt-1 truncate text-[11px] text-foreground-500">Tổng ${t.users} TK (${t.owners || 0} chủ sân · ${t.admins || 0} admin)</p>
    </a>

    <a href="?tab=bookings" class="${CARD} p-4 transition-all hover:-translate-y-0.5 hover:border-primary-300">
      <div class="flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Đơn qua sàn (${rangeLabel})</span>
        <i class="ri-calendar-check-line text-base text-accent-500"></i>
      </div>
      <p class="mt-2 font-heading text-2xl font-extrabold text-foreground-950">${p.completed || 0} đơn</p>
      <div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-foreground-500">
        <span>Online ${onlinePct}% · ${d.statuses.pending || 0} chờ duyệt</span>${growthBadge(p.bookings || 0, pp.bookings || 0)}
      </div>
      <p class="mt-1 truncate text-[11px] text-foreground-500">GMV ${shortMoney(p.revenue || 0)} · TB ${shortMoney(avgPerOrder)}/đơn · Hủy ${p.cancelled || 0}</p>
    </a>
  </div>

  <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
    <div id="ov-chart-panel" class="rounded-2xl border border-background-200 bg-white p-5 md:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="font-heading text-base font-bold text-foreground-950">${f.metric === 'gmv' ? `Biểu đồ GMV toàn hệ thống (${rangeLabel})` : `Biểu đồ doanh thu Admin thu được (${rangeLabel})`}</h3>
          <p class="text-xs text-foreground-500">${f.metric === 'gmv' ? 'Tổng giá trị đơn đặt sân toàn sàn (bao gồm doanh thu chủ sân)' : `Phí nền tảng ${commRate}% thu từ đơn đặt online · Tách Bóng đá & Cầu lông`}</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex rounded-lg border border-background-200 bg-background-50 p-0.5 text-[11px]">
            ${[['platform', 'Phí sàn Admin'], ['gmv', 'GMV toàn sàn']].map(([mk, ml]) =>
              `<button type="button" data-ov-metric="${mk}" class="cursor-pointer rounded-md px-2 py-1 font-semibold transition-colors ${f.metric === mk ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-600 hover:text-foreground-900'}">${ml}</button>`
            ).join('')}
          </div>
          <div class="flex items-center gap-3 text-[11px] font-semibold text-foreground-600">
            <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full" style="background:#0B9664"></span>Bóng đá</span>
            <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full" style="background:#FF7A41"></span>Cầu lông</span>
          </div>
        </div>
      </div>

      <div class="relative mt-5">
        <div id="ov-tooltip" class="pointer-events-none absolute right-2 top-0 z-20 hidden rounded-lg border border-primary-300 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm">
          <p id="ov-tt-date" class="font-bold text-foreground-950"></p>
          <p id="ov-tt-money" class="mt-0.5 font-extrabold text-primary-600"></p>
          <p id="ov-tt-meta" class="text-[11px] text-foreground-500"></p>
        </div>
        <div class="w-full">${landingChartHtml(days, f.mode, maxRev, f.metric)}</div>
      </div>

      <div id="ov-chart-controls" class="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-background-200 pt-3.5">
        <div class="inline-flex rounded-lg border border-background-200 bg-background-50 p-1">
          ${[['line', 'ri-line-chart-line', 'Đường xu hướng'], ['combo', 'ri-funds-line', 'Kết hợp'], ['bar', 'ri-bar-chart-fill', 'Biểu đồ cột']].map(([m, ic, lb]) =>
            `<button type="button" data-ov-mode="${m}" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${f.mode === m ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-600 hover:bg-background-100'}"><i class="${ic} mr-1"></i>${lb}</button>`
          ).join('')}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex flex-wrap rounded-lg border border-background-200 bg-background-50 p-1">
            ${[['7d', '7 ngày'], ['30d', '30 ngày'], ['month', 'Tháng này'], ['custom', 'Tùy chỉnh ngày']].map(([k, lb]) =>
              `<button type="button" data-ov-range="${k}" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${f.range === k ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-600 hover:bg-background-100'}">${k === 'custom' ? '<i class="ri-calendar-event-line mr-1"></i>' : ''}${lb}</button>`
            ).join('')}
          </div>
          <button type="button" id="ov-refresh" class="${BTN_OUT} !px-3 !py-1.5 text-xs font-semibold" title="Làm mới dữ liệu"><i class="ri-refresh-line"></i></button>
        </div>
      </div>
      ${f.range === 'custom' ? `
        <form id="ov-custom-range" class="mt-2.5 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-xs">
          <span class="font-semibold text-foreground-600">Khoảng ngày:</span>
          <input type="date" id="ov-from" value="${esc(curFrom)}" class="${INPUT} !w-auto !py-1 !px-2 !text-xs">
          <span class="text-foreground-400">→</span>
          <input type="date" id="ov-to" value="${esc(curTo)}" class="${INPUT} !w-auto !py-1 !px-2 !text-xs">
          <button type="submit" class="${BTN_SM_PRI}"><i class="ri-check-line"></i>Áp dụng</button>
        </form>` : ''}
    </div>

    <div class="flex flex-col gap-5">
      <div class="rounded-2xl border border-background-200 bg-white p-5">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-heading text-base font-bold text-foreground-950">Dòng tiền Admin &amp; Đối soát</h3>
          <a href="?tab=payments&sub=payouts" class="text-xs font-bold text-primary-600 hover:underline">Đối soát →</a>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div class="rounded-lg bg-primary-50/70 px-3 py-2.5 border border-primary-200">
            <p class="text-[11px] text-foreground-500">Phí sàn tạm tính (${rangeLabel})</p>
            <p class="mt-1 font-heading text-sm font-extrabold text-primary-700">${money(p.platformRevenue || 0)}</p>
          </div>
          <div class="rounded-lg bg-background-50 px-3 py-2.5 border border-background-200">
            <p class="text-[11px] text-foreground-500">Đã thu qua đối soát (${plat.settledPayoutCount || 0})</p>
            <p class="mt-1 font-heading text-sm font-extrabold text-foreground-950">${money(plat.settledCommission || 0)}</p>
          </div>
          <div class="rounded-lg bg-background-50 px-3 py-2.5 border border-background-200">
            <p class="text-[11px] text-foreground-500">Phí chờ đối soát (${plat.pendingPayoutCount || 0})</p>
            <p class="mt-1 font-heading text-sm font-extrabold text-accent-700">${money(plat.pendingCommission || 0)}</p>
          </div>
          <div class="rounded-lg bg-background-50 px-3 py-2.5 border border-background-200">
            <p class="text-[11px] text-foreground-500">Chờ chuyển chủ sân</p>
            <p class="mt-1 font-heading text-sm font-extrabold text-foreground-900">${money(plat.pendingPayoutNet || 0)}</p>
          </div>
        </div>
        <div class="mt-3.5">
          <div class="flex h-2.5 overflow-hidden rounded-full bg-background-200">
            <div class="bg-primary-500 transition-all duration-500" style="width:${onlinePct}%"></div>
            <div class="bg-accent-400 transition-all duration-500" style="width:${counterPct}%"></div>
          </div>
          <div class="mt-2 flex items-center justify-between text-[11px] text-foreground-500">
            <span><b class="text-primary-700">Online (${p.onlineCount || 0} đơn):</b> ${shortMoney(onlineRev)}</span>
            <span><b class="text-foreground-700">Tại quầy (${p.counterCount || 0}):</b> ${shortMoney(counterRev)}</span>
          </div>
        </div>
      </div>

      <div class="flex-1 rounded-2xl border border-background-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-heading text-base font-bold text-foreground-950">Top chủ sân đóng góp (${rangeLabel})</h3>
          <a href="?tab=accounts&sub=owners" class="text-xs font-bold text-primary-600 hover:underline">Chủ sân →</a>
        </div>
        <div class="mt-3.5 space-y-2.5">
          ${(d.topOwners || []).map((o, i) => `
            <div class="flex items-center justify-between gap-2 rounded-lg bg-background-50 px-3 py-2 text-xs">
              <div class="flex min-w-0 items-center gap-2.5">
                <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${i === 0 ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-700'}">${i + 1}</span>
                <div class="min-w-0">
                  <p class="truncate font-semibold text-foreground-900">${esc(o.name)}</p>
                  <p class="text-[11px] text-foreground-500">${o.courtsCount} sân · ${o.bookingsCount} đơn · GMV ${shortMoney(o.gmv)}</p>
                </div>
              </div>
              <div class="shrink-0 text-right">
                <span class="block font-bold text-primary-700">+${money(o.platformRevenue)}</span>
                <span class="text-[10px] text-foreground-400">phí sàn</span>
              </div>
            </div>`).join('') || '<p class="py-4 text-center text-xs text-foreground-500">Chưa có chủ sân phát sinh giao dịch.</p>'}
        </div>
      </div>
    </div>
  </div>

  <!-- Khu xử lý nhanh giống bên Chủ sân + Tỷ lệ lấp đầy & Khung giờ -->
  <div id="ov-action-queues" class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
    <div class="space-y-5">
      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`Đơn đặt sân chờ xử lý toàn sàn <span class="ml-1 rounded-full bg-accent-50 px-2 py-0.5 text-[11px] text-accent-800">${(d.pendingBookingsList || []).length}</span>`, '<a href="?tab=bookings" class="text-xs font-semibold text-primary-700 hover:underline">Xem tất cả →</a>')}
        <div class="divide-y divide-background-200">
          ${(d.pendingBookingsList || []).length ? d.pendingBookingsList.map((b) => {
            const fee = b.source === 'online' ? Math.round((Number(b.totalPrice || 0) * commRate) / 100) : 0;
            return `<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <button type="button" data-ov-booking-pending="${esc(b.id)}" class="cursor-pointer font-mono font-bold text-primary-700 hover:underline">${esc(b.code)}</button>
                  <span class="truncate font-semibold text-foreground-900">${esc(b.customerName)}</span>
                  ${fee > 0 ? `<span class="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-bold text-primary-700">+${money(fee)} phí</span>` : ''}
                </div>
                <p class="mt-0.5 truncate text-[11px] text-foreground-500">${esc(b.courtName)} · ${dateText(b.date)} (${slotText(b)}) · <b class="text-foreground-800">${money(b.totalPrice)}</b></p>
              </div>
              ${canBook ? `<div class="flex shrink-0 items-center gap-1.5">
                <button type="button" data-ov-bk-reject="${esc(b.id)}" class="${BTN_SM}">Từ chối</button>
                <button type="button" data-ov-bk-approve="${esc(b.id)}" class="${BTN_SM_PRI}">Duyệt</button>
              </div>` : ''}
            </div>`;
          }).join('') : '<p class="px-4 py-5 text-center text-sm text-foreground-500">Không có đơn đặt sân nào đang chờ duyệt.</p>'}
        </div>
      </section>

      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`Đối soát &amp; Hồ sơ chờ Admin duyệt`, '<a href="?tab=payments&sub=payouts" class="text-xs font-semibold text-primary-700 hover:underline">Đối soát →</a>')}
        <div class="divide-y divide-background-200">
          ${(d.pendingPayoutsList || []).map((po) => `
            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-foreground-950"><span class="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-bold text-primary-700 mr-1.5">Đối soát</span>${esc(po.ownerName)} · ${esc(po.periodLabel)}</p>
                <p class="mt-0.5 text-[11px] text-foreground-500">Thực chuyển: <b class="text-foreground-900">${money(po.netAmount)}</b> · Phí sàn thu: <b class="text-primary-700">${money(po.commissionAmount)} (${po.commissionRate}%)</b></p>
              </div>
              ${canPay ? `<button type="button" data-ov-po-pay="${esc(po.id)}" class="${BTN_SM_PRI}"><i class="ri-check-double-line"></i>Xác nhận đã chuyển</button>` : ''}
            </div>`).join('')}
          ${(d.pendingOwnerReqList || []).map((req) => `
            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-foreground-950"><span class="rounded bg-accent-50 px-1.5 py-0.5 text-[10px] font-bold text-accent-700 mr-1.5">ĐK Chủ sân</span>${esc(req.businessName)}</p>
                <p class="mt-0.5 text-[11px] text-foreground-500">${esc(req.fullName)} · ${esc(req.phone || '—')} · ${esc(req.sportsLabel || req.sports || '')}</p>
              </div>
              ${canAcc ? `<div class="flex shrink-0 items-center gap-1.5">
                <button type="button" data-ov-or-reject="${esc(req.id)}" class="${BTN_SM}">Từ chối</button>
                <button type="button" data-ov-or-approve="${esc(req.id)}" class="${BTN_SM_PRI}">Duyệt</button>
              </div>` : ''}
            </div>`).join('')}
          ${(d.pendingCourtsList || []).map((ct) => `
            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-foreground-950"><span class="rounded bg-secondary-50 px-1.5 py-0.5 text-[10px] font-bold text-secondary-700 mr-1.5">Sân mới</span>${esc(ct.name)}</p>
                <p class="mt-0.5 text-[11px] text-foreground-500">Chủ sân: ${esc(ct.ownerName)} · ${esc(ct.sportLabel)} · ${esc(ct.area)}</p>
              </div>
              ${canCourts ? `<button type="button" data-ov-ct-approve="${esc(ct.id)}" class="${BTN_SM_PRI}">Duyệt mở sân</button>` : ''}
            </div>`).join('')}
          ${!(d.pendingPayoutsList || []).length && !(d.pendingOwnerReqList || []).length && !(d.pendingCourtsList || []).length
            ? '<p class="px-4 py-5 text-center text-sm text-foreground-500">Tất cả phiếu đối soát, hồ sơ chủ sân và sân mới đã được xử lý.</p>'
            : ''}
        </div>
      </section>

      <section class="${CARD} overflow-hidden flex flex-col">
        ${sectionTitle('Đơn đặt sân &amp; Giao dịch gần đây', '<a href="?tab=bookings" class="text-xs font-semibold text-primary-700 hover:underline">Xem tất cả →</a>')}
        ${(d.recentBookings || []).length ? table(['Mã đơn', 'Khách hàng · Sân', 'Trạng thái', 'Ngày chơi', '>Giá trị / Phí sàn'], (d.recentBookings || []).map((b) => {
          const fee = b.source === 'online' && b.status !== 'cancelled' ? Math.round((Number(b.totalPrice || 0) * commRate) / 100) : 0;
          return `<tr class="hover:bg-background-50/80">
            ${td(`<button type="button" data-ov-booking="${esc(b.id)}" class="cursor-pointer font-mono text-xs font-bold text-primary-700 hover:underline">${esc(b.code)}</button>`)}
            ${td(`<p class="font-medium text-foreground-900">${esc(b.customerName)}</p><p class="text-xs text-foreground-500">${esc(b.courtName)}</p>`)}
            ${td(statusBadge(b.status))}
            ${td(`<span class="text-xs whitespace-nowrap">${dateText(b.date)}<br><span class="text-foreground-400">${slotText(b)}</span></span>`)}
            ${td(`<b class="text-foreground-950">${money(b.totalPrice)}</b>${fee > 0 ? `<br><span class="text-[11px] font-semibold text-primary-700">+${money(fee)} phí</span>` : '<br><span class="text-[11px] text-foreground-400">Tại quầy / hủy</span>'}`, 'text-right')}
          </tr>`;
        }).join(''), 560) : '<p class="p-6 text-center text-sm text-foreground-500">Chưa có đơn đặt sân nào.</p>'}
      </section>
    </div>

    <div class="flex flex-col gap-4">
      <section class="${CARD}">
        ${sectionTitle('Tỷ lệ lấp đầy tuần này theo Chủ sân', `<span class="text-[11px] text-foreground-500">${dateText(live.weekStart)} – ${dateText(live.weekEnd)}</span>`)}
        <div class="space-y-3 p-4">
          ${liveOwners.map((ow) => `
            <div>
              <div class="flex justify-between text-xs">
                <span class="truncate font-medium text-foreground-800">${esc(ow.name)} <span class="text-foreground-400">(${ow.totalCourts} sân)</span></span>
                <span class="font-semibold text-foreground-950">${ow.weekOccupancy}% <span class="font-normal text-foreground-500">(${ow.weekBookedHours}h)</span></span>
              </div>
              <div class="mt-1.5 h-2 rounded-full bg-background-200"><div class="h-2 rounded-full bg-primary-500" style="width:${ow.weekOccupancy}%"></div></div>
            </div>`).join('') || '<p class="text-xs text-foreground-500">Chưa có dữ liệu tuần này.</p>'}
        </div>
      </section>

      <section class="${CARD}">
        ${sectionTitle(`Khung giờ đông khách (${rangeLabel})`, canRep ? '<a href="?tab=reports" class="text-xs font-semibold text-primary-700 hover:underline">Chi tiết →</a>' : '')}
        <div class="space-y-2 p-4 text-xs">
          ${peakSorted.slice(0, 5).map((ph, idx) => {
            const w = Math.max(ph.count > 0 ? 6 : 0, Math.round((Number(ph.count || 0) / maxPeakCnt) * 100));
            return `<div class="grid items-center gap-2" style="grid-template-columns:56px 1fr 44px">
              <span class="font-semibold ${idx === 0 && ph.count > 0 ? 'text-primary-700' : 'text-foreground-700'}">${esc(ph.label)}</span>
              <div class="h-2 overflow-hidden rounded-full bg-background-200"><div class="h-full rounded-full ${idx === 0 ? 'bg-primary-500' : 'bg-secondary-500'}" style="width:${w}%"></div></div>
              <span class="text-right font-bold text-foreground-900">${ph.count} lượt</span>
            </div>`;
          }).join('') || '<p class="text-xs text-foreground-500">Chưa có dữ liệu khung giờ.</p>'}
        </div>
      </section>

      <a href="?tab=moderation" class="${CARD} flex items-center gap-3.5 p-4 transition-all hover:border-accent-300">
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600"><i class="ri-alarm-warning-line text-xl"></i></span>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-medium text-foreground-500">Báo cáo, đánh giá &amp; liên hệ mới</p>
          <p class="font-heading text-base font-bold text-foreground-950">${issueCount} mục (${t.openReports || 0} khiếu nại · ${t.pendingReviews || 0} đánh giá · ${t.openContacts || 0} liên hệ)</p>
        </div>
        <i class="ri-arrow-right-s-line text-foreground-400"></i>
      </a>

      <section class="${CARD} flex-1">
        ${sectionTitle('Thao tác quản trị gần đây', PAGE.access.allowed.includes('settings') ? '<a href="?tab=settings&sub=audit" class="text-xs font-semibold text-primary-700 hover:underline">Xem nhật ký</a>' : '')}
        <ul class="divide-y divide-background-200">${(d.recentAudit || []).slice(0, 4).map((a) => `<li class="flex items-start gap-2.5 px-4 py-2.5"><span class="mt-1.5 h-2 w-2 shrink-0 rounded-full ${lvl[a.level] || 'bg-secondary-500'}"></span><div class="min-w-0"><p class="truncate text-xs"><b>${esc(a.actor)}</b> · ${esc(a.action)}</p><p class="truncate text-[11px] text-foreground-500">${esc(a.target)}</p></div></li>`).join('')}</ul>
      </section>
    </div>
  </div>`;

  const root = main();
  if (savedScrollY > 0 || savedCtrlTop !== null) {
    const newCtrl = root.querySelector('#ov-chart-controls');
    const nextTop = newCtrl ? newCtrl.getBoundingClientRect().top : null;
    const targetY = savedCtrlTop !== null && nextTop !== null
      ? Math.max(0, savedScrollY + (nextTop - savedCtrlTop))
      : savedScrollY;
    window.scrollTo(0, targetY);
    requestAnimationFrame(() => window.scrollTo(0, targetY));
  }
  const tt = root.querySelector('#ov-tooltip');
  const ttDate = root.querySelector('#ov-tt-date');
  const ttMoney = root.querySelector('#ov-tt-money');
  const ttMeta = root.querySelector('#ov-tt-meta');
  root.querySelectorAll('[data-ov-idx]').forEach((el) => {
    const item = days[Number(el.dataset.ovIdx)];
    if (!item || !tt) return;
    el.addEventListener('mouseenter', () => {
      ttDate.textContent = dateText(item.date);
      if (f.metric === 'gmv') {
        ttMoney.textContent = `GMV toàn sàn: ${money(item.revenue || 0)} (${item.okCount || 0} đơn)`;
        ttMeta.textContent = `Bóng đá ${money(item.footballRevenue || 0)} · Cầu lông ${money(item.badmintonRevenue || 0)} · Phí Admin: ${money(item.platformRevenue || 0)}`;
      } else {
        ttMoney.textContent = `Phí sàn Admin: ${money(item.platformRevenue || 0)} (${item.onlineCount || 0} đơn online)`;
        ttMeta.textContent = `Bóng đá +${money(item.footballPlatformRevenue || 0)} · Cầu lông +${money(item.badmintonPlatformRevenue || 0)} · GMV: ${money(item.revenue || 0)}`;
      }
      tt.classList.remove('hidden');
    });
    el.addEventListener('mouseleave', () => tt.classList.add('hidden'));
  });

  root.querySelectorAll('[data-ov-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.ovMode;
      if (m && m !== f.mode) { f.mode = m; render(); }
    });
  });
  root.querySelectorAll('[data-ov-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mk = btn.dataset.ovMetric;
      if (mk && mk !== f.metric) { f.metric = mk; render(); }
    });
  });
  root.querySelectorAll('[data-ov-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = btn.dataset.ovRange;
      if (!r) return;
      if (r === 'custom') {
        f.range = 'custom';
        if (!f.from) f.from = curFrom;
        if (!f.to) f.to = curTo;
        render();
        return;
      }
      if (r !== f.range) { f.range = r; render(); }
    });
  });
  root.querySelector('#ov-custom-range')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fv = root.querySelector('#ov-from')?.value || '';
    const tv = root.querySelector('#ov-to')?.value || '';
    if (!fv || !tv) return toast('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.', 'error');
    if (fv > tv) return toast('Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'error');
    f.range = 'custom';
    f.from = fv;
    f.to = tv;
    delete C[`overview_custom_${f.from}_${f.to}`];
    render();
  });
  root.querySelector('#ov-refresh')?.addEventListener('click', () => {
    delete C[cacheKey];
    render();
  });

  root.querySelector('#ov-qa-add-owner')?.addEventListener('click', async () => {
    try {
      const accData = await get('accounts', 'accounts');
      accountForm(accData, null, 'owner');
    } catch (err) { toast(err.message, 'error'); }
  });
  root.querySelector('#ov-qa-payout')?.addEventListener('click', () => openQuickPayoutModal(0));
  root.querySelectorAll('[data-ov-payout-owner]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickPayoutModal(Number(btn.dataset.ovPayoutOwner || 0)));
  });

  const reloadOverviewAll = async () => {
    Object.keys(C).forEach((k) => { if (k.startsWith('overview_')) delete C[k]; });
    delete C.bookings; delete C.payouts; delete C.owner_requests; delete C.courts;
    await refreshAdminOverviewBadges();
    render();
  };

  root.querySelectorAll('[data-ov-bk-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (await run(api('admin', 'booking_status', { id: btn.dataset.ovBkApprove, status: 'confirmed' }), 'Đã duyệt đơn đặt sân.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-bk-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reason = await askNote('Từ chối đơn đặt sân', 'Lý do từ chối (gửi cho khách hàng)', { required: true, confirm: 'Từ chối đơn', danger: true });
      if (reason && await run(api('admin', 'booking_status', { id: btn.dataset.ovBkReject, status: 'cancelled', reason }), 'Đã từ chối đơn đặt sân.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-po-pay]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const note = await askNote('Xác nhận đã chuyển tiền chủ sân', 'Mã tham chiếu / ghi chú chuyển khoản (không bắt buộc)', { confirm: 'Xác nhận đã chuyển' });
      if (note !== null && await run(api('admin', 'payout_transfer', { id: btn.dataset.ovPoPay, note }), 'Đã xác nhận chuyển tiền và gửi thông báo cho chủ sân.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-or-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (await run(api('admin', 'owner_request_review', { id: btn.dataset.ovOrApprove, decision: 'approve', note: 'Admin phê duyệt tại Tổng quan' }), 'Đã duyệt đăng ký chủ sân và tự động khởi tạo sân.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-or-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reason = await askNote('Từ chối đăng ký chủ sân', 'Ghi rõ lý do từ chối (tối thiểu 5 ký tự)', { required: true, confirm: 'Từ chối hồ sơ', danger: true });
      if (reason && await run(api('admin', 'owner_request_review', { id: btn.dataset.ovOrReject, decision: 'reject', note: reason }), 'Đã từ chối hồ sơ đăng ký chủ sân.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-ct-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (await run(api('admin', 'court_status', { id: btn.dataset.ovCtApprove, status: 'active' }), 'Đã duyệt mở sân hoạt động.')) await reloadOverviewAll();
    });
  });
  root.querySelectorAll('[data-ov-booking]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = (d.recentBookings || []).find((x) => x.id === btn.dataset.ovBooking);
      if (b) bookingDetail(b);
    });
  });
  root.querySelectorAll('[data-ov-booking-pending]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = (d.pendingBookingsList || []).find((x) => x.id === btn.dataset.ovBookingPending);
      if (b) bookingDetail(b);
    });
  });
}

// =====================================================================
// TÀI KHOẢN & PHÂN QUYỀN
// =====================================================================
function accountForm(d, user = null, defaultRole = 'customer') {
              const u = user || { id: 0, fullName: '', email: '', phone: '', address: '', role: defaultRole, businessName: '', status: 'active', adminRole: '' };
              const isEdit = Boolean(u.id);

              const m = modal(
                isEdit ? `<span class="flex items-center gap-2"><i class="ri-user-settings-line text-lg text-primary-600"></i> Sửa tài khoản: <b>${esc(u.fullName || u.email)}</b></span>` : '<span class="flex items-center gap-2"><i class="ri-user-add-line text-lg text-primary-600"></i> Thêm tài khoản mới</span>',
                `<form class="space-y-3.5" id="form-account">
       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Họ và tên <span class="text-accent-600">*</span></label>
           <input name="fullName" value="${esc(u.fullName)}" class="${INPUT}" placeholder="Nguyễn Văn A" required>
         </div>
         <div>
           <label class="${LABEL}">Email đăng nhập <span class="text-accent-600">*</span></label>
           <input type="email" name="email" value="${esc(u.email)}" class="${INPUT}" placeholder="user@bmt24h.vn" required>
         </div>
       </div>

       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Số điện thoại</label>
           <input type="tel" name="phone" value="${esc(u.phone)}" class="${INPUT}" placeholder="0912 345 678">
         </div>
         <div>
           <label class="${LABEL}">${isEdit ? 'Đổi mật khẩu mới' : 'Mật khẩu khởi tạo <span class="text-accent-600">*</span>'}</label>
           <input type="password" name="password" class="${INPUT}" placeholder="${isEdit ? 'Để trống nếu giữ nguyên mật khẩu cũ' : 'Tối thiểu 6 ký tự'}" value="${isEdit ? '' : '123456'}">
           ${!isEdit ? '<p class="text-[11px] text-foreground-500 mt-1">Mặc định gợi ý: <b>123456</b></p>' : ''}
         </div>
       </div>

       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Vai trò</label>
           <select name="role" id="ac-form-role" class="${INPUT}">
             ${Object.entries(ROLE).map(([k, l]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${l}</option>`).join('')}
           </select>
         </div>
         <div>
           <label class="${LABEL}">Trạng thái</label>
           <select name="status" class="${INPUT}">
             <option value="active" ${u.status === 'active' ? 'selected' : ''}>Hoạt động</option>
             <option value="suspended" ${u.status === 'suspended' ? 'selected' : ''}>Tạm khóa</option>
           </select>
         </div>
       </div>

       <div id="ac-form-business-wrap" class="${u.role === 'owner' ? '' : 'hidden'}">
         <label class="${LABEL}">Tên cơ sở / Sân kinh doanh</label>
         <input name="businessName" value="${esc(u.businessName)}" class="${INPUT}" placeholder="Ví dụ: Hưng Sport BMT, Lộc Sport...">
       </div>

       <div id="ac-form-arole-wrap" class="${u.role === 'admin' ? '' : 'hidden'}">
         <label class="${LABEL}">Bộ quyền quản trị</label>
         <select name="adminRole" class="${INPUT}">
           <option value="">Toàn quyền (mặc định)</option>
           ${d.roles.map((r) => `<option value="${r.key}" ${u.adminRole === r.key ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
         </select>
       </div>

       <div>
         <label class="${LABEL}">Địa chỉ liên hệ</label>
         <input name="address" value="${esc(u.address)}" class="${INPUT}" placeholder="Số nhà, đường, phường, TP. Buôn Ma Thuột">
       </div>
     </form>`,
                `<button type="button" data-close class="${BTN_OUT}">Hủy</button>
     <button type="button" data-ok class="${BTN_SM_PRI} !px-4 !py-2"><i class="ri-save-line"></i> ${isEdit ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button>`,
                'max-w-xl'
              );

              const form = m.el.querySelector('#form-account');
              const roleSelect = m.el.querySelector('#ac-form-role');
              const bizWrap = m.el.querySelector('#ac-form-business-wrap');
              const aroleWrap = m.el.querySelector('#ac-form-arole-wrap');

              roleSelect.addEventListener('change', () => {
                bizWrap.classList.toggle('hidden', roleSelect.value !== 'owner');
                aroleWrap.classList.toggle('hidden', roleSelect.value !== 'admin');
              });

              m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
                const fn = form.fullName.value.trim();
                const em = form.email.value.trim();
                const pw = form.password.value;
                if (fn.length < 2) return toast('Vui lòng nhập họ và tên đầy đủ.', 'error');
                if (!em.includes('@')) return toast('Vui lòng nhập email hợp lệ.', 'error');
                if (!isEdit && pw.length < 6) return toast('Mật khẩu tạo mới cần ít nhất 6 ký tự.', 'error');
                if (isEdit && pw && pw.length < 6) return toast('Mật khẩu mới cần ít nhất 6 ký tự.', 'error');

                setBusy(e.currentTarget, true, 'Đang lưu...');
                const payload = {
                  id: u.id,
                  fullName: fn,
                  email: em,
                  phone: form.phone.value.trim(),
                  password: pw,
                  role: form.role.value,
                  status: form.status.value,
                  businessName: form.businessName ? form.businessName.value.trim() : '',
                  adminRole: form.adminRole ? form.adminRole.value : '',
                  address: form.address.value.trim(),
                };

                delete C.owners;
                delete C.accounts;
                const ok = await run(
                  () => api('admin', 'account_save', payload),
                  isEdit ? 'Đã cập nhật thông tin tài khoản.' : 'Đã tạo tài khoản mới thành công.',
                  PAGE.tab === 'owners' ? 'owners' : 'accounts'
                );
                if (ok) m.close();
                else setBusy(e.currentTarget, false);
              });
            }

function roleForm(d, role = null) {
              const r = role || { key: '', name: '', description: '', permissions: ['overview'] };
              const m = modal(
                role ? `Sửa bộ quyền: ${esc(r.name)}` : 'Tạo bộ quyền mới',
                `<form class="space-y-3"><div><label class="${LABEL}">Tên bộ quyền</label><input name="name" value="${esc(r.name)}" class="${INPUT}" placeholder="Biên tập viên nội dung"></div>
     <div><label class="${LABEL}">Mô tả</label><input name="description" value="${esc(r.description)}" class="${INPUT}"></div>
     <div><p class="${LABEL}">Mục được phép truy cập</p><div class="grid grid-cols-1 gap-2 sm:grid-cols-2">${d.modules.map((mo) => `<label class="flex cursor-pointer items-start gap-2 rounded-md border border-background-200 p-2.5 text-sm hover:border-primary-300"><input type="checkbox" name="perm" value="${mo.key}" ${r.permissions.includes(mo.key) || r.key === 'super_admin' ? 'checked' : ''} ${r.key === 'super_admin' ? 'disabled' : ''} class="mt-0.5 accent-primary-500"><span><b class="flex items-center gap-1"><i class="${mo.icon}"></i>${mo.label}${mo.danger ? ' <span class="text-[10px] text-accent-700">nhạy cảm</span>' : ''}</b><span class="text-xs text-foreground-500">${mo.description}</span></span></label>`).join('')}</div></div></form>`,
                `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu bộ quyền</button>`,
                'max-w-2xl',
              );
              m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
                const f = m.el.querySelector('form');
                setBusy(e.currentTarget, true, 'Đang lưu...');
                if (await run(() => api('admin', 'role_save', { key: r.key, name: f.name.value, description: f.description.value, permissions: [...f.querySelectorAll('[name=perm]:checked')].map((i) => i.value) }), 'Đã lưu bộ quyền.', 'accounts')) m.close();
                else setBusy(e.currentTarget, false);
              });
            }

async function triggerImpersonate(targetId) {
              const d = await get('accounts', 'accounts');
              const u = d.users.find((x) => x.id === Number(targetId));
              if (!u) return;
              const ok = await confirmBox({
                title: 'Khởi tạo phiên Ghost Login?',
                icon: 'ri-spy-line',
                message: `Bạn sắp đăng nhập danh nghĩa tài khoản: <b>${esc(u.fullName || u.email)}</b> (${ROLE[u.role]}).<br><br><span class="text-xs text-foreground-500 leading-relaxed">Bạn sẽ trải nghiệm đúng góc nhìn và dữ liệu của người dùng này để kiểm tra hoặc hỗ trợ kỹ thuật. Mọi thao tác trong phiên đều được ghi vào nhật ký kiểm toán.</span>`,
                confirmText: 'Bắt đầu Giả lập'
              });
              if (!ok) return;

              const res = await run(
                () => api('admin', 'impersonate', { id: targetId }),
                'Đang khởi tạo phiên Ghost Login...',
                null
              );
              if (res && res.redirect) {
                window.location.href = res.redirect;
              }
            }

async function showAccountDetailModal(userId) {
              try {
                const data = await api('admin', 'account_detail', { id: Number(userId) });
                const u = data.user;
                const isOwner = u.role === 'owner';
                const isSuspended = u.status === 'suspended';

                const m = modal(
                  `<div class="flex items-center gap-3">
         <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-700 text-sm font-bold text-white shadow-sm">
           ${esc((u.fullName || u.email).slice(0, 2).toUpperCase())}
         </span>
         <div class="min-w-0">
           <p class="truncate font-heading font-extrabold text-foreground-950">${esc(u.fullName || 'Chưa đặt tên')} <span class="text-xs font-normal text-foreground-500">(#${u.id})</span></p>
           <p class="truncate text-xs text-foreground-500">${esc(u.email)}</p>
         </div>
       </div>`,
                  `<div class="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
         <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
           <div class="rounded-lg border border-background-200 bg-background-50 p-3 text-center">
             <p class="text-[11px] font-bold uppercase tracking-wider text-foreground-500">Vai trò</p>
             <p class="mt-1 text-sm font-extrabold text-foreground-900">${ROLE[u.role]}</p>
           </div>
           <div class="rounded-lg border border-background-200 bg-background-50 p-3 text-center">
             <p class="text-[11px] font-bold uppercase tracking-wider text-foreground-500">Trạng thái</p>
             <p class="mt-1 text-xs font-bold ${isSuspended ? 'text-accent-700' : 'text-primary-700'}">${isSuspended ? 'Tạm khóa' : 'Hoạt động'}</p>
           </div>
           <div class="rounded-lg border border-background-200 bg-background-50 p-3 text-center">
             <p class="text-[11px] font-bold uppercase tracking-wider text-foreground-500">${isOwner ? 'Cơ sở & Sân' : 'Tổng số đơn'}</p>
             <p class="mt-1 text-sm font-extrabold text-foreground-900">${isOwner ? data.courts.length + ' sân' : data.totalBookings + ' đơn'}</p>
           </div>
           <div class="rounded-lg border border-background-200 bg-background-50 p-3 text-center">
             <p class="text-[11px] font-bold uppercase tracking-wider text-foreground-500">${isOwner ? 'Doanh thu sân' : 'Tổng chi tiêu'}</p>
             <p class="mt-1 text-sm font-extrabold text-primary-700">${money(isOwner ? data.ownerRevenue : data.totalSpent)}</p>
           </div>
         </div>

         <div class="rounded-lg border border-background-200 p-3.5 text-xs space-y-1.5 bg-background-50/50">
           <p><span class="font-semibold text-foreground-500 inline-block w-28">Số điện thoại:</span> ${data.phone ? `<a href="tel:${esc(data.phone)}" class="font-semibold text-primary-700 hover:underline">${esc(data.phone)}</a>` : '<span class="text-foreground-400 italic">Chưa cập nhật</span>'}</p>
           <p><span class="font-semibold text-foreground-500 inline-block w-28">Địa chỉ:</span> <span class="text-foreground-800">${esc(data.address || 'Chưa cập nhật')}</span></p>
           <p><span class="font-semibold text-foreground-500 inline-block w-28">Ngày đăng ký:</span> <span class="text-foreground-800">${formatDateTime(u.createdAt)}</span></p>
           ${u.businessName ? `<p><span class="font-semibold text-foreground-500 inline-block w-28">Tên cơ sở:</span> <b class="text-secondary-700">${esc(u.businessName)}</b></p>` : ''}
         </div>

         ${isOwner && data.courts.length ? `
           <div>
             <h4 class="text-xs font-bold uppercase tracking-wider text-foreground-500 mb-2">Sân sở hữu (${data.courts.length})</h4>
             <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
               ${data.courts.map(c => `
                 <div class="rounded-md border border-background-200 p-2.5 text-xs flex justify-between items-center bg-white">
                   <div class="min-w-0 pr-2">
                     <p class="font-semibold truncate text-foreground-900">${esc(c.name)}</p>
                     <p class="text-foreground-500 text-[11px] truncate">${esc(c.sport_label)} · ${esc(c.area)}</p>
                   </div>
                   <div class="text-right shrink-0">
                     <span class="rounded px-1.5 py-0.5 text-[10px] font-bold ${c.status === 'active' ? 'bg-primary-50 text-primary-700' : 'bg-background-200 text-foreground-600'}">${c.status === 'active' ? 'Hoạt động' : 'Tạm dừng'}</span>
                     <p class="text-[11px] text-foreground-500 mt-0.5">${c.rating}⭐ (${c.review_count})</p>
                   </div>
                 </div>
               `).join('')}
             </div>
           </div>
         ` : ''}

         <div>
           <h4 class="text-xs font-bold uppercase tracking-wider text-foreground-500 mb-2">Đơn đặt sân gần đây</h4>
           ${data.recentBookings.length ? `
             <div class="divide-y divide-background-200 border border-background-200 rounded-lg overflow-hidden text-xs bg-white">
               ${data.recentBookings.map(b => `
                 <div class="p-2.5 flex items-center justify-between gap-2 hover:bg-background-50">
                   <div class="min-w-0">
                     <p class="font-semibold"><span class="font-mono text-foreground-950">${esc(b.code)}</span> · <span>${esc(b.courtName)}</span></p>
                     <p class="text-[11px] text-foreground-500">${b.date} (${b.startSlot} - ${b.endSlot})</p>
                   </div>
                   <div class="text-right shrink-0">
                     <p class="font-bold text-primary-700">${money(b.totalPrice)}</p>
                     <span class="inline-block mt-0.5">${statusBadge(b.status)}</span>
                   </div>
                 </div>
               `).join('')}
             </div>
           ` : '<p class="text-xs text-foreground-400 italic">Chưa có đơn đặt sân nào.</p>'}
         </div>

         <div>
           <h4 class="text-xs font-bold uppercase tracking-wider text-foreground-500 mb-2">Nhật ký kiểm toán liên quan</h4>
           ${data.auditLogs.length ? `
             <div class="space-y-1.5 text-xs">
               ${data.auditLogs.map(l => `
                 <div class="rounded-md bg-background-100 p-2.5 flex items-start gap-2.5">
                   <i class="ri-history-line mt-0.5 text-foreground-400 text-sm"></i>
                   <div class="min-w-0 flex-1">
                     <p class="font-medium"><b>${esc(l.actor)}</b>: ${esc(l.action)}</p>
                     ${l.detail ? `<p class="text-[11px] text-foreground-600 mt-0.5">${esc(l.detail)}</p>` : ''}
                     <p class="text-[10px] text-foreground-400 mt-1">${formatDateTime(l.createdAt)}</p>
                   </div>
                 </div>
               `).join('')}
             </div>
           ` : '<p class="text-xs text-foreground-400 italic">Chưa có thao tác kiểm toán nào.</p>'}
         </div>
       </div>`,
                  `<button type="button" data-close class="${BTN_OUT}">Đóng</button>
       ${u.id !== PAGE.data?.me ? `
         <button type="button" data-modal-impersonate="${u.id}" class="${BTN_SM_PRI} !bg-secondary-700 hover:!bg-secondary-800 !px-3 !py-2 text-xs">
           <i class="ri-spy-line"></i> Ghost Login vào tài khoản này
         </button>
       ` : ''}`,
                  'max-w-2xl'
                );

                m.el.querySelector('[data-modal-impersonate]')?.addEventListener('click', async () => {
                  m.close();
                  await triggerImpersonate(u.id);
                });
              } catch (err) {
                toast(err.message, 'error');
              }
            }

/** Khối "Yêu cầu đăng ký chủ sân" ở đầu mục Tài khoản */
function ownerRequestsBlock(reqs, showAll) {
              const RS = { pending: ['Chờ duyệt', 'bg-accent-100 text-accent-800'], approved: ['Đã duyệt', 'bg-primary-50 text-primary-700'], rejected: ['Từ chối', 'bg-background-200 text-foreground-700'] };
              const pending = reqs.filter((r) => r.status === 'pending');
              const list = showAll
                ? [...reqs].sort((a, b) => Number(a.status !== 'pending') - Number(b.status !== 'pending'))
                : pending;
              return `<section class="${CARD} mb-5 ${pending.length ? 'border-accent-300' : ''}">
    ${sectionTitle(`<i class="ri-store-2-line text-accent-600"></i> Yêu cầu đăng ký chủ sân ${pending.length ? `<span class="ml-1 rounded-full bg-accent-500 px-2 py-0.5 text-[11px] text-white">${pending.length} chờ duyệt</span>` : ''}`,
                reqs.length > pending.length ? `<button type="button" data-or-all class="text-xs font-semibold text-primary-700">${showAll ? 'Chỉ xem chờ duyệt' : `Xem cả đã xử lý (${reqs.length - pending.length})`}</button>` : '')}
    ${list.length ? `<div class="divide-y divide-background-200">${list.map((r) => `<div class="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-start md:justify-between">
      <div class="min-w-0">
        <p class="flex flex-wrap items-center gap-2 font-semibold text-foreground-950">${esc(r.businessName)} <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${RS[r.status][1]}">${RS[r.status][0]}</span></p>
        <p class="mt-1 text-xs text-foreground-600"><i class="ri-user-line"></i> ${esc(r.contactName)} · <a href="tel:${esc(r.phone)}" class="text-primary-700">${esc(r.phone)}</a> · ${esc(r.email)}</p>
        <p class="mt-0.5 text-xs text-foreground-600"><i class="ri-map-pin-line"></i> ${esc(r.address)} · ${esc(r.sportsLabel)} · ${r.courtCount} sân</p>
        ${r.note ? `<p class="mt-2 rounded bg-background-100 px-2.5 py-1.5 text-xs text-foreground-700">${esc(r.note)}</p>` : ''}
        ${r.images && r.images.length ? `
          <div class="mt-2.5">
            <p class="text-xs font-semibold text-foreground-700 flex items-center gap-1 mb-1.5"><i class="ri-image-line text-primary-600"></i> Ảnh bao quát sân (${r.images.length} ảnh):</p>
            <div class="flex flex-wrap gap-2">
              ${r.images.map((img) => {
                  const src = img.startsWith('http') ? img : url(img);
                  return `
                  <a href="${esc(src)}" target="_blank" rel="noopener" class="group relative block h-14 w-20 overflow-hidden rounded-md border border-background-200 bg-background-100 shadow-sm transition-transform hover:scale-105" title="Bấm xem ảnh gốc">
                    <img src="${esc(src)}" alt="Ảnh sân" class="h-full w-full object-cover">
                    <span class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity"><i class="ri-zoom-in-line"></i></span>
                  </a>
                `;
                }).join('')}
            </div>
          </div>
        ` : ''}
        ${r.adminNote || r.reviewedBy ? `<p class="mt-1.5 text-[11px] text-foreground-500">${r.reviewedBy ? `Xử lý bởi ${esc(r.reviewedBy)} · ${formatDateTime(r.reviewedAt)}` : ''}${r.adminNote ? ` — ${esc(r.adminNote)}` : ''}</p>` : ''}
        <p class="mt-1 text-[11px] text-foreground-400">Gửi lúc ${formatDateTime(r.createdAt)}</p>
      </div>
      ${r.status === 'pending' ? `<div class="flex shrink-0 gap-1.5"><button type="button" data-or-reject="${r.id}" class="${BTN_SM}"><i class="ri-close-line"></i>Từ chối</button><button type="button" data-or-approve="${r.id}" class="${BTN_SM_PRI}"><i class="ri-check-line"></i>Duyệt làm chủ sân</button></div>` : ''}
    </div>`).join('')}</div>` : '<p class="px-4 py-5 text-sm text-foreground-500">Không có yêu cầu nào đang chờ duyệt.</p>'}
  </section>`;
            }

async function renderAccounts() {
              const d = await get('accounts', 'accounts');
              const reqs = await get('ownerReq', 'owner_requests');
              const f = filter('accounts', { role: 'all', status: 'all', q: '', page: 1 });
              const q = f.q.toLowerCase();
              const list = d.users.filter((u) => f.role === 'all' || u.role === f.role).filter((u) => f.status === 'all' || u.status === f.status).filter((u) => !q || `${u.fullName} ${u.email} ${u.phone} ${u.businessName}`.toLowerCase().includes(q));
              const roleName = (k) => (d.roles.find((r) => r.key === k) || {}).name || 'Toàn quyền (mặc định)';
              const isSuper = PAGE.access.roleKey === 'super_admin';

              const pageSize = 10;
              const total = list.length;
              const totalPages = Math.max(1, Math.ceil(total / pageSize));
              f.page = Math.min(Math.max(1, f.page || 1), totalPages);
              const pagedList = list.slice((f.page - 1) * pageSize, f.page * pageSize);
              const fromIdx = total > 0 ? (f.page - 1) * pageSize + 1 : 0;
              const toIdx = Math.min(f.page * pageSize, total);

              actions().innerHTML = `
    <button type="button" id="ac-new" class="${BTN_SM_PRI} !px-3.5 !py-2 text-xs font-semibold">
      <i class="ri-user-add-line text-sm"></i> Thêm tài khoản
    </button>
    <button type="button" id="ac-csv" class="${BTN_OUT} !px-3.5 !py-2 text-xs font-semibold">
      <i class="ri-file-excel-2-line text-sm"></i> Xuất danh sách
    </button>
  `;
              actions().querySelector('#ac-new').onclick = () => accountForm(d);
              actions().querySelector('#ac-csv').onclick = () => downloadCsv([['Họ tên', 'Email', 'Điện thoại', 'Vai trò', 'Trạng thái', 'Ngày tạo'], ...list.map((u) => [u.fullName, u.email, u.phone, ROLE[u.role], u.status === 'active' ? 'Hoạt động' : 'Tạm khóa', (u.createdAt || '').slice(0, 10)])], `tai-khoan-${TODAY}.csv`);

              main().innerHTML = `
  ${ownerRequestsBlock(reqs, f.orAll)}
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-user-line', 'Khách hàng', d.users.filter((u) => u.role === 'customer').length)}
    ${statCard('ri-store-2-line', 'Chủ sân', d.users.filter((u) => u.role === 'owner').length, '', 'secondary')}
    ${statCard('ri-shield-user-line', 'Quản trị viên', d.users.filter((u) => u.role === 'admin').length, '', 'neutral')}
    ${statCard('ri-lock-line', 'Đang bị khóa', d.users.filter((u) => u.status === 'suspended').length, '', 'accent')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ...Object.entries(ROLE)].map(([k, l]) => `<button type="button" data-role-f="${k}" class="${chip(f.role === k)}">${l}</button>`).join('')}<span class="mx-1 w-px bg-background-300"></span>${[['all', 'Mọi trạng thái'], ['active', 'Hoạt động'], ['suspended', 'Tạm khóa']].map(([k, l]) => `<button type="button" data-status-f="${k}" class="${chip(f.status === k)}">${l}</button>`).join('')}</div>
  <div class="mb-4">${search('ac-q', f.q, 'Tìm theo tên, email, số điện thoại, tên cơ sở...')}</div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Tài khoản', 'Vai trò', 'Bộ quyền quản trị', 'Hoạt động', 'Trạng thái', '>Thao tác'], pagedList.map((u) => {
                const me = u.id === d.me;
                return `<tr class="${u.status === 'suspended' ? 'bg-accent-50/40' : ''}">
      ${td(`<p class="font-semibold">${esc(u.fullName || '—')} ${me ? '<span class="rounded bg-primary-50 px-1.5 text-[10px] text-primary-700">Bạn</span>' : ''}</p><p class="text-xs text-foreground-500">${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</p>${u.businessName && u.role === 'owner' ? `<p class="text-xs text-secondary-700">${esc(u.businessName)}</p>` : ''}`)}
      ${td(`<select data-role="${u.id}" ${me ? 'disabled' : ''} class="rounded-md border border-background-300 bg-white px-2 py-1.5 text-xs font-semibold text-foreground-900">${Object.entries(ROLE).map(([k, l]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${td(u.role === 'admin' ? `<select data-arole="${u.id}" class="max-w-[180px] rounded-md border border-background-300 bg-white px-2 py-1.5 text-xs text-foreground-900">${`<option value="">Toàn quyền (mặc định)</option>`}${d.roles.map((r) => `<option value="${r.key}" ${u.adminRole === r.key ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>` : '<span class="text-xs text-foreground-400">—</span>')}
      ${td(`<span class="text-xs text-foreground-600">${u.role === 'owner' ? `${u.courtCount} sân` : `${u.bookingCount} đơn`}<br>Từ ${dateText((u.createdAt || '').slice(0, 10))}</span>`)}
      ${td(u.status === 'active' ? '<span class="rounded-full bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700">Hoạt động</span>' : '<span class="rounded-full bg-accent-100 px-2 py-1 text-[11px] font-semibold text-accent-800">Tạm khóa</span>')}
      ${td(`<div class="flex items-center justify-end gap-1.5">
        <button type="button" data-detail="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-background-300 bg-white px-2 text-xs font-semibold text-foreground-700 hover:bg-background-100 hover:text-foreground-950 transition-colors" title="Xem chi tiết & lịch sử">
          <i class="ri-eye-line text-sm"></i> Chi tiết
        </button>
        <button type="button" data-edit="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-background-300 bg-white px-2 text-xs font-semibold text-foreground-700 hover:bg-background-100 hover:text-foreground-950 transition-colors" title="Chỉnh sửa tài khoản">
          <i class="ri-edit-line text-sm"></i> Sửa
        </button>
        ${!me ? `
          <button type="button" data-impersonate="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-secondary-300 bg-secondary-50 px-2 text-xs font-semibold text-secondary-800 hover:bg-secondary-100 transition-colors" title="Đăng nhập danh nghĩa (Ghost Login)">
            <i class="ri-spy-line text-sm"></i> Giả lập
          </button>
          ${u.status === 'active' ? `
            <button type="button" data-lock="${u.id}" class="${BTN_SM_DANGER}" title="Tạm khóa tài khoản">
              <i class="ri-lock-line"></i> Khóa
            </button>
          ` : `
            <button type="button" data-unlock="${u.id}" class="${BTN_SM}" title="Mở khóa tài khoản">
              <i class="ri-lock-unlock-line"></i> Mở khóa
            </button>
          `}
          <button type="button" data-del="${u.id}" class="${BTN_SM_DANGER} !bg-accent-700 hover:!bg-accent-800" title="Xóa vĩnh viễn tài khoản">
            <i class="ri-delete-bin-line"></i>
          </button>
        ` : ''}
      </div>`)}
    </tr>`;
              }).join(''), 1020) : `<div class="p-4">${emptyState('ri-user-search-line', 'Không tìm thấy tài khoản')}</div>`}
  ${list.length ? `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-background-200 px-4 py-3 bg-white">
      <p class="text-xs text-foreground-500">Hiển thị <span class="font-semibold text-foreground-800">${fromIdx} - ${toIdx}</span> trên tổng số <span class="font-semibold text-foreground-800">${total}</span> tài khoản</p>
      ${totalPages > 1 ? `
        <div class="flex items-center gap-1">
          <button type="button" data-ac-page="${f.page - 1}" ${f.page === 1 ? 'disabled' : ''} class="h-8 w-8 inline-flex items-center justify-center rounded border border-background-300 bg-white text-xs font-semibold text-foreground-700 hover:border-primary-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors" title="Trang trước"><i class="ri-arrow-left-s-line text-sm"></i></button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => `
            <button type="button" data-ac-page="${n}" class="h-8 min-w-[32px] px-2 inline-flex items-center justify-center rounded border text-xs font-semibold transition-colors ${n === f.page ? 'border-primary-600 bg-primary-50 text-primary-700 font-bold' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400'}">${n}</button>
          `).join('')}
          <button type="button" data-ac-page="${f.page + 1}" ${f.page === totalPages ? 'disabled' : ''} class="h-8 w-8 inline-flex items-center justify-center rounded border border-background-300 bg-white text-xs font-semibold text-foreground-700 hover:border-primary-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors" title="Trang sau"><i class="ri-arrow-right-s-line text-sm"></i></button>
        </div>
      ` : ''}
    </div>
  ` : ''}
  </div>
  <section class="${CARD} mt-6">${sectionTitle('Bộ quyền quản trị', isSuper ? `<button type="button" data-role-new class="${BTN_SM_PRI}"><i class="ri-add-line"></i>Tạo bộ quyền</button>` : '<span class="text-xs text-foreground-500">Chỉ Quản trị cấp cao được chỉnh</span>')}
    <div class="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">${d.roles.map((r) => `<div class="rounded-md border border-background-200 p-4"><div class="flex items-start justify-between gap-2"><div><p class="font-semibold">${esc(r.name)}</p><p class="text-xs text-foreground-500">${esc(r.description)}</p></div><span class="whitespace-nowrap text-xs text-foreground-500">${d.users.filter((u) => u.adminRole === r.key).length} người</span></div>
      <div class="mt-2 flex flex-wrap gap-1">${(r.key === 'super_admin' ? d.modules.map((m) => m.key) : r.permissions).map((k) => `<span class="rounded bg-background-100 px-1.5 py-0.5 text-[11px]">${(d.modules.find((m) => m.key === k) || {}).label || k}</span>`).join('')}</div>
      ${isSuper ? `<div class="mt-3 flex gap-1.5"><button type="button" data-role-edit="${r.key}" class="${BTN_SM}"><i class="ri-edit-line"></i>Sửa</button>${r.key !== 'super_admin' ? `<button type="button" data-role-del="${r.key}" class="${BTN_SM_DANGER}"><i class="ri-delete-bin-line"></i>Xóa</button>` : ''}</div>` : ''}</div>`).join('')}</div></section>`;

              const root = main();
              const user = (id) => d.users.find((u) => u.id === Number(id));
              on(root, 'click', '[data-detail]', (e, el) => showAccountDetailModal(el.dataset.detail));
              on(root, 'click', '[data-edit]', (e, el) => accountForm(d, user(el.dataset.edit)));
              on(root, 'click', '[data-impersonate]', (e, el) => triggerImpersonate(el.dataset.impersonate));
              on(root, 'click', '[data-del]', async (e, el) => {
                const targetId = Number(el.dataset.del);
                const u = user(targetId);
                if (!u) return;
                const ok = await confirmBox({
                  title: 'Xóa vĩnh viễn tài khoản?',
                  icon: 'ri-delete-bin-line',
                  message: `Bạn có chắc chắn muốn xóa tài khoản <b>${esc(u.fullName || u.email)}</b> (#${u.id})?<br><br><span class="text-xs text-accent-700 font-semibold">Cảnh báo: Hành động này không thể hoàn tác! Tài khoản sẽ bị xóa hoàn toàn khỏi cơ sở dữ liệu.</span>`,
                  confirmText: 'Xóa tài khoản',
                  danger: true
                });
                if (!ok) return;
                run(() => api('admin', 'account_delete', { id: targetId }), 'Đã xóa tài khoản vĩnh viễn.', 'accounts');
              });
              on(root, 'click', '[data-ac-page]', (e, el) => {
                const p = Number(el.dataset.acPage);
                if (p >= 1 && p <= totalPages && p !== f.page) {
                  f.page = p;
                  render();
                }
              });
              on(root, 'click', '[data-role-f]', (e, el) => { f.role = el.dataset.roleF; f.page = 1; render(); });
              on(root, 'click', '[data-or-all]', () => { f.orAll = !f.orAll; render(); });
              const reviewReq = (id, decision, note) => { delete C.ownerReq; return run(api('admin', 'owner_request_review', { id, decision, note }), decision === 'approve' ? 'Đã duyệt — tài khoản đã được mở kênh chủ sân.' : 'Đã từ chối yêu cầu.', 'accounts'); };
              on(root, 'click', '[data-or-approve]', async (e, el) => {
                const r = reqs.find((x) => x.id === el.dataset.orApprove);
                if (await confirmBox({ title: 'Duyệt làm chủ sân?', message: `Tài khoản <b>${esc(r.email)}</b> sẽ trở thành chủ sân của "<b>${esc(r.businessName)}</b>" và vào được kênh chủ sân.`, confirmText: 'Duyệt' })) reviewReq(r.id, 'approve', '');
              });
              on(root, 'click', '[data-or-reject]', async (e, el) => {
                const note = await askNote('Từ chối đăng ký chủ sân', 'Lý do (người đăng ký sẽ thấy nội dung này)', { min: 5, confirm: 'Từ chối', danger: true });
                if (note !== null) reviewReq(el.dataset.orReject, 'reject', note);
              });
              on(root, 'click', '[data-status-f]', (e, el) => { f.status = el.dataset.statusF; f.page = 1; render(); });
              root.querySelector('#ac-q').addEventListener('change', (e) => { f.q = e.target.value; f.page = 1; render(); });
              root.addEventListener('change', async (e) => {
                const r = e.target.closest('[data-role]');
                if (r) {
                  const u = user(r.dataset.role);
                  if (await confirmBox({ title: 'Đổi vai trò tài khoản?', message: `${esc(u.email)}: ${ROLE[u.role]} → <b>${ROLE[r.value]}</b>.`, confirmText: 'Đổi vai trò' })) {
                    run(() => api('admin', 'account_role', { id: u.id, role: r.value }), 'Đã đổi vai trò.', 'accounts');
                  } else {
                    r.value = u.role;
                  }
                }
                const a = e.target.closest('[data-arole]');
                if (a) {
                  run(() => api('admin', 'assign_admin_role', { id: Number(a.dataset.arole), roleKey: a.value }), a.value ? `Đã gán bộ quyền "${roleName(a.value)}".` : 'Đã thu hồi bộ quyền.', 'accounts');
                }
              });
              on(root, 'click', '[data-lock]', async (e, el) => {
                const u = user(el.dataset.lock);
                const reason = await askNote(`Tạm khóa ${esc(u.email)}`, 'Lý do khóa (ghi vào nhật ký)', { min: 5, confirm: 'Khóa tài khoản', danger: true });
                if (reason !== null) {
                  run(() => api('admin', 'account_status', { id: u.id, status: 'suspended', reason }), 'Đã tạm khóa tài khoản.', 'accounts');
                }
              });
              on(root, 'click', '[data-unlock]', (e, el) => {
                run(() => api('admin', 'account_status', { id: Number(el.dataset.unlock), status: 'active' }), 'Đã mở khóa tài khoản.', 'accounts');
              });
              on(root, 'click', '[data-role-new]', () => roleForm(d));
              on(root, 'click', '[data-role-edit]', (e, el) => roleForm(d, d.roles.find((r) => r.key === el.dataset.roleEdit)));
              on(root, 'click', '[data-role-del]', async (e, el) => {
                if (await confirmBox({ title: 'Xóa bộ quyền?', message: 'Bộ quyền chưa gán cho ai mới xóa được.', confirmText: 'Xóa', danger: true })) {
                  run(() => api('admin', 'role_delete', { key: el.dataset.roleDel }), 'Đã xóa bộ quyền.', 'accounts');
                }
              });
            }

// =====================================================================
// QUẢN LÝ CHỦ SÂN
// =====================================================================
async function renderOwners() {
              const d = await get('owners', 'owners');
              const reqs = await get('ownerReq', 'owner_requests');
              const f = filter('owners', { status: 'all', q: '', page: 1, orAll: false });
              const q = f.q.toLowerCase();
              const list = d.owners.filter((u) => f.status === 'all' || u.status === f.status).filter((u) => !q || `${u.fullName} ${u.email} ${u.phone} ${u.businessName} ${u.courtNames}`.toLowerCase().includes(q));

              const pageSize = 10;
              const total = list.length;
              const totalPages = Math.max(1, Math.ceil(total / pageSize));
              f.page = Math.min(Math.max(1, f.page || 1), totalPages);
              const pagedList = list.slice((f.page - 1) * pageSize, f.page * pageSize);
              const fromIdx = total > 0 ? (f.page - 1) * pageSize + 1 : 0;
              const toIdx = Math.min(f.page * pageSize, total);

              actions().innerHTML = `
    <button type="button" id="ow-new" class="${BTN_SM_PRI} !px-3.5 !py-2 text-xs font-semibold">
      <i class="ri-user-add-line text-sm"></i> Thêm chủ sân
    </button>
    <button type="button" id="ow-csv" class="${BTN_OUT} !px-3.5 !py-2 text-xs font-semibold">
      <i class="ri-file-excel-2-line text-sm"></i> Xuất danh sách
    </button>
  `;
              actions().querySelector('#ow-new').onclick = () => accountForm(d, null, 'owner');
              actions().querySelector('#ow-csv').onclick = () => downloadCsv([['Họ tên', 'Tên cơ sở', 'Email', 'Điện thoại', 'Số sân', 'Tổng đơn', 'Doanh thu', 'Trạng thái', 'Ngày tạo'], ...list.map((u) => [u.fullName, u.businessName || '', u.email, u.phone, u.courtCount, u.bookingCount, u.revenue, u.status === 'active' ? 'Hoạt động' : 'Tạm khóa', (u.createdAt || '').slice(0, 10)])], `chu-san-${TODAY}.csv`);

              main().innerHTML = `
  ${ownerRequestsBlock(reqs, f.orAll)}
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-store-2-line', 'Tổng số chủ sân', d.stat.total)}
    ${statCard('ri-checkbox-circle-line', 'Đang hoạt động', d.stat.active, '', 'primary')}
    ${statCard('ri-football-line', 'Sân trực thuộc', d.stat.totalCourts, '', 'secondary')}
    ${statCard('ri-money-dollar-circle-line', 'Doanh thu các sân', money(d.stat.totalRevenue), '', 'neutral')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Mọi trạng thái'], ['active', 'Hoạt động'], ['suspended', 'Tạm khóa']].map(([k, l]) => `<button type="button" data-ow-status="${k}" class="${chip(f.status === k)}">${l}</button>`).join('')}</div>
  <div class="mb-4">${search('ow-q', f.q, 'Tìm theo tên chủ sân, tên cơ sở kinh doanh, email, SĐT, tên sân...')}</div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Chủ sân & Cơ sở', 'Sân trực thuộc', '>Đơn · Doanh thu', 'Trạng thái', '>Thao tác'], pagedList.map((u) => {
                const me = u.id === d.me;
                return `<tr class="${u.status === 'suspended' ? 'bg-accent-50/40' : ''}">
      ${td(`<p class="font-semibold text-foreground-950">${esc(u.fullName || '—')} ${me ? '<span class="rounded bg-primary-50 px-1.5 text-[10px] text-primary-700">Bạn</span>' : ''}</p>
            ${u.businessName ? `<p class="text-xs font-bold text-secondary-700 flex items-center gap-1 mt-0.5"><i class="ri-store-2-fill text-[11px]"></i>${esc(u.businessName)}</p>` : ''}
            <p class="text-xs text-foreground-500 mt-0.5">${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</p>
            ${u.address ? `<p class="truncate text-[11px] text-foreground-400 mt-0.5 max-w-[280px]"><i class="ri-map-pin-line"></i> ${esc(u.address)}</p>` : ''}`)}
      ${td(`<p class="font-semibold text-foreground-900">${u.courtCount} sân</p>
            ${u.courtNames ? `<p class="text-xs text-foreground-500 truncate max-w-[220px]" title="${esc(u.courtNames)}">${esc(u.courtNames)}</p>` : '<span class="text-xs text-foreground-400 italic">Chưa tạo sân</span>'}`)}
      ${td(`<p class="text-xs text-foreground-700">${u.bookingCount} đơn</p>
            <p class="font-semibold text-foreground-950 mt-0.5">${money(u.revenue)}</p>`, 'text-right')}
      ${td(u.status === 'active' ? '<span class="rounded-full bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700">Hoạt động</span>' : '<span class="rounded-full bg-accent-100 px-2 py-1 text-[11px] font-semibold text-accent-800">Tạm khóa</span>')}
      ${td(`<div class="flex items-center justify-end gap-1.5">
        <button type="button" data-detail="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-background-300 bg-white px-2 text-xs font-semibold text-foreground-700 hover:bg-background-100 hover:text-foreground-950 transition-colors" title="Xem chi tiết & lịch sử">
          <i class="ri-eye-line text-sm"></i> Chi tiết
        </button>
        <button type="button" data-edit="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-background-300 bg-white px-2 text-xs font-semibold text-foreground-700 hover:bg-background-100 hover:text-foreground-950 transition-colors" title="Chỉnh sửa chủ sân">
          <i class="ri-edit-line text-sm"></i> Sửa
        </button>
        ${!me ? `
          <button type="button" data-impersonate="${u.id}" class="inline-flex h-8 items-center gap-1 rounded border border-secondary-300 bg-secondary-50 px-2 text-xs font-semibold text-secondary-800 hover:bg-secondary-100 transition-colors" title="Đăng nhập danh nghĩa vào kênh Chủ sân">
            <i class="ri-spy-line text-sm"></i> Giả lập
          </button>
          ${u.status === 'active' ? `
            <button type="button" data-lock="${u.id}" class="${BTN_SM_DANGER}" title="Tạm khóa tài khoản chủ sân">
              <i class="ri-lock-line"></i> Khóa
            </button>
          ` : `
            <button type="button" data-unlock="${u.id}" class="${BTN_SM}" title="Mở khóa tài khoản chủ sân">
              <i class="ri-lock-unlock-line"></i> Mở khóa
            </button>
          `}
          <button type="button" data-del="${u.id}" class="${BTN_SM_DANGER} !bg-accent-700 hover:!bg-accent-800" title="Xóa tài khoản chủ sân">
            <i class="ri-delete-bin-line"></i>
          </button>
        ` : ''}
      </div>`)}
    </tr>`;
              }).join(''), 1020) : `<div class="p-4">${emptyState('ri-store-2-line', 'Không tìm thấy chủ sân phù hợp')}</div>`}
  ${list.length ? `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-background-200 px-4 py-3 bg-white">
      <p class="text-xs text-foreground-500">Hiển thị <span class="font-semibold text-foreground-800">${fromIdx} - ${toIdx}</span> trên tổng số <span class="font-semibold text-foreground-800">${total}</span> chủ sân</p>
      ${totalPages > 1 ? `
        <div class="flex items-center gap-1">
          <button type="button" data-ow-page="${f.page - 1}" ${f.page === 1 ? 'disabled' : ''} class="h-8 w-8 inline-flex items-center justify-center rounded border border-background-300 bg-white text-xs font-semibold text-foreground-700 hover:border-primary-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors" title="Trang trước"><i class="ri-arrow-left-s-line text-sm"></i></button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => `
            <button type="button" data-ow-page="${n}" class="h-8 min-w-[32px] px-2 inline-flex items-center justify-center rounded border text-xs font-semibold transition-colors ${n === f.page ? 'border-primary-600 bg-primary-50 text-primary-700 font-bold' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400'}">${n}</button>
          `).join('')}
          <button type="button" data-ow-page="${f.page + 1}" ${f.page === totalPages ? 'disabled' : ''} class="h-8 w-8 inline-flex items-center justify-center rounded border border-background-300 bg-white text-xs font-semibold text-foreground-700 hover:border-primary-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors" title="Trang sau"><i class="ri-arrow-right-s-line text-sm"></i></button>
        </div>
      ` : ''}
    </div>
  ` : ''}
  </div>`;

              const root = main();
              const user = (id) => d.owners.find((u) => u.id === Number(id));
              on(root, 'click', '[data-detail]', (e, el) => showAccountDetailModal(el.dataset.detail));
              on(root, 'click', '[data-edit]', (e, el) => accountForm(d, user(el.dataset.edit)));
              on(root, 'click', '[data-impersonate]', (e, el) => triggerImpersonate(el.dataset.impersonate));
              on(root, 'click', '[data-del]', async (e, el) => {
                const targetId = Number(el.dataset.del);
                const u = user(targetId);
                if (!u) return;
                const ok = await confirmBox({
                  title: 'Xóa tài khoản chủ sân?',
                  icon: 'ri-delete-bin-line',
                  message: `Bạn có chắc chắn muốn xóa tài khoản <b>${esc(u.fullName || u.email)}</b> (${esc(u.businessName || 'Chủ sân')})?<br><br><span class="text-xs text-accent-700 font-semibold">Lưu ý: Nếu chủ sân này đang có sân bóng, hệ thống sẽ yêu cầu gỡ sân trước khi xóa.</span>`,
                  confirmText: 'Xóa tài khoản',
                  danger: true
                });
                if (!ok) return;
                run(() => api('admin', 'account_delete', { id: targetId }), 'Đã xóa tài khoản vĩnh viễn.', 'owners');
              });
              on(root, 'click', '[data-ow-page]', (e, el) => {
                const p = Number(el.dataset.owPage);
                if (p >= 1 && p <= totalPages && p !== f.page) {
                  f.page = p;
                  render();
                }
              });
              on(root, 'click', '[data-ow-status]', (e, el) => { f.status = el.dataset.owStatus; f.page = 1; render(); });
              on(root, 'click', '[data-or-all]', () => { f.orAll = !f.orAll; render(); });
              const reviewReq = (id, decision, note) => { delete C.ownerReq; delete C.owners; return run(api('admin', 'owner_request_review', { id, decision, note }), decision === 'approve' ? 'Đã duyệt — tài khoản đã được cấp quyền chủ sân.' : 'Đã từ chối yêu cầu.', 'owners'); };
              on(root, 'click', '[data-or-approve]', async (e, el) => {
                const r = reqs.find((x) => x.id === el.dataset.orApprove);
                if (await confirmBox({ title: 'Duyệt làm chủ sân?', message: `Tài khoản <b>${esc(r.email)}</b> sẽ trở thành chủ sân của "<b>${esc(r.businessName)}</b>" và vào được kênh chủ sân.`, confirmText: 'Duyệt' })) reviewReq(r.id, 'approve', '');
              });
              on(root, 'click', '[data-or-reject]', async (e, el) => {
                const note = await askNote('Từ chối đăng ký chủ sân', 'Lý do (người đăng ký sẽ thấy nội dung này)', { min: 5, confirm: 'Từ chối', danger: true });
                if (note !== null) reviewReq(el.dataset.orReject, 'reject', note);
              });
              root.querySelector('#ow-q').addEventListener('change', (e) => { f.q = e.target.value; f.page = 1; render(); });
              on(root, 'click', '[data-lock]', async (e, el) => {
                const u = user(el.dataset.lock);
                const reason = await askNote(`Tạm khóa ${esc(u.email)}`, 'Lý do khóa (ghi vào nhật ký)', { min: 5, confirm: 'Khóa chủ sân', danger: true });
                if (reason !== null) {
                  run(() => api('admin', 'account_status', { id: u.id, status: 'suspended', reason }), 'Đã tạm khóa tài khoản.', 'owners');
                }
              });
              on(root, 'click', '[data-unlock]', (e, el) => {
                run(() => api('admin', 'account_status', { id: Number(el.dataset.unlock), status: 'active' }), 'Đã mở khóa tài khoản.', 'owners');
              });
            }

// =====================================================================
// SÂN & CƠ SỞ
// =====================================================================
function courtForm(d, court = null) {
              const c = court || { id: '', name: '', sport: 'football', area: 'Tân Lợi', address: '', pricePerHour: 180000, peakPrice: 250000, ownerId: 0, image: '', status: 'active', featured: false, description: '' };
              const isEdit = Boolean(c.id);

              const m = modal(
                isEdit ? `<span class="flex items-center gap-2"><i class="ri-football-line text-lg text-primary-600"></i> Sửa sân: <b>${esc(c.name)}</b></span>` : '<span class="flex items-center gap-2"><i class="ri-add-circle-line text-lg text-primary-600"></i> Thêm sân mới</span>',
                `<form class="space-y-3.5" id="form-court">
       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Tên sân <span class="text-accent-600">*</span></label>
           <input name="name" value="${esc(c.name)}" class="${INPUT}" placeholder="Sân bóng BMT Arena" required>
         </div>
         <div>
           <label class="${LABEL}">Bộ môn</label>
           <select name="sport" class="${INPUT}">
             <option value="football" ${c.sport === 'football' ? 'selected' : ''}>Bóng đá</option>
             <option value="badminton" ${c.sport === 'badminton' ? 'selected' : ''}>Cầu lông</option>
           </select>
         </div>
       </div>

       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Khu vực (Phường / Xã)</label>
           <input name="area" value="${esc(c.area)}" class="${INPUT}" placeholder="Tân Lợi, Thành Công, Ea Tam...">
         </div>
         <div>
           <label class="${LABEL}">Chủ sân phụ trách</label>
           <select name="ownerId" class="${INPUT}">
             <option value="0">Hệ thống quản lý</option>
             ${d.owners.map((o) => `<option value="${o.id}" ${c.ownerId === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
           </select>
         </div>
       </div>

       <div>
         <label class="${LABEL}">Địa chỉ chi tiết</label>
         <input name="address" value="${esc(c.address)}" class="${INPUT}" placeholder="Số nhà, đường, phường, TP. Buôn Ma Thuột">
       </div>

       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Giá thường / giờ (VNĐ) <span class="text-accent-600">*</span></label>
           <input type="number" name="pricePerHour" value="${c.pricePerHour}" class="${INPUT}" step="10000" min="10000">
         </div>
         <div>
           <label class="${LABEL}">Giá cao điểm / giờ (VNĐ)</label>
           <input type="number" name="peakPrice" value="${c.peakPrice}" class="${INPUT}" step="10000" min="10000">
         </div>
       </div>

       <div id="adm-subcourts-slot"></div>
       <div id="adm-images-slot"></div>

       <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
         <div>
           <label class="${LABEL}">Trạng thái</label>
           <select name="status" class="${INPUT}">
             <option value="active" ${c.status === 'active' ? 'selected' : ''}>Hoạt động</option>
             <option value="paused" ${c.status === 'paused' ? 'selected' : ''}>Tạm dừng</option>
             <option value="maintenance" ${c.status === 'maintenance' ? 'selected' : ''}>Bảo trì</option>
           </select>
         </div>
         <div class="flex items-center pt-6">
           <label class="flex items-center gap-2 cursor-pointer text-sm font-semibold text-foreground-800">
             <input type="checkbox" name="featured" value="1" ${c.featured ? 'checked' : ''} class="accent-primary-600 h-4 w-4">
             Đánh dấu Sân nổi bật (trang chủ)
           </label>
         </div>
       </div>

       <div>
         <label class="${LABEL}">Mô tả ngắn</label>
         <textarea name="description" rows="2" class="${INPUT}" placeholder="Mô tả cơ sở vật chất, mặt sân...">${esc(c.description || '')}</textarea>
       </div>
     </form>`,
                `<button type="button" data-close class="${BTN_OUT}">Hủy</button>
     <button type="button" data-ok class="${BTN_SM_PRI} !px-4 !py-2"><i class="ri-save-line"></i> ${isEdit ? 'Lưu thay đổi' : 'Thêm sân'}</button>`,
                'max-w-xl'
              );

              const form = m.el.querySelector('#form-court');
              const initialSubCourts = (Array.isArray(c.subCourtDetails) && c.subCourtDetails.length)
                ? c.subCourtDetails
                : ((Array.isArray(c.subCourts) && c.subCourts.length ? c.subCourts : ['Sân 1']).map((n) => ({ name: n, area: c.area || '', fieldType: '' })));

              const subCtrl = mountSubCourtsOption({
                container: m.el.querySelector('#adm-subcourts-slot'),
                initialSubCourts,
                getDefaultArea: () => form.area.value.trim(),
                inputCls: INPUT,
                btnPriCls: BTN_SM_PRI,
                btnDangerCls: BTN_SM_DANGER,
              });

              const imgCtrl = mountCourtImagesOption({
                container: m.el.querySelector('#adm-images-slot'),
                initialImages: (Array.isArray(c.images) && c.images.length) ? c.images : (c.image ? [c.image] : []),
                apiFile: 'admin',
                inputCls: INPUT,
                btnSmCls: BTN_SM,
              });

              m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
                const name = form.name.value.trim();
                const price = Number(form.pricePerHour.value);
                if (name.length < 3) return toast('Vui lòng nhập tên sân ít nhất 3 ký tự.', 'error');
                if (price <= 0) return toast('Vui lòng nhập giá thuê hợp lệ.', 'error');
                if (imgCtrl.isUploading()) return toast('Đang tải ảnh lên máy chủ, vui lòng chờ giây lát...', 'error');
                const { subCourts, subCourtDetails, error: subDupError } = subCtrl.getValue();
                if (subDupError) return toast(subDupError, 'error');
                if (!subCourts.length) return toast('Vui lòng nhập ít nhất 1 sân con (VD: Sân 1).', 'error');

                const imgs = imgCtrl.getImages();
                setBusy(e.currentTarget, true, 'Đang lưu...');
                const payload = {
                  id: c.id,
                  name,
                  sport: form.sport.value,
                  area: form.area.value.trim(),
                  ownerId: Number(form.ownerId.value),
                  address: form.address.value.trim(),
                  pricePerHour: price,
                  peakPrice: Number(form.peakPrice.value) || price,
                  images: imgs,
                  image: imgs[0] || '',
                  subCourts,
                  subCourtDetails,
                  status: form.status.value,
                  featured: form.featured.checked ? 1 : 0,
                  description: form.description.value.trim(),
                };

                const ok = await run(
                  () => api('admin', 'court_save', payload),
                  isEdit ? 'Đã cập nhật sân.' : 'Đã thêm sân mới thành công.',
                  'courts'
                );
                if (ok) m.close();
                else setBusy(e.currentTarget, false);
              });
            }

async function renderCourts() {
              const d = await get('courts', 'courts');
              const f = filter('courts', { status: 'all', sport: 'all', q: '' });
              const q = f.q.toLowerCase();
              const st = (c) => (c.deletedAt ? 'removed' : c.status);
              const list = d.courts
                .filter((c) => f.status === 'all' || st(c) === f.status)
                .filter((c) => f.sport === 'all' || c.sport === f.sport)
                .filter((c) => !q || `${c.name} ${c.address} ${c.ownerName} ${c.area}`.toLowerCase().includes(q))
                .sort((a, b) => Number(st(a) !== 'pending') - Number(st(b) !== 'pending'));
              const count = (s) => d.courts.filter((c) => st(c) === s).length;
              actions().innerHTML = `
    <button type="button" id="ct-new" class="${BTN_SM_PRI} !px-3.5 !py-2 text-xs font-semibold">
      <i class="ri-add-line text-sm"></i> Thêm sân mới
    </button>
  `;
              actions().querySelector('#ct-new').onclick = () => courtForm(d);

              main().innerHTML = `
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-football-line', 'Tổng sân', d.courts.filter((c) => !c.deletedAt).length)}
    ${statCard('ri-checkbox-circle-line', 'Đang hoạt động', count('active'), '', 'secondary')}
    ${statCard('ri-pause-circle-line', 'Tạm dừng / bảo trì', count('paused') + count('maintenance'), '', 'accent')}
    ${statCard('ri-delete-bin-line', 'Đã gỡ', count('removed'), '', 'neutral')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ['active', 'Hoạt động'], ['maintenance', 'Bảo trì'], ['paused', 'Tạm dừng'], ['removed', 'Đã gỡ']].map(([k, l]) => `<button type="button" data-sf="${k}" class="${chip(f.status === k)}">${l}</button>`).join('')}<span class="mx-1 w-px bg-background-300"></span>${[['all', 'Mọi môn'], ['football', 'Bóng đá'], ['badminton', 'Cầu lông']].map(([k, l]) => `<button type="button" data-sp="${k}" class="${chip(f.sport === k)}">${l}</button>`).join('')}</div>
  <div class="mb-4">${search('ct-q', f.q, 'Tìm tên sân, địa chỉ, chủ sân...')}</div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Sân', 'Chủ sân', '>Đơn · doanh thu', 'Đánh giá', 'Trạng thái', '>Thao tác'], list.map((c) => `<tr class="${c.deletedAt ? 'opacity-60' : ''}">
    ${td(`<div class="flex items-center gap-3"><img src="${esc(c.image)}" alt="" class="h-10 w-14 rounded bg-background-200 object-cover" loading="lazy"><div class="min-w-0"><a href="${esc((window.APP.base || '') + '/san/' + c.slug)}" target="_blank" class="font-semibold hover:text-primary-700">${esc(c.name)}</a>${c.featured ? ' <i class="ri-star-fill text-accent-500" title="Nổi bật"></i>' : ''}<p class="truncate text-xs text-foreground-500">${esc(c.sportLabel)} · ${esc(c.area)}</p></div></div>`)}
    ${td(`<select data-owner="${c.id}" class="max-w-[170px] rounded-md border border-background-300 bg-white px-2 py-1.5 text-xs text-foreground-900"><option value="0">Hệ thống</option>${d.owners.map((o) => `<option value="${o.id}" ${c.ownerId === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`)}
    ${td(`${c.bookingCount} đơn<br><b>${money(c.revenue)}</b>`, 'text-right text-xs')}
    ${td(`<i class="ri-star-fill text-accent-500"></i> ${c.rating.toFixed(1)} <span class="text-xs text-foreground-500">(${c.reviewCount})</span>`, 'whitespace-nowrap')}
    ${td(c.deletedAt ? '<span class="rounded-full bg-background-200 px-2 py-1 text-[11px] font-semibold">Đã gỡ</span>' : statusBadge(c.status))}
    ${td(`<div class="flex justify-end gap-1.5">${c.deletedAt ? `
      <button type="button" data-restore="${c.id}" class="${BTN_SM}" title="Khôi phục sân"><i class="ri-arrow-go-back-line"></i>Khôi phục</button>
      <button type="button" data-purge="${c.id}" class="${BTN_SM_DANGER} !bg-accent-700 hover:!bg-accent-800" title="Xóa vĩnh viễn khỏi CSDL"><i class="ri-delete-bin-line"></i></button>
    ` : `
      <button type="button" data-edit-court="${c.id}" class="${BTN_SM}" title="Chỉnh sửa sân"><i class="ri-edit-line"></i>Sửa</button>
      ${c.status === 'active' ? `<button type="button" data-pause="${c.id}" class="${BTN_SM}"><i class="ri-pause-line"></i>Tạm dừng</button>` : `<button type="button" data-open="${c.id}" class="${BTN_SM_PRI}"><i class="ri-play-line"></i>Mở lại</button>`}
      <button type="button" data-feat="${c.id}" class="${BTN_SM}" title="Nổi bật"><i class="${c.featured ? 'ri-star-fill text-accent-500' : 'ri-star-line'}"></i></button>
      <button type="button" data-remove="${c.id}" class="${BTN_SM_DANGER}" title="Gỡ sân khỏi hệ thống"><i class="ri-delete-bin-line"></i></button>
    `}</div>`)}
  </tr>`).join(''), 980) : `<div class="p-4">${emptyState('ri-football-line', 'Không có sân phù hợp')}</div>`}</div>`;

              const root = main();
              const court = (id) => d.courts.find((c) => c.id === id);
              on(root, 'click', '[data-edit-court]', (e, el) => courtForm(d, court(el.dataset.editCourt)));
              on(root, 'click', '[data-sf]', (e, el) => { f.status = el.dataset.sf; render(); });
              on(root, 'click', '[data-sp]', (e, el) => { f.sport = el.dataset.sp; render(); });
              root.querySelector('#ct-q').addEventListener('change', (e) => { f.q = e.target.value; render(); });
              root.addEventListener('change', (e) => { const s = e.target.closest('[data-owner]'); if (s) run(() => api('admin', 'court_owner', { id: s.dataset.owner, ownerId: Number(s.value) }), 'Đã đổi chủ sân phụ trách.', 'courts'); });
              on(root, 'click', '[data-pause]', async (e, el) => {
                const reason = await askNote(`Tạm dừng ${esc(court(el.dataset.pause).name)}`, 'Lý do tạm dừng (sân sẽ ẩn khỏi trang tìm sân)', { min: 5, confirm: 'Tạm dừng sân', danger: true });
                if (reason !== null) run(() => api('admin', 'court_status', { id: el.dataset.pause, status: 'paused', reason }), 'Đã tạm dừng sân.', 'courts');
              });
              on(root, 'click', '[data-open]', (e, el) => run(() => api('admin', 'court_status', { id: el.dataset.open, status: 'active' }), 'Sân đã hoạt động trở lại.', 'courts'));
              on(root, 'click', '[data-feat]', (e, el) => run(() => api('admin', 'court_featured', { id: el.dataset.feat }), 'Đã cập nhật sân nổi bật.', 'courts'));
              on(root, 'click', '[data-restore]', (e, el) => run(() => api('admin', 'court_remove', { id: el.dataset.restore, restore: true }), 'Đã khôi phục sân (đang tạm dừng).', 'courts'));
              on(root, 'click', '[data-remove]', async (e, el) => {
                const reason = await askNote(`Gỡ ${esc(court(el.dataset.remove).name)} khỏi nền tảng`, 'Lý do gỡ sân', { min: 5, confirm: 'Gỡ sân', danger: true });
                if (reason !== null) run(() => api('admin', 'court_remove', { id: el.dataset.remove, reason }), 'Đã gỡ sân khỏi nền tảng.', 'courts');
              });
              on(root, 'click', '[data-purge]', async (e, el) => {
                const c = court(el.dataset.purge);
                if (!c) return;
                const ok = await confirmBox({
                  title: 'Xóa vĩnh viễn sân?',
                  icon: 'ri-delete-bin-line',
                  message: `Bạn có chắc chắn muốn xóa vĩnh viễn sân <b>${esc(c.name)}</b> khỏi cơ sở dữ liệu?<br><br><span class="text-xs text-accent-700 font-semibold">Lưu ý: Chỉ sân chưa từng có đơn đặt sân mới xóa được vĩnh viễn.</span>`,
                  confirmText: 'Xóa vĩnh viễn',
                  danger: true
                });
                if (!ok) return;
                run(() => api('admin', 'court_delete_permanent', { id: c.id }), 'Đã xóa sân vĩnh viễn.', 'courts');
              });
            }

// =====================================================================
// ĐƠN ĐẶT SÂN
// =====================================================================
function bookingDetail(b) {
              const row = (l, v) => `<div class="flex justify-between gap-3 py-1.5 text-sm"><span class="text-foreground-500">${l}</span><span class="text-right font-medium">${v}</span></div>`;
              const statusOpts = [
                ['pending', 'Chờ xác nhận'],
                ['confirmed', 'Đã xác nhận'],
                ['completed', 'Hoàn thành'],
                ['cancelled', 'Đã hủy'],
              ];
              const payOpts = [
                ['unpaid', 'Chưa thanh toán'],
                ['deposit_claimed', 'Chờ đối chiếu CK'],
                ['deposit_paid', 'Đã nhận cọc'],
                ['paid', 'Đã thu đủ'],
                ['refund_pending', 'Chờ hoàn cọc'],
                ['refunded', 'Đã hoàn cọc'],
              ];
              const m = modal(
                `Đơn ${esc(b.code)}`,
                `<div class="mb-3 flex gap-2">${statusBadge(b.status)}${sourceBadge(b)}</div>
                ${row('Khách hàng', esc(b.customerName))}
                ${row('Điện thoại', esc(b.customerPhone || '—'))}
                ${row('Email', esc(b.customerEmail || '—'))}
                ${row('Sân', esc(b.courtName))}
                ${row('Ngày chơi', longDate(b.date))}
                ${row('Khung giờ', slotText(b))}
                ${b.promoCode ? row('Mã ưu đãi', `${esc(b.promoCode)} (-${money(b.discount)})`) : ''}
                ${row('Tổng tiền', `<b class="text-primary-700">${money(b.totalPrice)}</b>`)}
                ${row('Thanh toán', esc(b.payment))}
                ${b.rejectReason ? row('Lý do từ chối', esc(b.rejectReason)) : ''}
                ${b.cancelReason ? row('Lý do hủy', esc(b.cancelReason)) : ''}
                ${row('Tạo lúc', formatDateTime(b.createdAt))}
                <form id="adm-bk-status-form" class="mt-4 space-y-3 rounded-lg border border-background-200 bg-background-50 p-3.5">
                  <p class="text-xs font-bold uppercase tracking-wide text-foreground-700"><i class="ri-settings-3-line mr-1 text-primary-600"></i>Chỉnh sửa trạng thái (Admin)</p>
                  <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label class="mb-1 block text-xs font-semibold text-foreground-600">Trạng thái đơn</label>
                      <select name="status" class="${INPUT} py-2 text-xs">
                        ${statusOpts.map(([v, l]) => `<option value="${v}" ${b.status === v ? 'selected' : ''}>${l}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="mb-1 block text-xs font-semibold text-foreground-600">Trạng thái thanh toán</label>
                      <select name="paymentStatus" class="${INPUT} py-2 text-xs">
                        ${payOpts.map(([v, l]) => `<option value="${v}" ${b.paymentStatus === v ? 'selected' : ''}>${l}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-foreground-600">Ghi chú / Lý do (nếu hủy)</label>
                    <input name="reason" class="${INPUT} py-2 text-xs" placeholder="Nhập lý do nếu chuyển sang Đã hủy...">
                  </div>
                </form>`,
                `<button type="button" data-close class="${BTN_OUT}">Đóng</button><button type="button" data-save-status class="${BTN}"><i class="ri-save-line"></i>Lưu trạng thái</button>`,
              );
              m.el.querySelector('[data-save-status]')?.addEventListener('click', async (ev) => {
                const form = m.el.querySelector('#adm-bk-status-form');
                const nextStatus = form.status.value;
                const nextPay = form.paymentStatus.value;
                const reason = (form.reason.value || '').trim();
                ev.currentTarget.disabled = true;
                const ok = await run(
                  api('admin', 'booking_status', { id: b.id, status: nextStatus, paymentStatus: nextPay, reason }),
                  `Đã cập nhật trạng thái đơn ${b.code}.`,
                  'bookings',
                );
                if (ok) {
                  Object.keys(C).forEach((k) => { if (k.startsWith('overview_')) delete C[k]; });
                  m.close();
                } else {
                  ev.currentTarget.disabled = false;
                }
              });
            }

async function renderBookings() {
              const list0 = await get('bookings', 'bookings');
              const f = filter('bookings', { status: 'all', source: 'all', q: '', from: '', to: '' });
              const q = f.q.toLowerCase();
              const bookingPriority = (b) => {
                if (b.status === 'pending') return 0;
                if (b.paymentStatus === 'refund_pending' || b.paymentStatus === 'deposit_claimed') return 1;
                if (b.status === 'confirmed') return 2;
                return 3;
              };
              const list = list0
                .filter((b) => f.status === 'all' || b.status === f.status)
                .filter((b) => f.source === 'all' || b.source === f.source)
                .filter((b) => (!f.from || b.date >= f.from) && (!f.to || b.date <= f.to))
                .filter((b) => !q || `${b.code} ${b.customerName} ${b.customerPhone} ${b.courtName}`.toLowerCase().includes(q))
                .sort((a, b) =>
                  bookingPriority(a) - bookingPriority(b)
                  || (b.createdAt || b.date || '').localeCompare(a.createdAt || a.date || '')
                  || (b.date || '').localeCompare(a.date || ''),
                );
              const cnt = (s) => list0.filter((b) => s === 'all' || b.status === s).length;
              actions().innerHTML = `<button type="button" id="bk-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line"></i>Xuất Excel</button>`;
              actions().querySelector('#bk-csv').onclick = () => downloadCsv([['Mã đơn', 'Nguồn', 'Sân', 'Khách', 'Điện thoại', 'Ngày', 'Khung giờ', 'Tổng tiền', 'Trạng thái'], ...list.map((b) => [b.code, b.source === 'online' ? 'Online' : 'Tại quầy', b.courtName, b.customerName, b.customerPhone, b.date, slotText(b), b.totalPrice, b.status])], `don-dat-san-${TODAY}.csv`);
              main().innerHTML = `
  <div class="mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ['pending', 'Chờ xác nhận'], ['confirmed', 'Đã xác nhận'], ['completed', 'Hoàn thành'], ['cancelled', 'Đã hủy']].map(([k, l]) => `<button type="button" data-st="${k}" class="${chip(f.status === k)}">${l}<span class="opacity-75">${cnt(k)}</span></button>`).join('')}</div>
  <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_170px_160px_160px]">${search('bk-q', f.q, 'Tìm mã đơn, khách, sân...')}<select id="bk-src" class="${INPUT}"><option value="all">Mọi nguồn</option><option value="online" ${f.source === 'online' ? 'selected' : ''}>Online</option><option value="owner" ${f.source === 'owner' ? 'selected' : ''}>Tại quầy</option></select><input id="bk-from" type="date" value="${f.from}" class="${INPUT}"><input id="bk-to" type="date" value="${f.to}" class="${INPUT}"></div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Đơn', 'Khách', 'Sân · giờ', '>Tiền', 'Trạng thái', '>Thao tác'], list.slice(0, 300).map((b) => `<tr>
    ${td(`<button type="button" data-detail="${b.id}" class="font-mono text-xs font-bold text-primary-700 hover:underline">${esc(b.code)}</button><div class="mt-1">${sourceBadge(b)}</div>`)}
    ${td(`<p class="font-semibold">${esc(b.customerName)}</p><p class="text-xs text-foreground-500">${esc(b.customerPhone || '')}</p>`)}
    ${td(`<p>${esc(b.courtName)}</p><p class="text-xs text-foreground-500">${dateText(b.date)} · ${slotText(b)}</p>`)}
    ${td(`<b>${money(b.totalPrice)}</b><p class="text-[11px] text-foreground-500">${esc(b.payment)}</p>`, 'text-right')}
    ${td(statusBadge(b.status))}
    ${td(b.status === 'pending' ? `<div class="flex justify-end gap-1.5"><button type="button" data-reject="${b.id}" class="${BTN_SM}">Từ chối</button><button type="button" data-approve="${b.id}" class="${BTN_SM_PRI}">Duyệt</button></div>` : `<div class="flex justify-end"><button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button></div>`)}
  </tr>`).join(''), 900) : `<div class="p-4">${emptyState('ri-calendar-close-line', 'Không có đơn phù hợp')}</div>`}</div>`;
              const root = main();
              const find = (id) => list0.find((b) => b.id === id);
              on(root, 'click', '[data-st]', (e, el) => { f.status = el.dataset.st; render(); });
              [['#bk-q', 'q'], ['#bk-src', 'source'], ['#bk-from', 'from'], ['#bk-to', 'to']].forEach(([s, k]) => root.querySelector(s).addEventListener('change', (e) => { f[k] = e.target.value; render(); }));
              on(root, 'click', '[data-detail]', (e, el) => bookingDetail(find(el.dataset.detail)));
              on(root, 'click', '[data-approve]', (e, el) => run(api('admin', 'booking_status', { id: el.dataset.approve, status: 'confirmed' }), 'Đã duyệt đơn.', 'bookings'));
              on(root, 'click', '[data-reject]', async (e, el) => {
                const reason = await askNote('Từ chối đơn', 'Lý do gửi cho khách', { min: 5, confirm: 'Từ chối đơn', danger: true });
                if (reason !== null) run(api('admin', 'booking_status', { id: el.dataset.reject, status: 'cancelled', reason }), 'Đã từ chối đơn.', 'bookings');
              });
            }

// =====================================================================
// HÓA ĐƠN & CÔNG NỢ
// =====================================================================
async function renderInvoices() {
              const all = await get('invoices', 'invoices');
              const f = filter('invoices', { status: 'all', source: 'all', q: '', from: '', to: '' });
              const q = f.q.toLowerCase();
              const ranged = filterByDate(all, f.from, f.to).filter((i) => f.source === 'all' || i.source === f.source);
              const list = ranged.filter((i) => f.status === 'all' || i.status === f.status).filter((i) => !q || `${i.code} ${i.customerName} ${i.courtName}`.toLowerCase().includes(q));
              const sum = (k) => ranged.reduce((s, i) => s + i[k], 0);
              actions().innerHTML = `<button type="button" id="inv-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line"></i>Xuất Excel (CSV)</button>`;
              actions().querySelector('#inv-csv').onclick = () => exportInvoices(list, `hoa-don-he-thong-${TODAY}.csv`);
              main().innerHTML = `
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">${statCard('ri-bill-line', 'Số hóa đơn', ranged.length)}${statCard('ri-money-dollar-circle-line', 'Doanh thu', money(sum('total')), '', 'secondary')}${statCard('ri-checkbox-circle-line', 'Đã thu', money(sum('paid')))}${statCard('ri-error-warning-line', 'Công nợ', money(sum('debt')), '', 'accent')}</div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ['paid', 'Đã thanh toán'], ['partial', 'Còn nợ'], ['unpaid', 'Chưa thu']].map(([k, l]) => `<button type="button" data-st="${k}" class="${chip(f.status === k)}">${l}</button>`).join('')}</div>
  <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_180px_160px_160px]">${search('iv-q', f.q, 'Tìm mã hóa đơn, khách, sân...')}<select id="iv-src" class="${INPUT}"><option value="all">Mọi nguồn</option><option value="customer" ${f.source === 'customer' ? 'selected' : ''}>Khách đặt online</option><option value="owner" ${f.source === 'owner' ? 'selected' : ''}>Chủ sân nhập</option></select><input id="iv-from" type="date" value="${f.from}" class="${INPUT}"><input id="iv-to" type="date" value="${f.to}" class="${INPUT}"></div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Hóa đơn', 'Khách', 'Sân · ngày', '>Tổng', '>Công nợ', 'Trạng thái'], list.map((i) => `<tr data-inv="${esc(i.id)}" class="cursor-pointer hover:bg-background-50">${td(`<p class="font-mono text-xs font-bold text-primary-700">${esc(i.code)}</p><p class="text-[11px] text-foreground-500">${i.source === 'customer' ? 'Khách đặt online' : 'Chủ sân nhập'}</p>`)}${td(esc(i.customerName))}${td(`${esc(i.courtName)}<p class="text-xs text-foreground-500">${dateText(i.bookingDate)}</p>`)}${td(money(i.total), 'text-right font-semibold')}${td(money(i.debt), `text-right font-semibold ${i.debt ? 'text-accent-700' : 'text-primary-700'}`)}${td(invoiceBadge(i.status))}</tr>`).join(''), 820) : `<div class="p-4">${emptyState('ri-bill-line', 'Không có hóa đơn phù hợp')}</div>`}</div>`;
              const root = main();
              on(root, 'click', '[data-st]', (e, el) => { f.status = el.dataset.st; render(); });
              [['#iv-q', 'q'], ['#iv-src', 'source'], ['#iv-from', 'from'], ['#iv-to', 'to']].forEach(([s, k]) => root.querySelector(s).addEventListener('change', (e) => { f[k] = e.target.value; render(); }));
              on(root, 'click', '[data-inv]', (e, el) => openInvoiceModal(all.find((i) => i.id === el.dataset.inv)));
            }

// =====================================================================
// DANH MỤC
// =====================================================================
function categoryForm(c = null, kind = 'sport') {
              const defaultIcon = kind === 'sport' ? 'ri-football-line' : kind === 'amenity' ? 'ri-checkbox-circle-line' : 'ri-map-pin-line';
              const x = c || { kind, name: '', slug: '', description: '', icon: defaultIcon, sortOrder: 0, active: true };
              const m = modal(c ? 'Sửa danh mục' : 'Thêm danh mục', `<form class="grid grid-cols-2 gap-3">
    <div><label class="${LABEL}">Loại danh mục</label><select name="kind" class="${INPUT}"><option value="sport" ${x.kind === 'sport' ? 'selected' : ''}>Loại sân (Môn thể thao)</option><option value="amenity" ${x.kind === 'amenity' ? 'selected' : ''}>Tiện ích sân</option><option value="area" ${x.kind === 'area' ? 'selected' : ''}>Khu vực</option></select></div>
    <div><label class="${LABEL}">Tên</label><input name="name" value="${esc(x.name)}" class="${INPUT}"></div>
    <div><label class="${LABEL}">Mã (slug)</label><input name="slug" value="${esc(x.slug)}" class="${INPUT}" placeholder="tự tạo nếu để trống"></div>
    <div><label class="${LABEL}">Biểu tượng (Remix Icon)</label><input name="icon" value="${esc(x.icon)}" class="${INPUT}"></div>
    <div class="col-span-2"><label class="${LABEL}">Mô tả</label><input name="description" value="${esc(x.description)}" class="${INPUT}"></div>
    <div><label class="${LABEL}">Thứ tự</label><input type="number" name="sortOrder" value="${x.sortOrder}" class="${INPUT}"></div>
    <label class="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" name="active" ${x.active ? 'checked' : ''} class="accent-primary-500">Hiển thị cho khách</label></form>`,
                `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu</button>`);
              m.el.querySelector('[data-ok]').addEventListener('click', async () => {
                const form = m.el.querySelector('form');
                if (await run(api('admin', 'category_save', { ...formData(form), id: c ? c.id : '', sortOrder: Number(form.sortOrder.value) || 0, active: form.active.checked }), 'Đã lưu danh mục.', 'categories')) m.close();
              });
            }

const SVC_CATS = { drink: ['Nước uống', 'ri-cup-line'], rental: ['Cho thuê dụng cụ', 'ri-football-line'], food: ['Đồ ăn nhẹ', 'ri-cake-3-line'], other: ['Khác', 'ri-more-line'] };

function sharedServiceForm(item = null) {
  const s = item || { category: 'drink', sport: 'all', unit: 'chai', price: 0, stock: 0, active: true, hasVariants: false, variants: [] };
  let variants = Array.isArray(s.variants) ? JSON.parse(JSON.stringify(s.variants)) : [];

  const renderVariantRows = () => {
    const listEl = m.el.querySelector('#adm-sv-variant-list');
    if (!listEl) return;
    if (variants.length === 0) {
      listEl.innerHTML = `<p class="py-3 text-center text-xs text-foreground-400">Chưa có phân loại nào. Bấm "+ Thêm biến thể" hoặc chọn mẫu nhanh.</p>`;
      return;
    }
    listEl.innerHTML = variants.map((v, i) => `
      <div class="flex items-center gap-2 rounded-md border border-background-200 bg-background-50 p-2 text-xs" data-vidx="${i}">
        <input type="text" data-vfield="name" value="${esc(v.name || '')}" placeholder="Tên phân loại (vd: Cam · Size L)" class="${INPUT} flex-1 text-xs py-1 px-2" required>
        <input type="text" data-vfield="sku" value="${esc(v.sku || '')}" placeholder="Mã SKU" class="${INPUT} w-24 text-xs py-1 px-2">
        <input type="number" data-vfield="price" min="0" step="1000" value="${v.price || 0}" placeholder="Giá" class="${INPUT} w-24 text-xs py-1 px-2">
        <input type="number" data-vfield="stock" min="0" value="${v.stock || 0}" placeholder="Tồn" class="${INPUT} w-16 text-xs py-1 px-2">
        <button type="button" data-vdel="${i}" class="text-accent-600 hover:text-accent-800 p-1 text-base"><i class="ri-delete-bin-line"></i></button>
      </div>
    `).join('');
  };

  const m = modal(
    item ? 'Sửa dịch vụ & thuộc tính chung' : 'Thêm dịch vụ dùng chung',
    `<form class="grid grid-cols-2 gap-3">
      <div class="col-span-2"><label class="${LABEL}">Tên dịch vụ</label><input name="name" value="${esc(s.name || '')}" class="${INPUT}" placeholder="Nước suối Aquafina, Áo bib thi đấu..." required></div>
      <div><label class="${LABEL}">Nhóm</label><select name="category" class="${INPUT}">${Object.entries(SVC_CATS).map(([k, [l]]) => `<option value="${k}" ${s.category === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label class="${LABEL}">Môn áp dụng</label><select name="sport" class="${INPUT}"><option value="all" ${(s.sport === 'all' || !s.sport) ? 'selected' : ''}>Tất cả môn (Dùng chung)</option><option value="football" ${s.sport === 'football' ? 'selected' : ''}>Chỉ sân bóng đá</option><option value="badminton" ${s.sport === 'badminton' ? 'selected' : ''}>Chỉ sân cầu lông</option></select></div>
      <div><label class="${LABEL}">Đơn vị</label><input name="unit" value="${esc(s.unit || 'chai')}" class="${INPUT}"></div>
      <div class="col-span-2 rounded-lg border border-primary-200 bg-primary-50/70 p-3">
        <label class="flex cursor-pointer items-center justify-between gap-2">
          <div>
            <span class="text-sm font-bold text-primary-950 flex items-center gap-1.5"><i class="ri-git-merge-line text-primary-600"></i>Thuộc tính chung có nhiều phân loại (biến thể)</span>
            <p class="text-[11px] text-primary-800/80 mt-0.5">Đồng bộ cho tất cả Chủ sân &amp; khách Đặt sân (màu sắc, kích cỡ, dung tích...).</p>
          </div>
          <input type="checkbox" id="adm-sv-has-vars" ${s.hasVariants ? 'checked' : ''} class="h-5 w-5 accent-primary-600 cursor-pointer">
        </label>
        <div id="adm-sv-vars-container" class="${s.hasVariants ? '' : 'hidden'} mt-3 border-t border-primary-200/80 pt-3">
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-bold text-foreground-900">Danh sách phân loại:</span>
            <button type="button" id="adm-sv-add-var" class="rounded bg-primary-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"><i class="ri-add-line"></i>Thêm biến thể</button>
          </div>
          <div id="adm-sv-variant-list" class="space-y-1.5 max-h-52 overflow-y-auto pr-1"></div>
        </div>
      </div>
      <div><label class="${LABEL}">Giá chuẩn (đ)</label><input type="number" name="price" min="0" step="1000" value="${s.price || 0}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Tồn kho chung</label><input type="number" name="stock" min="0" value="${s.stock || 0}" class="${INPUT}"></div>
      <label class="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="active" ${s.active !== false ? 'checked' : ''} class="accent-primary-500">Hiển thị dùng chung cho chủ sân &amp; khách</label>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu</button>`,
    'max-w-2xl'
  );

  const hasVarsEl = m.el.querySelector('#adm-sv-has-vars');
  const varsContEl = m.el.querySelector('#adm-sv-vars-container');
  hasVarsEl.addEventListener('change', () => {
    varsContEl.classList.toggle('hidden', !hasVarsEl.checked);
    if (hasVarsEl.checked && variants.length === 0) {
      variants.push({ name: 'Tiêu chuẩn', sku: 'SKU-01', price: Number(m.el.querySelector('input[name="price"]').value) || 0, stock: Number(m.el.querySelector('input[name="stock"]').value) || 10 });
      renderVariantRows();
    }
  });
  m.el.querySelector('#adm-sv-add-var').addEventListener('click', () => {
    variants.push({ name: '', sku: `SKU-${variants.length + 1}`, price: Number(m.el.querySelector('input[name="price"]').value) || 0, stock: 10 });
    renderVariantRows();
  });
  m.el.addEventListener('click', (ev) => {
    const delBtn = ev.target.closest('[data-vdel]');
    if (delBtn) {
      variants.splice(Number(delBtn.dataset.vdel), 1);
      renderVariantRows();
    }
  });
  m.el.addEventListener('input', (ev) => {
    const input = ev.target.closest('[data-vfield]');
    if (!input) return;
    const row = input.closest('[data-vidx]');
    if (!row) return;
    const idx = Number(row.dataset.vidx);
    const field = input.dataset.vfield;
    if (variants[idx]) {
      variants[idx][field] = ['price', 'stock'].includes(field) ? Number(input.value) : input.value;
    }
  });
  renderVariantRows();

  m.el.querySelector('[data-ok]').addEventListener('click', async () => {
    const form = m.el.querySelector('form');
    const f = formData(form);
    const hasVars = hasVarsEl.checked;
    if (hasVars && variants.length === 0) return toast('Vui lòng thêm ít nhất 1 biến thể.', 'error');
    if (await run(api('admin', 'shared_service_save', {
      ...f,
      id: item ? item.id : '',
      price: Number(f.price) || 0,
      stock: Number(f.stock) || 0,
      hasVariants: hasVars,
      variants: hasVars ? variants : [],
      active: form.active.checked,
    }), 'Đã lưu dịch vụ dùng chung.', 'categories')) m.close();
  });
}

async function renderCategories() {
  const [list, sharedServices] = await Promise.all([
    get('categories', 'categories'),
    api('admin', 'shared_services').catch(() => []),
  ]);
  const isSuper = PAGE.access.roleKey === 'super_admin';
  actions().innerHTML = isSuper ? `<button type="button" id="cat-add" class="${BTN}"><i class="ri-add-line"></i>Thêm danh mục</button>` : '';
  if (isSuper && actions().querySelector('#cat-add')) actions().querySelector('#cat-add').onclick = () => categoryForm();

              const col = (kind, title) => `<section class="${CARD}">
    ${sectionTitle(title, isSuper ? `<button type="button" data-add="${kind}" class="${BTN_SM}"><i class="ri-add-line"></i>Thêm</button>` : '<span class="text-xs font-medium text-foreground-400">Chỉ xem (NV)</span>')}
    <ul class="divide-y divide-background-200">${list.filter((c) => c.kind === kind).map((c) => `
      <li class="flex items-center gap-3 px-4 py-3 ${c.active ? '' : 'opacity-60'}">
        <span class="flex h-9 w-9 items-center justify-center rounded-md bg-primary-50 text-primary-600"><i class="${esc(c.icon)}"></i></span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold">${esc(c.name)} ${c.active ? '' : '<span class="rounded bg-accent-50 px-1.5 py-0.5 text-[10px] font-semibold text-accent-700">(Đã ẩn)</span>'}</p>
          <p class="truncate text-xs text-foreground-500">${esc(c.description || c.slug)} · ${c.courtCount} sân</p>
        </div>
        ${isSuper ? `
          <div class="flex items-center gap-1">
            <button type="button" data-toggle="${c.id}" class="${BTN_SM}" title="${c.active ? 'Ẩn danh mục' : 'Hiện danh mục'}">
              <i class="${c.active ? 'ri-eye-off-line' : 'ri-eye-line'}"></i>${c.active ? 'Ẩn' : 'Hiện'}
            </button>
            <button type="button" data-edit="${c.id}" class="${BTN_SM}" title="Sửa danh mục"><i class="ri-edit-line"></i>Sửa</button>
            <button type="button" data-del="${c.id}" class="${BTN_SM_DANGER}" title="Xóa danh mục"><i class="ri-delete-bin-line"></i></button>
          </div>
        ` : '<span class="text-xs text-foreground-400">Chỉ xem</span>'}
      </li>`).join('') || '<li class="px-4 py-5 text-sm text-foreground-500">Chưa có danh mục.</li>'}</ul></section>`;

  const sharedSvcHtml = `
    <section class="${CARD} mt-5">
      ${sectionTitle('Thuộc tính & Dịch vụ dùng chung (Chủ sân & Quản trị)', isSuper ? `<button type="button" id="adm-sv-add" class="${BTN_SM}"><i class="ri-add-line"></i>Thêm dịch vụ chung</button>` : '<span class="text-xs font-medium text-foreground-400">Chỉ xem (NV)</span>')}
      <div class="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
        ${(sharedServices || []).map((s) => {
          const hasVars = s.hasVariants && Array.isArray(s.variants) && s.variants.length > 0;
          const catMeta = SVC_CATS[s.category] || SVC_CATS.other;
          return `
            <div class="rounded-lg border border-background-200 bg-white p-3.5 ${s.active ? '' : 'opacity-60'}">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <p class="font-semibold text-sm text-foreground-950">${esc(s.name)}</p>
                    ${hasVars ? `<span class="rounded bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">${s.variants.length} phân loại</span>` : ''}
                  </div>
                  <p class="mt-0.5 text-xs text-foreground-500"><i class="${catMeta[1]}"></i> ${catMeta[0]} · ${money(s.price)}/${esc(s.unit)} · Tồn ${s.stock}</p>
                </div>
                ${isSuper ? `
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-sv-edit="${esc(s.id)}" class="${BTN_SM}" title="Sửa dịch vụ chung"><i class="ri-edit-line"></i></button>
                    <button type="button" data-sv-del="${esc(s.id)}" class="${BTN_SM_DANGER}" title="Xóa dịch vụ chung"><i class="ri-delete-bin-line"></i></button>
                  </div>
                ` : ''}
              </div>
              ${hasVars ? `
                <div class="mt-2.5 flex flex-wrap gap-1 border-t border-background-200 pt-2">
                  ${s.variants.map((v) => `<span class="rounded bg-background-100 px-2 py-0.5 text-[10px] text-foreground-700">${esc(v.name)} (${money(v.price)})</span>`).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('') || '<p class="col-span-full py-4 text-sm text-foreground-500">Chưa có dịch vụ dùng chung.</p>'}
      </div>
    </section>
  `;

  main().innerHTML = `<div class="grid grid-cols-1 gap-5 lg:grid-cols-3">${col('sport', 'Loại sân')}${col('amenity', 'Tiện ích')}${col('area', 'Khu vực')}</div>${sharedSvcHtml}`;
  const root = main();
  if (isSuper) {
    on(root, 'click', '[data-add]', (e, el) => categoryForm(null, el.dataset.add));
    on(root, 'click', '[data-edit]', (e, el) => categoryForm(list.find((c) => c.id === el.dataset.edit)));
    on(root, 'click', '[data-toggle]', (e, el) => {
      const c = list.find((x) => x.id === el.dataset.toggle);
      run(api('admin', 'category_toggle', { id: c.id }), c.active ? 'Đã ẩn danh mục.' : 'Đã hiển thị danh mục.', 'categories');
    });
    on(root, 'click', '[data-del]', async (e, el) => {
      const c = list.find((x) => x.id === el.dataset.del);
      if (await confirmBox({ title: `Xóa danh mục "${esc(c.name)}"?`, message: c.courtCount ? `Đang có ${c.courtCount} sân dùng danh mục này — sân vẫn giữ nguyên, chỉ bộ lọc bị mất.` : 'Danh mục sẽ bị xóa khỏi bộ lọc tìm sân.', confirmText: 'Xóa', danger: true }))
        run(api('admin', 'category_delete', { id: c.id }), 'Đã xóa danh mục.', 'categories');
    });
    const addSvBtn = root.querySelector('#adm-sv-add');
    if (addSvBtn) addSvBtn.onclick = () => sharedServiceForm();
    on(root, 'click', '[data-sv-edit]', (e, el) => sharedServiceForm((sharedServices || []).find((x) => x.id === el.dataset.svEdit)));
    on(root, 'click', '[data-sv-del]', async (e, el) => {
      const s = (sharedServices || []).find((x) => x.id === el.dataset.svDel);
      if (s && await confirmBox({ title: `Xóa dịch vụ chung "${esc(s.name)}"?`, message: 'Dịch vụ này sẽ bị gỡ khỏi danh sách dùng chung của Chủ sân và Đặt sân.', confirmText: 'Xóa', danger: true }))
        run(api('admin', 'shared_service_delete', { id: s.id }), 'Đã xóa dịch vụ dùng chung.', 'categories');
    });
  }
}

// =====================================================================
// NỘI DUNG WEBSITE
// =====================================================================
const KIND = {banner: ['Banner', 'ri-image-line'], news: ['Tin tức', 'ri-newspaper-line'], faq: ['Câu hỏi thường gặp', 'ri-question-answer-line'], policy: ['Chính sách', 'ri-file-shield-2-line'] };
          const CSTATUS = {published: ['Đang hiển thị', 'bg-primary-50 text-primary-700'], draft: ['Bản nháp', 'bg-accent-50 text-accent-800'], archived: ['Lưu trữ', 'bg-background-100 text-foreground-600'] };

          function contentForm(c = null, kind = 'news') {
  const x = c || {kind, title: '', summary: '', body: '', image: '', linkUrl: '', status: 'draft', pinned: false, sortOrder: 0 };
          const m = modal(c ? 'Sửa nội dung' : 'Thêm nội dung', `<form class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label class="${LABEL}">Loại</label><select name="kind" class="${INPUT}">${Object.entries(KIND).map(([k, [l]]) => `<option value="${k}" ${x.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <div><label class="${LABEL}">Trạng thái</label><select name="status" class="${INPUT}">${Object.entries(CSTATUS).map(([k, [l]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="sm:col-span-2"><label class="${LABEL}">Tiêu đề / câu hỏi</label><input name="title" value="${esc(x.title)}" class="${INPUT}"></div>
            <div class="sm:col-span-2"><label class="${LABEL}">Tóm tắt</label><input name="summary" value="${esc(x.summary)}" class="${INPUT}"></div>
            <div class="sm:col-span-2"><label class="${LABEL}">Nội dung / câu trả lời</label><textarea name="body" rows="5" class="${INPUT}">${esc(x.body)}</textarea></div>
            <div><label class="${LABEL}">Ảnh (URL)</label><input name="image" value="${esc(x.image)}" class="${INPUT}"></div>
            <div><label class="${LABEL}">Đường dẫn khi bấm</label><input name="linkUrl" value="${esc(x.linkUrl)}" class="${INPUT}" placeholder="/uu-dai"></div>
            <div><label class="${LABEL}">Thứ tự</label><input type="number" name="sortOrder" value="${x.sortOrder}" class="${INPUT}"></div>
            <label class="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" name="pinned" ${x.pinned ? 'checked' : ''} class="accent-primary-500">Ghim lên đầu</label></form>`,
          `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu nội dung</button>`, 'max-w-2xl');
  m.el.querySelector('[data-ok]').addEventListener('click', async () => {
    const form = m.el.querySelector('form');
          if (await run(api('admin', 'content_save', {...formData(form), id: c ? c.id : '', sortOrder: Number(form.sortOrder.value) || 0, pinned: form.pinned.checked }), 'Đã lưu nội dung.', 'contents')) m.close();
  });
}

          async function renderContent() {
  const all = await get('contents', 'contents');
          const f = filter('content', {kind: 'all' });
  const list = all.filter((c) => f.kind === 'all' || c.kind === f.kind);
          actions().innerHTML = `<button type="button" id="ct-add" class="${BTN}"><i class="ri-add-line"></i>Thêm nội dung</button>`;
  actions().querySelector('#ct-add').onclick = () => contentForm(null, f.kind === 'all' ? 'news' : f.kind);
          main().innerHTML = `
          <div class="mb-4 flex flex-wrap gap-2"><button type="button" data-k="all" class="${chip(f.kind === 'all')}">Tất cả<span class="opacity-75">${all.length}</span></button>${Object.entries(KIND).map(([k, [l, i]]) => `<button type="button" data-k="${k}" class="${chip(f.kind === k)}"><i class="${i}"></i>${l}<span class="opacity-75">${all.filter((c) => c.kind === k).length}</span></button>`).join('')}</div>
          ${list.length ? `<div class="grid grid-cols-1 gap-3 md:grid-cols-2">${list.map((c) => `<article class="${CARD} flex gap-3 p-4">${c.image ? `<img src="${esc(c.image)}" alt="" class="h-20 w-28 shrink-0 rounded bg-background-200 object-cover" loading="lazy">` : `<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-background-100 text-foreground-500"><i class="${KIND[c.kind][1]} text-xl"></i></span>`}
    <div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-1.5"><span class="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold">${KIND[c.kind][0]}</span><span class="rounded-full px-2 py-0.5 text-[10px] font-semibold ${CSTATUS[c.status][1]}">${CSTATUS[c.status][0]}</span>${c.pinned ? '<i class="ri-pushpin-fill text-accent-500"></i>' : ''}</div>
    <p class="mt-1 font-semibold text-foreground-950">${esc(c.title)}</p><p class="line-clamp-2 text-xs text-foreground-500">${esc(c.summary || c.body)}</p>
    <div class="mt-2 flex items-center gap-1.5"><button type="button" data-edit="${c.id}" class="${BTN_SM}"><i class="ri-edit-line"></i>Sửa</button><button type="button" data-del="${c.id}" class="${BTN_SM_DANGER}"><i class="ri-delete-bin-line"></i></button><span class="ml-auto text-[11px] text-foreground-400">${formatDateTime(c.updatedAt)}</span></div></div></article>`).join('')}</div>` : emptyState('ri-article-line', 'Chưa có nội dung')}`;
          const root = main();
  on(root, 'click', '[data-k]', (e, el) => {f.kind = el.dataset.k; render(); });
  on(root, 'click', '[data-edit]', (e, el) => contentForm(all.find((c) => c.id === el.dataset.edit)));
  on(root, 'click', '[data-del]', async (e, el) => {
    if (await confirmBox({title: 'Xóa nội dung?', message: 'Nội dung sẽ không còn hiển thị trên website.', confirmText: 'Xóa', danger: true })) run(api('admin', 'content_delete', {id: el.dataset.del }), 'Đã xóa nội dung.', 'contents');
  });
}

          // =====================================================================
          // KIỂM DUYỆT, BÁO CÁO & LIÊN HỆ CỦA KHÁCH
          // =====================================================================
          const RSTATUS = {open: ['Chờ xử lý', 'bg-amber-100 text-amber-800'], reviewing: ['Đang xử lý', 'bg-secondary-50 text-secondary-800'], resolved: ['Đã xử lý', 'bg-emerald-100 text-emerald-800'], rejected: ['Từ chối', 'bg-red-50 text-red-600'] };
          const MSTATUS = {approved: ['Hiển thị', 'bg-emerald-100 text-emerald-800'], pending: ['Chờ duyệt', 'bg-amber-100 text-amber-800'], hidden: ['Đã ẩn', 'bg-background-200 text-foreground-700'] };
          const CONTACT_STATUS = {new: ['Chưa phản hồi', 'bg-amber-100 text-amber-800'], in_progress: ['Đang xử lý', 'bg-secondary-50 text-secondary-800'], resolved: ['Đã phản hồi', 'bg-emerald-100 text-emerald-800'] };
          const SEV = {low: ['Thấp', 'text-foreground-500'], medium: ['Trung bình', 'text-amber-800'], high: ['Cao', 'text-red-600 font-bold'] };
          const TTYPE = {review: 'Đánh giá', court: 'Sân', account: 'Tài khoản', booking: 'Đơn đặt sân' };

          function modKpiCard(topColor, label, value, sub) {
            return `<div class="${CARD} px-4 py-3.5" style="border-top:3px solid ${topColor}">
              <p class="text-xs font-medium text-foreground-500">${label}</p>
              <p class="mt-1 font-heading text-2xl font-extrabold text-foreground-950">${value}</p>
              ${sub ? `<p class="mt-0.5 text-[11px] text-foreground-500">${sub}</p>` : ''}
            </div>`;
          }

          function modPagination(total, page, pageSize, pageKey) {
            const totalPages = Math.max(1, Math.ceil(total / pageSize));
            const cur = Math.min(Math.max(1, page), totalPages);
            const start = total === 0 ? 0 : (cur - 1) * pageSize + 1;
            const end = Math.min(total, cur * pageSize);
            const pages = [];
            for (let p = 1; p <= totalPages; p++) {
              pages.push(`<button type="button" data-page-key="${pageKey}" data-page="${p}" style="min-width:32px" class="h-8 cursor-pointer rounded px-2 text-xs font-semibold transition-colors ${p === cur ? 'bg-primary-600 text-white' : 'border border-background-300 bg-white text-foreground-700 hover:bg-background-100'}">${p}</button>`);
            }
            return `<div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-background-200 pt-3 text-xs text-foreground-500">
              <span>Hiển thị ${start}–${end} / ${total} mục</span>
              <div class="flex items-center gap-1">
                <button type="button" data-page-key="${pageKey}" data-page="${cur - 1}" ${cur <= 1 ? 'disabled' : ''} class="h-8 cursor-pointer rounded border border-background-300 bg-white px-2.5 text-xs font-medium text-foreground-700 hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-40">&lt; Trước</button>
                ${pages.join('')}
                <button type="button" data-page-key="${pageKey}" data-page="${cur + 1}" ${cur >= totalPages ? 'disabled' : ''} class="h-8 cursor-pointer rounded border border-background-300 bg-white px-2.5 text-xs font-medium text-foreground-700 hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-40">Sau &gt;</button>
              </div>
            </div>`;
          }

          async function renderModeration() {
  const d = await get('moderation', 'moderation');
  const urlSub = new URLSearchParams(location.search).get('sub') || PAGE.sub || '';
  const defaultView = ['reviews', 'reports', 'contacts'].includes(urlSub) ? urlSub : 'reviews';
  const f = filter('moderation', {
    view: defaultView,
    rs: 'all', rr: 'all', rq: '', rPage: 1,
    pt: 'all', ps: 'all', pq: '', pPage: 1, reportId: '',
    cs: 'all', cq: '', cPage: 1,
  });
  const PAGE_SIZE = 5;
  const allContacts = d.contacts || [];
  const reviewQuery = (f.rq || '').trim().toLowerCase();
  const reviews = d.reviews
    .filter((r) => f.rs === 'all' || r.moderationStatus === f.rs)
    .filter((r) => f.rr === 'all' || String(r.rating) === f.rr)
    .filter((r) => !reviewQuery || `${r.name} ${r.courtName} ${r.comment} ${r.bookingCode || ''} ${(r.tags || []).join(' ')}`.toLowerCase().includes(reviewQuery))
    .sort((a, b) => Number(a.moderationStatus !== 'pending') - Number(b.moderationStatus !== 'pending'));

  const reportQuery = (f.pq || '').trim().toLowerCase();
  const repRank = (s) => (s === 'open' ? 0 : s === 'reviewing' ? 1 : 2);
  const reports = d.reports
    .filter((r) => f.pt === 'all' || r.targetType === f.pt)
    .filter((r) => f.ps === 'all' || r.status === f.ps)
    .filter((r) => !reportQuery || `${r.id} ${r.reporterName} ${r.targetLabel} ${r.reason} ${r.detail}`.toLowerCase().includes(reportQuery))
    .sort((a, b) => repRank(a.status) - repRank(b.status));

  const cq = (f.cq || '').trim().toLowerCase();
  const contactRank = (s) => (s === 'new' ? 0 : s !== 'resolved' ? 1 : 2);
  const contacts = allContacts
    .filter((c) => f.cs === 'all' || (f.cs === 'resolved' ? c.status === 'resolved' : c.status !== 'resolved'))
    .filter((c) => !cq || `${c.name} ${c.email} ${c.phone} ${c.topic} ${c.message}`.toLowerCase().includes(cq))
    .sort((a, b) => contactRank(a.status) - contactRank(b.status));

  const pendingRevCount = d.reviews.filter((r) => r.moderationStatus === 'pending').length;
  const openRepCount = d.reports.filter((r) => ['open', 'reviewing'].includes(r.status)).length;
  const openContactCount = allContacts.filter((c) => c.status !== 'resolved').length;
  const newContactCount = allContacts.filter((c) => c.status === 'new').length;

  const rTotalPages = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE));
  f.rPage = Math.min(Math.max(1, f.rPage || 1), rTotalPages);
  const pagedReviews = reviews.slice((f.rPage - 1) * PAGE_SIZE, f.rPage * PAGE_SIZE);

  const pTotalPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  f.pPage = Math.min(Math.max(1, f.pPage || 1), pTotalPages);
  const pagedReports = reports.slice((f.pPage - 1) * PAGE_SIZE, f.pPage * PAGE_SIZE);

  const cTotalPages = Math.max(1, Math.ceil(contacts.length / PAGE_SIZE));
  f.cPage = Math.min(Math.max(1, f.cPage || 1), cTotalPages);
  const pagedContacts = contacts.slice((f.cPage - 1) * PAGE_SIZE, f.cPage * PAGE_SIZE);

  const activeReport = f.reportId ? d.reports.find((r) => String(r.id) === String(f.reportId)) : null;

  const refreshModAndBadges = async () => {
    delete C.moderation;
    delete C.overview;
    try {
      const ov = await api('admin', 'overview');
      C.overview = ov;
      updateAdminSidebarBadges(ov);
    } catch {}
    render();
  };

  const openContactReplyModal = (c) => {
    const st = CONTACT_STATUS[c.status] || CONTACT_STATUS.new;
    const m = modal(
      `<span class="flex items-center gap-2"><i class="ri-mail-send-line text-primary-600"></i> Chi tiết &amp; phản hồi liên hệ #${c.id}</span>`,
      `<form id="ct-reply-form" class="space-y-4">
        <div class="rounded-lg border border-background-200 bg-background-50 p-3.5 text-xs space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="font-bold text-foreground-950">${esc(c.name)} <span class="font-normal text-foreground-500">· ${esc(c.email)}${c.phone ? ' · ' + esc(c.phone) : ''}</span></p>
            <span class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st[1]}">${st[0]}</span>
          </div>
          <p class="font-semibold text-primary-700">${esc(c.topic || 'Liên hệ')}</p>
          <p class="whitespace-pre-line rounded bg-white p-2.5 text-foreground-800 border border-background-200">${esc(c.message)}</p>
          <p class="text-[11px] text-foreground-400">Gửi lúc: ${formatDateTime(c.createdAt)}${c.mailSent ? ' · Đã gửi email phản hồi' : ''}</p>
        </div>
        <div>
          <label class="${LABEL}">Nội dung phản hồi cho khách <span class="text-accent-600">*</span></label>
          <textarea name="note" rows="4" class="${INPUT}" placeholder="Nhập nội dung trả lời gửi về email ${esc(c.email)}...">${esc(c.adminNote || '')}</textarea>
          <p class="mt-1 text-xs text-foreground-500">Nội dung sẽ được gửi trực tiếp tới email <b>${esc(c.email)}</b> của khách hàng.</p>
        </div>
      </form>`,
      `<button type="button" data-close class="${BTN_OUT}">Đóng</button><button type="button" data-ok class="${BTN}"><i class="ri-send-plane-line"></i>Gửi phản hồi</button>`,
      'max-w-lg',
    );
    const btnOk = m.el.querySelector('[data-ok]');
    btnOk.onclick = async () => {
      const form = m.el.querySelector('#ct-reply-form');
      const note = form.note.value.trim();
      if (note.length < 3) return toast('Vui lòng nhập nội dung phản hồi (ít nhất 3 ký tự).', 'error');
      setBusy(btnOk, true, 'Đang gửi...');
      try {
        const res = await api('admin', 'contact_update', { id: c.id, status: 'resolved', note, sendEmail: 1 });
        m.close();
        if (res.mailSent) {
          toast('Đã gửi email phản hồi tới khách hàng!', 'success');
        } else {
          toast(`Đã lưu phản hồi nhưng gửi email thất bại: ${res.mailError || 'Kiểm tra lại Cấu hình Email (SMTP).'}`, 'warning');
        }
        await refreshModAndBadges();
      } catch (err) {
        toast(err.message || 'Không thể gửi phản hồi.', 'error');
      } finally {
        setBusy(btnOk, false);
      }
    };
  };

          const allReviewsAvg = d.reviews.length
            ? (d.reviews.reduce((sum, review) => sum + review.rating, 0) / d.reviews.length).toFixed(1)
            : '—';

          let bodyHtml = '';
          if (f.view === 'reviews') {
            bodyHtml = `<section class="${CARD} p-5">
              <div class="mb-4">
                <h2 class="font-heading text-base font-bold text-foreground-950">Danh sách đánh giá</h2>
                <p class="mt-0.5 text-xs text-foreground-500">Kiểm duyệt đánh giá sân của khách hàng, cho phép hiển thị công khai hoặc ẩn đánh giá vi phạm.</p>
              </div>
              <form id="rv-filter-form" class="mb-4 flex flex-wrap items-center gap-2">
                <div style="flex:1 1 220px;min-width:200px">${search('review-q', f.rq, 'Tìm theo tên khách, sân, nội dung...')}</div>
                <select id="review-rating" style="width:auto;flex:0 0 auto" class="${INPUT.replace('w-full', '')}">
                  <option value="all">Tất cả sao</option>
                  ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${f.rr === String(n) ? 'selected' : ''}>${n} sao</option>`).join('')}
                </select>
                <select id="review-status" style="width:auto;flex:0 0 auto" class="${INPUT.replace('w-full', '')}">
                  <option value="all">Tất cả trạng thái</option>
                  ${Object.entries(MSTATUS).map(([k, [l]]) => `<option value="${k}" ${f.rs === k ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <button type="submit" style="flex:0 0 auto;padding:10px 16px" class="${BTN_SM_PRI} text-xs">Lọc</button>
              </form>
              ${pagedReviews.length ? table(
                ['STT', 'Khách hàng', 'Sân', 'Số sao', 'Nội dung', 'Ngày', 'Trạng thái', 'Thao tác'],
                pagedReviews.map((r, idx) => {
                  const st = MSTATUS[r.moderationStatus] || MSTATUS.pending;
                  const rowNum = (f.rPage - 1) * PAGE_SIZE + idx + 1;
                  return `<tr>
                    ${td(`<span class="text-xs font-semibold text-foreground-500">${rowNum}</span>`)}
                    ${td(`<p class="font-semibold text-foreground-950">${esc(r.name)}</p>${r.bookingCode ? `<p class="text-[11px] text-foreground-400">Đơn ${esc(r.bookingCode)}</p>` : ''}`)}
                    ${td(`<span class="text-xs font-medium text-foreground-800">${esc(r.courtName)}</span>`)}
                    ${td(`<span class="whitespace-nowrap text-xs text-amber-500" title="${r.rating} sao">${'★'.repeat(r.rating)}${'☆'.repeat(Math.max(0, 5 - r.rating))}</span>`)}
                    ${td(`<p class="max-w-xs text-xs leading-relaxed text-foreground-700 line-clamp-2">${esc(r.comment)}</p>${r.moderationNote ? `<p class="mt-1 text-[11px] text-foreground-400">Ghi chú: ${esc(r.moderationNote)}</p>` : ''}`)}
                    ${td(`<span class="whitespace-nowrap text-xs text-foreground-500">${esc(r.dateLabel)}</span>`)}
                    ${td(`<span class="inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st[1]}">${st[0]}</span>`)}
                    ${td(`<div class="flex items-center gap-1.5 whitespace-nowrap">
                      ${r.moderationStatus !== 'approved' ? `<button type="button" data-approve="${r.id}" class="cursor-pointer rounded border border-primary-500 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Hiển thị</button>` : ''}
                      ${r.moderationStatus !== 'hidden' ? `<button type="button" data-hide="${r.id}" class="cursor-pointer rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-600">Ẩn</button>` : ''}
                    </div>`)}
                  </tr>`;
                }).join(''),
                880,
              ) : `<div class="py-6">${emptyState('ri-star-smile-line', 'Không có đánh giá phù hợp')}</div>`}
              ${reviews.length ? modPagination(reviews.length, f.rPage, PAGE_SIZE, 'rPage') : ''}
            </section>`;
          } else if (f.view === 'reports') {
            if (activeReport) {
              const rep = activeReport;
              const rst = RSTATUS[rep.status] || RSTATUS.open;
              bodyHtml = `<section class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 class="font-heading text-base font-bold text-foreground-950">Chi tiết khiếu nại #${esc(rep.id)}</h2>
                    <p class="mt-0.5 text-xs text-foreground-500">Xem thông tin khiếu nại và cập nhật trạng thái xử lý.</p>
                  </div>
                  <button type="button" id="rp-back-list" class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary-700 hover:underline">
                    <i class="ri-arrow-left-line"></i> Quay lại danh sách
                  </button>
                </div>
                <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div class="${CARD} p-5">
                    <h3 class="font-heading text-sm font-bold text-foreground-950 border-b border-background-200 pb-3">Thông tin khiếu nại</h3>
                    <dl class="mt-3 divide-y divide-background-100 text-xs">
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Mã</dt><dd class="font-mono font-semibold text-foreground-900">${esc(rep.id)}</dd></div>
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Người gửi</dt><dd class="font-semibold text-foreground-900 text-right">${esc(rep.reporterName)}${rep.reporterContact ? ` · ${esc(rep.reporterContact)}` : ''}</dd></div>
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Đối tượng / Sân</dt><dd class="font-semibold text-foreground-900 text-right">${esc(rep.targetLabel)}</dd></div>
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Loại</dt><dd class="font-medium text-foreground-800">${esc(TTYPE[rep.targetType] || rep.targetType)}</dd></div>
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Tiêu đề</dt><dd class="font-semibold text-foreground-900 text-right">${esc(rep.reason)}</dd></div>
                      <div class="flex justify-between gap-3 py-2"><dt class="text-foreground-500">Ngày gửi</dt><dd class="text-foreground-700">${formatDateTime(rep.createdAt)}</dd></div>
                      <div class="flex items-center justify-between gap-3 py-2"><dt class="text-foreground-500">Trạng thái</dt><dd><span class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${rst[1]}">${rst[0]}</span></dd></div>
                    </dl>
                    <div class="mt-3">
                      <p class="text-xs font-semibold text-foreground-700 mb-1.5">Nội dung:</p>
                      <div class="rounded-md border border-background-200 bg-background-50 p-3 text-xs leading-relaxed text-foreground-800 whitespace-pre-line">${esc(rep.detail || rep.reason)}</div>
                    </div>
                    ${rep.reviewComment ? `<div class="mt-3 rounded-md border-l-4 border-amber-400 bg-amber-50/60 p-3 text-xs text-foreground-800">
                      <p class="font-semibold text-foreground-950">Đánh giá bị báo cáo · ${esc(rep.reviewAuthor)} (${'★'.repeat(rep.reviewRating)}) · ${MSTATUS[rep.reviewModStatus]?.[0] || rep.reviewModStatus}</p>
                      <p class="mt-1 italic">"${esc(rep.reviewComment)}"</p>
                    </div>` : ''}
                  </div>
                  <form id="rp-detail-form" class="${CARD} p-5 flex flex-col justify-between">
                    <div class="space-y-4">
                      <h3 class="font-heading text-sm font-bold text-foreground-950 border-b border-background-200 pb-3">Xử lý khiếu nại</h3>
                      <div>
                        <label class="${LABEL}" for="rp-status-select">Chuyển trạng thái</label>
                        <select id="rp-status-select" name="status" class="${INPUT}">
                          ${Object.entries(RSTATUS).map(([k, [l]]) => `<option value="${k}" ${rep.status === k ? 'selected' : ''}>${l}</option>`).join('')}
                        </select>
                      </div>
                      ${rep.targetType === 'review' && rep.reviewModStatus !== 'hidden' ? `
                        <label class="flex items-center gap-2 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-medium text-foreground-800 cursor-pointer">
                          <input type="checkbox" name="hideReview" class="h-4 w-4 accent-red-600" ${rep.status !== 'rejected' ? 'checked' : ''}>
                          Đồng thời ẩn đánh giá vi phạm này khỏi trang sân
                        </label>` : ''}
                      <div>
                        <label class="${LABEL}" for="rp-note-input">Nội dung phản hồi cho khách</label>
                        <textarea id="rp-note-input" name="note" rows="5" class="${INPUT}" placeholder="Nhập kết quả xử lý hoặc phản hồi gửi cho khách/chủ sân...">${esc(rep.resolutionNote || '')}</textarea>
                      </div>
                    </div>
                    <div class="mt-5 flex items-center gap-2">
                      <button type="submit" id="rp-submit-btn" class="${BTN_SM_PRI} !px-4 !py-2.5 text-xs"><i class="ri-send-plane-line"></i> Gửi phản hồi</button>
                      <button type="button" id="rp-cancel-btn" class="${BTN_OUT} !px-4 !py-2 text-xs">Hủy</button>
                    </div>
                  </form>
                </div>
              </section>`;
            } else {
              bodyHtml = `<section class="${CARD} p-5">
                <div class="mb-4">
                  <h2 class="font-heading text-base font-bold text-foreground-950">Danh sách khiếu nại</h2>
                  <p class="mt-0.5 text-xs text-foreground-500">Tiếp nhận, xem chi tiết và xử lý các khiếu nại về sân, đơn đặt hoặc đánh giá.</p>
                </div>
                <form id="rp-filter-form" class="mb-4 flex flex-wrap items-center gap-2">
                  <div style="flex:1 1 220px;min-width:200px">${search('rp-q', f.pq, 'Tìm theo mã, tên, nội dung...')}</div>
                  <select id="rp-type" style="width:auto;flex:0 0 auto" class="${INPUT.replace('w-full', '')}">
                    <option value="all">Tất cả loại</option>
                    ${Object.entries(TTYPE).map(([k, l]) => `<option value="${k}" ${f.pt === k ? 'selected' : ''}>${l}</option>`).join('')}
                  </select>
                  <select id="rp-status" style="width:auto;flex:0 0 auto" class="${INPUT.replace('w-full', '')}">
                    <option value="all">Tất cả trạng thái</option>
                    ${Object.entries(RSTATUS).map(([k, [l]]) => `<option value="${k}" ${f.ps === k ? 'selected' : ''}>${l}</option>`).join('')}
                  </select>
                  <button type="submit" style="flex:0 0 auto;padding:10px 16px" class="${BTN_SM_PRI} text-xs">Lọc</button>
                </form>
                ${pagedReports.length ? table(
                  ['STT', 'Người khiếu nại', 'Sân / Đối tượng', 'Loại', 'Nội dung', 'Ngày gửi', 'Trạng thái', 'Thao tác'],
                  pagedReports.map((r, idx) => {
                    const st = RSTATUS[r.status] || RSTATUS.open;
                    const rowNum = (f.pPage - 1) * PAGE_SIZE + idx + 1;
                    return `<tr>
                      ${td(`<span class="text-xs font-semibold text-foreground-500">${rowNum}</span>`)}
                      ${td(`<p class="font-semibold text-foreground-950">${esc(r.reporterName)}</p>${r.reporterContact ? `<p class="text-[11px] text-foreground-400">${esc(r.reporterContact)}</p>` : ''}`)}
                      ${td(`<span class="text-xs font-medium text-foreground-800">${esc(r.targetLabel)}</span>`)}
                      ${td(`<span class="whitespace-nowrap text-xs text-foreground-600">${esc(TTYPE[r.targetType] || r.targetType)}</span>`)}
                      ${td(`<p class="max-w-xs text-xs text-foreground-700 line-clamp-2">${esc(r.reason)}${r.detail ? ` — ${esc(r.detail)}` : ''}</p>`)}
                      ${td(`<span class="whitespace-nowrap text-xs text-foreground-500">${formatDateTime(r.createdAt)}</span>`)}
                      ${td(`<span class="inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st[1]}">${st[0]}</span>`)}
                      ${td(`<button type="button" data-view-report="${esc(r.id)}" class="${BTN_SM_PRI} !px-3 !py-1.5 text-xs">Xem</button>`)}
                    </tr>`;
                  }).join(''),
                  920,
                ) : `<div class="py-6">${emptyState('ri-flag-line', 'Không có khiếu nại phù hợp')}</div>`}
                ${reports.length ? modPagination(reports.length, f.pPage, PAGE_SIZE, 'pPage') : ''}
              </section>`;
            }
          } else {
            bodyHtml = `<section class="${CARD} p-5">
              <div class="mb-4">
                <h2 class="font-heading text-base font-bold text-foreground-950">Danh sách liên hệ</h2>
                <p class="mt-0.5 text-xs text-foreground-500">Xem tin nhắn liên hệ từ khách hàng và gửi email phản hồi trực tiếp.</p>
              </div>
              <form id="ct-filter-form" class="mb-4 flex flex-wrap items-center gap-2">
                <div style="flex:1 1 220px;min-width:200px">${search('ct-q', f.cq, 'Tìm theo tên, email, SĐT, tiêu đề...')}</div>
                <select id="ct-status" style="width:auto;flex:0 0 auto" class="${INPUT.replace('w-full', '')}">
                  <option value="all">Tất cả trạng thái</option>
                  <option value="new" ${f.cs === 'new' ? 'selected' : ''}>Chưa phản hồi</option>
                  <option value="resolved" ${f.cs === 'resolved' ? 'selected' : ''}>Đã phản hồi</option>
                </select>
                <button type="submit" style="flex:0 0 auto;padding:10px 16px" class="${BTN_SM_PRI} text-xs">Lọc</button>
              </form>
              ${pagedContacts.length ? table(
                ['STT', 'Họ tên', 'Email', 'Số điện thoại', 'Tiêu đề', 'Ngày gửi', 'Trạng thái', 'Thao tác'],
                pagedContacts.map((c, idx) => {
                  const st = CONTACT_STATUS[c.status] || CONTACT_STATUS.new;
                  const rowNum = (f.cPage - 1) * PAGE_SIZE + idx + 1;
                  return `<tr>
                    ${td(`<span class="text-xs font-semibold text-foreground-500">${rowNum}</span>`)}
                    ${td(`<span class="font-semibold text-foreground-950">${esc(c.name)}</span>`)}
                    ${td(`<a href="mailto:${esc(c.email)}" class="text-xs text-primary-700 hover:underline">${esc(c.email)}</a>`)}
                    ${td(`<span class="whitespace-nowrap text-xs text-foreground-700">${esc(c.phone || '—')}</span>`)}
                    ${td(`<p class="max-w-xs text-xs font-medium text-foreground-800 line-clamp-1">${esc(c.topic || 'Liên hệ')}</p><p class="max-w-xs text-[11px] text-foreground-500 line-clamp-1">${esc(c.message)}</p>`)}
                    ${td(`<span class="whitespace-nowrap text-xs text-foreground-500">${formatDateTime(c.createdAt)}</span>`)}
                    ${td(`<span class="inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st[1]}">${st[0]}</span>`)}
                    ${td(`<button type="button" data-ct-reply="${c.id}" class="${BTN_SM_PRI} !px-3 !py-1.5 text-xs">Xem</button>`)}
                  </tr>`;
                }).join(''),
                920,
              ) : `<div class="py-6">${emptyState('ri-mail-open-line', 'Chưa có đơn liên hệ nào phù hợp')}</div>`}
              ${contacts.length ? modPagination(contacts.length, f.cPage, PAGE_SIZE, 'cPage') : ''}
            </section>`;
          }

          main().innerHTML = `
          <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            ${modKpiCard('#16a34a', 'Tổng số đánh giá', d.reviews.length, `${pendingRevCount} chờ duyệt`)}
            ${modKpiCard('#f59e0b', 'Điểm trung bình', `${allReviewsAvg} <span class="text-amber-500">★</span>`, 'trên toàn bộ đánh giá')}
            ${modKpiCard('#ef4444', 'Khiếu nại chờ xử lý', openRepCount, `${d.reports.length} tổng khiếu nại`)}
            ${modKpiCard('#3b82f6', 'Liên hệ mới', newContactCount, `${allContacts.length} tổng liên hệ`)}
          </div>
          <div class="mt-5 mb-4 flex flex-wrap gap-6 border-b border-background-200">
            ${[['reviews', 'Đánh giá', pendingRevCount], ['reports', 'Khiếu nại', openRepCount], ['contacts', 'Liên hệ', openContactCount]].map(([k, l, cnt]) => `
              <button type="button" data-view="${k}" style="border-bottom:2px solid ${f.view === k ? '#059669' : 'transparent'};margin-bottom:-1px;padding-bottom:10px" class="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold transition-colors ${f.view === k ? 'text-primary-700' : 'text-foreground-500 hover:text-foreground-900'}">
                <span>${l}</span>
                ${cnt > 0 ? `<span style="min-width:20px" class="inline-flex h-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">${cnt}</span>` : ''}
              </button>`).join('')}
          </div>
          ${bodyHtml}`;
  const root = main();
  on(root, 'click', '[data-view]', (e, el) => {
    f.view = el.dataset.view;
    f.reportId = '';
    const u = new URL(location.href);
    u.searchParams.set('tab', 'moderation');
    u.searchParams.set('sub', f.view);
    history.replaceState({}, '', u);
    render();
  });
  on(root, 'click', '[data-page-key]', (e, el) => {
    if (el.disabled) return;
    const key = el.dataset.pageKey;
    const targetPage = Number(el.dataset.page) || 1;
    f[key] = targetPage;
    render();
  });
  root.querySelector('#rv-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    f.rq = root.querySelector('#review-q')?.value || '';
    f.rr = root.querySelector('#review-rating')?.value || 'all';
    f.rs = root.querySelector('#review-status')?.value || 'all';
    f.rPage = 1;
    render();
  });
  root.querySelector('#review-rating')?.addEventListener('change', (e) => { f.rr = e.target.value; f.rPage = 1; render(); });
  root.querySelector('#review-status')?.addEventListener('change', (e) => { f.rs = e.target.value; f.rPage = 1; render(); });
  const reviewSearch = root.querySelector('#review-q');
  if (reviewSearch) {
    reviewSearch.oninput = (e) => {
      f.rq = e.target.value;
      f.rPage = 1;
      const pos = e.target.selectionStart;
      render().then(() => {
        const inp = main().querySelector('#review-q');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
    };
  }
  root.querySelector('#rp-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    f.pq = root.querySelector('#rp-q')?.value || '';
    f.pt = root.querySelector('#rp-type')?.value || 'all';
    f.ps = root.querySelector('#rp-status')?.value || 'all';
    f.pPage = 1;
    render();
  });
  root.querySelector('#rp-type')?.addEventListener('change', (e) => { f.pt = e.target.value; f.pPage = 1; render(); });
  root.querySelector('#rp-status')?.addEventListener('change', (e) => { f.ps = e.target.value; f.pPage = 1; render(); });
  const rpSearch = root.querySelector('#rp-q');
  if (rpSearch) {
    rpSearch.oninput = (e) => {
      f.pq = e.target.value;
      f.pPage = 1;
      const pos = e.target.selectionStart;
      render().then(() => {
        const inp = main().querySelector('#rp-q');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
    };
  }
  on(root, 'click', '[data-view-report]', (e, el) => {
    f.reportId = el.dataset.viewReport;
    render();
  });
  root.querySelector('#rp-back-list')?.addEventListener('click', () => { f.reportId = ''; render(); });
  root.querySelector('#rp-cancel-btn')?.addEventListener('click', () => { f.reportId = ''; render(); });
  root.querySelector('#rp-detail-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeReport) return;
    const form = e.currentTarget;
    const status = form.status.value;
    const note = form.note.value.trim();
    const hideReview = Boolean(form.hideReview && form.hideReview.checked);
    if (['resolved', 'rejected'].includes(status) && note.length < 3) {
      return toast('Vui lòng nhập nội dung phản hồi / kết quả xử lý (ít nhất 3 ký tự).', 'error');
    }
    const btn = form.querySelector('#rp-submit-btn');
    setBusy(btn, true, 'Đang lưu...');
    const ok = await run(
      () => api('admin', 'report_update', { id: activeReport.id, status, note, hideReview: hideReview ? 1 : 0 }),
      'Đã cập nhật xử lý khiếu nại.',
    );
    setBusy(btn, false);
    if (ok) {
      f.reportId = '';
      await refreshModAndBadges();
    }
  });
  root.querySelector('#ct-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    f.cq = root.querySelector('#ct-q')?.value || '';
    f.cs = root.querySelector('#ct-status')?.value || 'all';
    f.cPage = 1;
    render();
  });
  root.querySelector('#ct-status')?.addEventListener('change', (e) => { f.cs = e.target.value; f.cPage = 1; render(); });
  const ctSearch = root.querySelector('#ct-q');
  if (ctSearch) {
    ctSearch.oninput = (e) => {
      f.cq = e.target.value;
      f.cPage = 1;
      const pos = e.target.selectionStart;
      render().then(() => {
        const inp = main().querySelector('#ct-q');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
    };
  }
  on(root, 'click', '[data-ct-reply]', (e, el) => {
    const c = allContacts.find((x) => String(x.id) === String(el.dataset.ctReply));
    if (c) openContactReplyModal(c);
  });
  on(root, 'click', '[data-approve]', async (e, el) => {
    await run(api('admin', 'review_moderate', { id: el.dataset.approve, status: 'approved' }), 'Đánh giá đã hiển thị.');
    await refreshModAndBadges();
  });
  on(root, 'click', '[data-hide]', async (e, el) => {
    if (el.disabled || el.dataset.busy === '1') return;
          el.dataset.busy = '1';
          try {
      const note = await askNote('Ẩn đánh giá', 'Lý do ẩn (lưu trong ghi chú kiểm duyệt)', {min: 5, confirm: 'Ẩn đánh giá', danger: true });
          if (note !== null) {
            await run(api('admin', 'review_moderate', {id: el.dataset.hide, status: 'hidden', note }), 'Đã ẩn đánh giá.');
            await refreshModAndBadges();
          }
    } finally {
            el.dataset.busy = '0';
    }
  });
}

          // =====================================================================
          // KHUYẾN MÃI
          // =====================================================================
          const PSTATE = {active: ['Đang chạy', 'bg-primary-50 text-primary-700'], upcoming: ['Sắp diễn ra', 'bg-secondary-50 text-secondary-800'], expired: ['Hết hạn', 'bg-background-100 text-foreground-600'], paused: ['Tạm dừng', 'bg-accent-50 text-accent-800'] };

          async function renderPromotions() {
  const d = await get('promotions', 'promotions');
  const valid = d.redemptions.filter((r) => r.status !== 'cancelled');
  const hasCode = (raw, code) => String(raw || '').split(',').map((s) => s.trim().toUpperCase()).includes(String(code || '').toUpperCase());
  const rows = d.promotions.map((p) => { const l = valid.filter((r) => hasCode(r.code, p.code)); return {p, uses: l.length, discount: l.reduce((s, r) => s + r.discount, 0), revenue: l.reduce((s, r) => s + r.paidTotal, 0), st: promotionState(p, TODAY) }; }).sort((a, b) => b.revenue - a.revenue);
  const totalDisc = valid.reduce((s, r) => s + r.discount, 0);
  const totalRev = valid.reduce((s, r) => s + r.paidTotal, 0);
  const promoBtn = 'inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-background-300 bg-white px-2 py-1 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700 disabled:opacity-60';
  const promoBtnDanger = 'inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-accent-200 bg-accent-50 px-2 py-1 text-xs font-semibold text-accent-800 transition-colors hover:border-accent-400 disabled:opacity-60';
  const promoTable = rows.length ? `<div class="overflow-x-auto"><table class="w-full text-sm" style="min-width:920px"><thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500"><tr><th class="px-3 py-3 whitespace-nowrap">#</th><th class="px-3 py-3">Mã · chương trình</th><th class="px-3 py-3">Đơn vị phát hành</th><th class="px-3 py-3">Điều kiện</th><th class="px-3 py-3 text-right whitespace-nowrap">Lượt dùng</th><th class="px-3 py-3 text-right whitespace-nowrap">Đã giảm</th><th class="px-3 py-3 text-right whitespace-nowrap">Doanh thu</th><th class="px-3 py-3 whitespace-nowrap">Trạng thái</th><th class="px-3 py-3 text-right whitespace-nowrap">Thao tác</th></tr></thead><tbody class="divide-y divide-background-200">${rows.map((r, i) => `<tr><td class="px-3 py-3 whitespace-nowrap"><b>${i + 1}</b></td><td class="px-3 py-3"><p class="font-mono font-bold text-primary-700 whitespace-nowrap">${esc(r.p.code)}</p><p class="text-xs leading-snug">${esc(r.p.title)}</p></td><td class="px-3 py-3"><span class="text-xs leading-snug">${esc(r.p.ownerName || 'Hệ thống')}</span></td><td class="px-3 py-3" style="max-width:220px"><p class="text-xs font-semibold text-accent-700 leading-snug">${esc(describeDiscount(r.p))}</p><p class="text-[11px] leading-snug text-foreground-500">${esc(describeConditions(r.p))}</p></td><td class="px-3 py-3 text-right whitespace-nowrap">${r.uses}${r.p.usageLimit ? `/${r.p.usageLimit}` : ''}</td><td class="px-3 py-3 text-right whitespace-nowrap">${money(r.discount)}</td><td class="px-3 py-3 text-right whitespace-nowrap font-semibold">${money(r.revenue)}</td><td class="px-3 py-3 whitespace-nowrap"><span class="inline-flex items-center whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold ${PSTATE[r.st][1]}">${PSTATE[r.st][0]}</span></td><td class="px-3 py-3 text-right whitespace-nowrap"><div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap"><button type="button" data-extend-promo="${r.p.id}" class="${promoBtn}">Mở thêm ngày</button><button type="button" data-toggle="${r.p.id}" class="${promoBtn}">${r.p.status === 'paused' ? 'Mở lại' : 'Tạm dừng'}</button><button type="button" data-del-promo="${r.p.id}" class="${promoBtnDanger}">Xóa</button></div></td></tr>`).join('')}</tbody></table></div>` : `<div class="p-4">${emptyState('ri-coupon-3-line', 'Chưa có mã giảm giá')}</div>`;
          main().innerHTML = `
          <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">${statCard('ri-coupon-3-line', 'Mã đang chạy', rows.filter((r) => r.st === 'active').length, `${rows.length} mã trên hệ thống`)}${statCard('ri-shopping-bag-3-line', 'Lượt sử dụng', valid.length, '', 'secondary')}${statCard('ri-price-tag-3-line', 'Ngân sách đã giảm', money(totalDisc), '', 'accent')}${statCard('ri-money-dollar-circle-line', 'Doanh thu mang lại', money(totalRev), totalDisc ? `ROI ≈ ${(totalRev / totalDisc).toFixed(1)} lần` : '', 'neutral')}</div>
          <section class="${CARD} mt-5 overflow-hidden">${sectionTitle('Xếp hạng hiệu quả mã giảm giá')}${promoTable}</section>
          <section class="${CARD} mt-5 overflow-hidden">${sectionTitle('Lượt dùng mã gần đây')}${d.redemptions.length ? table(['Mã', 'Đơn', 'Khách', 'Sân · ngày', '>Đã giảm', '>Khách trả', 'Trạng thái'], d.redemptions.slice(0, 20).map((r) => `<tr>${td(`<span class="font-mono text-xs font-bold text-primary-700">${esc(r.code)}</span>`)}${td(`<span class="font-mono text-xs">${esc(r.bookingCode)}</span>`)}${td(esc(r.customerName))}${td(`<span class="text-xs">${esc(r.courtName)}<br>${dateText(r.bookingDate)}</span>`)}${td(`-${money(r.discount)}`, 'text-right text-accent-700')}${td(money(r.paidTotal), 'text-right font-semibold')}${td(statusBadge(r.status))}</tr>`).join(''), 820) : '<p class="px-4 py-5 text-sm text-foreground-500">Chưa có lượt dùng mã.</p>'}</section>`;
  on(main(), 'click', '[data-toggle]', (e, el) => {
    const p = d.promotions.find((x) => x.id === el.dataset.toggle);
          run(api('admin', 'promotion_status', {id: p.id, status: p.status === 'paused' ? 'active' : 'paused' }), 'Đã cập nhật mã.', 'promotions');
  });
  on(main(), 'click', '[data-extend-promo]', (e, el) => {
    const p = d.promotions.find((x) => x.id === el.dataset.extendPromo);
    if (!p) return;
    const base = p.endDate && p.endDate >= TODAY ? p.endDate : TODAY;
    const addDays = (n) => {
      const dt = new Date(`${base}T00:00:00`);
      dt.setDate(dt.getDate() + n);
      return dt.toISOString().slice(0, 10);
    };
    const m = modal(`Mở thêm ngày · ${esc(p.code)}`, `
      <form class="space-y-3">
        <p class="text-xs text-foreground-600">Hạn hiện tại: <b>${esc(p.endDate || '—')}</b>. Chọn nhanh số ngày mở thêm hoặc chọn ngày kết thúc mới.</p>
        <div class="flex flex-wrap gap-2">
          ${[7, 14, 30].map((days) => `<button type="button" data-quick-days="${days}" class="${BTN_SM}">+${days} ngày</button>`).join('')}
        </div>
        <div><label class="${LABEL}">Ngày kết thúc mới</label><input type="date" name="endDate" min="${TODAY}" value="${addDays(7)}" required class="${INPUT}"></div>
      </form>
    `, 'Lưu gia hạn');
    m.el.querySelectorAll('[data-quick-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        m.el.querySelector('[name="endDate"]').value = addDays(Number(btn.dataset.quickDays));
      });
    });
    m.el.querySelector('[data-ok]').addEventListener('click', async () => {
      const endDate = m.el.querySelector('[name="endDate"]').value;
      if (!endDate || endDate < TODAY) return toast('Ngày kết thúc mới phải từ hôm nay trở đi.', 'error');
      const ok = await run(api('admin', 'promotion_extend', { id: p.id, endDate }), `Đã mở thêm ngày mã ${p.code} đến ${endDate}.`, 'promotions');
      if (ok) m.close();
    });
  });
  on(main(), 'click', '[data-del-promo]', async (e, el) => {
    const p = d.promotions.find((x) => x.id === el.dataset.delPromo);
    if (!p) return;
    if (!(await confirmBox({ title: `Xóa mã ${esc(p.code)}?`, message: 'Mã giảm giá này sẽ bị xóa khỏi hệ thống. Lịch sử đơn đã dùng mã vẫn được giữ.', confirmText: 'Xóa mã', danger: true }))) return;
    await run(api('admin', 'promotion_delete', { id: p.id }), `Đã xóa mã ${p.code}.`, 'promotions');
  });
}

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

function pickUniqueWheelColor(existingPrizes) {
  const used = new Set(
    (existingPrizes || []).map((p) => String(p.color || '').toUpperCase()).filter(Boolean),
  );
  const available = WHEEL_PALETTE.filter(([c]) => !used.has(c.toUpperCase()));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  for (let i = 0; i < 60; i++) {
    const hue = Math.floor(Math.random() * 360);
    const sat = 66 + Math.floor(Math.random() * 16);
    const light = 42 + Math.floor(Math.random() * 10);
    const c = hslToHex(hue, sat, light);
    if (!used.has(c)) {
      return [c, hslToHex(hue, sat, Math.max(28, light - 11))];
    }
  }
  return ['#15803D', '#166534'];
}

function buildPrizeFromPromo(promo, existingPrizes) {
  const [color, colorDark] = pickUniqueWheelColor(existingPrizes);
  const type = ['percent', 'amount', 'gift'].includes(promo.discountType) ? promo.discountType : 'amount';
  const val = Number(promo.discountValue) || 0;
  let short = promo.code.slice(0, 12);
  let badge = promo.code.slice(0, 10);
  if (type === 'percent' && val > 0) {
    short = `-${val}%`;
    badge = `-${val}%`;
  } else if (type === 'amount' && val > 0) {
    short = val >= 1000 && val % 1000 === 0 ? `${val / 1000}K` : `${val.toLocaleString('vi-VN')}đ`;
    badge = short.slice(0, 10);
  }
  return {
    code: String(promo.code || '').toUpperCase(),
    short,
    sub: type === 'percent' ? 'Tiền sân' : (type === 'amount' ? 'Voucher' : 'Quà tặng'),
    badge,
    title: promo.title || `Mã ${promo.code}`,
    type,
    value: type === 'gift' ? 0 : Math.max(1, val),
    minOrder: Math.max(0, Number(promo.minOrder) || 0),
    desc: promo.description || (promo.minOrder > 0 ? `Áp dụng đơn từ ${money(promo.minOrder)}` : 'Áp dụng khi đặt sân'),
    color,
    colorDark,
    weight: 100,
    active: true,
  };
}

async function renderWheelManagement() {
  const d = await get('wheel', 'wheel_management');
  const f = filter('wheelHistory', { q: '', promoQ: '' });
  const draft = filter('wheelDraft', {
    loadedAt: null,
    enabled: Boolean(d.config.enabled),
    cooldownHours: Number(d.config.cooldownHours) || 168,
    prizes: [],
  });
  if (draft.loadedAt !== d) {
    draft.loadedAt = d;
    draft.enabled = Boolean(d.config.enabled);
    draft.cooldownHours = Number(d.config.cooldownHours) || 168;
    draft.prizes = d.prizes.map((p) => ({ ...p }));
  }

  const computeTotals = () => {
    const activeItems = draft.prizes.filter((p) => p.active);
    const totalWeight = activeItems.reduce((s, p) => s + Math.max(0, Number(p.weight) || 0), 0);
    return { activeCount: activeItems.length, totalWeight };
  };
  const { activeCount, totalWeight } = computeTotals();

  const inWheelCodes = new Set(draft.prizes.map((p) => String(p.code).toUpperCase()));
  const promoQuery = (f.promoQ || '').trim().toLowerCase();
  const promos = (d.promotions || []).filter((p) =>
    !promoQuery || `${p.code} ${p.title}`.toLowerCase().includes(promoQuery),
  );

  const query = f.q.trim().toLowerCase();
  const spins = (d.spins || []).filter((spin) =>
    !query || `${spin.customerName} ${spin.customerEmail} ${spin.code} ${spin.title}`.toLowerCase().includes(query),
  );

  const promoTypeLabel = { percent: 'Giảm %', amount: 'Giảm tiền', gift: 'Quà tặng' };

  actions().innerHTML = `<button type="button" id="wheel-save-top" class="${BTN}"><i class="ri-save-line"></i>Lưu thay đổi</button>`;

  main().innerHTML = `
    <form id="wheel-config-form" class="space-y-5">
      <section class="${CARD} p-5">
        <h2 class="font-heading text-sm font-bold text-foreground-950">1. Cài đặt chung</h2>
        <div class="mt-3 flex flex-wrap items-center gap-6">
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground-800">
            <input id="wheel-enabled" type="checkbox" class="h-4 w-4 accent-emerald-600" ${draft.enabled ? 'checked' : ''}>
            Bật vòng quay cho khách hàng
          </label>
          <label class="text-xs font-semibold text-foreground-700">
            <span class="block mb-1">Thời gian chờ giữa hai lượt (giờ)</span>
            <input id="wheel-cooldown" type="number" min="1" max="8760" step="1" required value="${draft.cooldownHours}" style="width:220px" class="${INPUT.replace('w-full', '')}">
          </label>
        </div>
      </section>

      <section class="${CARD} p-5">
        <div class="mb-3">
          <h2 class="font-heading text-sm font-bold text-foreground-950">2. Mã đang có trong vòng quay (${draft.prizes.length})</h2>
          <p class="mt-0.5 text-xs text-foreground-500">Tỷ lệ = trọng số ÷ tổng trọng số các mã đang bật. Bỏ tick &ldquo;Bật&rdquo; để tạm dừng, bấm &ldquo;Gỡ&rdquo; để đưa mã ra khỏi vòng quay (mã không bị xóa).</p>
        </div>
        ${draft.prizes.length ? `
          <div class="overflow-x-auto">
            <table class="w-full text-sm" style="min-width:780px">
              <thead class="bg-background-100 text-left text-xs font-semibold text-foreground-500">
                <tr>
                  <th class="px-3 py-2.5">STT</th>
                  <th class="px-3 py-2.5">Mã</th>
                  <th class="px-3 py-2.5">Tên phần thưởng</th>
                  <th class="px-3 py-2.5">Nhãn trên vòng quay</th>
                  <th class="px-3 py-2.5">Trọng số</th>
                  <th class="px-3 py-2.5">Tỷ lệ</th>
                  <th class="px-3 py-2.5">Bật</th>
                  <th class="px-3 py-2.5">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-background-200">
                ${draft.prizes.map((prize, index) => {
                  const pct = prize.active && totalWeight > 0
                    ? ((Math.max(0, Number(prize.weight) || 0) * 100) / totalWeight).toFixed(2)
                    : '0.00';
                  return `<tr>
                    <td class="px-3 py-2.5 text-xs text-foreground-500">${index + 1}</td>
                    <td class="px-3 py-2.5"><span class="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[11px] font-bold text-white" style="background:linear-gradient(135deg,${esc(prize.color)},${esc(prize.colorDark)})">${esc(prize.code)}</span></td>
                    <td class="px-3 py-2.5 text-xs font-medium text-foreground-900">
                      <p class="font-semibold text-foreground-950">${esc(prize.title)}</p>
                      <p class="mt-0.5 text-[11px] text-foreground-500">${esc(prize.type === 'percent' ? `Giảm ${prize.value}%` : prize.type === 'amount' ? `Giảm ${money(prize.value)}` : 'Quà tặng')}${prize.minOrder > 0 ? ` · Đơn từ ${money(prize.minOrder)}` : ''}${prize.desc ? ` · ${esc(prize.desc)}` : ''}</p>
                    </td>
                    <td class="px-3 py-2.5"><input data-prize-index="${index}" data-field="short" type="text" maxlength="18" required value="${esc(prize.short)}" style="width:150px" class="${INPUT.replace('w-full', '')} !py-1.5 text-xs"></td>
                    <td class="px-3 py-2.5"><input data-prize-index="${index}" data-field="weight" type="number" min="0" max="10000" step="1" required value="${prize.weight}" style="width:100px" class="${INPUT.replace('w-full', '')} !py-1.5 text-xs"></td>
                    <td class="px-3 py-2.5 text-xs font-semibold text-foreground-900 whitespace-nowrap" data-wheel-pct="${index}">${pct}%</td>
                    <td class="px-3 py-2.5"><input data-prize-index="${index}" data-field="active" type="checkbox" class="h-4 w-4 cursor-pointer accent-emerald-600" ${prize.active ? 'checked' : ''}></td>
                    <td class="px-3 py-2.5">
                      <div class="inline-flex items-center gap-1.5">
                        <button type="button" data-wheel-edit="${index}" class="${BTN_SM}">Sửa</button>
                        <button type="button" data-wheel-remove="${index}" class="cursor-pointer rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-600">Gỡ</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
              <tfoot class="border-t border-background-200 bg-background-50 text-xs font-bold text-foreground-900">
                <tr>
                  <td class="px-3 py-2.5">Tổng</td>
                  <td class="px-3 py-2.5" colspan="3" data-wheel-total-active>${activeCount} mã đang bật</td>
                  <td class="px-3 py-2.5" data-wheel-total-weight>${totalWeight}</td>
                  <td class="px-3 py-2.5" data-wheel-total-pct>${totalWeight > 0 ? '100%' : '0%'}</td>
                  <td class="px-3 py-2.5" colspan="2"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        ` : `<div class="py-4">${emptyState('ri-dice-line', 'Chưa có mã nào trong vòng quay', 'Hãy thêm mã giảm giá từ danh sách bên dưới.')}</div>`}
      </section>

      <section class="${CARD} p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-heading text-sm font-bold text-foreground-950">3. Tất cả mã giảm giá</h2>
            <p class="mt-0.5 text-xs text-foreground-500">Mã hết hạn không thể thêm vào vòng quay.</p>
          </div>
          <div style="width:240px">${search('wheel-promo-q', f.promoQ, 'Tìm theo mã hoặc tên...')}</div>
        </div>
        ${promos.length ? table(
          ['Mã', 'Tên', 'Loại', 'Giá trị', 'Đơn tối thiểu', 'Hạn dùng', 'Vòng quay'],
          promos.map((p) => {
            const codeUpper = String(p.code || '').toUpperCase();
            const inWheel = inWheelCodes.has(codeUpper);
            const pState = promotionState(p, TODAY);
            const isExpired = pState === 'expired';
            const valLabel = p.discountType === 'percent' ? `${p.discountValue}%` : (p.discountType === 'amount' ? money(p.discountValue) : 'Quà tặng');
            const minLabel = p.minOrder > 0 ? money(p.minOrder) : 'Không';
            const endLabel = p.endDate ? dateText(p.endDate) : 'Không giới hạn';
            const actionCell = inWheel
              ? '<span class="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-700"><i class="ri-check-line"></i> Đã có trong vòng quay</span>'
              : (isExpired
                ? '<span class="text-xs text-foreground-400">Hết hạn</span>'
                : `<button type="button" data-wheel-add="${esc(codeUpper)}" class="${BTN_SM_PRI} text-xs">+ Thêm vào vòng quay</button>`);
            return `<tr>
              ${td(`<span class="font-mono text-xs font-bold text-foreground-900">${esc(codeUpper)}</span>`)}
              ${td(`<span class="text-xs font-medium text-foreground-900">${esc(p.title)}</span>`)}
              ${td(`<span class="whitespace-nowrap text-xs text-foreground-600">${esc(promoTypeLabel[p.discountType] || p.discountType)}</span>`)}
              ${td(`<span class="whitespace-nowrap text-xs font-semibold text-foreground-800">${esc(valLabel)}</span>`)}
              ${td(`<span class="whitespace-nowrap text-xs text-foreground-600">${esc(minLabel)}</span>`)}
              ${td(`<span class="whitespace-nowrap text-xs ${isExpired ? 'font-semibold text-red-600' : 'text-foreground-600'}">${esc(endLabel)}</span>`)}
              ${td(actionCell)}
            </tr>`;
          }).join(''),
          780,
        ) : `<div class="py-4">${emptyState('ri-coupon-3-line', 'Không có mã giảm giá phù hợp')}</div>`}
      </section>
    </form>

    <section class="${CARD} mt-5 overflow-hidden">
      ${sectionTitle(`Lịch sử lượt quay gần đây (${spins.length}${d.stats.total > spins.length ? ` / ${d.stats.total}` : ''})`, '<button type="button" id="wheel-export" class="text-xs font-semibold text-primary-700 hover:underline"><i class="ri-file-excel-2-line"></i> Xuất CSV</button>')}
      <div class="p-4">
        <div class="mb-3 max-w-md">${search('wheel-history-q', f.q, 'Tìm khách hàng, email hoặc mã quà...')}</div>
        ${spins.length ? table(['Thời gian', 'Khách hàng', 'Phần thưởng', 'Mã'], spins.map((spin) => `<tr>${td(`<span class="whitespace-nowrap text-xs">${formatDateTime(spin.createdAt)}</span>`)}${td(`<p class="font-semibold">${esc(spin.customerName)}</p>${spin.customerEmail ? `<p class="text-xs text-foreground-500">${esc(spin.customerEmail)}</p>` : ''}`)}${td(`<p>${esc(spin.title)}</p>${spin.description ? `<p class="text-xs text-foreground-500">${esc(spin.description)}</p>` : ''}`)}${td(`<span class="font-mono text-xs font-bold text-primary-700">${esc(spin.code)}</span>`)}</tr>`).join(''), 760) : `<div class="py-4">${emptyState('ri-dice-line', 'Không có lượt quay phù hợp')}</div>`}
      </div>
    </section>`;

  const root = main();
  const syncLiveRates = () => {
    const totals = computeTotals();
    draft.prizes.forEach((prize, index) => {
      const cell = root.querySelector(`[data-wheel-pct="${index}"]`);
      if (cell) {
        const pct = prize.active && totals.totalWeight > 0
          ? ((Math.max(0, Number(prize.weight) || 0) * 100) / totals.totalWeight).toFixed(2)
          : '0.00';
        cell.textContent = `${pct}%`;
      }
    });
    const actEl = root.querySelector('[data-wheel-total-active]');
    const wEl = root.querySelector('[data-wheel-total-weight]');
    const pctEl = root.querySelector('[data-wheel-total-pct]');
    if (actEl) actEl.textContent = `${totals.activeCount} mã đang bật`;
    if (wEl) wEl.textContent = String(totals.totalWeight);
    if (pctEl) pctEl.textContent = totals.totalWeight > 0 ? '100%' : '0%';
  };

  root.querySelector('#wheel-enabled')?.addEventListener('change', (e) => {
    draft.enabled = e.target.checked;
  });
  root.querySelector('#wheel-cooldown')?.addEventListener('input', (e) => {
    draft.cooldownHours = Number(e.target.value) || 1;
  });

  root.querySelectorAll('[data-prize-index]').forEach((el) => {
    const idx = Number(el.dataset.prizeIndex);
    const fieldKey = el.dataset.field;
    const evt = el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      if (!draft.prizes[idx]) return;
      if (fieldKey === 'active') {
        draft.prizes[idx].active = el.checked;
        syncLiveRates();
      } else if (fieldKey === 'weight') {
        draft.prizes[idx].weight = Math.max(0, Number(el.value) || 0);
        syncLiveRates();
      } else if (fieldKey === 'short') {
        draft.prizes[idx].short = el.value;
      }
    });
  });

  on(root, 'click', '[data-wheel-edit]', (e, el) => {
    const idx = Number(el.dataset.wheelEdit);
    const prize = draft.prizes[idx];
    if (!prize) return;
    const m = modal(`Sửa phần thưởng · ${esc(prize.code)}`, `
      <form class="space-y-3">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="${LABEL}">Mã phần thưởng</label>
            <input name="code" type="text" maxlength="32" required value="${esc(prize.code)}" class="${INPUT} font-mono uppercase">
          </div>
          <div>
            <label class="${LABEL}">Tên phần thưởng</label>
            <input name="title" type="text" maxlength="160" required value="${esc(prize.title)}" class="${INPUT}">
          </div>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="${LABEL}">Nhãn trên vòng quay</label>
            <input name="short" type="text" maxlength="18" required value="${esc(prize.short)}" class="${INPUT}">
          </div>
          <div>
            <label class="${LABEL}">Nhãn phụ (tùy chọn)</label>
            <input name="sub" type="text" maxlength="18" value="${esc(prize.sub || '')}" class="${INPUT}" placeholder="VD: Tiền sân, Voucher, Quà tặng">
          </div>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label class="${LABEL}">Loại ưu đãi</label>
            <select name="type" class="${INPUT}">
              <option value="percent" ${prize.type === 'percent' ? 'selected' : ''}>Giảm %</option>
              <option value="amount" ${prize.type === 'amount' ? 'selected' : ''}>Giảm tiền (đ)</option>
              <option value="gift" ${prize.type === 'gift' ? 'selected' : ''}>Quà tặng</option>
            </select>
          </div>
          <div>
            <label class="${LABEL}">Giá trị giảm</label>
            <input name="value" type="number" min="0" max="5000000" step="1" value="${Number(prize.value) || 0}" class="${INPUT}">
          </div>
          <div>
            <label class="${LABEL}">Đơn tối thiểu (đ)</label>
            <input name="minOrder" type="number" min="0" max="50000000" step="1000" value="${Number(prize.minOrder) || 0}" class="${INPUT}">
          </div>
        </div>
        <div>
          <label class="${LABEL}">Mô tả điều kiện</label>
          <textarea name="desc" rows="2" maxlength="290" class="${INPUT}" placeholder="Mô tả ngắn hiển thị khi khách trúng quà...">${esc(prize.desc || '')}</textarea>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 items-end">
          <div>
            <label class="${LABEL}">Trọng số</label>
            <input name="weight" type="number" min="0" max="10000" step="1" required value="${Number(prize.weight) || 0}" class="${INPUT}">
          </div>
          <div>
            <label class="${LABEL}">Màu chính</label>
            <input name="color" type="color" value="${esc(prize.color || '#15803d')}" class="h-10 w-full cursor-pointer rounded-md border border-background-300 bg-transparent p-1">
          </div>
          <div>
            <label class="${LABEL}">Màu đậm</label>
            <input name="colorDark" type="color" value="${esc(prize.colorDark || '#166534')}" class="h-10 w-full cursor-pointer rounded-md border border-background-300 bg-transparent p-1">
          </div>
        </div>
        <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground-800">
          <input name="active" type="checkbox" class="h-4 w-4 accent-emerald-600" ${prize.active ? 'checked' : ''}>
          Đang bật trong vòng quay
        </label>
      </form>
    `, 'Lưu thông tin');

    const form = m.el.querySelector('form');
    const typeSel = form.querySelector('[name="type"]');
    const valInput = form.querySelector('[name="value"]');
    const syncType = () => {
      const t = typeSel.value;
      if (t === 'gift') {
        valInput.value = '0';
        valInput.disabled = true;
      } else {
        valInput.disabled = false;
        valInput.max = t === 'percent' ? '100' : '5000000';
        if (t === 'percent' && Number(valInput.value) > 100) valInput.value = '10';
        if (Number(valInput.value) < 1) valInput.value = t === 'percent' ? '10' : '20000';
      }
    };
    typeSel.addEventListener('change', syncType);
    syncType();

    m.el.querySelector('[data-ok]').addEventListener('click', async () => {
      const code = String(form.code.value || '').trim().toUpperCase();
      const title = String(form.title.value || '').trim();
      const short = String(form.short.value || '').trim();
      const sub = String(form.sub.value || '').trim();
      const desc = String(form.desc.value || '').trim();
      const type = typeSel.value;
      const value = type === 'gift' ? 0 : Math.round(Number(form.value.value) || 0);
      const minOrder = Math.max(0, Math.round(Number(form.minOrder.value) || 0));
      const weight = Math.max(0, Math.round(Number(form.weight.value) || 0));
      const color = String(form.color.value || '#15803d').toUpperCase();
      const colorDark = String(form.colorDark.value || '#166534').toUpperCase();
      const active = Boolean(form.active.checked);

      if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
        return toast('Mã phần thưởng cần 2–32 ký tự (chữ hoa, số, _, -).', 'error');
      }
      if (draft.prizes.some((other, i) => i !== idx && String(other.code || '').toUpperCase() === code)) {
        return toast(`Mã ${code} đã tồn tại trong vòng quay.`, 'error');
      }
      if (title.length < 3 || title.length > 160) {
        return toast('Tên phần thưởng cần từ 3 đến 160 ký tự.', 'error');
      }
      if (short.length < 1 || short.length > 18) {
        return toast('Nhãn trên vòng quay cần từ 1 đến 18 ký tự.', 'error');
      }
      if (type === 'percent' && (value < 1 || value > 100)) {
        return toast('Mức giảm % phải từ 1 đến 100.', 'error');
      }
      if (type === 'amount' && (value < 1 || value > 5000000)) {
        return toast('Số tiền giảm phải từ 1 đến 5.000.000đ.', 'error');
      }

      draft.prizes[idx] = {
        ...prize,
        code,
        title,
        short,
        sub,
        badge: short.slice(0, 12) || code.slice(0, 12),
        desc,
        type,
        value,
        minOrder,
        weight,
        color,
        colorDark,
        active,
      };
      m.close();
      await saveWheel();
    });
  });

  on(root, 'click', '[data-wheel-remove]', (e, el) => {
    const idx = Number(el.dataset.wheelRemove);
    if (!Number.isNaN(idx)) {
      draft.prizes.splice(idx, 1);
      render();
    }
  });

  on(root, 'click', '[data-wheel-add]', (e, el) => {
    const code = String(el.dataset.wheelAdd || '').toUpperCase();
    const promo = (d.promotions || []).find((p) => String(p.code).toUpperCase() === code);
    if (!promo || inWheelCodes.has(code)) return;
    draft.prizes.push(buildPrizeFromPromo(promo, draft.prizes));
    render();
  });

  const promoSearch = root.querySelector('#wheel-promo-q');
  if (promoSearch) {
    promoSearch.oninput = (event) => {
      f.promoQ = event.target.value;
      const position = event.target.selectionStart;
      render().then(() => {
        const input = main().querySelector('#wheel-promo-q');
        if (input) { input.focus(); input.setSelectionRange(position, position); }
      });
    };
  }

  const saveWheel = async () => {
    const prizesPayload = draft.prizes.map((prize) => ({
      code: String(prize.code || '').toUpperCase(),
      short: String(prize.short || '').trim(),
      sub: String(prize.sub || '').trim(),
      badge: String(prize.badge || prize.short || prize.code || '').trim().slice(0, 12),
      title: String(prize.title || '').trim(),
      type: prize.type || 'amount',
      value: Number(prize.value) || 0,
      minOrder: Number(prize.minOrder) || 0,
      desc: String(prize.desc || '').trim(),
      color: prize.color || '#15803d',
      colorDark: prize.colorDark || '#166534',
      weight: Math.max(0, Number(prize.weight) || 0),
      active: Boolean(prize.active),
    }));
    const button = document.getElementById('wheel-save-top');
    setBusy(button, true, 'Đang lưu...');
    const saved = await run(
      () => api('admin', 'wheel_save', {
        enabled: Boolean(draft.enabled),
        cooldownHours: Number(draft.cooldownHours) || 168,
        prizes: prizesPayload,
      }),
      'Đã lưu cấu hình vòng quay.',
    );
    setBusy(button, false);
    if (saved) {
      delete C.wheel;
      delete F.wheelDraft;
      await render();
    }
  };

  document.getElementById('wheel-save-top')?.addEventListener('click', saveWheel);
  root.querySelector('#wheel-config-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveWheel();
  });

  root.querySelector('#wheel-export')?.addEventListener('click', () => {
    downloadCsv(
      [['Thời gian', 'Khách hàng', 'Email', 'Phần thưởng', 'Mã quà'], ...spins.map((spin) => [
        formatDateTime(spin.createdAt), spin.customerName, spin.customerEmail, spin.title, spin.code,
      ])],
      `lich-su-vong-quay-${TODAY}.csv`,
    );
  });
  const historySearch = root.querySelector('#wheel-history-q');
  if (historySearch) {
    historySearch.oninput = (event) => {
      f.q = event.target.value;
      const position = event.target.selectionStart;
      render().then(() => {
        const input = main().querySelector('#wheel-history-q');
        if (input) { input.focus(); input.setSelectionRange(position, position); }
      });
    };
  }
}

          // =====================================================================
          // NHẬT KÝ
          // =====================================================================
          async function renderAudit() {
  const all = await get('audit', 'audit');
          const f = filter('audit', {module: 'all', level: 'all', q: '' });
          const q = f.q.toLowerCase();
  const list = all.filter((a) => f.module === 'all' || a.module === f.module).filter((a) => f.level === 'all' || a.level === f.level).filter((a) => !q || `${a.actorName} ${a.action} ${a.targetLabel} ${a.detail}`.toLowerCase().includes(q));
          const mods = PAGE.modules;
          const LV = {info: ['Thông tin', 'bg-secondary-50 text-secondary-800'], success: ['Thành công', 'bg-primary-50 text-primary-700'], warning: ['Cảnh báo', 'bg-accent-50 text-accent-800'], danger: ['Nhạy cảm', 'bg-accent-100 text-accent-900'] };
          actions().innerHTML = `<button type="button" id="au-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line"></i>Xuất nhật ký</button>`;
  actions().querySelector('#au-csv').onclick = () => downloadCsv([['Thời gian', 'Người thực hiện', 'Bộ quyền', 'Mục', 'Thao tác', 'Đối tượng', 'Chi tiết', 'Mức'], ...list.map((a) => [formatDateTime(a.createdAt), a.actorName, a.actorRole, a.module, a.action, a.targetLabel, a.detail, a.level])], `nhat-ky-quan-tri-${TODAY}.csv`);
          main().innerHTML = `
          <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_200px_160px]">${search('au-q', f.q, 'Tìm người thực hiện, thao tác, đối tượng...')}<select id="au-mod" class="${INPUT}"><option value="all">Mọi mục</option>${mods.map((m) => `<option value="${m.key}" ${f.module === m.key ? 'selected' : ''}>${m.label}</option>`).join('')}</select><select id="au-lv" class="${INPUT}"><option value="all">Mọi mức</option>${Object.entries(LV).map(([k, [l]]) => `<option value="${k}" ${f.level === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="${CARD} overflow-hidden">${list.length ? table(['Thời gian', 'Người thực hiện', 'Thao tác', 'Đối tượng', 'Mức'], list.map((a) => `<tr>${td(`<span class="whitespace-nowrap text-xs">${formatDateTime(a.createdAt)}</span>`)}${td(`<p class="font-semibold">${esc(a.actorName)}</p><p class="text-[11px] text-foreground-500">${esc(a.actorRole)}</p>`)}${td(`<p>${esc(a.action)}</p><p class="text-[11px] text-foreground-500">${esc((mods.find((m) => m.key === a.module) || {}).label || a.module)}</p>`)}${td(`<p>${esc(a.targetLabel)}</p>${a.detail ? `<p class="text-[11px] text-foreground-500">${esc(a.detail)}</p>` : ''}`)}${td(`<span class="rounded-full px-2 py-1 text-[11px] font-semibold ${LV[a.level][1]}">${LV[a.level][0]}</span>`)}</tr>`).join(''), 820) : `<div class="p-4">${emptyState('ri-history-line', 'Không có thao tác phù hợp')}</div>`}</div>`;
          const root = main();
  [['#au-q', 'q'], ['#au-mod', 'module'], ['#au-lv', 'level']].forEach(([s, k]) => root.querySelector(s).addEventListener('change', (e) => {f[k] = e.target.value; render(); }));
}

          // =====================================================================
          // CẤU TRÚC SITEMAP ADMIN (Sub-tab cho Tài khoản, Sân, Thanh toán & đối soát,
          // Cấu hình hệ thống)
          // =====================================================================
          const adminSub = { };
const getAdminSub = (tab, def) => {
  if (!adminSub[tab]) adminSub[tab] = PAGE.tab === tab && PAGE.sub ? PAGE.sub : def;
          return adminSub[tab];
};

function getAdminSubBarHost() {
  const host = main();
  let wrap = document.getElementById('owner-subbar');
  if (!wrap && host && host.parentNode) {
    wrap = document.createElement('div');
    wrap.id = 'owner-subbar';
    host.parentNode.insertBefore(wrap, host);
  }
  return wrap;
}

function clearAdminSubBar() {
  const wrap = document.getElementById('owner-subbar');
  if (wrap) wrap.innerHTML = '';
}

          function mountAdminSubBar(tab, items, active) {
  const wrap = getAdminSubBarHost();
  if (!wrap) return;
          const bar = document.createElement('div');
          bar.className = 'mb-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-background-200 bg-white p-1.5';
          bar.innerHTML = items
          .map(
      ([k, label, icon]) => `<button type="button" data-ad-sub="${k}" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
        active === k ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-600 hover:bg-background-100 hover:text-foreground-950'
      }"><i class="${icon} text-sm" aria-hidden="true"></i>${label}</button>`,
          )
          .join('');
          wrap.innerHTML = '';
          wrap.appendChild(bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ad-sub]');
          if (!b || b.dataset.adSub === active) return;
          adminSub[tab] = b.dataset.adSub;
          render();
  });
}

          async function renderSitemapAccounts() {
  const sub = getAdminSub('accounts', 'all');
          if (sub === 'owners') {
            await renderOwners();
  } else {
    const f = filter('accounts', {role: 'all', status: 'all', q: '', page: 1 });
          if (sub === 'customers') f.role = 'customer';
          else if (sub === 'admins') f.role = 'admin';
          else if (sub === 'all' && f.role !== 'all' && !f._manual) f.role = 'all';
          await renderAccounts();
  }
          mountAdminSubBar(
          'accounts',
          [
          ['all', 'Tất cả & Duyệt chủ sân', 'ri-group-line'],
          ['customers', 'Tài khoản khách hàng', 'ri-user-line'],
          ['owners', 'Tài khoản chủ sân', 'ri-store-2-line'],
          ['admins', 'Quản trị viên & phân quyền', 'ri-shield-user-line'],
          ],
          sub,
          );
}

          async function renderSitemapCourts() {
  const sub = getAdminSub('courts', 'all');
          const d = await get('courts', 'courts');
          if (sub === 'all') {
            await renderCourts();
  } else if (sub === 'pending') {
    const pending = d.courts.filter((c) => !c.deletedAt && c.status === 'pending');
          main().innerHTML = `<section class="${CARD} overflow-hidden">
            ${sectionTitle(`Sân mới chờ duyệt (${pending.length})`, '<span class="text-xs text-foreground-500">Kiểm tra thông tin sân trước khi hiển thị công khai</span>')}
            ${pending.length ? table(['Sân · địa chỉ', 'Chủ sân', 'Giá thuê', '>Thao tác'], pending.map((c) => `<tr>
        ${td(`<p class="font-semibold">${esc(c.name)}</p><p class="text-xs text-foreground-500">${esc(c.sportLabel)} · ${esc(c.address)}</p>`)}
        ${td(esc(c.ownerName || 'Hệ thống'))}
        ${td(`${money(c.pricePerHour)}/giờ`)}
        ${td(`<div class="flex justify-end gap-1.5"><button type="button" data-approve-court="${c.id}" class="${BTN_SM_PRI}"><i class="ri-check-line"></i>Duyệt mở sân</button><button type="button" data-pause-court="${c.id}" class="${BTN_SM_DANGER}">Từ chối</button></div>`)}
      </tr>`).join(''), 720) : `<div class="p-6">${emptyState('ri-checkbox-circle-line', 'Không có sân mới nào đang chờ duyệt', 'Mọi sân đã được xét duyệt và hoạt động trên nền tảng.')}</div>`}
          </section>`;
    on(main(), 'click', '[data-approve-court]', (e, el) => run(() => api('admin', 'court_status', {id: el.dataset.approveCourt, status: 'active' }), 'Đã duyệt mở sân công khai.', 'courts'));
    on(main(), 'click', '[data-pause-court]', async (e, el) => {
      const reason = await askNote('Từ chối / Tạm ngưng sân', 'Lý do (tối thiểu 5 ký tự)', {min: 5, confirm: 'Xác nhận', danger: true });
      if (reason !== null) run(() => api('admin', 'court_status', {id: el.dataset.pauseCourt, status: 'paused', reason }), 'Đã tạm ngưng sân.', 'courts');
    });
  } else {
    const paused = d.courts.filter((c) => c.deletedAt || c.status === 'paused');
          main().innerHTML = `<section class="${CARD} overflow-hidden">
            ${sectionTitle(`Sân đang tạm ngưng / gỡ vi phạm (${paused.length})`)}
            ${paused.length ? table(['Sân · khu vực', 'Chủ sân', 'Trạng thái', '>Thao tác'], paused.map((c) => `<tr>
        ${td(`<p class="font-semibold">${esc(c.name)}</p><p class="text-xs text-foreground-500">${esc(c.address)}</p>`)}
        ${td(esc(c.ownerName || 'Hệ thống'))}
        ${td(c.deletedAt ? '<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-accent-800">Đã gỡ</span>' : '<span class="rounded-full bg-accent-50 px-2 py-0.5 text-[11px] font-bold text-accent-700">Tạm ngưng</span>')}
        ${td(`<div class="flex justify-end gap-1.5">${c.deletedAt ? `<button type="button" data-res-c="${c.id}" class="${BTN_SM}"><i class="ri-arrow-go-back-line"></i>Khôi phục</button>` : `<button type="button" data-op-c="${c.id}" class="${BTN_SM_PRI}"><i class="ri-play-line"></i>Mở lại</button>`}</div>`)}
      </tr>`).join(''), 720) : `<div class="p-6">${emptyState('ri-shield-check-line', 'Không có sân nào đang bị tạm ngưng')}</div>`}
          </section>`;
    on(main(), 'click', '[data-op-c]', (e, el) => run(() => api('admin', 'court_status', {id: el.dataset.opC, status: 'active' }), 'Đã mở lại sân.', 'courts'));
    on(main(), 'click', '[data-res-c]', (e, el) => run(() => api('admin', 'court_remove', {id: el.dataset.resC, restore: true }), 'Đã khôi phục sân.', 'courts'));
  }
          mountAdminSubBar(
          'courts',
          [
          ['all', 'Danh sách sân & Chi tiết', 'ri-football-line'],
          ['pending', `Duyệt sân mới (${d.courts.filter((c) => !c.deletedAt && c.status === 'pending').length})`, 'ri-checkbox-circle-line'],
          ['paused', 'Tạm ngưng sân vi phạm', 'ri-error-warning-line'],
          ],
          sub,
          );
}

          async function renderSitemapPayments() {
  const sub = getAdminSub('payments', 'transactions');
          if (sub === 'transactions') {
            await renderInvoices();
  } else if (sub === 'payouts') {
    const data = await get('payouts', 'payouts');
          actions().innerHTML = `<button type="button" id="po-new" class="${BTN}"><i class="ri-add-line"></i>Tạo phiếu đối soát</button>`;
    actions().querySelector('#po-new').onclick = () => {
      const m = modal('Tạo phiếu đối soát chuyển tiền chủ sân', `<form id="po-form" class="space-y-3">
            <div><label class="${LABEL}">Chủ sân</label><select name="ownerId" class="${INPUT}">${data.owners.map((o) => `<option value="${o.id}" data-rev="${o.onlineRevenue}">${esc(o.name)} (Online: ${money(o.onlineRevenue)})</option>`).join('')}</select></div>
            <div class="grid grid-cols-2 gap-3">
              <div><label class="${LABEL}">Kỳ đối soát</label><input name="periodLabel" data-i18n-value value="Tháng ${TODAY.slice(5, 7)}/${TODAY.slice(0, 4)}" class="${INPUT}"></div>
              <div><label class="${LABEL}">Phí nền tảng (%)</label><input type="number" name="commissionRate" min="0" max="50" value="5" class="${INPUT}"></div>
            </div>
            <div><label class="${LABEL}">Doanh thu đối soát (đ)</label><input type="number" name="grossAmount" min="10000" step="10000" value="${data.owners[0]?.onlineRevenue || 1000000}" class="${INPUT}"></div>
            <div><label class="${LABEL}">Ghi chú</label><input name="note" class="${INPUT}" placeholder="Số tài khoản nhận, mã giao dịch..."></div>
          </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Tạo phiếu</button>`, 'max-w-lg');
          const sel = m.el.querySelector('[name=ownerId]');
      sel.onchange = () => {m.el.querySelector('[name=grossAmount]').value = sel.selectedOptions[0]?.dataset.rev || 0; };
      m.el.querySelector('[data-ok]').onclick = async () => {
        const f = formData(m.el.querySelector('#po-form'));
          if (await run(api('admin', 'payout_create', {...f, ownerId: Number(f.ownerId), grossAmount: Number(f.grossAmount), commissionRate: Number(f.commissionRate) }), 'Đã tạo phiếu đối soát.', 'payouts')) m.close();
      };
    };
    const pendingSum = data.payouts.filter((p) => p.status === 'pending').reduce((s, p) => s + p.netAmount, 0);
    const doneSum = data.payouts.filter((p) => p.status === 'transferred').reduce((s, p) => s + p.netAmount, 0);
          main().innerHTML = `
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-5">
            ${statCard('ri-time-line', 'Chờ chuyển chủ sân', money(pendingSum), `${data.payouts.filter((p) => p.status === 'pending').length} phiếu chờ`, 'accent')}
            ${statCard('ri-checkbox-circle-line', 'Đã chuyển khoản', money(doneSum), `${data.payouts.filter((p) => p.status === 'transferred').length} phiếu hoàn tất`)}
            ${statCard('ri-store-2-line', 'Chủ sân có tài khoản nhận', data.owners.filter((o) => o.bankAccount).length, `/${data.owners.length} chủ sân`, 'secondary')}
          </div>
          <section class="${CARD} overflow-hidden">
            ${sectionTitle('Danh sách đối soát & chuyển tiền chủ sân')}
            ${data.payouts.length ? table(['Chủ sân · Kỳ', '>Doanh thu', '>Phí sàn', '>Thực chuyển', 'Trạng thái', '>Thao tác'], data.payouts.map((p) => `<tr>
        ${td(`<p class="font-semibold">${esc(p.ownerName)}</p><p class="text-xs text-foreground-500">${esc(p.periodLabel)}${p.note ? ` · ${esc(p.note)}` : ''}</p>`)}
        ${td(money(p.grossAmount), 'text-right')}
        ${td(`${money(p.commissionAmount)} (${p.commissionRate}%)`, 'text-right text-xs text-foreground-500')}
        ${td(`<b class="text-primary-700">${money(p.netAmount)}</b>`, 'text-right')}
        ${td(p.status === 'transferred' ? '<span class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">Đã chuyển</span>' : '<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-accent-800">Chờ chuyển</span>')}
        ${td(p.status === 'pending' ? `<button type="button" data-po-pay="${p.id}" class="${BTN_SM_PRI}"><i class="ri-check-double-line"></i>Xác nhận đã chuyển</button>` : `<span class="text-xs text-foreground-400">${p.transferredAt ? formatDateTime(p.transferredAt) : '—'}</span>`, 'text-right')}
      </tr>`).join(''), 820) : `<div class="p-6">${emptyState('ri-bank-card-line', 'Chưa có phiếu đối soát')}</div>`}
          </section>`;
    on(main(), 'click', '[data-po-pay]', async (e, el) => {
      const note = await askNote('Xác nhận đã chuyển tiền chủ sân', 'Mã tham chiếu / ghi chú chuyển khoản (không bắt buộc)', {confirm: 'Xác nhận đã chuyển' });
          if (note !== null) run(api('admin', 'payout_transfer', {id: el.dataset.poPay, note }), 'Đã xác nhận chuyển tiền và gửi thông báo cho chủ sân.', 'payouts');
    });
  } else {
    const data = await get('refunds_all', 'refunds_all');
          main().innerHTML = `
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-5">
            ${statCard('ri-error-warning-line', 'Đơn hủy cần kiểm tra hoàn tiền', data.pending.length, 'Đơn đã hủy nhưng ghi nhận đã cọc/thanh toán', 'accent')}
            ${statCard('ri-refund-2-line', 'Tổng tiền đã hoàn cọc', money(data.refunds.reduce((s, r) => s + r.amount, 0)), `${data.refunds.length} giao dịch hoàn tiền`)}
          </div>
          <section class="${CARD} mb-5 overflow-hidden">
            ${sectionTitle(`Đơn hủy có cọc chờ hoàn (${data.pending.length})`)}
            ${data.pending.length ? table(['Mã đơn', 'Khách hàng', 'Sân · Ngày', '>Tiền cọc', 'Lý do hủy'], data.pending.map((b) => `<tr>${td(`<span class="font-mono text-xs font-bold">${esc(b.code)}</span>`)}${td(`${esc(b.customerName)}<br><span class="text-xs text-foreground-500">${esc(b.customerPhone)}</span>`)}${td(`${esc(b.courtName)}<br><span class="text-xs text-foreground-500">${dateText(b.date)}</span>`)}${td(`<b class="text-accent-700">${money(b.depositAmount || b.totalPrice)}</b>`, 'text-right')}${td(`<span class="text-xs">${esc(b.cancelReason || b.rejectReason || '—')}</span>`)}</tr>`).join(''), 720) : `<p class="px-4 py-5 text-sm text-foreground-500">Không có yêu cầu hoàn tiền nào đang tồn đọng.</p>`}
          </section>
          <section class="${CARD} overflow-hidden">
            ${sectionTitle(`Lịch sử hoàn tiền toàn hệ thống (${data.refunds.length})`)}
            ${data.refunds.length ? table(['Mã đơn', 'Khách hàng', 'Sân', '>Số tiền hoàn', 'Phương thức', 'Thời gian'], data.refunds.map((r) => `<tr>${td(`<span class="font-mono text-xs font-bold">${esc(r.bookingCode)}</span>`)}${td(esc(r.customerName))}${td(esc(r.courtName))}${td(`<b class="text-primary-700">${money(r.amount)}</b>`, 'text-right')}${td(esc(r.method))}${td(`<span class="text-xs text-foreground-500">${formatDateTime(r.createdAt)}</span>`)}</tr>`).join(''), 720) : `<p class="px-4 py-5 text-sm text-foreground-500">Chưa có giao dịch hoàn tiền.</p>`}
          </section>`;
  }
          mountAdminSubBar(
          'payments',
          [
          ['transactions', 'Giao dịch toàn hệ thống', 'ri-receipt-line'],
          ['payouts', 'Đối soát & chuyển tiền chủ sân', 'ri-exchange-dollar-line'],
          ['refunds', 'Yêu cầu hoàn tiền', 'ri-refund-2-line'],
          ],
          sub,
          );
}

async function renderSitemapContent() {
  const sub = getAdminSub('content', 'contents');
  if (sub === 'promotions') {
    await renderPromotions();
  } else if (sub === 'wheel') {
    await renderWheelManagement();
  } else {
    await renderContent();
  }
  mountAdminSubBar(
    'content',
    [
      ['contents', 'Banner, Tin tức, FAQ & Chính sách', 'ri-article-line'],
      ['promotions', 'Mã giảm giá', 'ri-coupon-3-line'],
      ['wheel', 'Vòng quay ưu đãi', 'ri-dice-line'],
    ],
    sub,
  );
}
async function renderSitemapReports() {
  await mountStatsDashboard({
    hostEl: main(),
    actionsEl: actions(),
    apiSource: 'admin',
    mode: 'admin',
    bookingsUrl: '?tab=bookings',
  });
}

          async function renderSitemapAi() {
  const cfg = await get('sys_settings', 'settings_get');
          let qaList = Array.isArray(cfg.ai_custom_qa_list) ? [...cfg.ai_custom_qa_list] : [];
          const quickText = (cfg.ai_quick_replies_list || []).join('\n');
          const provider = cfg.chatbot_provider || cfg.ai_provider || 'gemini';
          const isKeyConfigured = Boolean(cfg.chatbot_key_configured || cfg.ai_key_configured);
          const AI_PROVIDERS = {
            gemini: {
              label: 'Google Gemini',
              defaultModel: 'gemini-flash-lite-latest',
              suggestions: ['gemini-flash-lite-latest', 'gemini-flash-latest'],
            },
            openai: {
              label: 'OpenAI (ChatGPT)',
              defaultModel: 'gpt-4o-mini',
              suggestions: ['gpt-4o-mini', 'gpt-4o'],
            },
            deepseek: {
              label: 'DeepSeek AI',
              defaultModel: 'deepseek-chat',
              suggestions: ['deepseek-chat', 'deepseek-reasoner', 'deepseek-v4.1-flash-ev'],
            },
          };
          const providerMeta = AI_PROVIDERS[provider] || AI_PROVIDERS.gemini;
          const currentModel = cfg.chatbot_model || cfg.ai_model || providerMeta.defaultModel;

          main().innerHTML = `<div class="space-y-5">
            <div class="${CARD} p-5">
              <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div class="flex items-center gap-4">
                  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600 text-2xl">
                    <i class="ri-robot-2-line"></i>
                  </div>
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="font-heading text-base font-bold text-foreground-950">Trạng thái Nhà cung cấp AI</h3>
                      <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${isKeyConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                        <i class="${isKeyConfigured ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'}"></i>
                        ${isKeyConfigured ? 'Đã cấu hình API Key' : 'Chế độ Fallback ngoại tuyến'}
                      </span>
                    </div>
                    <p class="text-xs text-foreground-600 mt-1">
                      Nhà cung cấp: <b class="text-foreground-900">${esc(providerMeta.label)}</b> &bull; Model: <code class="rounded bg-background-200 px-1.5 py-0.5 text-xs text-primary-800 font-mono">${esc(currentModel)}</code>
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <button type="button" id="btn-ai-test" class="${BTN_OUT} text-xs">
                    <i class="ri-refresh-line"></i> Kiểm tra kết nối AI
                  </button>
                </div>
              </div>
              <div id="ai-test-result" class="mt-3 hidden rounded-lg border p-3 text-xs"></div>
            </div>

            <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
              <form id="ai-cfg-form" class="${CARD} p-6 space-y-4">
                <div class="flex items-center justify-between gap-3"><h3 class="font-heading text-base font-bold text-foreground-950">Cấu hình Chatbot Trợ lý AI</h3>
                  <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-primary-700"><input type="checkbox" name="ai_enabled" ${cfg.ai_enabled !== '0' ? 'checked' : ''} class="h-4 w-4 accent-primary-500">Bật Chatbot trên website</label></div>

                <div class="rounded-lg border border-background-200 bg-background-50 p-4 space-y-3">
                  <h4 class="text-xs font-bold text-foreground-900 uppercase tracking-wide">Nhà cung cấp LLM</h4>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="${LABEL}">Nhà cung cấp (Provider)</label>
                      <select name="ai_provider" class="${INPUT}">
                        <option value="gemini" ${provider === 'gemini' ? 'selected' : ''}>Google Gemini (Khuyên dùng)</option>
                        <option value="openai" ${provider === 'openai' ? 'selected' : ''}>OpenAI (ChatGPT)</option>
                        <option value="deepseek" ${provider === 'deepseek' ? 'selected' : ''}>DeepSeek AI (deepseek-chat / deepseek-reasoner)</option>
                      </select>
                    </div>
                    <div>
                      <label class="${LABEL}">Tên Model (Tùy chọn)</label>
                      <input name="ai_model" list="ai-model-suggestions" value="${esc(cfg.ai_model || '')}" placeholder="Mặc định: ${esc(providerMeta.defaultModel)}" class="${INPUT}">
                      <datalist id="ai-model-suggestions">
                        ${providerMeta.suggestions.map((m) => `<option value="${esc(m)}"></option>`).join('')}
                      </datalist>
                    </div>
                  </div>
                  <div>
                    <label class="${LABEL}">Base URL (Tùy chọn)</label>
                    <input name="ai_base_url" value="${esc(cfg.ai_base_url || '')}" placeholder="VD: https://xai247.xyz/v1 (để trống dùng endpoint mặc định)" class="${INPUT}">
                  </div>
                  <div>
                    <label class="${LABEL}">API Key ${isKeyConfigured ? '<span class="text-emerald-700 font-normal">(Đã cấu hình trong hệ thống)</span>' : '<span class="text-amber-700 font-normal">(Chưa cấu hình — đang chạy Fallback)</span>'}</label>
                    <input type="password" name="ai_api_key" placeholder="${isKeyConfigured ? '•••••••••••••••••••••••••••••••• (Nhập để thay đổi)' : 'Dán API Key (Google AI Studio, OpenAI hoặc DeepSeek)...'}" class="${INPUT}">
                      <p class="text-[11px] text-foreground-500 mt-1">Để trống nếu giữ nguyên khóa hiện tại. Hoặc cấu hình qua biến môi trường <code>CHATBOT_API_KEY</code> trong <code>.env</code>.</p>
                  </div>
                </div>

                <div><label class="${LABEL}">Tên hiển thị của Trợ lý AI</label><input name="ai_bot_name" value="${esc(cfg.ai_bot_name || '')}" class="${INPUT}"></div>
                <div><label class="${LABEL}">Lời chào mở đầu</label><textarea name="ai_greeting" rows="2" class="${INPUT}">${esc(cfg.ai_greeting || '')}</textarea></div>
                <div><label class="${LABEL}">Các nút gợi ý nhanh (mỗi dòng 1 câu)</label><textarea name="ai_quick_replies" rows="4" class="${INPUT}">${esc(quickText)}</textarea></div>
                <div><label class="${LABEL}">Câu trả lời mặc định (khi AI chưa hiểu câu hỏi)</label><textarea name="ai_fallback_reply" rows="2" class="${INPUT}">${esc(cfg.ai_fallback_reply || '')}</textarea></div>
                <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu cấu hình Chatbot AI</button></div>
              </form>
              <section class="${CARD} p-6 space-y-4">
                <div class="flex items-center justify-between gap-2"><h3 class="font-heading text-base font-bold text-foreground-950">Kịch bản Hỏi – Đáp tùy chỉnh (${qaList.length})</h3>
                  <button type="button" id="ai-qa-add" class="${BTN_SM_PRI}"><i class="ri-add-line"></i>Thêm kịch bản</button></div>
                <p class="text-xs text-foreground-500">Khi khách gõ bất kỳ từ khóa nào khớp, Trợ lý AI sẽ ưu tiên trả lời đúng nội dung này ngay lập tức.</p>
                <div id="ai-qa-list" class="space-y-2.5">${qaList.map((q, i) => `<div class="rounded-md border border-background-200 bg-background-50 p-3 text-xs">
          <div class="flex items-start justify-between gap-2"><p class="font-bold text-primary-700"><i class="ri-key-2-line mr-1"></i>${esc(q.keywords)}</p><button type="button" data-qa-del="${i}" class="text-accent-700 hover:underline font-semibold">Xóa</button></div>
          <p class="mt-1 text-foreground-700 leading-relaxed">${esc(q.answer)}</p>
        </div>`).join('') || '<p class="text-xs text-foreground-400 italic">Chưa có kịch bản tùy chỉnh.</p>'}</div>
              </section>
            </div>
          </div>`;

  const saveQa = async () => {
            delete C.sys_settings;
          await run(api('admin', 'settings_save', {ai_custom_qa: qaList }), 'Đã cập nhật kịch bản Chatbot AI.', 'sys_settings');
          render();
  };

          const btnTest = main().querySelector('#btn-ai-test');
          const resultBox = main().querySelector('#ai-test-result');
          if (btnTest) {
            btnTest.onclick = async () => {
              btnTest.disabled = true;
              btnTest.innerHTML = '<i class="ri-loader-4-line animate-spin"></i> Đang kiểm tra...';
              resultBox.classList.add('hidden');
              try {
                const form = main().querySelector('#ai-cfg-form');
                const formProvider = form ? form.ai_provider.value : provider;
                const formModel = form ? form.ai_model.value : '';
                const formBaseUrl = form ? form.ai_base_url.value : '';
                const formKey = form ? form.ai_api_key.value : '';

                const res = await api('admin', 'ai_test', {
                  ai_provider: formProvider,
                  ai_model: formModel,
                  ai_base_url: formBaseUrl,
                  ai_api_key: formKey,
                });

                resultBox.classList.remove('hidden');
                if (res.connected) {
                  resultBox.className = 'mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 space-y-1';
                  resultBox.innerHTML = `<div class="font-bold flex items-center gap-1.5"><i class="ri-checkbox-circle-fill text-emerald-600"></i> ${esc(res.message || 'Kết nối thành công!')}</div>${res.latency_ms ? `<div>Độ trễ phản hồi: <b>${res.latency_ms}ms</b></div>` : ''}`;
                  toast('Kết nối API AI hoạt động tốt!', 'success');
                } else if (res.fallback) {
                  resultBox.className = 'mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1';
                  resultBox.innerHTML = `<div class="font-bold flex items-center gap-1.5"><i class="ri-error-warning-fill text-amber-600"></i> Chế độ Fallback ngoại tuyến</div><div>${esc(res.message || res.error || 'Chatbot sẵn sàng hoạt động ở chế độ giải đáp cơ bản.')}</div>`;
                  toast('Chatbot đang hoạt động ở chế độ Fallback.', 'warning');
                } else {
                  resultBox.className = 'mt-3 rounded-lg border border-accent-200 bg-accent-50 p-3 text-xs text-accent-800 space-y-1';
                  resultBox.innerHTML = `<div class="font-bold flex items-center gap-1.5"><i class="ri-close-circle-fill text-accent-600"></i> Kiểm tra kết nối thất bại</div><div>${esc(res.error || 'Không thể kết nối tới nhà cung cấp AI.')}</div>`;
                  toast('Không thể kết nối tới nhà cung cấp AI.', 'error');
                }
              } catch (err) {
                resultBox.classList.remove('hidden');
                resultBox.className = 'mt-3 rounded-lg border border-accent-200 bg-accent-50 p-3 text-xs text-accent-800';
                resultBox.innerHTML = `<div class="font-bold">Lỗi kiểm tra kết nối:</div><div>${esc(err.message || 'Lỗi mạng hoặc máy chủ không phản hồi')}</div>`;
                toast(err.message || 'Lỗi kiểm tra kết nối', 'error');
              } finally {
                btnTest.disabled = false;
                btnTest.innerHTML = '<i class="ri-refresh-line"></i> Kiểm tra kết nối AI';
              }
            };
  }

  const aiForm = main().querySelector('#ai-cfg-form');
  const providerSelect = aiForm ? aiForm.querySelector('select[name="ai_provider"]') : null;
  const modelInput = aiForm ? aiForm.querySelector('input[name="ai_model"]') : null;
  const modelDatalist = aiForm ? aiForm.querySelector('#ai-model-suggestions') : null;
  if (providerSelect && modelInput) {
    providerSelect.onchange = () => {
      const nextMeta = AI_PROVIDERS[providerSelect.value] || AI_PROVIDERS.gemini;
      modelInput.placeholder = `Mặc định: ${nextMeta.defaultModel}`;
      if (modelDatalist) {
        modelDatalist.innerHTML = nextMeta.suggestions.map((m) => `<option value="${esc(m)}"></option>`).join('');
      }
      const curVal = modelInput.value.trim();
      const belongsToOtherProvider = Object.entries(AI_PROVIDERS).some(
        ([key, meta]) => key !== providerSelect.value && (meta.defaultModel === curVal || meta.suggestions.includes(curVal) || curVal.startsWith(key === 'openai' ? 'gpt-' : `${key}-`))
      );
      if (!curVal || belongsToOtherProvider) {
        modelInput.value = nextMeta.defaultModel;
      }
    };
  }

  aiForm.onsubmit = async (e) => {
            e.preventDefault();
          const f = e.target;
    const quick = f.ai_quick_replies.value.split('\n').map((s) => s.trim()).filter(Boolean);
          const postData = {
            ai_enabled: f.ai_enabled.checked ? '1' : '0',
          ai_bot_name: f.ai_bot_name.value.trim(),
          ai_greeting: f.ai_greeting.value.trim(),
          ai_quick_replies: quick,
          ai_fallback_reply: f.ai_fallback_reply.value.trim(),
          ai_provider: f.ai_provider.value.trim(),
          ai_model: f.ai_model.value.trim(),
          ai_base_url: f.ai_base_url.value.trim(),
    };
          if (f.ai_api_key && f.ai_api_key.value.trim()) {
            postData.ai_api_key = f.ai_api_key.value.trim();
    }
          delete C.sys_settings;
          await run(api('admin', 'settings_save', postData), 'Đã lưu cấu hình Chatbot AI (áp dụng ngay trên hệ thống).', 'sys_settings');
          render();
  };
  main().querySelector('#ai-qa-add').onclick = () => {
    const m = modal('Thêm kịch bản Hỏi – Đáp AI', `<form id="qa-f" class="space-y-3">
            <div><label class="${LABEL}">Từ khóa kích hoạt (cách nhau dấu phẩy)</label><input name="keywords" class="${INPUT}" placeholder="VD: giam gia, voucher, khuyen mai"></div>
            <div><label class="${LABEL}">Câu trả lời của Chatbot</label><textarea name="answer" rows="3" class="${INPUT}" placeholder="Nhập câu trả lời tự động..."></textarea></div>
          </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Thêm</button>`, 'max-w-md');
    m.el.querySelector('[data-ok]').onclick = async () => {
      const f = formData(m.el.querySelector('#qa-f'));
          if (!f.keywords || !f.answer) return toast('Nhập đủ từ khóa và câu trả lời.', 'error');
          qaList.push({keywords: f.keywords, answer: f.answer });
          m.close();
          await saveQa();
    };
  };
  on(main(), 'click', '[data-qa-del]', async (e, el) => {
            qaList.splice(Number(el.dataset.qaDel), 1);
          await saveQa();
  });
}

          async function renderSitemapSettings() {
  const sub = getAdminSub('settings', 'general');
          if (sub === 'audit') {
            await renderAudit();
  } else {
    const cfg = await get('sys_settings', 'settings_get');
          if (sub === 'general') {
            main().innerHTML = `<form id="sys-gen-form" class="${CARD} p-6 space-y-4 max-w-2xl">
        <h3 class="font-heading text-base font-bold text-foreground-950">Thông tin website</h3>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label class="${LABEL}">Tên website</label><input name="site_name" value="${esc(cfg.site_name || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Hotline hỗ trợ</label><input name="hotline" value="${esc(cfg.hotline || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Email hỗ trợ</label><input name="support_email" value="${esc(cfg.support_email || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Địa chỉ trụ sở</label><input name="site_address" value="${esc(cfg.site_address || '')}" class="${INPUT}"></div>
        </div>
        <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu thông tin website</button></div>
      </form>`;
      main().querySelector('#sys-gen-form').onsubmit = async (e) => {
            e.preventDefault();
          delete C.sys_settings;
          await run(api('admin', 'settings_save', formData(e.target)), 'Đã lưu thông tin website.');
      };
    } else if (sub === 'mail') {
      const mailEnabled = String(cfg.mail_enabled ?? '1') !== '0';
      const adminCopyAll = String(cfg.mail_admin_copy_all ?? '1') !== '0';
      const passSrcLabel = cfg.smtp_pass_source === 'db' ? 'Đã lưu trong CSDL' : (cfg.smtp_pass_source === 'env' ? 'Đang lấy từ file .env' : 'Chưa cấu hình');
      main().innerHTML = `<div class="max-w-2xl space-y-5">
        <div class="${CARD} p-5">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 flex-1 items-center gap-2.5">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${cfg.mail_configured && mailEnabled ? 'bg-primary-50 text-primary-600' : 'bg-accent-50 text-accent-600'}"><i class="ri-mail-settings-line text-xl"></i></span>
              <div class="min-w-0 flex-1">
                <h3 class="font-heading text-base font-bold text-foreground-950">Cấu hình máy chủ Email (SMTP)</h3>
                <p class="text-xs text-foreground-500">Áp dụng cho email xác nhận đặt sân, vé QR, mã OTP, đơn liên hệ và duyệt chủ sân.</p>
              </div>
            </div>
            <span class="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.mail_configured && mailEnabled ? 'bg-primary-50 text-primary-700' : 'bg-accent-50 text-accent-800'}">
              ${cfg.mail_configured ? (mailEnabled ? 'Sẵn sàng gửi mail' : 'Đang tạm tắt') : 'Thiếu thông tin SMTP'}
            </span>
          </div>
          <form id="sys-mail-form" class="mt-5 space-y-4">
            <label class="flex cursor-pointer items-center gap-2.5 rounded-md border border-background-200 bg-background-50 px-3.5 py-2.5 text-sm font-medium text-foreground-800">
              <input type="checkbox" name="mail_enabled" value="1" ${mailEnabled ? 'checked' : ''} class="h-4 w-4 accent-primary-600">
              <span>Bật tính năng gửi email tự động trên toàn hệ thống</span>
            </label>
            <label class="flex cursor-pointer items-start gap-2.5 rounded-md border border-background-200 bg-background-50 px-3.5 py-2.5 text-sm font-medium text-foreground-800">
              <input type="checkbox" name="mail_admin_copy_all" value="1" ${adminCopyAll ? 'checked' : ''} class="mt-0.5 h-4 w-4 accent-primary-600">
              <span>Gửi bản sao toàn bộ email hệ thống về email quản trị<span class="block text-xs font-normal text-foreground-500">Mọi email gửi cho khách/chủ sân đều có 1 bản về email quản trị; các email mẫu (@bmt24h.vn) tự động chuyển tiếp về đây để không bị lỗi trả thư.</span></span>
            </label>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="${LABEL}">Máy chủ SMTP (Host)</label>
                <input name="smtp_host" value="${esc(cfg.smtp_host || 'smtp.gmail.com')}" placeholder="smtp.gmail.com" class="${INPUT}" required>
              </div>
              <div>
                <label class="${LABEL}">Cổng SMTP (Port)</label>
                <input type="number" name="smtp_port" value="${esc(cfg.smtp_port || '587')}" placeholder="587" min="1" max="65535" class="${INPUT}" required>
                <p class="mt-1 text-[11px] text-foreground-500">587 (STARTTLS — khuyên dùng) hoặc 465 (SSL).</p>
              </div>
              <div>
                <label class="${LABEL}">Email gửi đi (SMTP User)</label>
                <input type="email" name="smtp_user" value="${esc(cfg.smtp_user || '')}" placeholder="yourmail@gmail.com" class="${INPUT}">
              </div>
              <div>
                <label class="${LABEL}">Mật khẩu ứng dụng (App Password)</label>
                <div class="relative">
                  <input type="password" name="smtp_pass" autocomplete="new-password" placeholder="${cfg.smtp_pass_configured ? '•••••••••••• (Để trống nếu giữ nguyên)' : 'Nhập 16 ký tự App Password Gmail'}" class="${INPUT} pr-10">
                  <button type="button" id="toggle-smtp-pass" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground-400 hover:text-foreground-700" aria-label="Hiện/ẩn mật khẩu"><i class="ri-eye-line"></i></button>
                </div>
                <p class="mt-1 text-[11px] text-foreground-500">Trạng thái mật khẩu: <b>${passSrcLabel}</b>. Dùng App Password của Google Account (không dùng mật khẩu đăng nhập thường).</p>
              </div>
              <div>
                <label class="${LABEL}">Tên người gửi hiển thị</label>
                <input name="smtp_from_name" value="${esc(cfg.smtp_from_name || 'Đặt Sân BMT 24H')}" placeholder="Đặt Sân BMT 24H" class="${INPUT}">
              </div>
              <div>
                <label class="${LABEL}">Email nhận thông báo quản trị</label>
                <input name="mail_admin_notify" value="${esc(cfg.mail_admin_notify || '')}" placeholder="${esc(cfg.smtp_user || 'admin@example.com')}" class="${INPUT}">
                <p class="mt-1 text-[11px] text-foreground-500">Nhận thông báo khi khách gửi liên hệ mới (có thể nhập nhiều email, cách nhau dấu phẩy; để trống sẽ gửi về Email SMTP).</p>
              </div>
            </div>
            <div class="flex justify-end pt-1"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu cấu hình Email</button></div>
          </form>
        </div>

        <div class="${CARD} p-5">
          <h4 class="font-heading text-sm font-bold text-foreground-950 flex items-center gap-2"><i class="ri-send-plane-2-line text-primary-600"></i>Kiểm tra gửi Email thật</h4>
          <p class="mt-1 text-xs text-foreground-500">Gửi một email thử nghiệm bằng thông số đang điền ở trên để xác nhận kết nối SMTP hoạt động.</p>
          <div class="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="email" id="mail-test-to" value="${esc(cfg.mail_admin_notify?.split(/[,\s;]+/)[0] || cfg.smtp_user || cfg.current_admin_email || '')}" placeholder="Nhập email nhận thư thử..." class="${INPUT} flex-1">
            <button type="button" id="btn-mail-test" class="${BTN_OUT} whitespace-nowrap"><i class="ri-mail-send-line"></i>Gửi email kiểm tra</button>
          </div>
          <div id="mail-test-result" class="hidden mt-3 rounded-lg p-3 text-xs"></div>
        </div>
      </div>`;

      const mailForm = main().querySelector('#sys-mail-form');
      const passInp = mailForm.querySelector('input[name="smtp_pass"]');
      const toggleBtn = mailForm.querySelector('#toggle-smtp-pass');
      if (toggleBtn && passInp) {
        toggleBtn.onclick = () => {
          const isPwd = passInp.type === 'password';
          passInp.type = isPwd ? 'text' : 'password';
          toggleBtn.innerHTML = isPwd ? '<i class="ri-eye-off-line"></i>' : '<i class="ri-eye-line"></i>';
        };
      }
      mailForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = formData(e.target);
        fd.mail_enabled = mailForm.mail_enabled.checked ? '1' : '0';
        fd.mail_admin_copy_all = mailForm.mail_admin_copy_all.checked ? '1' : '0';
        if (!fd.smtp_pass) delete fd.smtp_pass;
        delete C.sys_settings;
        await run(api('admin', 'settings_save', fd), 'Đã lưu cấu hình Email SMTP.', 'sys_settings');
        render();
      };
      const btnTest = main().querySelector('#btn-mail-test');
      const resBox = main().querySelector('#mail-test-result');
      if (btnTest) {
        btnTest.onclick = async () => {
          const toEmail = (main().querySelector('#mail-test-to')?.value || '').trim();
          if (!toEmail || !toEmail.includes('@')) return toast('Vui lòng nhập email nhận thư thử hợp lệ.', 'error');
          setBusy(btnTest, true, 'Đang gửi thử...');
          resBox.classList.add('hidden');
          try {
            const fd = formData(mailForm);
            const payload = {
              to_email: toEmail,
              smtp_host: fd.smtp_host,
              smtp_port: fd.smtp_port,
              smtp_user: fd.smtp_user,
              smtp_from_name: fd.smtp_from_name,
            };
            if (fd.smtp_pass) payload.smtp_pass = fd.smtp_pass;
            const res = await api('admin', 'mail_test', payload);
            resBox.classList.remove('hidden');
            if (res.ok) {
              resBox.className = 'mt-3 rounded-lg border border-primary-200 bg-primary-50 p-3 text-xs text-primary-900 space-y-1';
              resBox.innerHTML = `<div class="font-bold flex items-center gap-1.5"><i class="ri-checkbox-circle-fill text-primary-600"></i> ${esc(res.message || 'Gửi email kiểm tra thành công!')}</div>`;
              toast('Gửi email kiểm tra thành công!', 'success');
            } else {
              resBox.className = 'mt-3 rounded-lg border border-accent-200 bg-accent-50 p-3 text-xs text-accent-900 space-y-1';
              resBox.innerHTML = `<div class="font-bold flex items-center gap-1.5"><i class="ri-close-circle-fill text-accent-600"></i> Gửi email thất bại</div><div>${esc(res.error || 'Không thể kết nối máy chủ SMTP.')}</div>`;
              toast('Gửi email kiểm tra thất bại.', 'error');
            }
          } catch (err) {
            resBox.classList.remove('hidden');
            resBox.className = 'mt-3 rounded-lg border border-accent-200 bg-accent-50 p-3 text-xs text-accent-900';
            resBox.innerHTML = `<div class="font-bold">Lỗi kiểm tra Email:</div><div>${esc(err.message || 'Lỗi máy chủ')}</div>`;
            toast(err.message || 'Lỗi kiểm tra Email', 'error');
          } finally {
            setBusy(btnTest, false);
          }
        };
      }
    } else if (sub === 'payment') {
            main().innerHTML = `<form id="sys-pay-form" class="${CARD} p-6 space-y-4 max-w-2xl">
        <h3 class="font-heading text-base font-bold text-foreground-950">Cổng thanh toán VietQR &amp; Tiền cọc</h3>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label class="${LABEL}">Mã BIN ngân hàng (VietQR)</label><input name="bank_id" value="${esc(cfg.bank_id || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Tên ngân hàng</label><input name="bank_name" value="${esc(cfg.bank_name || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Số tài khoản nhận cọc</label><input name="bank_account" value="${esc(cfg.bank_account || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Tên chủ tài khoản</label><input name="bank_holder" value="${esc(cfg.bank_holder || '')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Tỷ lệ cọc mặc định (%)</label><input type="number" name="deposit_rate" min="10" max="100" value="${esc(cfg.deposit_rate || '30')}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Thời gian giữ chỗ chờ cọc (phút)</label><input type="number" name="hold_minutes" min="1" max="30" value="${esc(cfg.hold_minutes || '15')}" class="${INPUT}"></div>
        </div>
        <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu cổng thanh toán</button></div>
      </form>`;
      main().querySelector('#sys-pay-form').onsubmit = async (e) => {
            e.preventDefault();
          delete C.sys_settings;
          await run(api('admin', 'settings_save', formData(e.target)), 'Đã lưu cấu hình cổng thanh toán.');
      };
    } else {
            main().innerHTML = `<form id="sys-pol-form" class="${CARD} p-6 space-y-4 max-w-2xl">
        <h3 class="font-heading text-base font-bold text-foreground-950">Chính sách chung toàn hệ thống</h3>
        <div><label class="${LABEL}">Mốc cho phép hủy miễn phí trước giờ chơi (giờ)</label><input type="number" name="cancel_cutoff_hours" min="1" max="48" value="${esc(cfg.cancel_cutoff_hours || '4')}" class="${INPUT} max-w-xs"></div>
        <div><label class="${LABEL}">Nội dung chính sách đặt, hủy, hoàn cọc (hiển thị tại trang Giới thiệu)</label><textarea name="general_policy" rows="6" class="${INPUT}">${esc(cfg.general_policy || '')}</textarea></div>
        <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu chính sách chung</button></div>
      </form>`;
      main().querySelector('#sys-pol-form').onsubmit = async (e) => {
            e.preventDefault();
          delete C.sys_settings;
          await run(api('admin', 'settings_save', formData(e.target)), 'Đã lưu chính sách chung.');
      };
    }
  }
          mountAdminSubBar(
          'settings',
          [
          ['general', 'Thông tin website', 'ri-global-line'],
          ['mail', 'Cấu hình Email', 'ri-mail-settings-line'],
          ['payment', 'Cổng thanh toán', 'ri-bank-card-line'],
          ['policy', 'Chính sách chung', 'ri-shield-check-line'],
          ['audit', 'Nhật ký thao tác', 'ri-history-line'],
          ],
          sub,
          );
}

          // =====================================================================
          const RENDER = {
            overview: renderOverview,
          accounts: renderSitemapAccounts,
          owners: renderOwners,
          courts: renderSitemapCourts,
          bookings: renderBookings,
          payments: renderSitemapPayments,
          invoices: renderInvoices,
          categories: renderCategories,
          content: renderContent,
          moderation: renderModeration,
          promotions: renderPromotions,
          wheel: renderWheelManagement,
          reports: renderSitemapReports,
          ai: renderSitemapAi,
          settings: renderSitemapSettings,
          audit: renderAudit,
};

          async function render() {
            actions().innerHTML = '';
            clearAdminSubBar();
            const host = main();
            if (host) host.__sdToken = (host.__sdToken || 0) + 1;
          const fn = RENDER[PAGE.tab] || renderOverview;
          const first = !Object.keys(C).length;
          if (first) main().innerHTML = loadingBlock();
          try {
            await fn();
  } catch (e) {
            main().innerHTML = errorBlock(e.message);
  }
}

          const sidebar = document.getElementById('owner-sidebar');
          const overlay = document.getElementById('owner-overlay');
document.getElementById('owner-menu-btn')?.addEventListener('click', () => { 
  if (sidebar) sidebar.classList.remove('-translate-x-full');
          if (overlay) overlay.classList.remove('hidden'); 
});
overlay?.addEventListener('click', () => { 
  if (sidebar) sidebar.classList.add('-translate-x-full');
          if (overlay) overlay.classList.add('hidden'); 
});

// Huy hiệu số việc cần xử lý trên thanh bên + Chuông thông báo Quản trị realtime
function updateAdminSidebarBadges(d) {
  if (!d) return;
  const set = (k, n) => {
    const el = document.querySelector(`[data-badge="${k}"]`);
    if (!el) return;
    if (n > 0) {
      el.textContent = n > 99 ? '99+' : n;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  };
  set('bookings', d.statuses?.pending || 0);
  set('moderation', (d.totals?.openReports || 0) + (d.totals?.pendingReviews || 0) + (d.totals?.openContacts || 0));
  set('accounts', d.totals?.pendingOwnerRequests || 0);
  set('owners', d.totals?.pendingOwnerRequests || 0);
}

const adminBellCtrl = mountDashboardNotificationBell({
  wrapId: 'admin-notif-wrap',
  bellBtnId: 'admin-bell-btn',
  badgeId: 'admin-bell',
  panelId: 'admin-notif-panel',
  pushBtnId: 'admin-push-btn',
  listId: 'admin-notif-list',
  subId: 'admin-notif-sub',
  defaultScope: 'admin',
  getLiveSection: () => {
    const d = C.overview;
    if (!d) return { count: 0, html: '', subText: '' };
    const t = d.totals || {};
    const plat = d.platform || {};
    const items = [];
    if (t.pendingOwnerRequests > 0) {
      items.push({
        icon: 'ri-store-2-line',
        badgeCls: 'nt-badge-booking',
        tone: 'primary',
        pill: `${t.pendingOwnerRequests} hồ sơ`,
        title: `${t.pendingOwnerRequests} hồ sơ đăng ký chủ sân chờ duyệt`,
        desc: 'Kiểm tra thông tin cơ sở và phê duyệt tài khoản đối tác.',
        href: '/quan-tri?tab=accounts&sub=owners',
      });
    }
    if (t.pendingCourts > 0) {
      items.push({
        icon: 'ri-football-line',
        badgeCls: 'nt-badge-booking',
        tone: 'primary',
        pill: `${t.pendingCourts} sân mới`,
        title: `${t.pendingCourts} sân mới chờ duyệt hiển thị`,
        desc: 'Kiểm tra thông tin sân và phê duyệt mở đặt lịch.',
        href: '/quan-tri?tab=courts',
      });
    }
    if (plat.pendingPayoutCount > 0) {
      items.push({
        icon: 'ri-exchange-dollar-line',
        badgeCls: 'nt-badge-booking',
        tone: 'primary',
        pill: 'Đối soát',
        title: `${plat.pendingPayoutCount} phiếu đối soát chủ sân chờ chuyển`,
        desc: `Tổng thực chuyển ${money(plat.pendingPayoutNet || 0)} · Phí sàn ${money(plat.pendingCommission || 0)}.`,
        href: '/quan-tri?tab=payments&sub=payouts',
      });
    }
    const modCount = (t.openReports || 0) + (t.pendingReviews || 0) + (t.openContacts || 0);
    if (modCount > 0) {
      items.push({
        icon: 'ri-shield-check-line',
        badgeCls: 'nt-badge-payment',
        tone: 'urgent',
        pill: `${modCount} chờ xử lý`,
        title: `${modCount} khiếu nại, đánh giá & liên hệ chờ xử lý`,
        desc: `${t.openReports || 0} khiếu nại · ${t.pendingReviews || 0} đánh giá · ${t.openContacts || 0} liên hệ mới.`,
        href: t.openContacts > 0 && !(t.openReports || t.pendingReviews) ? '/quan-tri?tab=moderation&sub=contacts' : '/quan-tri?tab=moderation',
      });
    }

    const html = items.map((it) => `
      <a href="${url(it.href)}" class="nt-action-row ${it.tone === 'primary' ? 'nt-action-row-primary' : ''} group">
        <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${it.badgeCls}"><i class="${it.icon} text-base" aria-hidden="true"></i></span>
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <p class="nt-action-title">${esc(it.title)}</p>
            <i class="ri-arrow-right-s-line mt-0.5 shrink-0 text-base opacity-70 transition-transform group-hover:translate-x-0.5" aria-hidden="true"></i>
          </div>
          <p class="nt-action-desc">${esc(it.desc)}</p>
          <div class="mt-1.5 flex items-center gap-1.5">
            <span class="nt-action-pill">${esc(it.pill || 'Cần xử lý')}</span>
          </div>
        </div>
      </a>`).join('');

    const priorityCount = (t.pendingOwnerRequests || 0) + (t.pendingCourts || 0) + (plat.pendingPayoutCount || 0) + modCount;
    const subText = priorityCount ? `${priorityCount} việc ưu tiên quản trị` : '';
    return { count: 0, actionCount: priorityCount, html, subText, dedupDbCodes: [] };
  },
  onAfterRender: ({ panel }) => {
    // Hiển thị các tổng hợp chờ xử lý nhưng ưu tiên badge chuông theo tin chưa đọc DB (nếu cần đồng bộ)
  },
});

async function refreshAdminOverviewBadges() {
  try {
    const d = await api('admin', 'overview');
    C.overview = d;
    updateAdminSidebarBadges(d);
    adminBellCtrl?.refresh();
  } catch {}
}

let adminSyncTimer = 0;
async function syncAdminRealtime(refreshTab = true) {
  clearTimeout(adminSyncTimer);
  adminSyncTimer = setTimeout(async () => {
    await refreshAdminOverviewBadges();
    if (!refreshTab) return;
    const isModalOpen = Boolean(document.querySelector('.modal-wrapper'));
    const isTyping = Boolean(document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName));
    if (isModalOpen || isTyping) return;
    if (['overview', 'bookings', 'payments', 'accounts', 'courts', 'moderation'].includes(PAGE.tab)) {
      delete C.bookings;
      delete C.payments;
      delete C.accounts;
      delete C.courts;
      delete C.moderation;
      render();
    }
  }, 120);
}

refreshAdminOverviewBadges();
subscribeSlots({
  channel: 'admin',
  userId: window.APP?.user?.id || '',
  onBookingUpdate: () => syncAdminRealtime(true),
  onNotifUpdate: () => syncAdminRealtime(true),
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncAdminRealtime(true);
});
setInterval(() => {
  if (!document.hidden) {
    refreshAdminOverviewBadges();
  }
}, 60000);

          render();