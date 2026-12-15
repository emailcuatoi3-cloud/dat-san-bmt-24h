/**
 * Kênh chủ sân — Cấu trúc 9 phân khu theo Sitemap Chủ sân:
 *  1. Tổng quan (Đơn hôm nay, Doanh thu, Chờ xử lý, Thống kê khung giờ, Thống kê doanh thu)
 *  2. Quản lý sân (Danh sách sân, Bảng giá & khung giờ, Khóa sân bảo trì)
 *  3. Đơn đặt sân (Danh sách đơn, Lịch sân, Lịch cố định, Đặt tại quầy)
 *  4. Thanh toán (Hóa đơn, Lịch sử thanh toán & Yêu cầu hoàn tiền)
 *  5. Dịch vụ (Quản lý dịch vụ, Nhập kho, Tồn kho)
 *  6. Khuyến mãi (Mã giảm giá, Ưu đãi giờ vàng)
 *  7. Khách hàng & đánh giá (Danh sách khách hàng, Đánh giá của khách, Khiếu nại)
 *  8. Cài đặt (Chính sách đặt/cọc/hủy, Nhân viên & phân quyền, Thông báo)
 *  9. Tài khoản (Hồ sơ chủ sân, Tài khoản nhận tiền, Đổi mật khẩu, Đăng xuất)
 */
import { APP, api, esc, toast, confirmBox, setBusy, formData, on, emptyState, loadingBlock, formatDateTime, downloadCsv, url } from '../core/ui.js?v=20261123_04';
import { WEEKDAY_SHORT } from '../lib/promotions.js?v=20261123_04';
import { hoursForDate } from '../lib/openingHours.js?v=20261123_04';
import {
  S, PAGE, TODAY, main, actions, BTN, BTN_OUT, BTN_SM, BTN_SM_PRI, BTN_SM_DANGER, INPUT, LABEL, CARD,
  chip, statCard, sectionTitle, modal, slotText, dateText, money, isActive, courtById,
} from './owner-shared.js?v=20261204_01';
import { renderOverview, renderBookings, renderInvoices, renderCourts, renderSchedule, renderBlockedSlotsManager, openQuickBlockModal, renderReviews, openCounterBooking, openBookingDetail, openQuickScanCheckIn } from './owner-ops.js?v=20261215_01';
import { renderReports, renderCustomers, renderServices, renderPromotions, renderDeposits } from './owner-biz.js?v=20261213_01';

const subState = {};
const getSub = (tab, def) => {
  if (!subState[tab]) subState[tab] = PAGE.tab === tab && PAGE.sub ? PAGE.sub : def;
  return subState[tab];
};

function getSubBarHost() {
  const host = main();
  let wrap = document.getElementById('owner-subbar');
  if (!wrap && host && host.parentNode) {
    wrap = document.createElement('div');
    wrap.id = 'owner-subbar';
    host.parentNode.insertBefore(wrap, host);
  }
  return wrap;
}

export function clearSubBar() {
  const wrap = document.getElementById('owner-subbar');
  if (wrap) wrap.innerHTML = '';
}

function mountSubBar(tab, items, active, onPick) {
  const wrap = getSubBarHost();
  if (!wrap) return;
  const bar = document.createElement('div');
  bar.className = 'mb-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-background-200 bg-white p-1.5';
  bar.innerHTML = items
    .map(
      ([k, label, icon]) => `<button type="button" data-ow-sub="${k}" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
        active === k ? 'bg-primary-500 text-white shadow-sm' : 'text-foreground-600 hover:bg-background-100 hover:text-foreground-950'
      }"><i class="${icon} text-sm" aria-hidden="true"></i>${label}</button>`,
    )
    .join('');
  wrap.innerHTML = '';
  wrap.appendChild(bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ow-sub]');
    if (!b || b.dataset.owSub === active) return;
    subState[tab] = b.dataset.owSub;
    onPick(b.dataset.owSub);
  });
}

// =====================================================================
// 1. TỔNG QUAN (Đơn hôm nay, Doanh thu, Chờ xử lý, Thống kê khung giờ, Thống kê doanh thu)
// =====================================================================
export function renderSitemapOverview() {
  const sub = getSub('overview', 'dashboard');
  actions().innerHTML = '';
  mountSubBar(
    'overview',
    [
      ['dashboard', 'Đơn hôm nay & Chờ xử lý', 'ri-dashboard-3-line'],
      ['slots', 'Thống kê khung giờ', 'ri-time-line'],
      ['reports', 'Thống kê doanh thu', 'ri-bar-chart-2-line'],
    ],
    sub,
    renderSitemapOverview,
  );
  const host = main();
  if (host) host.__sdToken = (host.__sdToken || 0) + 1;
  if (sub === 'dashboard') {
    renderOverview();
  } else if (sub === 'slots') {
    renderSlotStats();
  } else {
    renderReports();
  }
}

function renderSlotStats() {
  const hours = Array.from({ length: 18 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`);
  const counts = Object.fromEntries(hours.map((h) => [h, { n: 0, rev: 0 }]));
  const live = S.bookings.filter((b) => isActive(b) && b.status !== 'pending');
  live.forEach((b) => {
    const perSlot = Math.round(b.totalPrice / Math.max(1, (b.slots || []).length));
    (b.slots || []).forEach((s) => {
      if (counts[s]) {
        counts[s].n += 1;
        counts[s].rev += perSlot;
      }
    });
  });
  const maxN = Math.max(1, ...Object.values(counts).map((x) => x.n));
  const peak = Object.entries(counts).sort((a, b) => b[1].n - a[1].n)[0];
  const low = Object.entries(counts).filter(([, x]) => x.n > 0).sort((a, b) => a[1].n - b[1].n)[0];
  main().innerHTML = `
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-5">
    ${statCard('ri-fire-line', 'Khung giờ cao điểm nhất', peak ? peak[0] : '—', peak ? `${peak[1].n} lượt · ${money(peak[1].rev)}` : '', 'accent')}
    ${statCard('ri-sun-line', 'Khung giờ thấp điểm', low ? low[0] : '09:00', low ? `${low[1].n} lượt — nên tạo ưu đãi giờ vàng` : 'Gợi ý tạo ưu đãi giờ vàng', 'secondary')}
    ${statCard('ri-calendar-check-line', 'Tổng lượt khung giờ', Object.values(counts).reduce((s, x) => s + x.n, 0), 'Trên toàn bộ sân đang quản lý')}
  </div>
  <section class="${CARD}">
    ${sectionTitle('Mật độ đặt sân theo từng khung giờ (05:00 – 22:00)', '<span class="text-xs text-foreground-500">Dữ liệu thực tế từ đơn đã xác nhận & hoàn thành</span>')}
    <div class="p-5">
      <div class="flex h-56 items-end gap-1.5">
        ${hours.map((h) => {
          const d = counts[h];
          const pct = Math.max(d.n ? 8 : 2, Math.round((d.n / maxN) * 100));
          const isEvening = h >= '17:00' && h <= '21:00';
          return `<div class="group flex h-full flex-1 flex-col items-center justify-end" title="${h}: ${d.n} lượt (${money(d.rev)})">
            <span class="mb-1 text-[10px] font-bold text-foreground-600">${d.n || ''}</span>
            <div class="w-full rounded-t ${isEvening ? 'bg-accent-500' : 'bg-primary-500'} transition-opacity group-hover:opacity-80" style="height:${pct}%"></div>
          </div>`;
        }).join('')}
      </div>
      <div class="mt-2 flex gap-1.5 text-[10px] font-semibold text-foreground-500">${hours.map((h) => `<span class="flex-1 text-center">${h.slice(0, 2)}h</span>`).join('')}</div>
    </div>
  </section>`;
}

// =====================================================================
// 2. QUẢN LÝ SÂN (Danh sách sân, Bảng giá & khung giờ, Khóa sân bảo trì)
// =====================================================================
export function renderSitemapCourts() {
  const sub = getSub('courts', 'list');
  actions().innerHTML = '';
  if (sub === 'list') {
    renderCourts();
  } else if (sub === 'schedule') {
    renderSchedule();
  } else {
    renderBlockedSlotsManager();
  }
  mountSubBar(
    'courts',
    [
      ['list', 'Danh sách sân & Giờ mở cửa', 'ri-football-line'],
      ['schedule', 'Lịch theo ngày & Bảng giá', 'ri-time-line'],
      ['blocked', 'Khung giờ bị khóa & Bảo trì', 'ri-lock-2-line'],
    ],
    sub,
    renderSitemapCourts,
  );
}

// =====================================================================
// 3. ĐƠN ĐẶT SÂN (Danh sách đơn, Lịch sân, Lịch cố định, Đặt tại quầy)
// =====================================================================
export async function renderSitemapBookings() {
  const sub = getSub('bookings', 'list');
  actions().innerHTML = '';
  mountSubBar(
    'bookings',
    [
      ['list', 'Danh sách đơn', 'ri-list-check-2'],
      ['calendar', 'Lịch sân', 'ri-calendar-schedule-line'],
      ['recurring', 'Lịch cố định', 'ri-calendar-2-line'],
    ],
    sub,
    renderSitemapBookings,
  );
  if (sub === 'list') {
    renderBookings();
  } else if (sub === 'calendar') {
    renderBookingCalendar();
  } else {
    await renderOwnerRecurring();
  }
}

let calDate = TODAY;
function renderBookingCalendar() {
  actions().innerHTML = `
    <input type="date" id="ow-cal-date" value="${calDate}" class="${INPUT} !w-auto">
    <button type="button" id="ow-cal-scan" class="${BTN_OUT} !border-primary-300 !bg-primary-50 !text-primary-800 hover:!bg-primary-100"><i class="ri-qr-scan-2-line text-primary-600"></i>Quét QR Check-in</button>
    <button type="button" id="ow-cal-block" class="${BTN_OUT}"><i class="ri-tools-line text-accent-600"></i>Khóa bảo trì</button>
    <button type="button" id="ow-cal-counter" class="${BTN}"><i class="ri-add-line"></i>Đặt tại quầy</button>
  `;
  actions().querySelector('#ow-cal-date').onchange = (e) => { calDate = e.target.value; renderSitemapBookings(); };
  actions().querySelector('#ow-cal-scan').onclick = () => openQuickScanCheckIn();
  actions().querySelector('#ow-cal-block').onclick = () => openQuickBlockModal({ date: calDate });
  actions().querySelector('#ow-cal-counter').onclick = () => openCounterBooking({ date: calDate });

  const hours = Array.from({ length: 18 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`);
  const dayBookings = S.bookings.filter((b) => b.date === calDate && ['pending', 'confirmed', 'completed'].includes(b.status));
  const jsDay = new Date(`${calDate}T00:00:00`).getDay();
  const calIsoDay = jsDay === 0 ? 7 : jsDay;
  const toMin = (t) => {
    const [hh, mm] = String(t || '00:00').split(':').map(Number);
    return (hh || 0) * 60 + (mm || 0);
  };
  const dayRecurring = (S.recurring || []).filter((r) => r.status === 'active'
    && (!r.startDate || calDate >= r.startDate)
    && (!r.endDate || calDate <= r.endDate)
    && Array.isArray(r.weekdays) && r.weekdays.map(Number).includes(calIsoDay));
  main().innerHTML = `<section class="${CARD} overflow-hidden">
    ${sectionTitle(`Lịch sân ngày ${dateText(calDate)}`, `<span class="inline-flex flex-wrap items-center gap-2 text-xs text-foreground-500"><span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-primary-200 border border-primary-400"></span>Đơn đặt</span><span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-sky-200 border border-sky-400"></span>Lịch cố định</span><span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-accent-200 border border-accent-400"></span>Chờ duyệt / Khóa</span></span>`)}
    <div class="overflow-x-auto"><table class="w-full min-w-[960px] border-collapse text-xs">
      <thead class="bg-background-100 text-foreground-600"><tr><th class="border border-background-200 px-3 py-2.5 text-left w-48">Sân</th>${hours.map((h) => `<th class="border border-background-200 px-1.5 py-2 text-center">${h.slice(0, 2)}h</th>`).join('')}</tr></thead>
      <tbody>${S.courts.map((c) => {
        const blk = new Set(S.blocked[`${c.id}:${calDate}`] || []);
        const hrs = hoursForDate(c, calDate);
        return `<tr><td class="border border-background-200 px-3 py-2.5 font-semibold text-foreground-950">${esc(c.name)}<span class="block text-[10px] font-normal text-foreground-500">${esc(c.area)}${hrs.closed ? ' · Nghỉ' : ` · ${hrs.open}-${hrs.close}`}</span></td>${hours.map((h) => {
          const slotMin = toMin(h);
          const b = dayBookings.find((x) => x.courtId === c.id && (x.slots || []).includes(h));
          if (b) {
            const cls = b.status === 'pending' ? 'bg-accent-100 text-accent-900 border-accent-300' : 'bg-primary-100 text-primary-900 border-primary-300';
            return `<td class="border border-background-200 p-1"><button type="button" data-cal-b="${b.id}" title="${esc(b.customerName)} · ${esc(b.code)}" class="w-full cursor-pointer truncate rounded border px-1 py-1.5 text-[10px] font-bold ${cls}">${esc((b.customerName || '').split(' ').pop())}</button></td>`;
          }
          const rec = dayRecurring.find((r) => {
            if (r.courtId !== c.id) return false;
            const rs = toMin(r.startSlot);
            const re = rs + Number(r.durationMinutes || 60);
            return rs < slotMin + 60 && re > slotMin;
          });
          if (rec) {
            const shortName = esc((rec.customerName || '').split(' ').pop() || 'CĐ');
            return `<td class="border border-background-200 p-1"><button type="button" data-cal-rec="${esc(rec.id)}" title="Lịch cố định: ${esc(rec.customerName)} (${esc(rec.subCourt || 'Sân 1')}) · ${esc(rec.startSlot)} (${rec.durationMinutes}p)" class="w-full cursor-pointer truncate rounded border border-sky-300 bg-sky-100 px-1 py-1.5 text-[10px] font-bold text-sky-900 hover:bg-sky-200">CĐ·${shortName}</button></td>`;
          }
          if (blk.has(h)) return `<td class="border border-background-200 bg-accent-50 p-1 text-center text-[10px] text-accent-800 font-semibold" title="Đang khóa bảo trì — Bấm để mở khóa"><button type="button" data-cal-unblock="${c.id}:${calDate}:${h}" class="w-full h-full rounded py-1 hover:bg-accent-100 transition-colors cursor-pointer"><i class="ri-lock-line"></i></button></td>`;
          if (hrs.closed || h < hrs.open || h >= hrs.close) {
            return `<td class="border border-background-200 bg-background-100/70 p-1 text-center text-[10px] text-foreground-300" title="Ngoài giờ mở cửa / Sân nghỉ">—</td>`;
          }
          return `<td class="border border-background-200 p-1 text-center"><button type="button" data-cal-empty="${c.id}:${calDate}:${h}" title="Ô trống · Bấm để đặt tại quầy khung ${h}" class="w-full h-full rounded py-1 text-foreground-400 hover:bg-primary-50 hover:text-primary-700 hover:font-bold transition-colors cursor-pointer">·</button></td>`;
        }).join('')}</tr>`;
      }).join('')}</tbody>
    </table></div>
  </section>`;
  on(main(), 'click', '[data-cal-b]', (e, el) => {
    const b = S.bookings.find((x) => x.id === el.dataset.calB);
    if (b) openBookingDetail(b);
  });
  on(main(), 'click', '[data-cal-rec]', (e, el) => {
    const rec = (S.recurring || []).find((x) => x.id === el.dataset.calRec);
    if (rec) toast(`Lịch cố định: ${rec.customerName} · ${rec.courtName} (${rec.subCourt || 'Sân 1'}) lúc ${rec.startSlot} (${rec.durationMinutes}p)`);
    window.history.replaceState({}, '', `${window.APP.base || ''}/chu-san?tab=bookings&sub=recurring`);
    PAGE.sub = 'recurring';
    renderSitemapBookings();
  });
  on(main(), 'click', '[data-cal-empty]', (e, el) => {
    const [cId, d, h] = el.dataset.calEmpty.split(':');
    openCounterBooking({ courtId: cId, date: d, slots: [h] });
  });
  on(main(), 'click', '[data-cal-unblock]', async (e, el) => {
    const [cId, d, h] = el.dataset.calUnblock.split(':');
    const c = courtById(cId);
    if (!await confirmBox({
      title: 'Mở khóa khung giờ này?',
      message: `Mở khóa sân "${c ? esc(c.name) : cId}" khung giờ ${h} ngày ${dateText(d)}? Sau khi mở, khách hàng có thể đặt sân bình thường.`,
      confirmText: 'Mở khóa',
    })) return;
    try {
      const res = await api('owner', 'block_slots', { courtId: cId, date: d, slots: [h], blocked: false });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      if (res.courtBlocked) S.blocked[`${cId}:${d}`] = res.courtBlocked;
      toast(`Đã mở khóa khung ${h} ngày ${dateText(d)}.`);
      renderSitemapBookings();
    } catch (err) { toast(err.message, 'error'); }
  });
}

async function renderOwnerRecurring() {
  main().innerHTML = loadingBlock('Đang tải danh sách lịch cố định...');
  actions().innerHTML = `<button type="button" id="ow-rec-add" class="${BTN}"><i class="ri-add-line"></i>Tạo lịch cố định</button>`;
  const list = await api('owner', 'recurring_list').catch(() => []);
  actions().querySelector('#ow-rec-add').onclick = () => openOwnerRecurringModal();
  const stBadge = { active: ['Đang hoạt động', 'bg-primary-50 text-primary-700'], paused: ['Tạm dừng', 'bg-accent-50 text-accent-800'], cancelled: ['Đã hủy', 'bg-background-200 text-foreground-600'] };
  main().innerHTML = `<section class="${CARD} overflow-hidden">
    ${sectionTitle(`Lịch cố định (${list.length})`, '<span class="text-xs text-foreground-500">Khách đặt cố định theo thứ trong tuần</span>')}
    ${list.length ? `<div class="divide-y divide-background-200">${list.map((r) => {
      const [lbl, cls] = stBadge[r.status] || stBadge.active;
      return `<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div class="min-w-0">
          <p class="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground-950">${esc(r.customerName)} <span class="font-normal text-foreground-500">(${esc(r.customerPhone || '—')})</span><span class="rounded-full px-2 py-0.5 text-[10px] font-bold ${cls}">${lbl}</span></p>
          <p class="mt-0.5 text-xs text-foreground-700"><b>${esc(r.courtName)}</b>${r.subCourt ? ` <span class="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700">${esc(r.subCourt)}</span>` : ''} · ${(r.weekdays || []).map((d) => WEEKDAY_SHORT[d]).join(', ')} · ${esc(r.startSlot)} (${r.durationMinutes}p) · ${money(r.pricePerSession)}/buổi</p>
          <p class="mt-0.5 text-[11px] text-foreground-500">${dateText(r.startDate)} – ${dateText(r.endDate)}${r.note ? ` · ${esc(r.note)}` : ''}</p>
        </div>
        <div class="flex items-center gap-1.5">
          ${r.status === 'active' ? `<button type="button" data-ow-rec-st="${r.id}:paused" class="${BTN_SM}">Tạm dừng</button>` : r.status === 'paused' ? `<button type="button" data-ow-rec-st="${r.id}:active" class="${BTN_SM_PRI}">Mở lại</button>` : ''}
          ${r.status !== 'cancelled' ? `<button type="button" data-ow-rec-st="${r.id}:cancelled" class="${BTN_SM_DANGER}">Hủy</button>` : ''}
        </div>
      </div>`;
    }).join('')}</div>` : `<div class="p-6">${emptyState('ri-calendar-2-line', 'Chưa có lịch cố định', 'Tạo lịch cố định cho các đội bóng/nhóm cầu lông đánh hàng tuần.')}</div>`}
  </section>`;
  on(main(), 'click', '[data-ow-rec-st]', async (e, el) => {
    const [id, status] = el.dataset.owRecSt.split(':');
    await api('owner', 'recurring_status', { id, status });
    await loadData();
    toast('Đã cập nhật trạng thái lịch cố định.');
    renderSitemapBookings();
  });
}

function openOwnerRecurringModal() {
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const m = modal('Tạo lịch cố định mới', `<form id="ow-rec-form" class="space-y-3">
    <div><label class="${LABEL}">Sân</label><select name="courtId" class="${INPUT}">${S.courts.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div>
    <div class="grid grid-cols-2 gap-3">
      <div><label class="${LABEL}">Tên khách / đội bóng *</label><input name="customerName" class="${INPUT}" placeholder="FC Ea Tam"></div>
      <div><label class="${LABEL}">Số điện thoại</label><input name="customerPhone" class="${INPUT}" placeholder="0912345678"></div>
    </div>
    <div><label class="${LABEL}">Các ngày trong tuần</label><div class="flex flex-wrap gap-2">${[1,2,3,4,5,6,7].map((d) => `<label class="inline-flex items-center gap-1.5 rounded border border-background-300 px-2.5 py-1 text-xs font-semibold"><input type="checkbox" name="wd" value="${d}" ${d === 2 || d === 5 ? 'checked' : ''} class="accent-primary-500">${WEEKDAY_SHORT[d]}</label>`).join('')}</div></div>
    <div class="grid grid-cols-3 gap-2">
      <div><label class="${LABEL}">Giờ bắt đầu</label><select name="startSlot" class="${INPUT}">${['06:00','07:00','16:00','17:00','18:00','19:00','20:00','21:00'].map((t) => `<option ${t === '18:00' ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div><label class="${LABEL}">Thời lượng</label><select name="durationMinutes" class="${INPUT}"><option value="60">60 phút</option><option value="90">90 phút</option><option value="120" selected>120 phút</option></select></div>
      <div><label class="${LABEL}">Giá / buổi (đ)</label><input type="number" name="pricePerSession" class="${INPUT}" placeholder="Tự tính"></div>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div><label class="${LABEL}">Từ ngày</label><input type="date" name="startDate" value="${TODAY}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Đến ngày</label><input type="date" name="endDate" value="${nextMonth}" class="${INPUT}"></div>
    </div>
    <div><label class="${LABEL}">Ghi chú</label><input name="note" class="${INPUT}" placeholder="Ghi chú đội cố định..."></div>
  </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu lịch cố định</button>`, 'max-w-lg');
  m.el.querySelector('[data-ok]').onclick = async (e) => {
    const f = m.el.querySelector('#ow-rec-form');
    const weekdays = [...f.querySelectorAll('[name=wd]:checked')].map((i) => Number(i.value));
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      await api('owner', 'recurring_save', { ...formData(f), weekdays, durationMinutes: Number(f.durationMinutes.value), pricePerSession: Number(f.pricePerSession.value) || 0 });
      await loadData();
      m.close();
      toast('Đã tạo lịch cố định.');
      renderSitemapBookings();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  };
}

// =====================================================================
// 4. THANH TOÁN (Hóa đơn, Lịch sử thanh toán & Yêu cầu hoàn tiền)
// =====================================================================
export async function renderSitemapPayments() {
  const sub = getSub('payments', 'invoices');
  actions().innerHTML = '';
  mountSubBar(
    'payments',
    [
      ['invoices', 'Hóa đơn & Chi tiết hóa đơn', 'ri-bill-line'],
      ['refunds', 'Lịch sử thanh toán & Yêu cầu hoàn tiền', 'ri-safe-2-line'],
    ],
    sub,
    renderSitemapPayments,
  );
  if (sub === 'invoices') {
    await renderInvoices();
  } else {
    await renderDeposits();
  }
}

// =====================================================================
// 5. DỊCH VỤ (Quản lý dịch vụ, Nhập kho, Tồn kho)
// =====================================================================
export async function renderSitemapServices() {
  const sub = getSub('services', 'manage');
  actions().innerHTML = '';
  mountSubBar(
    'services',
    [
      ['manage', 'Quản lý dịch vụ', 'ri-cup-line'],
      ['import', 'Nhập kho', 'ri-inbox-archive-line'],
      ['stock', 'Tồn kho', 'ri-stack-line'],
    ],
    sub,
    renderSitemapServices,
  );
  if (sub === 'manage') {
    await renderServices();
  } else {
    await renderInventoryView(sub);
  }
}

async function renderInventoryView(mode) {
  main().innerHTML = loadingBlock('Đang tải dữ liệu kho dịch vụ...');
  const [services, logs] = await Promise.all([api('owner', 'services').catch(() => []), api('owner', 'inventory_logs').catch(() => [])]);
  const lowStock = services.filter((s) => s.stock <= 10);
  const typeLabel = { import: ['Nhập kho', 'bg-primary-50 text-primary-700', '+'], export: ['Xuất kho', 'bg-accent-50 text-accent-800', '-'], adjust: ['Kiểm kê', 'bg-secondary-50 text-secondary-800', '='] };

  if (mode === 'import') {
    const serviceOptions = services.map((s) => {
      if (s.hasVariants && s.variants && s.variants.length > 0) {
        return `<optgroup label="${esc(s.name)} (Đa thuộc tính)">
          ${s.variants.map((v) => `<option value="${esc(s.id)}:::${esc(v.id)}">${esc(s.name)} — ${esc(v.name)} (Tồn: ${v.stock} ${esc(s.unit)})</option>`).join('')}
        </optgroup>`;
      }
      return `<option value="${esc(s.id)}:::">${esc(s.name)} (Tồn: ${s.stock} ${esc(s.unit)})</option>`;
    }).join('');

    main().innerHTML = `<div class="grid grid-cols-1 gap-5 lg:grid-cols-[380px_1fr]">
      <form id="inv-form" class="${CARD} p-5 space-y-3.5 h-fit">
        <h3 class="font-heading text-base font-bold text-foreground-950">Tạo phiếu nhập / xuất kho</h3>
        <div>
          <label class="${LABEL}">Dịch vụ / mặt hàng &amp; Phân loại</label>
          <select name="serviceIdCombined" class="${INPUT}">${serviceOptions}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="${LABEL}">Loại phiếu</label><select name="type" class="${INPUT}"><option value="import">Nhập kho (+)</option><option value="export">Xuất kho (-)</option><option value="adjust">Đặt lại số tồn (=)</option></select></div>
          <div><label class="${LABEL}">Số lượng</label><input type="number" name="quantity" min="1" value="24" class="${INPUT}"></div>
        </div>
        <div><label class="${LABEL}">Đơn giá nhập (đ)</label><input type="number" name="unitCost" min="0" step="500" value="0" class="${INPUT}"></div>
        <div><label class="${LABEL}">Ghi chú phiếu kho</label><input name="note" class="${INPUT}" placeholder="Nhà cung cấp, số hóa đơn..."></div>
        <button type="submit" class="${BTN} w-full justify-center"><i class="ri-save-line"></i>Lưu phiếu &amp; Cập nhật tồn kho</button>
      </form>
      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`Lịch sử nhập / xuất kho (${logs.length})`)}
        ${logs.length ? `<div class="divide-y divide-background-200">${logs.map((l) => {
          const [lbl, cls, sign] = typeLabel[l.type] || typeLabel.import;
          return `<div class="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div class="min-w-0"><p class="font-semibold text-foreground-950">${esc(l.serviceName)} <span class="ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${cls}">${lbl}</span></p><p class="text-xs text-foreground-500">${formatDateTime(l.createdAt)}${l.note ? ` · ${esc(l.note)}` : ''}</p></div>
            <div class="text-right shrink-0"><p class="font-heading text-base font-extrabold text-primary-700">${sign}${l.quantity}</p>${l.unitCost ? `<p class="text-[11px] text-foreground-500">${money(l.unitCost)}/đv</p>` : ''}</div>
          </div>`;
        }).join('')}</div>` : `<div class="p-6">${emptyState('ri-inbox-archive-line', 'Chưa có phiếu kho nào')}</div>`}
      </section>
    </div>`;
    main().querySelector('#inv-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = formData(e.target);
      const [serviceId, variantId] = (f.serviceIdCombined || '').split(':::');
      try {
        await api('owner', 'inventory_adjust', {
          serviceId,
          variantId: variantId || '',
          type: f.type,
          quantity: Number(f.quantity),
          unitCost: Number(f.unitCost) || 0,
          note: f.note || '',
        });
        toast('Đã cập nhật phiếu kho & số tồn!');
        renderSitemapServices();
      } catch (err) { toast(err.message, 'error'); }
    });
  } else {
    main().innerHTML = `
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-3 mb-5">
      ${statCard('ri-stack-line', 'Tổng mặt hàng', services.length)}
      ${statCard('ri-error-warning-line', 'Sắp hết hàng (≤10)', lowStock.length, 'Cần nhập kho sớm', 'accent')}
      ${statCard('ri-money-dollar-circle-line', 'Giá trị tồn kho ước tính', money(services.reduce((s, x) => s + x.stock * x.price, 0)), '', 'secondary')}
    </div>
    <section class="${CARD} overflow-hidden">
      ${sectionTitle('Bảng kiểm soát tồn kho hiện tại')}
      <div class="overflow-x-auto"><table class="w-full min-w-[600px] text-sm">
        <thead class="bg-background-100 text-left text-xs font-semibold uppercase text-foreground-500"><tr><th class="px-4 py-3">Mặt hàng</th><th class="px-4 py-3 text-right">Giá bán</th><th class="px-4 py-3 text-right">Tồn kho</th><th class="px-4 py-3">Tình trạng</th></tr></thead>
        <tbody class="divide-y divide-background-200">${services.map((s) => {
          const hasVars = s.hasVariants && s.variants && s.variants.length > 0;
          return `
            <tr>
              <td class="px-4 py-3 font-semibold">
                <div class="flex items-center gap-1.5">
                  <span>${esc(s.name)}</span>
                  ${hasVars ? `<span class="rounded bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">${s.variants.length} phân loại</span>` : ''}
                </div>
                <span class="text-xs font-normal text-foreground-500">(${esc(s.unit)})</span>
              </td>
              <td class="px-4 py-3 text-right">${hasVars ? `<span class="text-xs text-foreground-500">từ </span>` : ''}${money(s.price)}</td>
              <td class="px-4 py-3 text-right font-heading font-extrabold ${s.stock <= 10 ? 'text-accent-700' : 'text-primary-700'}">${s.stock}</td>
              <td class="px-4 py-3">${s.stock === 0 ? '<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-accent-800">Hết hàng</span>' : s.stock <= 10 ? '<span class="rounded-full bg-accent-50 px-2 py-0.5 text-[11px] font-bold text-accent-700">Sắp hết</span>' : '<span class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">Đủ hàng</span>'}</td>
            </tr>
            ${hasVars ? s.variants.map((v) => `
              <tr class="bg-background-50/60 text-xs">
                <td class="px-4 py-2 pl-8 text-foreground-700 flex items-center gap-1.5">
                  <i class="ri-corner-down-right-line text-foreground-400"></i>
                  <b>${esc(v.name)}</b>
                  <span class="font-mono text-[10px] text-foreground-400">(${esc(v.sku || 'N/A')})</span>
                </td>
                <td class="px-4 py-2 text-right text-foreground-700">${money(v.price)}</td>
                <td class="px-4 py-2 text-right font-bold ${v.stock <= 5 ? 'text-accent-700' : 'text-foreground-800'}">${v.stock}</td>
                <td class="px-4 py-2 text-foreground-500">${v.stock === 0 ? 'Hết' : v.stock <= 5 ? 'Ít hàng' : 'Sẵn sàng'}</td>
              </tr>
            `).join('') : ''}
          `;
        }).join('')}</tbody>
      </table></div>
    </section>`;
  }
}

// =====================================================================
// 6. KHUYẾN MÃI (Mã giảm giá & Ưu đãi giờ vàng)
// =====================================================================
export async function renderSitemapPromotions() {
  const sub = getSub('promotions', 'codes');
  actions().innerHTML = '';
  mountSubBar(
    'promotions',
    [
      ['codes', 'Mã giảm giá', 'ri-coupon-3-line'],
      ['golden', 'Ưu đãi giờ vàng', 'ri-sun-line'],
    ],
    sub,
    renderSitemapPromotions,
  );
  if (sub === 'codes') {
    await renderPromotions();
  } else {
    main().innerHTML = loadingBlock('Đang tải ưu đãi giờ vàng...');
    const data = await api('owner', 'promotions').catch(() => ({ promotions: [] }));
    const golden = (data.promotions || []).filter((p) => p.startTime && p.endTime);
    actions().innerHTML = `<button type="button" id="ow-golden-new" class="${BTN}"><i class="ri-sun-line"></i>Tạo ưu đãi giờ vàng</button>`;
    actions().querySelector('#ow-golden-new').onclick = () => {
      const m = modal('Tạo ưu đãi giờ vàng (thấp điểm)', `<form id="golden-form" class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="${LABEL}">Mã ưu đãi *</label><input name="code" class="${INPUT} uppercase" placeholder="GIOVANG20"></div>
          <div><label class="${LABEL}">Giảm (%)</label><input type="number" name="discountValue" min="5" max="80" value="20" class="${INPUT}"></div>
        </div>
        <div><label class="${LABEL}">Tên chương trình *</label><input name="title" class="${INPUT}" data-i18n-value value="Ưu đãi giờ vàng sáng – chiều"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="${LABEL}">Từ giờ</label><input type="time" name="startTime" value="08:00" class="${INPUT}"></div>
          <div><label class="${LABEL}">Đến giờ</label><input type="time" name="endTime" value="15:00" class="${INPUT}"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="${LABEL}">Ngày bắt đầu</label><input type="date" name="startDate" value="${TODAY}" class="${INPUT}"></div>
          <div><label class="${LABEL}">Ngày kết thúc</label><input type="date" name="endDate" value="${new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)}" class="${INPUT}"></div>
        </div>
      </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Tạo ưu đãi</button>`, 'max-w-lg');
      m.el.querySelector('[data-ok]').onclick = async () => {
        const f = formData(m.el.querySelector('#golden-form'));
        try {
          await api('owner', 'promotion_save', { ...f, discountType: 'percent', discountValue: Number(f.discountValue), weekdays: [1,2,3,4,5], status: 'active' });
          m.close();
          toast('Đã tạo ưu đãi giờ vàng!');
          renderSitemapPromotions();
        } catch (err) { toast(err.message, 'error'); }
      };
    };
    main().innerHTML = `<section class="${CARD} overflow-hidden">
      ${sectionTitle(`Chương trình ưu đãi giờ vàng (${golden.length})`, '<span class="text-xs text-foreground-500">Tự động áp dụng theo khung giờ thấp điểm</span>')}
      ${golden.length ? `<div class="divide-y divide-background-200">${golden.map((p) => `<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div><p class="font-bold text-foreground-950"><span class="mr-2 rounded bg-accent-50 px-2 py-0.5 font-mono text-xs text-accent-800">${esc(p.code)}</span>${esc(p.title)}</p>
        <p class="mt-1 text-xs text-foreground-600"><i class="ri-time-line text-accent-600 mr-1"></i>Khung giờ vàng: <b>${esc(p.startTime)} – ${esc(p.endTime)}</b> · Giảm <b>${p.discountType === 'percent' ? `${p.discountValue}%` : money(p.discountValue)}</b> · ${dateText(p.startDate)} – ${dateText(p.endDate)}</p></div>
        <span class="rounded-full px-2.5 py-0.5 text-xs font-bold ${p.status === 'active' ? 'bg-primary-50 text-primary-700' : 'bg-background-200 text-foreground-600'}">${p.status === 'active' ? 'Đang chạy' : 'Tạm dừng'}</span>
      </div>`).join('')}</div>` : `<div class="p-6">${emptyState('ri-sun-line', 'Chưa có ưu đãi giờ vàng', 'Bấm "Tạo ưu đãi giờ vàng" để kích cầu các khung giờ thấp điểm 08:00 – 15:00.')}</div>`}
    </section>`;
  }
}

// =====================================================================
// 7. KHÁCH HÀNG & ĐÁNH GIÁ (Danh sách khách hàng, Đánh giá của khách, Khiếu nại)
// =====================================================================
export async function renderSitemapCustomers() {
  const sub = getSub('customers', 'list');
  actions().innerHTML = '';
  mountSubBar(
    'customers',
    [
      ['list', 'Danh sách khách hàng', 'ri-group-line'],
      ['reviews', 'Đánh giá của khách', 'ri-star-smile-line'],
      ['complaints', 'Khiếu nại', 'ri-feedback-line'],
    ],
    sub,
    renderSitemapCustomers,
  );
  if (sub === 'list') {
    renderCustomers();
  } else if (sub === 'reviews') {
    await renderReviews();
  } else {
    main().innerHTML = loadingBlock('Đang tải danh sách khiếu nại...');
    const list = await api('owner', 'complaints').catch(() => []);
    const stLbl = { open: ['Mới tiếp nhận', 'bg-accent-100 text-accent-800'], reviewing: ['Đang xử lý', 'bg-secondary-100 text-secondary-900'], resolved: ['Đã giải quyết', 'bg-primary-50 text-primary-700'], rejected: ['Đã đóng', 'bg-background-200 text-foreground-600'] };
    main().innerHTML = `<section class="${CARD} overflow-hidden">
      ${sectionTitle(`Khiếu nại & phản ánh (${list.length})`)}
      ${list.length ? `<div class="divide-y divide-background-200">${list.map((r) => {
        const [lbl, cls] = stLbl[r.status] || stLbl.open;
        return `<div class="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground-950">${esc(r.reason)}<span class="rounded-full px-2 py-0.5 text-[10px] font-bold ${cls}">${lbl}</span></p>
            <p class="mt-1 text-xs text-foreground-600">Đối tượng: <b>${esc(r.targetLabel)}</b> · Người gửi: ${esc(r.reporterName || 'Khách hàng')} (${esc(r.reporterContact || '—')})</p>
            ${r.detail ? `<p class="mt-1 text-xs text-foreground-700">${esc(r.detail)}</p>` : ''}
            ${r.resolutionNote ? `<p class="mt-2 rounded bg-primary-50 px-3 py-1.5 text-xs text-primary-800"><b>Phản hồi xử lý:</b> ${esc(r.resolutionNote)}</p>` : ''}
          </div>
          <button type="button" data-ow-comp="${r.id}" class="${BTN_SM} shrink-0"><i class="ri-reply-line"></i>Phản hồi</button>
        </div>`;
      }).join('')}</div>` : `<div class="p-6">${emptyState('ri-shield-check-line', 'Không có khiếu nại nào', 'Cơ sở của bạn hiện không ghi nhận khiếu nại từ khách hàng.')}</div>`}
    </section>`;
    on(main(), 'click', '[data-ow-comp]', (e, el) => {
      const m = modal('Phản hồi khiếu nại', `<textarea id="comp-note" rows="3" class="${INPUT}" placeholder="Nhập phương án xử lý / giải trình của chủ sân..."></textarea>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Gửi phản hồi</button>`, 'max-w-md');
      m.el.querySelector('[data-ok]').onclick = async () => {
        try {
          await api('owner', 'complaint_reply', { id: el.dataset.owComp, note: m.el.querySelector('#comp-note').value });
          m.close();
          toast('Đã gửi phản hồi xử lý khiếu nại.');
          renderSitemapCustomers();
        } catch (err) { toast(err.message, 'error'); }
      };
    });
  }
}

// =====================================================================
// 8. CÀI ĐẶT (Chính sách đặt/cọc/hủy, Nhân viên & phân quyền, Thông báo)
// =====================================================================
export async function renderSitemapSettings() {
  const sub = getSub('settings', 'policy');
  actions().innerHTML = '';
  mountSubBar(
    'settings',
    [
      ['policy', 'Chính sách đặt, cọc, hủy', 'ri-shield-check-line'],
      ['notifications', 'Cấu hình thông báo', 'ri-notification-3-line'],
    ],
    sub,
    renderSitemapSettings,
  );
  main().innerHTML = loadingBlock('Đang tải cài đặt cơ sở...');
  if (sub === 'policy') {
    const cfg = await api('owner', 'settings_get').catch(() => ({ depositRate: 30, cancelCutoffHours: 4, holdMinutes: 15, autoApprove: false, policyNote: '' }));
    main().innerHTML = `<form id="ow-policy-form" class="${CARD} p-6 space-y-4 max-w-2xl">
      <h3 class="font-heading text-base font-bold text-foreground-950">Chính sách đặt sân, tiền cọc &amp; hủy sân</h3>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div><label class="${LABEL}">Tỷ lệ cọc mặc định (%)</label><input type="number" name="depositRate" min="0" max="100" value="${cfg.depositRate}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Mốc hủy miễn phí (giờ)</label><input type="number" name="cancelCutoffHours" min="1" max="48" value="${cfg.cancelCutoffHours}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Giữ chỗ chờ cọc (phút)</label><input type="number" name="holdMinutes" min="1" max="30" value="${cfg.holdMinutes}" class="${INPUT}"></div>
      </div>
      <label class="flex cursor-pointer items-center gap-2 text-sm text-foreground-800"><input type="checkbox" name="autoApprove" ${cfg.autoApprove ? 'checked' : ''} class="h-4 w-4 accent-primary-500">Tự động duyệt đơn khi khung giờ còn trống</label>
      <div><label class="${LABEL}">Ghi chú chính sách riêng hiển thị cho khách</label><textarea name="policyNote" rows="3" class="${INPUT}">${esc(cfg.policyNote)}</textarea></div>
      <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu chính sách</button></div>
    </form>`;
    main().querySelector('#ow-policy-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      await api('owner', 'settings_save', { depositRate: Number(f.depositRate.value), cancelCutoffHours: Number(f.cancelCutoffHours.value), holdMinutes: Number(f.holdMinutes.value), autoApprove: f.autoApprove.checked, policyNote: f.policyNote.value });
      toast('Đã lưu chính sách cơ sở.');
    };
  } else {
    const [cfg, notifRes] = await Promise.all([api('owner', 'settings_get').catch(() => ({})), api('account', 'notifications', { scope: 'owner', limit: 30 }).catch(() => ({ items: [] }))]);
    const notifs = Array.isArray(notifRes) ? notifRes : (notifRes?.items || []);
    main().innerHTML = `<div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <form id="ow-nt-form" class="${CARD} p-5 space-y-3 h-fit">
        <h3 class="font-heading text-base font-bold text-foreground-950">Cấu hình nhận thông báo</h3>
        <label class="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notifyNewBooking" ${cfg.notifyNewBooking !== false ? 'checked' : ''} class="h-4 w-4 accent-primary-500">Thông báo khi có đơn đặt sân hoặc lịch cố định mới</label>
        <label class="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notifyCancel" ${cfg.notifyCancel !== false ? 'checked' : ''} class="h-4 w-4 accent-primary-500">Thông báo khi khách hủy đơn hoặc yêu cầu hoàn tiền</label>
        <label class="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notifyReview" ${cfg.notifyReview !== false ? 'checked' : ''} class="h-4 w-4 accent-primary-500">Thông báo khi có đánh giá mới từ khách hàng</label>
        <button type="submit" class="${BTN} mt-2"><i class="ri-save-line"></i>Lưu cấu hình thông báo</button>
      </form>
      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`Thông báo gần đây (${notifs.length})`)}
        ${notifs.length ? `<div class="divide-y divide-background-200">${notifs.map((n) => `<div class="p-4 ${n.isRead ? '' : 'bg-primary-50/40'}"><p class="text-sm font-bold">${esc(n.title)}</p><p class="mt-0.5 text-xs text-foreground-600">${esc(n.body)}</p><p class="mt-1 text-[11px] text-foreground-400">${formatDateTime(n.createdAt)}</p></div>`).join('')}</div>` : `<div class="p-6">${emptyState('ri-notification-off-line', 'Chưa có thông báo')}</div>`}
      </section>
    </div>`;
    main().querySelector('#ow-nt-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      await api('owner', 'settings_save', { notifyNewBooking: f.notifyNewBooking.checked, notifyCancel: f.notifyCancel.checked, notifyReview: f.notifyReview.checked });
      toast('Đã lưu cấu hình thông báo.');
    };
  }
}

// =====================================================================
// 8B. QUẢN LÝ NHÂN VIÊN (Phân quyền & Tài khoản nhân viên cơ sở)
// =====================================================================
export async function renderSitemapStaff() {
  actions().innerHTML = `<button type="button" id="ow-staff-add" class="${BTN}"><i class="ri-user-add-line"></i>Thêm nhân viên</button>`;
  main().innerHTML = loadingBlock('Đang tải danh sách nhân viên...');

  const list = await api('owner', 'staff_list').catch(() => []);
  const PERMS = [
    ['overview', 'Tổng quan & hiệu suất ca', 'ri-dashboard-3-line'],
    ['bookings', 'Đơn đặt & Check-in', 'ri-calendar-check-line'],
    ['courts', 'Quản lý & khóa sân', 'ri-football-line'],
    ['services', 'Dịch vụ & kho nước', 'ri-cup-line'],
    ['payments', 'Thu ngân & hóa đơn', 'ri-money-dollar-circle-line'],
    ['promotions', 'Khuyến mãi & ưu đãi', 'ri-coupon-3-line'],
    ['customers', 'Khách hàng & đánh giá', 'ri-group-line'],
  ];

  let filterStatus = 'all';
  let searchText = '';

  const renderList = () => {
    const totalStaff = list.length;
    const activeStaff = list.filter((s) => s.status === 'active').length;
    const inactiveStaff = totalStaff - activeStaff;
    const hasPwdStaff = list.filter((s) => s.hasPassword).length;

    const filtered = list.filter((s) => {
      if (filterStatus !== 'all' && s.status !== filterStatus) return false;
      if (searchText) {
        const q = searchText.toLowerCase();
        const match = (s.fullName || '').toLowerCase().includes(q)
          || (s.email || '').toLowerCase().includes(q)
          || (s.phone || '').toLowerCase().includes(q)
          || (s.roleName || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    main().innerHTML = `
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 mb-5">
        ${statCard('ri-team-line', 'Tổng số nhân sự', totalStaff, 'Tài khoản nhân viên cơ sở')}
        ${statCard('ri-user-follow-line', 'Đang làm việc', activeStaff, 'Được phép đăng nhập', 'primary')}
        ${statCard('ri-user-unfollow-line', 'Tạm khóa / Nghỉ', inactiveStaff, 'Đang bị khóa quyền', inactiveStaff ? 'accent' : 'neutral')}
        ${statCard('ri-key-line', 'Đã cấp mật khẩu', hasPwdStaff, 'Có thể vào kênh làm việc', 'secondary')}
      </div>

      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-f-status="all" class="${chip(filterStatus === 'all')}">Tất cả (${totalStaff})</button>
          <button type="button" data-f-status="active" class="${chip(filterStatus === 'active')}">Đang làm việc (${activeStaff})</button>
          <button type="button" data-f-status="inactive" class="${chip(filterStatus === 'inactive')}">Tạm khóa (${inactiveStaff})</button>
        </div>
        <div class="w-full sm:w-72">
          <div class="relative">
            <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-foreground-400"></i>
            <input type="search" id="ow-st-search" value="${esc(searchText)}" placeholder="Tìm theo tên, email, SĐT..." class="${INPUT} pl-9 py-2 text-xs">
          </div>
        </div>
      </div>

      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`<i class="ri-team-line text-primary-600 mr-1.5"></i>Danh sách nhân viên cơ sở (${filtered.length})`)}
        ${filtered.length ? `<div class="divide-y divide-background-200">${filtered.map((s) => {
          const initials = (s.fullName || 'NV').split(' ').map(w => w[0]).slice(-2).join('').toUpperCase();
          return `
            <div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-background-50/60">
              <div class="flex items-start gap-3 min-w-0">
                <button type="button" data-st-detail="${s.id}" title="Xem chi tiết nhân viên" class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full ${s.status === 'active' ? 'bg-primary-600 text-white' : 'bg-background-300 text-foreground-600'} text-sm font-bold shadow-sm transition-transform hover:scale-105">
                  ${esc(initials)}
                </button>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <button type="button" data-st-detail="${s.id}" class="cursor-pointer text-left font-heading text-sm font-bold text-foreground-950 transition-colors hover:text-primary-600">${esc(s.fullName)}</button>
                    <span class="rounded bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-700">${esc(s.roleName)}</span>
                    <span class="inline-flex items-center gap-1 rounded bg-secondary-50 border border-secondary-200/60 px-2 py-0.5 text-[10px] font-bold text-secondary-800" title="Sân phụ trách">
                      <i class="ri-map-pin-2-line text-[11px] text-secondary-600"></i>${esc(s.courtName || 'Tất cả các sân')}
                    </span>
                    ${s.status === 'active' 
                      ? '<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-primary-500 animate-pulse"></span>Đang làm việc</span>' 
                      : '<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold text-accent-800">Tạm khóa</span>'}
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground-500">
                    <span class="flex items-center gap-1"><i class="ri-mail-line text-foreground-400"></i> ${esc(s.email || '—')}</span>
                    ${s.phone ? `<span class="flex items-center gap-1">· <i class="ri-phone-line text-foreground-400"></i> <a href="tel:${esc(s.phone)}" class="text-primary-700 hover:underline">${esc(s.phone)}</a></span>` : ''}
                    <span class="flex items-center gap-1">· <i class="ri-key-line ${s.hasPassword ? 'text-primary-600' : 'text-accent-500'}"></i> ${s.hasPassword ? '<span class="text-foreground-600">Đã cấp mật khẩu</span>' : '<span class="text-accent-600 font-medium">Chưa có mật khẩu</span>'}</span>
                  </div>
                  <div class="mt-2 flex flex-wrap gap-1.5">
                    ${(s.permissions || []).map((k) => {
                      const p = PERMS.find((x) => x[0] === k);
                      return `<span class="inline-flex items-center gap-1 rounded bg-primary-50/80 border border-primary-200/50 px-2 py-0.5 text-[10px] font-semibold text-primary-800"><i class="${p ? p[2] : 'ri-check-line'} text-[11px]"></i>${p ? p[1] : k}</span>`;
                    }).join('')}
                  </div>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 sm:self-center shrink-0">
                <button type="button" data-st-detail="${s.id}" class="${BTN_SM}" title="Xem hồ sơ, sân phụ trách & nhật ký thao tác"><i class="ri-eye-line text-primary-600"></i>Chi tiết</button>
                <button type="button" data-st-edit="${s.id}" class="${BTN_SM}" title="Chỉnh sửa thông tin & phân quyền"><i class="ri-edit-line"></i>Sửa</button>
                <button type="button" data-st-pwd="${s.id}" class="${BTN_SM}" title="Đổi hoặc cấp mật khẩu mới"><i class="ri-key-2-line text-primary-600"></i>Đổi pass</button>
                ${s.status === 'active'
                  ? `<button type="button" data-st-toggle="${s.id}" class="${BTN_SM_DANGER}" title="Tạm khóa quyền đăng nhập"><i class="ri-lock-line"></i>Khóa</button>`
                  : `<button type="button" data-st-toggle="${s.id}" class="${BTN_SM}" title="Mở khóa cho nhân viên làm việc"><i class="ri-lock-unlock-line text-primary-600"></i>Mở</button>`}
                <button type="button" data-st-del="${s.id}" class="${BTN_SM_DANGER} !bg-accent-700 hover:!bg-accent-800 text-white" title="Xóa nhân viên"><i class="ri-delete-bin-line"></i></button>
              </div>
            </div>`;
        }).join('')}</div>` : `<div class="p-8 text-center">${emptyState('ri-team-line', 'Không tìm thấy nhân viên nào phù hợp', 'Bạn có thể bấm nút "Thêm nhân viên" ở trên để tạo tài khoản mới.')}</div>`}
      </section>
    `;

    const searchInput = main().querySelector('#ow-st-search');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchText = e.target.value.trim();
        renderList();
      };
    }
  };

  const openStaffModal = (s = null) => {
    const m = modal(s ? 'Sửa thông tin nhân viên' : 'Thêm tài khoản nhân viên cơ sở', `<form id="st-form" class="space-y-3.5">
      <div class="rounded-lg border border-primary-200/80 bg-primary-50/40 p-2.5">
        <label class="${LABEL} mb-1.5 flex items-center justify-between">
          <span><i class="ri-shield-star-line text-primary-600 mr-1"></i>Chọn nhanh vai trò mẫu</span>
          <span class="text-[11px] text-foreground-500 font-normal">Bấm để tự động điền chức vụ & phân quyền</span>
        </label>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button type="button" data-preset="manager" class="flex flex-col items-center justify-center rounded-md border border-primary-200 bg-white p-2 text-center text-xs font-semibold text-primary-800 hover:bg-primary-50 hover:border-primary-400 transition-colors shadow-2xs">
            <i class="ri-shield-star-fill text-base text-primary-600 mb-0.5"></i>
            <span>Quản lý</span>
          </button>
          <button type="button" data-preset="cashier" class="flex flex-col items-center justify-center rounded-md border border-background-200 bg-white p-2 text-center text-xs font-semibold text-foreground-700 hover:bg-background-50 hover:border-primary-400 transition-colors shadow-2xs">
            <i class="ri-user-star-line text-base text-secondary-600 mb-0.5"></i>
            <span>Lễ tân / Thu ngân</span>
          </button>
          <button type="button" data-preset="maintenance" class="flex flex-col items-center justify-center rounded-md border border-background-200 bg-white p-2 text-center text-xs font-semibold text-foreground-700 hover:bg-background-50 hover:border-primary-400 transition-colors shadow-2xs">
            <i class="ri-tools-line text-base text-accent-600 mb-0.5"></i>
            <span>Kỹ thuật sân</span>
          </button>
          <button type="button" data-preset="customers" class="flex flex-col items-center justify-center rounded-md border border-background-200 bg-white p-2 text-center text-xs font-semibold text-foreground-700 hover:bg-background-50 hover:border-primary-400 transition-colors shadow-2xs">
            <i class="ri-gift-line text-base text-emerald-600 mb-0.5"></i>
            <span>CSKH & Ưu đãi</span>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="${LABEL}">Họ và tên *</label><input name="fullName" value="${esc(s?.fullName || '')}" required class="${INPUT}" placeholder="Nguyễn Văn A"></div>
        <div><label class="${LABEL}">Chức vụ / Vị trí *</label><input name="roleName" ${s?.roleName ? '' : 'data-i18n-value'} value="${esc(s?.roleName || 'Quản lý')}" required class="${INPUT}" placeholder="Quản lý hoặc Nhân viên lễ tân"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="${LABEL}">Số điện thoại</label><input name="phone" value="${esc(s?.phone || '')}" class="${INPUT}" placeholder="09xx xxx xxx"></div>
        <div><label class="${LABEL}">Email đăng nhập *</label><input type="email" name="email" value="${esc(s?.email || '')}" required class="${INPUT}" placeholder="nhanvien@sanbong.vn"></div>
      </div>
      <div class="rounded-lg border border-background-200 bg-background-50 p-3">
        <label class="${LABEL} flex items-center justify-between">
          <span><i class="ri-lock-password-line text-primary-600 mr-1"></i>Mật khẩu đăng nhập ${s ? '<span class="text-xs font-normal text-foreground-500">(để trống nếu giữ nguyên)</span>' : '*'}</span>
        </label>
        <input type="password" name="password" minlength="6" ${s ? '' : 'required'} class="${INPUT} mt-1 bg-white" placeholder="${s ? 'Nhập mật khẩu mới nếu muốn đổi' : 'Tối thiểu 6 ký tự (vd: 123456)'}">
        <p class="mt-1.5 text-[11px] text-foreground-500">Nhân viên sẽ sử dụng Email và Mật khẩu này để đăng nhập trực tiếp tại trang <b>/dang-nhap</b>.</p>
      </div>
      <div>
        <div class="flex items-center justify-between mb-1">
          <label class="${LABEL}">Phân quyền thao tác</label>
          <div class="flex gap-2">
            <button type="button" data-check-all-perms class="text-[11px] text-primary-700 hover:underline font-semibold">Chọn tất cả</button>
            <span class="text-foreground-300">·</span>
            <button type="button" data-uncheck-all-perms class="text-[11px] text-accent-700 hover:underline">Bỏ chọn</button>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 mt-1">
          ${PERMS.map(([k, l, icon]) => `<label class="inline-flex items-center gap-2 rounded border border-background-300 bg-white p-2 text-xs font-medium hover:border-primary-400 cursor-pointer transition-colors">
            <input type="checkbox" name="perm" value="${k}" ${(s?.permissions || ['overview', 'bookings', 'courts', 'services', 'payments', 'promotions', 'customers']).includes(k) ? 'checked' : ''} class="h-4 w-4 rounded accent-primary-600">
            <span class="flex items-center gap-1.5"><i class="${icon} text-primary-600"></i>${l}</span>
          </label>`).join('')}
        </div>
        <p class="mt-1 text-[11px] text-foreground-400 italic">Lưu ý: Quản lý & Nhân viên tuyệt đối không thể xem số tài khoản nhận tiền cọc VietQR và cài đặt tài chính của chủ sân.</p>
      </div>
      <div>
        <label class="${LABEL}"><i class="ri-map-pin-line text-primary-600 mr-1"></i>Sân phụ trách / Cơ sở làm việc *</label>
        <select name="courtId" class="${INPUT}">
          <option value="">-- Tất cả các sân của cơ sở (Quản lý chung) --</option>
          ${S.courts.map((c) => `<option value="${c.id}" ${s && s.courtId === c.id ? 'selected' : ''}>${esc(c.name)} (${esc(c.sportLabel || c.sport)})</option>`).join('')}
        </select>
        <p class="mt-1 text-[11px] text-foreground-500">Nhân viên sẽ chỉ hiển thị và thao tác trên đúng sân này (Đơn đặt, lịch sân, thu ngân, check-in).</p>
      </div>
      <div>
        <label class="${LABEL}">Trạng thái làm việc</label>
        <select name="status" class="${INPUT}">
          <option value="active" ${!s || s.status === 'active' ? 'selected' : ''}>🟢 Đang làm việc (Được phép đăng nhập)</option>
          <option value="inactive" ${s?.status === 'inactive' ? 'selected' : ''}>🔴 Tạm nghỉ / Khóa đăng nhập</option>
        </select>
      </div>
    </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu tài khoản nhân viên</button>`, 'max-w-lg');

    // Tự động phân quyền theo vai trò mẫu
    const roleInput = m.el.querySelector('[name=roleName]');
    const permBoxes = () => m.el.querySelectorAll('[name=perm]');

    m.el.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.onclick = () => {
        const type = btn.dataset.preset;
        const presets = {
          manager: {
            title: 'Quản lý',
            perms: ['overview', 'bookings', 'courts', 'services', 'payments', 'promotions', 'customers'],
          },
          cashier: {
            title: 'Lễ tân & thu ngân',
            perms: ['bookings', 'services', 'payments'],
          },
          maintenance: {
            title: 'Kỹ thuật & bảo trì sân',
            perms: ['courts', 'bookings'],
          },
          customers: {
            title: 'Chăm sóc khách hàng & ưu đãi',
            perms: ['customers', 'promotions'],
          },
        };
        const p = presets[type];
        if (!p) return;
        if (roleInput) {
          if (window.I18N) window.I18N.setValue(roleInput, p.title);
          else roleInput.value = p.title;
        }
        permBoxes().forEach((cb) => {
          cb.checked = p.perms.includes(cb.value);
        });
      };
    });

    const checkAllBtn = m.el.querySelector('[data-check-all-perms]');
    if (checkAllBtn) {
      checkAllBtn.onclick = () => permBoxes().forEach((cb) => { cb.checked = true; });
    }
    const uncheckAllBtn = m.el.querySelector('[data-uncheck-all-perms]');
    if (uncheckAllBtn) {
      uncheckAllBtn.onclick = () => permBoxes().forEach((cb) => { cb.checked = false; });
    }

    m.el.querySelector('[data-ok]').onclick = async () => {
      const f = m.el.querySelector('#st-form');
      if (!f.reportValidity()) return;
      const permissions = [...f.querySelectorAll('[name=perm]:checked')].map((i) => i.value);
      if (!permissions.length) {
        toast('Vui lòng chọn ít nhất 1 quyền thao tác cho nhân viên.', 'warning');
        return;
      }
      try {
        await api('owner', 'staff_save', { ...formData(f), id: s?.id || '', permissions });
        m.close();
        toast(s ? 'Đã cập nhật thông tin nhân viên.' : 'Đã tạo tài khoản nhân viên thành công.');
        renderSitemapStaff();
      } catch (err) { toast(err.message, 'error'); }
    };
  };

  const openResetPasswordModal = (s) => {
    const m = modal(`Cấp mật khẩu mới cho ${esc(s.fullName)}`, `<form id="st-pwd-form" class="space-y-3">
      <p class="text-xs text-foreground-600">Đặt mật khẩu mới cho tài khoản đăng nhập <b>${esc(s.email)}</b>:</p>
      <div>
        <label class="${LABEL}">Mật khẩu mới *</label>
        <input type="password" name="password" minlength="6" required class="${INPUT}" placeholder="Tối thiểu 6 ký tự (vd: 123456)">
      </div>
      <p class="text-[11px] text-foreground-400">Sau khi lưu, nhân viên sẽ dùng ngay mật khẩu này để đăng nhập vào Kênh chủ sân.</p>
    </form>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Cập nhật mật khẩu</button>`, 'max-w-md');

    m.el.querySelector('[data-ok]').onclick = async () => {
      const f = m.el.querySelector('#st-pwd-form');
      if (!f.reportValidity()) return;
      const pwd = f.password.value;
      try {
        await api('owner', 'staff_save', { id: s.id, courtId: s.courtId || '', fullName: s.fullName, roleName: s.roleName, phone: s.phone, email: s.email, status: s.status, permissions: s.permissions, password: pwd });
        m.close();
        toast(`Đã cập nhật mật khẩu cho ${s.fullName}.`);
        renderSitemapStaff();
      } catch (err) { toast(err.message, 'error'); }
    };
  };

  const PERM_DESC = {
    overview: 'Xem thống kê đơn hôm nay, doanh thu và công suất sân.',
    bookings: 'Duyệt, tạo đơn tại quầy, đổi lịch, hủy và check-in khách.',
    courts: 'Chỉnh sửa thông tin sân, khung giờ giá và khóa bảo trì.',
    services: 'Quản lý nước uống, đồ thuê và nhập/xuất tồn kho.',
    payments: 'Xem hóa đơn thanh toán, thu ngân và đối soát cọc.',
    promotions: 'Tạo và điều chỉnh mã giảm giá, ưu đãi giờ vàng.',
    customers: 'Xem danh sách khách hàng và phản hồi đánh giá sân.',
  };

  const toggleStaffStatus = async (s) => {
    if (!s) return;
    const newStatus = s.status === 'active' ? 'inactive' : 'active';
    const actionLabel = newStatus === 'active' ? 'Mở khóa tài khoản' : 'Tạm khóa tài khoản';
    if (await confirmBox({ title: `${actionLabel}?`, message: `Xác nhận ${actionLabel.toLowerCase()} của nhân viên <b>${esc(s.fullName)}</b>?`, danger: newStatus === 'inactive' })) {
      try {
        await api('owner', 'staff_save', { id: s.id, courtId: s.courtId || '', fullName: s.fullName, roleName: s.roleName, phone: s.phone, email: s.email, status: newStatus, permissions: s.permissions });
        toast(`Đã ${actionLabel.toLowerCase()} thành công.`);
        renderSitemapStaff();
      } catch (err) { toast(err.message, 'error'); }
    }
  };

  const openStaffDetailModal = async (s) => {
    if (!s) return;
    const footer = `
      <button type="button" data-close class="${BTN_OUT}">Đóng</button>
      <button type="button" id="st-det-pwd" class="${BTN_OUT}"><i class="ri-key-2-line text-primary-600"></i>Đổi mật khẩu</button>
      <button type="button" id="st-det-toggle" class="${s.status === 'active' ? BTN_SM_DANGER + ' !px-4 !py-2.5 !text-sm' : BTN_OUT}">${s.status === 'active' ? '<i class="ri-lock-line"></i>Tạm khóa' : '<i class="ri-lock-unlock-line text-primary-600"></i>Mở khóa'}</button>
      <button type="button" id="st-det-edit" class="${BTN}"><i class="ri-edit-line"></i>Chỉnh sửa</button>
    `;
    const m = modal(`Chi tiết nhân viên · ${esc(s.fullName)}`, `<div id="st-detail-body">${loadingBlock('Đang tải hồ sơ & nhật ký hoạt động...')}</div>`, footer, 'max-w-2xl');

    m.el.querySelector('#st-det-edit').onclick = () => { m.close(); openStaffModal(s); };
    m.el.querySelector('#st-det-pwd').onclick = () => { m.close(); openResetPasswordModal(s); };
    m.el.querySelector('#st-det-toggle').onclick = () => { m.close(); toggleStaffStatus(s); };

    const detail = await api('owner', 'staff_detail', { id: s.id }).catch(() => ({
      ...s,
      courts: s.courtId ? S.courts.filter((c) => c.id === s.courtId) : S.courts,
      stats: {
        scopeCourtsCount: s.courtId ? 1 : S.courts.length,
        scopeBookingsCount: 0,
        scopePendingCount: 0,
        handledBookingsCount: 0,
        handledActionsCount: 0,
      },
      recentLogs: [],
    }));

    const bodyEl = m.el.querySelector('#st-detail-body');
    if (!bodyEl) return;

    const initials = (detail.fullName || 'NV').split(' ').map((w) => w[0]).slice(-2).join('').toUpperCase();
    const grantedSet = new Set(detail.permissions || []);
    const stats = detail.stats || {};
    const courts = detail.courts || [];
    const logs = detail.recentLogs || [];

    bodyEl.innerHTML = `<div class="space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-background-200 bg-background-50 p-4">
        <div class="flex items-start gap-3 min-w-0">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${detail.status === 'active' ? 'bg-primary-600 text-white' : 'bg-background-300 text-foreground-600'} text-base font-bold">${esc(initials)}</span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-heading text-base font-extrabold text-foreground-950">${esc(detail.fullName)}</p>
              <span class="rounded bg-background-200/80 px-2 py-0.5 text-[11px] font-semibold text-foreground-800">${esc(detail.roleName)}</span>
              ${detail.status === 'active'
                ? '<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-primary-500"></span>Đang làm việc</span>'
                : '<span class="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-accent-800">Tạm khóa</span>'}
            </div>
            <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-600">
              <span><i class="ri-mail-line mr-1 text-foreground-400"></i>${esc(detail.email || '—')}</span>
              <span><i class="ri-phone-line mr-1 text-foreground-400"></i>${detail.phone ? `<a href="tel:${esc(detail.phone)}" class="font-semibold text-primary-700 hover:underline">${esc(detail.phone)}</a>` : 'Chưa cập nhật'}</span>
              <span><i class="ri-key-line mr-1 ${detail.hasPassword ? 'text-primary-600' : 'text-accent-600'}"></i>${detail.hasPassword ? 'Đã cấp mật khẩu' : 'Chưa có mật khẩu'}</span>
            </div>
            <p class="mt-1 text-[11px] text-foreground-400"><i class="ri-calendar-check-line mr-1"></i>Tạo tài khoản: ${detail.createdAt ? formatDateTime(detail.createdAt) : '—'} · Mã NV: <span class="font-mono">${esc(detail.id)}</span></p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] text-foreground-500">Sân phụ trách</p>
          <p class="mt-1 font-heading text-lg font-extrabold text-foreground-950">${stats.scopeCourtsCount ?? courts.length} sân</p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] text-foreground-500">Đơn trong phạm vi</p>
          <p class="mt-1 font-heading text-lg font-extrabold text-foreground-950">${stats.scopeBookingsCount ?? 0} <span class="text-xs font-medium text-accent-700">(${stats.scopePendingCount ?? 0} chờ)</span></p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] text-foreground-500">Đơn đã xử lý</p>
          <p class="mt-1 font-heading text-lg font-extrabold text-primary-600">${stats.handledBookingsCount ?? 0}</p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] text-foreground-500">Lượt thao tác log</p>
          <p class="mt-1 font-heading text-lg font-extrabold text-foreground-950">${stats.handledActionsCount ?? 0}</p>
        </div>
      </div>

      <div>
        <h4 class="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground-500">
          <i class="ri-map-pin-2-line text-primary-600"></i>Phạm vi sân được giao (${esc(detail.courtName)})
        </h4>
        ${courts.length ? `<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">${courts.map((c) => `
          <div class="flex items-center justify-between gap-2 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs">
            <div class="min-w-0">
              <p class="truncate font-semibold text-foreground-900">${esc(c.name)}</p>
              <p class="truncate text-[11px] text-foreground-500">${esc(c.sportLabel || c.sport || '')}${c.area ? ` · ${esc(c.area)}` : ''}</p>
            </div>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${c.status === 'active' ? 'bg-primary-50 text-primary-700' : 'bg-accent-100 text-accent-800'}">${c.status === 'active' ? 'Hoạt động' : 'Bảo trì'}</span>
          </div>`).join('')}</div>` : '<p class="text-xs text-foreground-500">Chưa gán sân hoạt động nào.</p>'}
      </div>

      <div>
        <h4 class="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground-500">
          <i class="ri-shield-user-line text-primary-600"></i>Chi tiết phân quyền (${grantedSet.size}/${PERMS.length} quyền)
        </h4>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          ${PERMS.map(([k, lbl, icon]) => {
            const onPerm = grantedSet.has(k);
            return `<div class="flex items-start gap-2.5 rounded-md border p-2.5 text-xs ${onPerm ? 'border-primary-200 bg-primary-50/40' : 'border-background-200 bg-background-50 opacity-60'}">
              <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded ${onPerm ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-500'}"><i class="${icon}"></i></span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1">
                  <p class="font-bold text-foreground-900">${lbl}</p>
                  <span class="text-[10px] font-bold ${onPerm ? 'text-primary-700' : 'text-foreground-400'}">${onPerm ? 'Được phép' : 'Khóa'}</span>
                </div>
                <p class="mt-0.5 text-[11px] leading-snug text-foreground-600">${PERM_DESC[k] || ''}</p>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div>
        <h4 class="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground-500">
          <i class="ri-history-line text-primary-600"></i>Nhật ký thao tác đơn gần đây (${logs.length})
        </h4>
        ${logs.length ? `<div class="divide-y divide-background-200 rounded-lg border border-background-200 bg-background-50">${logs.map((lg) => `
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
            <div class="min-w-0">
              <p class="font-semibold text-foreground-900">
                ${esc(lg.action)} · <button type="button" data-det-bk="${esc(lg.bookingId)}" class="font-mono font-bold text-primary-600 hover:underline">#${esc(lg.bookingCode)}</button>
                <span class="font-normal text-foreground-600">(${esc(lg.courtName)})</span>
              </p>
              ${lg.detail ? `<p class="mt-0.5 text-[11px] text-foreground-600">${esc(lg.detail)}</p>` : ''}
            </div>
            <span class="shrink-0 text-[11px] text-foreground-400">${lg.at ? formatDateTime(lg.at) : ''}</span>
          </div>`).join('')}</div>` : '<p class="rounded-lg border border-background-200 bg-background-50 px-3 py-4 text-center text-xs text-foreground-500">Chưa ghi nhận thao tác xử lý đơn nào từ tài khoản nhân viên này.</p>'}
      </div>
    </div>`;

    bodyEl.querySelectorAll('[data-det-bk]').forEach((btn) => {
      btn.onclick = () => {
        const bk = S.bookings.find((x) => x.id === btn.dataset.detBk);
        if (bk) {
          m.close();
          openBookingDetail(bk);
        } else {
          toast('Không tìm thấy chi tiết đơn trong danh sách hiện tại.', 'info');
        }
      };
    });
  };

  renderList();

  actions().querySelector('#ow-staff-add').onclick = () => openStaffModal(null);

  on(main(), 'click', '[data-f-status]', (e, el) => {
    filterStatus = el.dataset.fStatus;
    renderList();
  });

  on(main(), 'click', '[data-st-detail]', (e, el) => openStaffDetailModal(list.find((x) => x.id === el.dataset.stDetail)));

  on(main(), 'click', '[data-st-edit]', (e, el) => openStaffModal(list.find((x) => x.id === el.dataset.stEdit)));

  on(main(), 'click', '[data-st-pwd]', (e, el) => openResetPasswordModal(list.find((x) => x.id === el.dataset.stPwd)));

  on(main(), 'click', '[data-st-toggle]', (e, el) => toggleStaffStatus(list.find((x) => x.id === el.dataset.stToggle)));

  on(main(), 'click', '[data-st-del]', async (e, el) => {
    if (await confirmBox({ title: 'Xóa nhân viên?', message: 'Xác nhận xóa tài khoản nhân viên này khỏi cơ sở? Nhân viên sẽ không thể đăng nhập được nữa.', danger: true })) {
      await api('owner', 'staff_delete', { id: el.dataset.stDel });
      toast('Đã xóa nhân viên.');
      renderSitemapStaff();
    }
  });
}

// =====================================================================
// 9. TÀI KHOẢN (Hồ sơ chủ sân, Tài khoản nhận tiền, Đổi mật khẩu, Đăng xuất)
// =====================================================================
export async function renderSitemapAccount() {
  const sub = getSub('account', 'profile');
  actions().innerHTML = `<button type="button" data-logout class="${BTN_OUT} !border-accent-300 !text-accent-700 hover:!bg-accent-50"><i class="ri-logout-box-r-line"></i>Đăng xuất</button>`;
  mountSubBar(
    'account',
    [
      ['profile', 'Hồ sơ chủ sân', 'ri-user-line'],
      ['bank', 'Tài khoản nhận tiền', 'ri-bank-line'],
      ['password', 'Đổi mật khẩu', 'ri-lock-password-line'],
    ],
    sub,
    renderSitemapAccount,
  );
  const u = APP.user || {};
  if (sub === 'profile') {
    main().innerHTML = `<form id="ow-acc-profile" class="${CARD} p-6 space-y-4 max-w-2xl">
      <h3 class="font-heading text-base font-bold text-foreground-950">Hồ sơ chủ sân</h3>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label class="${LABEL}">Tên cơ sở / cụm sân</label><input name="businessName" value="${esc(u.businessName || '')}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Họ tên chủ sân</label><input name="name" value="${esc(u.fullName || '')}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Số điện thoại</label><input name="phone" value="${esc(u.phone || '')}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Email</label><input name="email" type="email" value="${esc(u.email || '')}" class="${INPUT}"></div>
        <div class="sm:col-span-2"><label class="${LABEL}">Địa chỉ cơ sở</label><input name="address" value="${esc(u.address || '')}" class="${INPUT}"></div>
      </div>
      <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu hồ sơ</button></div>
    </form>`;
    main().querySelector('#ow-acc-profile').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const updated = await api('account', 'update_profile', formData(e.target));
        Object.assign(APP.user, updated);
        toast('Đã cập nhật hồ sơ chủ sân.');
      } catch (err) { toast(err.message, 'error'); }
    };
  } else if (sub === 'bank') {
    main().innerHTML = loadingBlock('Đang tải tài khoản nhận tiền...');
    const cfg = await api('owner', 'settings_get').catch(() => ({ bankName: '', bankAccount: '', bankHolder: '' }));
    main().innerHTML = `<form id="ow-bank-form" class="${CARD} p-6 space-y-4 max-w-2xl">
      <h3 class="font-heading text-base font-bold text-foreground-950">Tài khoản ngân hàng nhận tiền đối soát</h3>
      <p class="text-xs text-foreground-600">Thông tin này dùng để quản trị viên đối soát và chuyển khoản tiền cọc đặt sân online cho cơ sở của bạn.</p>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label class="${LABEL}">Ngân hàng</label><input name="bankName" value="${esc(cfg.bankName)}" placeholder="VD: Vietcombank, MB Bank..." class="${INPUT}"></div>
        <div><label class="${LABEL}">Số tài khoản</label><input name="bankAccount" value="${esc(cfg.bankAccount)}" placeholder="0231000688999" class="${INPUT}"></div>
        <div class="sm:col-span-2"><label class="${LABEL}">Tên chủ tài khoản (không dấu)</label><input name="bankHolder" value="${esc(cfg.bankHolder)}" placeholder="TRAN QUOC HUNG" class="${INPUT} uppercase"></div>
      </div>
      <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-save-line"></i>Lưu tài khoản nhận tiền</button></div>
    </form>`;
    main().querySelector('#ow-bank-form').onsubmit = async (e) => {
      e.preventDefault();
      await api('owner', 'settings_save', formData(e.target));
      toast('Đã lưu tài khoản nhận tiền.');
    };
  } else {
    main().innerHTML = `<form id="ow-pwd-form" class="${CARD} p-6 space-y-4 max-w-xl">
      <h3 class="font-heading text-base font-bold text-foreground-950">Đổi mật khẩu tài khoản chủ sân</h3>
      <div><label class="${LABEL}">Mật khẩu hiện tại</label><input type="password" name="current" class="${INPUT}"></div>
      <div><label class="${LABEL}">Mật khẩu mới</label><input type="password" name="password" class="${INPUT}"></div>
      <div><label class="${LABEL}">Nhập lại mật khẩu mới</label><input type="password" name="confirm" class="${INPUT}"></div>
      <div class="flex justify-end"><button type="submit" class="${BTN}"><i class="ri-lock-password-line"></i>Cập nhật mật khẩu</button></div>
    </form>`;
    main().querySelector('#ow-pwd-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.password.value !== f.confirm.value) return toast('Mật khẩu nhập lại không khớp.', 'error');
      try {
        await api('account', 'change_password', { current: f.current.value, password: f.password.value });
        f.reset();
        toast('Đã đổi mật khẩu thành công.');
      } catch (err) { toast(err.message, 'error'); }
    };
  }
}

// =====================================================================
// 10. NHẬT KÝ HOẠT ĐỘNG CƠ SỞ
// =====================================================================
const LOG_STATE = {
  q: '',
  module: 'all',
  level: 'all',
  actorType: 'all',
  from: '',
  to: '',
  page: 1,
  perPage: 15,
  items: null,
  stats: null,
};

const LOG_MODULES = {
  all: { label: 'Tất cả mục', icon: 'ri-apps-line', badge: 'bg-background-100 text-foreground-700 border-background-200' },
  bookings: { label: 'Đơn & Check-in', icon: 'ri-calendar-check-line', badge: 'bg-primary-50 text-primary-700 border-primary-200' },
  payments: { label: 'Thanh toán & Hoàn cọc', icon: 'ri-money-dollar-circle-line', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  courts: { label: 'Sân & Khóa lịch', icon: 'ri-football-line', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  services: { label: 'Dịch vụ & Kho', icon: 'ri-cup-line', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  promotions: { label: 'Khuyến mãi', icon: 'ri-coupon-3-line', badge: 'bg-purple-50 text-purple-800 border-purple-200' },
  customers: { label: 'Khách & Đánh giá', icon: 'ri-group-line', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  staff: { label: 'Nhân viên', icon: 'ri-team-line', badge: 'bg-teal-50 text-teal-800 border-teal-200' },
  settings: { label: 'Cài đặt cơ sở', icon: 'ri-settings-3-line', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  logs: { label: 'Nhật ký', icon: 'ri-history-line', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const LOG_LEVELS = {
  info: { label: 'Thông tin', cls: 'border-sky-200 bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
  success: { label: 'Thành công', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  warning: { label: 'Cảnh báo', cls: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  danger: { label: 'Nhạy cảm', cls: 'border-rose-200 bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
};

const LOG_ACTOR_TYPES = {
  owner: { label: 'Chủ sân', cls: 'bg-accent-100 text-accent-800', avatarCls: 'bg-accent-500 text-white' },
  staff: { label: 'Nhân viên', cls: 'bg-primary-50 text-primary-700', avatarCls: 'bg-primary-600 text-white' },
  system: { label: 'Hệ thống', cls: 'bg-slate-100 text-slate-700', avatarCls: 'bg-slate-600 text-white' },
  customer: { label: 'Khách hàng', cls: 'bg-sky-50 text-sky-800', avatarCls: 'bg-sky-600 text-white' },
};

export async function renderSitemapLogs(forceReload = false) {
  actions().innerHTML = `
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" id="log-refresh" class="${BTN_OUT}"><i class="ri-refresh-line"></i>Làm mới</button>
      <button type="button" id="log-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line text-primary-600"></i>Xuất CSV</button>
      <button type="button" id="log-clear" class="${BTN_OUT} !border-rose-200 !text-rose-700 hover:!bg-rose-50"><i class="ri-delete-bin-6-line"></i>Dọn log cũ</button>
    </div>
  `;

  if (forceReload || !Array.isArray(LOG_STATE.items)) {
    main().innerHTML = loadingBlock('Đang tổng hợp nhật ký hoạt động...');
    try {
      const res = await api('owner', 'activity_logs');
      LOG_STATE.items = Array.isArray(res?.items) ? res.items : [];
      LOG_STATE.stats = res?.stats || {};
      LOG_STATE.page = 1;
    } catch (e) {
      main().innerHTML = `<div class="${CARD} p-6 text-center text-sm text-rose-700">${esc(e.message || 'Không thể tải nhật ký hoạt động.')}</div>`;
      return;
    }
  }

  const findBookingForLog = (item) => {
    if (!item || !['bookings', 'payments'].includes(item.module)) return null;
    if (item.targetId) {
      const byId = (S.bookings || []).find((b) => b.id === item.targetId);
      if (byId) return byId;
    }
    const m = String(item.targetLabel || '').match(/#([A-Za-z0-9-]+)/);
    if (m) {
      const code = m[1];
      return (S.bookings || []).find((b) => b.code === code) || null;
    }
    return null;
  };

  const exportLogsCsv = (rows, filePrefix = 'nhat-ky-hoat-dong') => {
    if (!rows.length) return toast('Không có dữ liệu phù hợp để xuất CSV.', 'error');
    downloadCsv(
      [
        ['Thời gian', 'Người thực hiện', 'Vai trò', 'Nhóm tác nhân', 'Phân hệ', 'Hành động', 'Đối tượng', 'Chi tiết', 'Mức độ', 'IP'],
        ...rows.map((it) => [
          it.createdAt ? formatDateTime(it.createdAt) : '',
          it.actorName,
          it.actorRole,
          (LOG_ACTOR_TYPES[it.actorType] || {}).label || it.actorType,
          (LOG_MODULES[it.module] || {}).label || it.module,
          it.action,
          it.targetLabel,
          it.detail,
          (LOG_LEVELS[it.level] || {}).label || it.level,
          it.ipAddress || '',
        ]),
      ],
      `${filePrefix}-${TODAY}.csv`,
    );
    toast(`Đã xuất ${rows.length} dòng nhật ký.`);
  };

  const getFiltered = () => {
    const q = LOG_STATE.q.trim().toLowerCase();
    return (LOG_STATE.items || []).filter((it) => {
      if (LOG_STATE.module !== 'all' && it.module !== LOG_STATE.module) return false;
      if (LOG_STATE.level !== 'all' && it.level !== LOG_STATE.level) return false;
      if (LOG_STATE.actorType !== 'all' && it.actorType !== LOG_STATE.actorType) return false;
      const dStr = (it.createdAt || '').slice(0, 10);
      if (LOG_STATE.from && dStr && dStr < LOG_STATE.from) return false;
      if (LOG_STATE.to && dStr && dStr > LOG_STATE.to) return false;
      if (q) {
        const hay = `${it.actorName} ${it.actorRole} ${it.action} ${it.targetLabel} ${it.detail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const groupByAccount = (items) => {
    const map = new Map();
    items.forEach((it) => {
      let displayName = String(it.actorName || 'Hệ thống').trim();
      const paren = displayName.match(/^(.+?)\s*\((.+)\)$/);
      if (it.actorType === 'staff' && paren) displayName = paren[1].trim();
      const type = it.actorType || 'owner';
      const key = `${type}:${displayName.toLowerCase()}`;

      let g = map.get(key);
      if (!g) {
        g = {
          key,
          actorType: type,
          actorName: displayName,
          actorRole: it.actorRole || (LOG_ACTOR_TYPES[type] || {}).label || '',
          items: [],
          modules: new Set(),
          todayCount: 0,
          alertCount: 0,
          latestAt: it.createdAt || '',
          latestItem: it,
        };
        map.set(key, g);
      }
      g.items.push(it);
      if (it.module) g.modules.add(it.module);
      if ((it.createdAt || '').slice(0, 10) === TODAY) g.todayCount += 1;
      if (['warning', 'danger'].includes(it.level)) g.alertCount += 1;
      if ((it.createdAt || '') > g.latestAt) {
        g.latestAt = it.createdAt || '';
        g.latestItem = it;
      }
      if (it.actorRole && g.actorRole === 'Hệ thống') g.actorRole = it.actorRole;
    });
    return Array.from(map.values())
      .map((g) => ({ ...g, modules: Array.from(g.modules) }))
      .sort((a, b) => String(b.latestAt || '').localeCompare(String(a.latestAt || '')));
  };

  const openAccountLogsModal = (acc) => {
    if (!acc) return;
    const actMeta = LOG_ACTOR_TYPES[acc.actorType] || LOG_ACTOR_TYPES.owner;
    const initials = (acc.actorName || 'TK').split(/\s+/).map((w) => w[0]).filter(Boolean).slice(-2).join('').toUpperCase();
    const state = { q: '', module: 'all', level: 'all', page: 1, perPage: 15 };

    const m = modal(
      `<div class="flex items-center gap-2.5">
        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${actMeta.avatarCls}">${esc(initials)}</span>
        <div>
          <p class="font-heading text-sm font-bold text-foreground-950">${esc(acc.actorName)}</p>
          <p class="text-[11px] font-medium text-foreground-500">${esc(acc.actorRole)} · ${acc.items.length} hoạt động ghi nhận</p>
        </div>
      </div>`,
      '<div id="acc-log-body"></div>',
      `<button type="button" id="acc-log-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line text-primary-600"></i>Xuất CSV tài khoản</button><button type="button" data-close class="${BTN}">Đóng</button>`,
      'max-w-4xl',
    );

    const getModalRows = () => {
      const q = state.q.trim().toLowerCase();
      return acc.items.filter((it) => {
        if (state.module !== 'all' && it.module !== state.module) return false;
        if (state.level !== 'all' && it.level !== state.level) return false;
        if (q && !`${it.action} ${it.targetLabel} ${it.detail} ${it.ipAddress || ''}`.toLowerCase().includes(q)) return false;
        return true;
      });
    };

    const paintModal = () => {
      const rows = getModalRows();
      const totalPages = Math.max(1, Math.ceil(rows.length / state.perPage));
      if (state.page > totalPages) state.page = totalPages;
      const start = (state.page - 1) * state.perPage;
      const pageItems = rows.slice(start, start + state.perPage);
      const body = m.el.querySelector('#acc-log-body');
      if (!body) return;

      body.innerHTML = `
        <div class="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px_145px]">
          <input id="acc-log-q" value="${esc(state.q)}" class="${INPUT}" placeholder="Tìm hành động, mã đơn, tên sân, chi tiết...">
          <select id="acc-log-mod" class="${INPUT}">
            <option value="all" ${state.module === 'all' ? 'selected' : ''}>Mọi phân hệ (${acc.items.length})</option>
            ${acc.modules.map((mk) => {
              const cnt = acc.items.filter((x) => x.module === mk).length;
              return `<option value="${mk}" ${state.module === mk ? 'selected' : ''}>${(LOG_MODULES[mk] || {}).label || mk} (${cnt})</option>`;
            }).join('')}
          </select>
          <select id="acc-log-lv" class="${INPUT}">
            <option value="all" ${state.level === 'all' ? 'selected' : ''}>Mọi mức độ</option>
            ${Object.entries(LOG_LEVELS).map(([k, v]) => `<option value="${k}" ${state.level === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>

        ${pageItems.length ? `
          <div class="max-h-[54vh] overflow-y-auto rounded-lg border border-background-200 divide-y divide-background-200">
            ${pageItems.map((it) => {
              const modMeta = LOG_MODULES[it.module] || { label: it.module, icon: 'ri-information-line', badge: 'bg-background-100 text-foreground-700 border-background-200' };
              const lvMeta = LOG_LEVELS[it.level] || LOG_LEVELS.info;
              const linkedBk = findBookingForLog(it);
              return `<div class="flex flex-col gap-2 bg-white px-4 py-3 hover:bg-background-50 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0 flex-1 space-y-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${lvMeta.cls}"><span class="h-1.5 w-1.5 rounded-full ${lvMeta.dot}"></span>${lvMeta.label}</span>
                    <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${modMeta.badge}"><i class="${modMeta.icon}"></i>${modMeta.label}</span>
                    <span class="text-xs font-bold text-foreground-950">${esc(it.action)}</span>
                  </div>
                  <p class="text-xs text-foreground-700">
                    <span class="text-foreground-500">Đối tượng:</span>
                    ${linkedBk
                      ? `<button type="button" data-acc-bk="${esc(linkedBk.id)}" class="font-bold text-primary-700 hover:underline">${esc(it.targetLabel)}</button>`
                      : `<b class="text-foreground-900">${esc(it.targetLabel || '—')}</b>`}
                  </p>
                  ${it.detail ? `<p class="text-xs text-foreground-600">${esc(it.detail)}</p>` : ''}
                </div>
                <div class="shrink-0 text-left sm:text-right text-[11px] text-foreground-500 whitespace-nowrap">
                  <p class="font-medium text-foreground-800">${it.createdAt ? formatDateTime(it.createdAt) : '—'}</p>
                  ${it.ipAddress ? `<p class="font-mono text-[10px] text-foreground-400">IP: ${esc(it.ipAddress)}</p>` : ''}
                </div>
              </div>`;
            }).join('')}
          </div>
          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-600">
            <span>Hiển thị <b>${start + 1}–${start + pageItems.length}</b> / <b>${rows.length}</b> hoạt động</span>
            <div class="flex items-center gap-1.5">
              <button type="button" id="acc-log-prev" ${state.page <= 1 ? 'disabled' : ''} class="${BTN_SM} disabled:opacity-40"><i class="ri-arrow-left-s-line"></i>Trước</button>
              <span class="px-2 font-semibold text-foreground-800">Trang ${state.page} / ${totalPages}</span>
              <button type="button" id="acc-log-next" ${state.page >= totalPages ? 'disabled' : ''} class="${BTN_SM} disabled:opacity-40">Sau<i class="ri-arrow-right-s-line"></i></button>
            </div>
          </div>
        ` : `<div class="py-4">${emptyState('ri-history-line', 'Không có hoạt động phù hợp')}</div>`}
      `;

      const qEl = body.querySelector('#acc-log-q');
      let t = null;
      qEl?.addEventListener('input', (e) => {
        state.q = e.target.value;
        state.page = 1;
        clearTimeout(t);
        t = setTimeout(() => {
          paintModal();
          const el = m.el.querySelector('#acc-log-q');
          if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        }, 200);
      });
      body.querySelector('#acc-log-mod')?.addEventListener('change', (e) => { state.module = e.target.value; state.page = 1; paintModal(); });
      body.querySelector('#acc-log-lv')?.addEventListener('change', (e) => { state.level = e.target.value; state.page = 1; paintModal(); });
      body.querySelector('#acc-log-prev')?.addEventListener('click', () => { if (state.page > 1) { state.page -= 1; paintModal(); } });
      body.querySelector('#acc-log-next')?.addEventListener('click', () => { if (state.page < totalPages) { state.page += 1; paintModal(); } });
      body.querySelectorAll('[data-acc-bk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bk = (S.bookings || []).find((x) => x.id === btn.dataset.accBk);
          if (bk) { m.close(); openBookingDetail(bk); }
        });
      });
    };

    paintModal();
    m.el.querySelector('#acc-log-csv')?.addEventListener('click', () => {
      exportLogsCsv(getModalRows(), `nhat-ky-${acc.actorName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}`);
    });
  };

  const paintLogs = () => {
    const allItems = LOG_STATE.items || [];
    const filtered = getFiltered();
    const groups = groupByAccount(filtered);
    const totalPages = Math.max(1, Math.ceil(groups.length / LOG_STATE.perPage));
    if (LOG_STATE.page > totalPages) LOG_STATE.page = totalPages;
    const startIdx = (LOG_STATE.page - 1) * LOG_STATE.perPage;
    const pageGroups = groups.slice(startIdx, startIdx + LOG_STATE.perPage);

    const todayFiltered = filtered.filter((x) => (x.createdAt || '').slice(0, 10) === TODAY).length;
    const staffGroups = groups.filter((g) => g.actorType === 'staff');
    const staffActionsCount = filtered.filter((x) => x.actorType === 'staff').length;
    const alertFiltered = filtered.filter((x) => ['warning', 'danger'].includes(x.level)).length;

    const modCounts = { all: allItems.length };
    Object.keys(LOG_MODULES).forEach((k) => {
      if (k !== 'all') modCounts[k] = allItems.filter((x) => x.module === k).length;
    });
    const hasFilter = LOG_STATE.q || LOG_STATE.module !== 'all' || LOG_STATE.level !== 'all' || LOG_STATE.actorType !== 'all' || LOG_STATE.from || LOG_STATE.to;

    main().innerHTML = `
      <div class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        ${statCard('ri-user-settings-line', 'Tài khoản hoạt động', groups.length, `${filtered.length} lượt thao tác tổng hợp`)}
        ${statCard('ri-calendar-todo-line', 'Hoạt động hôm nay', todayFiltered, `Ngày ${dateText(TODAY)}`, 'primary')}
        ${statCard('ri-team-line', 'Nhân viên thao tác', `${staffGroups.length} NV`, `${staffActionsCount} lượt ghi nhận`, 'secondary')}
        ${statCard('ri-alarm-warning-line', 'Cảnh báo & Nhạy cảm', alertFiltered, 'Hủy đơn, hoàn tiền, xóa, khóa', alertFiltered > 0 ? 'accent' : 'neutral')}
      </div>

      <div class="mb-3 flex flex-wrap gap-1.5">
        ${Object.entries(LOG_MODULES).filter(([k]) => k === 'all' || modCounts[k] > 0 || LOG_STATE.module === k).map(([k, meta]) => `
          <button type="button" data-log-mod="${k}" class="${chip(LOG_STATE.module === k)}">
            <i class="${meta.icon} text-xs"></i>${meta.label}<span class="opacity-75">${modCounts[k] || 0}</span>
          </button>
        `).join('')}
      </div>

      <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_160px_150px_150px_150px_auto]">
        <input id="log-q" value="${esc(LOG_STATE.q)}" class="${INPUT}" placeholder="Tìm tên tài khoản, mã đơn, hành động...">
        <select id="log-actor-type" class="${INPUT}">
          <option value="all" ${LOG_STATE.actorType === 'all' ? 'selected' : ''}>Tất cả vai trò</option>
          <option value="owner" ${LOG_STATE.actorType === 'owner' ? 'selected' : ''}>Chủ sân</option>
          <option value="staff" ${LOG_STATE.actorType === 'staff' ? 'selected' : ''}>Nhân viên</option>
          <option value="system" ${LOG_STATE.actorType === 'system' ? 'selected' : ''}>Hệ thống</option>
          <option value="customer" ${LOG_STATE.actorType === 'customer' ? 'selected' : ''}>Khách hàng</option>
        </select>
        <select id="log-level" class="${INPUT}">
          <option value="all" ${LOG_STATE.level === 'all' ? 'selected' : ''}>Mọi mức độ</option>
          ${Object.entries(LOG_LEVELS).map(([k, v]) => `<option value="${k}" ${LOG_STATE.level === k ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
        <input id="log-from" type="date" value="${esc(LOG_STATE.from)}" title="Từ ngày" class="${INPUT}">
        <input id="log-to" type="date" value="${esc(LOG_STATE.to)}" title="Đến ngày" class="${INPUT}">
        ${hasFilter ? `<button type="button" id="log-reset" class="${BTN_OUT} whitespace-nowrap"><i class="ri-filter-off-line"></i>Đặt lại</button>` : '<div></div>'}
      </div>

      <div class="${CARD} overflow-hidden">
        ${pageGroups.length ? `
          <div class="overflow-x-auto">
            <table class="w-full min-w-[920px] text-sm">
              <thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500">
                <tr>
                  <th class="px-4 py-3">Tài khoản</th>
                  <th class="px-4 py-3">Hoạt động gần nhất</th>
                  <th class="px-4 py-3">Phân hệ thao tác</th>
                  <th class="px-4 py-3 text-right">Tổng lượt</th>
                  <th class="px-4 py-3">Lưu ý</th>
                  <th class="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-background-200">
                ${pageGroups.map((acc) => {
                  const actMeta = LOG_ACTOR_TYPES[acc.actorType] || LOG_ACTOR_TYPES.owner;
                  const initials = (acc.actorName || 'TK').split(/\s+/).map((w) => w[0]).filter(Boolean).slice(-2).join('').toUpperCase();
                  const latest = acc.latestItem || {};
                  const modPreview = acc.modules.slice(0, 3);
                  const modExtra = Math.max(0, acc.modules.length - 3);
                  return `<tr class="hover:bg-background-50">
                    <td class="px-4 py-3">
                      <div class="flex items-center gap-2.5">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${actMeta.avatarCls}">${esc(initials)}</span>
                        <div class="min-w-0">
                          <p class="font-semibold text-foreground-950">${esc(acc.actorName)}</p>
                          <span class="mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${actMeta.cls}">${esc(acc.actorRole || actMeta.label)}</span>
                        </div>
                      </div>
                    </td>
                    <td class="px-4 py-3 max-w-[300px]">
                      <p class="font-medium text-foreground-900 truncate">${esc(latest.action || '—')}${latest.targetLabel ? ` · <span class="text-primary-700">${esc(latest.targetLabel)}</span>` : ''}</p>
                      <p class="mt-0.5 text-xs text-foreground-500">${acc.latestAt ? formatDateTime(acc.latestAt) : '—'}</p>
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap items-center gap-1">
                        ${modPreview.map((mk) => {
                          const mm = LOG_MODULES[mk] || { label: mk, icon: 'ri-information-line', badge: 'bg-background-100 text-foreground-700 border-background-200' };
                          return `<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${mm.badge}"><i class="${mm.icon}"></i>${mm.label}</span>`;
                        }).join('')}
                        ${modExtra > 0 ? `<span class="rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-600">+${modExtra}</span>` : ''}
                      </div>
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap">
                      <p class="font-heading text-sm font-extrabold text-foreground-950">${acc.items.length} lượt</p>
                      ${acc.todayCount > 0 ? `<p class="text-[11px] font-semibold text-primary-700">Hôm nay: +${acc.todayCount}</p>` : '<p class="text-[11px] text-foreground-400">Không có hôm nay</p>'}
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap">
                      ${acc.alertCount > 0
                        ? `<span class="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><i class="ri-error-warning-line"></i>${acc.alertCount} cảnh báo</span>`
                        : '<span class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><i class="ri-checkbox-circle-line"></i>Bình thường</span>'}
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap">
                      <button type="button" data-log-acc="${esc(acc.key)}" class="${BTN_SM_PRI}"><i class="ri-eye-line"></i>Xem chi tiết (${acc.items.length})</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${totalPages > 1 ? `
            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-background-200 bg-background-50/70 px-4 py-3 text-xs text-foreground-600">
              <span>Hiển thị <b>${startIdx + 1}–${startIdx + pageGroups.length}</b> trong tổng số <b>${groups.length}</b> tài khoản</span>
              <div class="flex items-center gap-1.5">
                <button type="button" id="log-prev" ${LOG_STATE.page <= 1 ? 'disabled' : ''} class="${BTN_SM} disabled:opacity-40"><i class="ri-arrow-left-s-line"></i>Trước</button>
                <span class="px-2 font-semibold text-foreground-800">Trang ${LOG_STATE.page} / ${totalPages}</span>
                <button type="button" id="log-next" ${LOG_STATE.page >= totalPages ? 'disabled' : ''} class="${BTN_SM} disabled:opacity-40">Sau<i class="ri-arrow-right-s-line"></i></button>
              </div>
            </div>
          ` : ''}
        ` : `<div class="p-6">${emptyState('ri-history-line', 'Không có tài khoản nào có hoạt động phù hợp', 'Thử đổi điều kiện lọc hoặc thao tác trên hệ thống để ghi nhận hoạt động mới.')}</div>`}
      </div>
    `;

    const root = main();
    root.querySelectorAll('[data-log-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        LOG_STATE.module = btn.dataset.logMod;
        LOG_STATE.page = 1;
        paintLogs();
      });
    });

    const qInput = root.querySelector('#log-q');
    let searchTimer = null;
    qInput?.addEventListener('input', (e) => {
      LOG_STATE.q = e.target.value;
      LOG_STATE.page = 1;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        paintLogs();
        const el = main().querySelector('#log-q');
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      }, 220);
    });

    [
      ['#log-actor-type', 'actorType'],
      ['#log-level', 'level'],
      ['#log-from', 'from'],
      ['#log-to', 'to'],
    ].forEach(([sel, key]) => {
      root.querySelector(sel)?.addEventListener('change', (e) => {
        LOG_STATE[key] = e.target.value;
        LOG_STATE.page = 1;
        paintLogs();
      });
    });

    root.querySelector('#log-reset')?.addEventListener('click', () => {
      Object.assign(LOG_STATE, { q: '', module: 'all', level: 'all', actorType: 'all', from: '', to: '', page: 1 });
      paintLogs();
    });

    root.querySelector('#log-prev')?.addEventListener('click', () => {
      if (LOG_STATE.page > 1) { LOG_STATE.page -= 1; paintLogs(); }
    });
    root.querySelector('#log-next')?.addEventListener('click', () => {
      if (LOG_STATE.page < totalPages) { LOG_STATE.page += 1; paintLogs(); }
    });

    root.querySelectorAll('[data-log-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = groups.find((g) => g.key === btn.dataset.logAcc);
        openAccountLogsModal(acc);
      });
    });
  };

  paintLogs();

  actions().querySelector('#log-refresh')?.addEventListener('click', () => renderSitemapLogs(true));
  actions().querySelector('#log-csv')?.addEventListener('click', () => exportLogsCsv(getFiltered()));

  actions().querySelector('#log-clear')?.addEventListener('click', () => {
    const m = modal(
      '<span class="flex items-center gap-2 text-rose-700"><i class="ri-delete-bin-6-line"></i>Dọn nhật ký lưu trữ cũ</span>',
      `<div class="space-y-3 text-xs text-foreground-700">
        <p>Chỉ xóa các bản ghi trong bảng kiểm toán hệ thống (<i>không</i> ảnh hưởng dữ liệu đơn đặt sân hoặc hóa đơn).</p>
        <div>
          <label for="log-clear-days" class="${LABEL}">Xóa bản ghi cũ hơn</label>
          <select id="log-clear-days" class="${INPUT}">
            <option value="30">Cũ hơn 30 ngày</option>
            <option value="90" selected>Cũ hơn 90 ngày (Khuyên dùng)</option>
            <option value="180">Cũ hơn 180 ngày</option>
          </select>
        </div>
      </div>`,
      `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"><i class="ri-delete-bin-line"></i>Xác nhận dọn</button>`,
      'max-w-sm',
    );
    m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
      const olderThanDays = Number(m.el.querySelector('#log-clear-days')?.value || 90);
      setBusy(e.currentTarget, true, 'Đang dọn...');
      try {
        const res = await api('owner', 'activity_logs_clear', { olderThanDays });
        m.close();
        toast(`Đã xóa ${res?.deleted ?? 0} bản ghi cũ hơn ${olderThanDays} ngày.`);
        renderSitemapLogs(true);
      } catch (err) {
        setBusy(e.currentTarget, false);
        toast(err.message, 'error');
      }
    });
  });
}
