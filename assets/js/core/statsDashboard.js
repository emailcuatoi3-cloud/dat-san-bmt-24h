/**
 * Dashboard Thống kê & Báo cáo — Tự chứa CSS chuẩn (không phụ thuộc class Tailwind ngoài app.css).
 * - Bộ màu: Primary #0B9664 | Deep Green #041310 | Accent #FF7A41 | Background #F5F8F7 | Text #172B24 / #64748B
 * - Dữ liệu thật 100% từ PDO backend (includes/stats.php).
 */
import { api, esc, toast, loadingBlock, errorBlock, downloadCsv } from './ui.js?v=20261123_04';

const money = (v) => `${Number(v || 0).toLocaleString('vi-VN')} đ`;
const shortMoney = (v) => {
  const n = Number(v || 0);
  if (!n) return '0đ';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return `${n}đ`;
};
const fmtDate = (d) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d || '—');

function ensureStatsStyles() {
  if (document.getElementById('sd-styles')) return;
  const st = document.createElement('style');
  st.id = 'sd-styles';
  st.textContent = `
    .sd-wrap { color: #172B24; font-family: var(--font-body, Inter, sans-serif); }
    .sd-filter-bar { background: #fff; border: 1px solid #E5E7EB; border-radius: 14px; padding: 12px 14px; box-shadow: 0 1px 3px rgba(4,19,16,.04); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .sd-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .sd-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .sd-preset-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 8px; border: 1px solid #E5E7EB; background: #fff; color: #334155; font-size: 12px; font-weight: 600; cursor: pointer; transition: all .15s; }
    .sd-preset-btn:hover { background: #F5F8F7; border-color: #CBD5E1; }
    .sd-preset-btn.is-active { background: #0B9664; border-color: #0B9664; color: #fff; }
    .sd-select, .sd-date { border: 1px solid #E5E7EB; background: #fff; color: #172B24; border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: 500; }
    .sd-btn-export { display: inline-flex; align-items: center; gap: 6px; background: #0B9664; color: #fff; border: 0; border-radius: 8px; padding: 7px 13px; font-size: 12px; font-weight: 700; cursor: pointer; transition: background .15s; }
    .sd-btn-export:hover { background: #097d53; }
    .sd-btn-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 8px; border: 1px solid #E5E7EB; background: #fff; color: #475569; cursor: pointer; }
    .sd-btn-icon:hover { border-color: #0B9664; color: #0B9664; }
    .sd-exp-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 40; width: 178px; background: #fff; border: 1px solid #E5E7EB; border-radius: 12px; padding: 6px 0; box-shadow: 0 10px 25px rgba(4,19,16,.12); }
    .sd-exp-item { width: 100%; display: flex; align-items: center; gap: 9px; padding: 8px 14px; font-size: 12px; font-weight: 600; color: #172B24; background: transparent; border: 0; text-align: left; cursor: pointer; }
    .sd-exp-item:hover { background: #F5F8F7; }

    .sd-kpi-grid { margin-top: 16px; display: grid; grid-template-columns: repeat(1, minmax(0, 1fr)); gap: 14px; }
    @media (min-width: 640px) { .sd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 1200px) { .sd-kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .sd-kpi-card { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-radius: 16px; padding: 16px; transition: transform .15s, box-shadow .15s; }
    .sd-kpi-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(4,19,16,.06); }
    .sd-kpi-mint { background: #ECFDF5; border: 1px solid #D1FAE5; }
    .sd-kpi-blue { background: #EFF6FF; border: 1px solid #DBEAFE; }
    .sd-kpi-orange { background: #FFF7ED; border: 1px solid #FFEDD5; }
    .sd-kpi-purple { background: #F5F3FF; border: 1px solid #EDE9FE; }
    .sd-kpi-ico { width: 46px; height: 46px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 20px; }

    .sd-card { background: #fff; border: 1px solid #E5E7EB; border-radius: 16px; padding: 18px; box-shadow: 0 1px 3px rgba(4,19,16,.04); }
    .sd-mid-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 1024px) { .sd-mid-grid { grid-template-columns: minmax(0, 1.68fr) minmax(0, 1fr); } }

    .sd-bot-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 768px) { .sd-bot-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 1180px) { .sd-bot-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 0.92fr) minmax(0, 1.38fr); } }

    .sd-detail-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 1024px) { .sd-detail-grid { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 0.85fr); } }

    .sd-seg { display: inline-flex; background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 8px; padding: 2px; gap: 2px; }
    .sd-seg-btn { border: 0; background: transparent; color: #64748B; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; cursor: pointer; }
    .sd-seg-btn.is-active { background: #0B9664; color: #fff; }
    .sd-subbox { background: #F8FAFC; border: 1px solid #F1F5F9; border-radius: 12px; padding: 11px; text-align: center; }
    .sd-prog { height: 6px; border-radius: 9999px; background: #E2E8F0; overflow: hidden; margin-top: 8px; }
    .sd-table-wrap { overflow-x: auto; }
    .sd-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .sd-table th { background: #F8FAFC; color: #64748B; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 9px 12px; text-align: left; border-bottom: 1px solid #E5E7EB; }
    .sd-table td { padding: 9px 12px; border-bottom: 1px solid #F1F5F9; color: #172B24; }
    .sd-table tr:hover td { background: #F8FAFC; }
    .sd-tt { position: absolute; right: 8px; top: 0; z-index: 25; background: rgba(255,255,255,.97); border: 1px solid #A7F3D0; border-radius: 10px; padding: 8px 12px; font-size: 12px; box-shadow: 0 8px 20px rgba(4,19,16,.1); pointer-events: none; }
  `;
  document.head.appendChild(st);
}

function trendText(cur, prev, isPoints = false) {
  if (!prev && !cur) return '<span style="color:#64748B;font-size:11px;font-weight:500">0% so với kỳ trước</span>';
  if (!prev) return '<span style="color:#0B9664;font-size:11px;font-weight:600">↑ Dữ liệu mới trong kỳ</span>';
  const diff = isPoints ? Number((cur - prev).toFixed(1)) : Number((((cur - prev) / prev) * 100).toFixed(1));
  const up = diff >= 0;
  return `<span style="color:${up ? '#0B9664' : '#FF7A41'};font-size:11px;font-weight:700">${up ? '↑' : '↓'} ${Math.abs(diff)}%</span> <span style="color:#64748B;font-size:11px">so với kỳ trước</span>`;
}

/** Biểu đồ 2 đường cong mượt (Bóng đá #0B9664 & Cầu lông #FF7A41) giống hình mẫu */
function buildSportAreaChart(series) {
  if (!series.length) return '<p style="padding:48px 0;text-align:center;color:#64748B;font-size:13px">Không có dữ liệu trong khoảng thời gian này.</p>';
  const maxVal = Math.max(300000, ...series.map((s) => Math.max(s.footballRevenue || 0, s.badmintonRevenue || 0)));
  const labelEvery = series.length > 16 ? Math.ceil(series.length / 7) : (series.length > 10 ? 2 : 1);

  const W = 680;
  const H = 235;
  const padL = 48;
  const padR = 16;
  const padT = 20;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = series.length > 1 ? plotW / (series.length - 1) : 0;

  const toPts = (key) => series.map((s, i) => [
    padL + (series.length > 1 ? i * stepX : plotW / 2),
    padT + plotH - (((s[key] || 0) / maxVal) * plotH),
  ]);
  const smooth = (pts) => {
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
  };

  const fbPts = toPts('footballRevenue');
  const bmPts = toPts('badmintonRevenue');
  const fbLine = smooth(fbPts);
  const bmLine = smooth(bmPts);
  const fbArea = fbPts.length ? `${fbLine} L ${fbPts[fbPts.length - 1][0].toFixed(1)},${padT + plotH} L ${fbPts[0][0].toFixed(1)},${padT + plotH} Z` : '';
  const bmArea = bmPts.length ? `${bmLine} L ${bmPts[bmPts.length - 1][0].toFixed(1)},${padT + plotH} L ${bmPts[0][0].toFixed(1)},${padT + plotH} Z` : '';

  const grid = [0.25, 0.5, 0.75, 1].map((r) => {
    const y = (padT + plotH * (1 - r)).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E5E7EB" stroke-dasharray="4 4"/>
      <text x="${padL - 8}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="#64748B">${shortMoney(Math.round(maxVal * r))}</text>`;
  }).join('') + `<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#CBD5E1"/>`;

  const points = series.map((s, i) => {
    const [fx, fy] = fbPts[i];
    const [bx, by] = bmPts[i];
    const show = i === 0 || i === series.length - 1 || i % labelEvery === 0;
    return `<g data-sd-idx="${i}" style="cursor:pointer">
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="4" fill="#0B9664" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" fill="#FF7A41" stroke="#ffffff" stroke-width="1.8"/>
      ${show ? `<text x="${fx.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#64748B">${esc(s.label)}</text>` : ''}
    </g>`;
  }).join('');

  return `<svg id="sd-main-svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:240px;overflow:visible;user-select:none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sd-fb-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0B9664" stop-opacity="0.24"/>
        <stop offset="100%" stop-color="#0B9664" stop-opacity="0.01"/>
      </linearGradient>
      <linearGradient id="sd-bm-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF7A41" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#FF7A41" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${grid}
    ${fbArea ? `<path d="${fbArea}" fill="url(#sd-fb-area)"/>` : ''}
    ${bmArea ? `<path d="${bmArea}" fill="url(#sd-bm-area)"/>` : ''}
    ${fbLine ? `<path d="${fbLine}" fill="none" stroke="#0B9664" stroke-width="2.5" stroke-linecap="round"/>` : ''}
    ${bmLine ? `<path d="${bmLine}" fill="none" stroke="#FF7A41" stroke-width="2.5" stroke-linecap="round"/>` : ''}
    ${points}
  </svg>`;
}

function buildDonutChart(statuses) {
  const items = [
    ['completed', 'Đã hoàn thành', '#0B9664'],
    ['confirmed', 'Đã xác nhận', '#3b82f6'],
    ['pending_unpaid', 'Chờ thanh toán', '#f59e0b'],
    ['cancelled', 'Đã hủy', '#ef4444'],
    ['pending_review', 'Chờ xác nhận', '#9ca3af'],
  ];
  const total = items.reduce((s, [k]) => s + (statuses[k] || 0), 0);
  const R = 46;
  const C = 2 * Math.PI * R;
  let offset = 0;

  const segments = total > 0 ? items.map(([k, , color]) => {
    const val = statuses[k] || 0;
    const len = (val / total) * C;
    const seg = val > 0 ? `<circle cx="65" cy="65" r="${R}" fill="transparent" stroke="${color}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 65 65)"/>` : '';
    offset += len;
    return seg;
  }).join('') : `<circle cx="65" cy="65" r="${R}" fill="transparent" stroke="#e2e8f0" stroke-width="20"/>`;

  return {
    total,
    items,
    svg: `<svg viewBox="0 0 130 130" style="width:136px;height:136px;flex-shrink:0">
      ${segments}
      <text x="65" y="63" text-anchor="middle" font-size="20" font-weight="800" fill="#041310">${total}</text>
      <text x="65" y="79" text-anchor="middle" font-size="11" fill="#64748b">Đơn</text>
    </svg>`,
  };
}

function downloadSvgAsPng(svgEl, filename) {
  if (!svgEl) return toast('Không tìm thấy biểu đồ để tải PNG.', 'error');
  const clone = svgEl.cloneNode(true);
  clone.setAttribute('width', '1360');
  clone.setAttribute('height', '470');
  const svgData = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const urlObj = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1360;
    canvas.height = 470;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(urlObj);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    a.click();
    toast('Đã tải ảnh biểu đồ PNG.', 'success');
  };
  img.src = urlObj;
}

function openPrintablePdfReport(d, state) {
  const kpi = d.kpi;
  const r = d.range;
  const dep = d.deposits;
  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) return toast('Trình duyệt đang chặn popup in PDF.', 'error');
  win.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Thống kê Đặt Sân BMT 24H</title>
    <style>body{font-family:Inter,Arial,sans-serif;color:#041310;padding:28px;font-size:13px}h1{margin:0 0 4px;font-size:20px;color:#0B9664}
    .meta{color:#64748b;margin-bottom:18px}table{width:100%;border-collapse:collapse;margin:12px 0 22px}th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left}
    th{background:#f8fafc;font-size:11px;text-transform:uppercase;color:#475569}.num{text-align:right;font-weight:700}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}
    .card{border:1px solid #e2e8f0;border-radius:8px;padding:10px}.card small{color:#64748b;display:block}.card b{font-size:16px}</style></head><body>
    <h1>BÁO CÁO THỐNG KÊ HOẠT ĐỘNG - ĐẶT SÂN BMT 24H</h1>
    <div class="meta">Thời gian: <b>${fmtDate(r.from)} – ${fmtDate(r.to)}</b> · Môn: <b>${state.sport}</b></div>
    <div class="grid">
      <div class="card"><small>Tổng doanh thu</small><b>${money(kpi.revenue)}</b></div>
      <div class="card"><small>Tổng đơn đặt</small><b>${kpi.bookings} / ${kpi.totalOrders}</b></div>
      <div class="card"><small>Tỷ lệ lấp đầy sân</small><b>${kpi.occupancy}%</b></div>
      <div class="card"><small>Khách hàng</small><b>${kpi.customers} (${kpi.newCustomers} mới)</b></div>
    </div>
    <h3>Tiền cọc & Thanh toán</h3>
    <table><tr><th>Đã thu đủ</th><th>Cọc đã ghi nhận</th><th>Cọc chờ duyệt</th><th>Còn phải thu</th><th>Hoàn cọc</th></tr>
    <tr><td class="num">${money(dep.paidTotal)}</td><td class="num">${money(dep.depositPaid)}</td><td class="num">${money(dep.depositClaimed)}</td><td class="num">${money(dep.remainingCollectible)}</td><td class="num">${money(dep.refundedTotal)}</td></tr></table>
    <h3>Top sân hoạt động</h3>
    <table><tr><th>Sân</th><th>Cơ sở</th><th>Môn</th><th class="num">Số đơn</th><th class="num">Lấp đầy</th><th class="num">Doanh thu</th></tr>
    ${d.courts.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.ownerName)}</td><td>${c.sport === 'badminton' ? 'Cầu lông' : 'Bóng đá'}</td><td class="num">${c.bookings}</td><td class="num">${c.occupancy}%</td><td class="num">${money(c.revenue)}</td></tr>`).join('')}
    </table><script>window.onload=()=>window.print();</script></body></html>`);
  win.document.close();
}

export async function mountStatsDashboard({
  hostEl,
  actionsEl,
  apiSource,
  mode = 'owner',
  bookingsUrl = '?tab=bookings',
}) {
  ensureStatsStyles();
  const state = hostEl.__sdState || {
    preset: '30d',
    from: '',
    to: '',
    ownerId: 0,
    courtId: '',
    sport: 'all',
    sortBy: 'revenue',
    showAllCourts: false,
  };
  hostEl.__sdState = state;

  async function loadAndRender() {
    hostEl.innerHTML = loadingBlock('Đang tổng hợp dữ liệu thống kê...');
    try {
      const data = await api(apiSource, 'reports_analytics', {
        preset: state.preset,
        from: state.from,
        to: state.to,
        ownerId: state.ownerId,
        courtId: state.courtId,
        sport: state.sport,
      });
      render(data);
    } catch (e) {
      hostEl.innerHTML = errorBlock(e.message || 'Không tải được dữ liệu thống kê.');
    }
  }

  function render(d) {
    const kpi = d.kpi;
    const r = d.range;
    const dep = d.deposits;
    const fb = d.sports.football;
    const bm = d.sports.badminton;
    const donut = buildDonutChart(d.statuses);
    const freeHours = Math.max(0, Math.round((kpi.availableHours - kpi.bookedHours) * 10) / 10);
    const sortedCourts = [...d.courts].sort((a, b) => (b[state.sortBy] || 0) - (a[state.sortBy] || 0));
    const maxPeak = Math.max(1, ...d.peakHours.map((p) => p.count));
    const peakSorted = [...d.peakHours].sort((a, b) => b.count - a.count);
    const busiestSlot = peakSorted[0];

    const exportCsvFn = () => {
      const facLabel = state.ownerId ? ((d.filters.facilities.find((f) => f.id === state.ownerId) || {}).name || 'Đã lọc') : 'Tất cả cơ sở';
      const spLabel = { all: 'Tất cả', football: 'Bóng đá', badminton: 'Cầu lông' }[state.sport] || 'Tất cả';
      downloadCsv([
        ['BÁO CÁO THỐNG KÊ ĐẶT SÂN BMT 24H'],
        ['Thời gian', `${fmtDate(r.from)} - ${fmtDate(r.to)}`],
        ['Cơ sở', facLabel],
        ['Môn thể thao', spLabel],
        [],
        ['CHỈ SỐ TỔNG QUAN', 'Giá trị'],
        ['Tổng doanh thu (VNĐ)', kpi.revenue],
        ['Tổng đơn hợp lệ', kpi.bookings],
        ['Tỷ lệ lấp đầy (%)', kpi.occupancy],
        ['Giờ đặt / Giờ trống', `${kpi.bookedHours}h / ${freeHours}h`],
        ['Khách hàng', `${kpi.customers} (${kpi.newCustomers} mới)`],
        [],
        ['TRẠNG THÁI ĐƠN', 'Số lượng'],
        ...donut.items.map(([k, lb]) => [lb, d.statuses[k] || 0]),
        [],
        ['TOP SÂN HOẠT ĐỘNG', 'Cơ sở', 'Môn', 'Số đơn', 'Lấp đầy (%)', 'Doanh thu (VNĐ)'],
        ...d.courts.map((c) => [c.name, c.ownerName, c.sport === 'badminton' ? 'Cầu lông' : 'Bóng đá', c.bookings, c.occupancy, c.revenue]),
      ], `bao-cao-thong-ke-${r.from}-${r.to}.csv`);
      toast('Đã xuất file báo cáo CSV / Excel.', 'success');
    };

    actionsEl.innerHTML = '';

    const miniBars = (col) => `
      <div style="display:flex;align-items:flex-end;gap:3px;opacity:0.28;pointer-events:none">
        <span style="width:5px;height:12px;border-radius:2px 2px 0 0;background:${col}"></span>
        <span style="width:5px;height:20px;border-radius:2px 2px 0 0;background:${col}"></span>
        <span style="width:5px;height:15px;border-radius:2px 2px 0 0;background:${col}"></span>
        <span style="width:5px;height:26px;border-radius:2px 2px 0 0;background:${col}"></span>
      </div>`;

    hostEl.innerHTML = `<div class="sd-wrap">
      <!-- Bộ lọc + Xuất báo cáo -->
      <div class="sd-filter-bar">
        <div class="sd-presets">
          ${[['30d', '30 ngày qua', 'ri-calendar-line'], ['7d', '7 ngày qua', ''], ['month', 'Tháng này', ''], ['last_month', 'Tháng trước', ''], ['year', 'Năm nay', ''], ['custom', 'Tùy chỉnh', 'ri-calendar-event-line']].map(([k, lb, ic]) =>
            `<button type="button" data-sd-preset="${k}" class="sd-preset-btn ${state.preset === k ? 'is-active' : ''}">${ic ? `<i class="${ic}"></i>` : ''}${lb}</button>`
          ).join('')}
        </div>

        <div class="sd-controls">
          ${mode === 'admin' ? `
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#64748B">
              <span>Cơ sở:</span>
              <select id="sd-owner" class="sd-select">
                <option value="0">Tất cả cơ sở</option>
                ${d.filters.facilities.map((f) => `<option value="${f.id}" ${state.ownerId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
              </select>
            </label>` : `
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#64748B">
              <span>Cơ sở / Sân:</span>
              <select id="sd-court" class="sd-select">
                <option value="">Tất cả sân</option>
                ${d.filters.courts.map((c) => `<option value="${esc(c.id)}" ${state.courtId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </label>`}

          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#64748B">
            <span>Môn thể thao:</span>
            <select id="sd-sport" class="sd-select">
              <option value="all" ${state.sport === 'all' ? 'selected' : ''}>Tất cả</option>
              <option value="football" ${state.sport === 'football' ? 'selected' : ''}>Bóng đá</option>
              <option value="badminton" ${state.sport === 'badminton' ? 'selected' : ''}>Cầu lông</option>
            </select>
          </label>

          <button type="button" id="sd-refresh" class="sd-btn-icon" title="Làm mới số liệu"><i class="ri-refresh-line"></i></button>

          <div style="position:relative;display:inline-block">
            <button type="button" id="sd-export-toggle" class="sd-btn-export">
              <i class="ri-download-2-line"></i> Xuất báo cáo <i class="ri-arrow-down-s-line"></i>
            </button>
            <div id="sd-export-menu" class="sd-exp-menu hidden">
              <button type="button" id="sd-exp-pdf" class="sd-exp-item"><i class="ri-file-pdf-2-fill" style="color:#ef4444;font-size:15px"></i>Xuất PDF</button>
              <button type="button" id="sd-exp-excel" class="sd-exp-item"><i class="ri-file-excel-2-fill" style="color:#0B9664;font-size:15px"></i>Xuất Excel</button>
              <button type="button" id="sd-exp-csv" class="sd-exp-item"><i class="ri-file-list-3-line" style="color:#64748B;font-size:15px"></i>Xuất CSV</button>
              <button type="button" id="sd-exp-png" class="sd-exp-item"><i class="ri-image-line" style="color:#0B9664;font-size:15px"></i>Ảnh biểu đồ PNG</button>
            </div>
          </div>
        </div>

        ${state.preset === 'custom' ? `
          <form id="sd-custom-form" style="width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px solid #F1F5F9;padding-top:10px;font-size:12px">
            <span style="font-weight:600;color:#64748B">Khoảng ngày:</span>
            <input type="date" id="sd-from" value="${esc(state.from || r.from)}" class="sd-date">
            <span>→</span>
            <input type="date" id="sd-to" value="${esc(state.to || r.to)}" class="sd-date">
            <button type="submit" class="sd-preset-btn is-active">Áp dụng</button>
            <button type="button" id="sd-reset" class="sd-preset-btn">Đặt lại</button>
          </form>` : ''}
      </div>

      <!-- 4 KPI pastel cards -->
      <div class="sd-kpi-grid">
        <div class="sd-kpi-card sd-kpi-mint" title="Tổng giá trị các đơn đã xác nhận & hoàn thành">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:#D1FAE5;color:#0B9664"><i class="ri-coin-line"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:#475569">Tổng doanh thu</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:#041310">${money(kpi.revenue)}</p>
              <p style="margin-top:2px">${trendText(kpi.revenue, kpi.prevRevenue)}</p>
            </div>
          </div>
          ${miniBars('#0B9664')}
        </div>

        <div class="sd-kpi-card sd-kpi-blue">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:#DBEAFE;color:#2563EB"><i class="ri-calendar-check-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:#475569">Tổng đơn đặt</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:#041310">${kpi.totalOrders} đơn</p>
              <p style="margin-top:2px">${trendText(kpi.bookings, kpi.prevBookings)}</p>
            </div>
          </div>
          ${miniBars('#2563EB')}
        </div>

        <div class="sd-kpi-card sd-kpi-orange" title="Tổng giờ đã đặt / Tổng giờ mở cửa khả dụng">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:#FFEDD5;color:#FF7A41"><i class="ri-pie-chart-2-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:#475569">Tỷ lệ lấp đầy sân</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:#041310">${kpi.occupancy}%</p>
              <p style="margin-top:2px">${trendText(kpi.occupancy, kpi.prevOccupancy, true)}</p>
            </div>
          </div>
          ${miniBars('#FF7A41')}
        </div>

        <div class="sd-kpi-card sd-kpi-purple">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:#EDE9FE;color:#7C3AED"><i class="ri-group-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:#475569">Khách hàng</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:#041310">${kpi.customers} khách</p>
              <p style="margin-top:2px;font-size:11px;font-weight:700;color:#0B9664">↑ ${kpi.newCustomers} <span style="font-weight:500;color:#64748B">khách mới</span></p>
            </div>
          </div>
          ${miniBars('#7C3AED')}
        </div>
      </div>

      <!-- Hàng giữa: Doanh thu Bóng đá & Cầu lông + Trạng thái đơn đặt Donut -->
      <div class="sd-mid-grid">
        <section class="sd-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
            <div>
              <h3 class="font-heading" style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#041310">
                <i class="ri-bar-chart-grouped-fill" style="color:#0B9664"></i> Doanh thu theo thời gian (Bóng đá &amp; Cầu lông)
              </h3>
              <p style="font-size:11px;color:#64748B;margin-top:2px">Tách riêng 2 bộ môn · Di chuột lên điểm dữ liệu để xem chi tiết</p>
            </div>
            <div class="sd-seg">
              ${[['7d', 'Ngày'], ['30d', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']].map(([pk, pl]) =>
                `<button type="button" data-sd-preset="${pk}" class="sd-seg-btn ${state.preset === pk ? 'is-active' : ''}">${pl}</button>`
              ).join('')}
            </div>
          </div>
          <div style="margin-top:10px;display:flex;align-items:center;justify-content:flex-end;gap:16px;font-size:12px;font-weight:600;color:#475569">
            <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:9999px;background:#0B9664;display:inline-block"></span>Bóng đá</span>
            <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:9999px;background:#FF7A41;display:inline-block"></span>Cầu lông</span>
          </div>
          <div style="position:relative;margin-top:4px">
            <div id="sd-tt" class="sd-tt hidden">
              <p id="sd-tt-lbl" style="font-weight:700;color:#041310"></p>
              <p id="sd-tt-cur" style="font-weight:700;color:#0B9664;margin-top:2px"></p>
              <p id="sd-tt-prev" style="font-size:11px;color:#64748B;margin-top:1px"></p>
            </div>
            ${buildSportAreaChart(d.series)}
          </div>
        </section>

        <section class="sd-card">
          <h3 class="font-heading" style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#041310">
            <i class="ri-line-chart-line" style="color:#0B9664"></i> Trạng thái đơn đặt
          </h3>
          <div style="margin-top:18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:18px">
            ${donut.svg}
            <ul style="flex:1;min-width:155px;display:flex;flex-direction:column;gap:9px;font-size:12px">
              ${donut.items.map(([k, lb, col]) => {
                const cnt = d.statuses[k] || 0;
                const pct = donut.total ? ((cnt / donut.total) * 100).toFixed(1) : '0.0';
                return `<li>
                  <a href="${bookingsUrl}" style="display:flex;align-items:center;justify-content:space-between;color:#334155">
                    <span style="display:inline-flex;align-items:center;gap:8px"><span style="width:9px;height:9px;border-radius:9999px;background:${col};display:inline-block"></span>${lb}</span>
                    <b style="color:#041310">${pct}%</b>
                  </a>
                </li>`;
              }).join('')}
            </ul>
          </div>
        </section>
      </div>

      <!-- Hàng 3: Tỷ lệ sử dụng sân + Khung giờ đông khách + Top sân hoạt động tốt -->
      <div class="sd-bot-grid">
        <section class="sd-card">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:#041310"><i class="ri-bar-chart-2-line" style="color:#0B9664"></i> Tỷ lệ sử dụng sân</h3>
            <span style="font-size:12px;font-weight:700;color:#0B9664">Tổng: ${kpi.occupancy}%</span>
          </div>
          <div style="margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
            <div class="sd-subbox">
              <p style="font-size:12px;font-weight:600;color:#475569"><i class="ri-football-line" style="color:#0B9664;margin-right:4px"></i>Bóng đá</p>
              <p class="font-heading" style="margin-top:4px;font-size:18px;font-weight:800;color:#041310">${fb.occupancy}%</p>
              <div class="sd-prog"><div style="height:100%;border-radius:9999px;background:#0B9664;width:${Math.min(100, fb.occupancy)}%"></div></div>
              <p style="margin-top:6px;font-size:10px;color:#64748B">${fb.bookings} đơn · ${shortMoney(fb.revenue)}</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:12px;font-weight:600;color:#475569"><i class="ri-ping-pong-line" style="color:#FF7A41;margin-right:4px"></i>Cầu lông</p>
              <p class="font-heading" style="margin-top:4px;font-size:18px;font-weight:800;color:#041310">${bm.occupancy}%</p>
              <div class="sd-prog"><div style="height:100%;border-radius:9999px;background:#FF7A41;width:${Math.min(100, bm.occupancy)}%"></div></div>
              <p style="margin-top:6px;font-size:10px;color:#64748B">${bm.bookings} đơn · ${shortMoney(bm.revenue)}</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:11px;color:#64748B"><i class="ri-time-line" style="color:#0B9664;margin-right:4px"></i>Giờ đã đặt</p>
              <p class="font-heading" style="margin-top:3px;font-size:16px;font-weight:800;color:#041310">${kpi.bookedHours}h</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:11px;color:#64748B"><i class="ri-calendar-2-line" style="color:#64748B;margin-right:4px"></i>Giờ trống</p>
              <p class="font-heading" style="margin-top:3px;font-size:16px;font-weight:800;color:#041310">${freeHours}h</p>
            </div>
          </div>
        </section>

        <section class="sd-card">
          <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:#041310"><i class="ri-time-line" style="color:#64748B"></i> Khung giờ đông khách</h3>
          <div style="margin-top:16px;display:flex;height:145px;align-items:flex-end;gap:6px">
            ${d.peakHours.map((ph) => {
              const isPeak = busiestSlot && ph.count === busiestSlot.count && ph.count > 0;
              const hPct = ph.count > 0 ? Math.max(10, Math.round((ph.count / maxPeak) * 100)) : 4;
              return `<div style="flex:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px" title="${ph.label}: ${ph.count} lượt">
                <span style="font-size:10px;font-weight:700;color:${isPeak ? '#0B9664' : '#64748B'}">${ph.count || ''}</span>
                <div style="width:100%;border-radius:4px 4px 0 0;background:${isPeak ? '#0B9664' : (ph.count > 0 ? '#6EE7B7' : '#E2E8F0')};height:${hPct}%"></div>
                <span style="font-size:9px;color:#64748B">${ph.label.slice(0, 2)}-${ph.label.slice(6, 8)}</span>
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="sd-card" style="padding:0;overflow:hidden">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #F1F5F9">
            <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:#041310"><i class="ri-trophy-fill" style="color:#F59E0B"></i> Top sân hoạt động tốt</h3>
            <div style="display:flex;align-items:center;gap:6px;font-size:11px">
              ${[['revenue', 'Doanh thu'], ['bookings', 'Đơn'], ['occupancy', 'Lấp đầy']].map(([sk, lb]) =>
                `<button type="button" data-sd-sort="${sk}" style="cursor:pointer;border:0;border-radius:5px;padding:3px 7px;font-weight:600;background:${state.sortBy === sk ? '#ECFDF5' : 'transparent'};color:${state.sortBy === sk ? '#0B9664' : '#64748B'}">${lb}</button>`
              ).join('')}
              ${sortedCourts.length > 5 ? `<button type="button" id="sd-toggle-courts" style="cursor:pointer;border:0;background:transparent;font-weight:700;color:#0B9664">${state.showAllCourts ? 'Thu gọn' : 'Xem tất cả →'}</button>` : ''}
            </div>
          </div>
          <div class="sd-table-wrap">
            <table class="sd-table" style="min-width:440px">
              <thead><tr><th>Tên sân</th><th>Cơ sở</th><th style="text-align:right">Số đơn</th><th style="text-align:right">Doanh thu</th><th style="text-align:right">Lấp đầy</th></tr></thead>
              <tbody>
                ${(state.showAllCourts ? sortedCourts : sortedCourts.slice(0, 5)).map((c, idx) => `
                  <tr>
                    <td style="font-weight:600">${idx + 1}. ${esc(c.name)}</td>
                    <td style="color:#64748B">${esc(c.ownerName)}</td>
                    <td style="text-align:right">${c.bookings}</td>
                    <td style="text-align:right;font-weight:700">${money(c.revenue)}</td>
                    <td style="text-align:right"><span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${c.occupancy >= 50 ? '#D1FAE5' : '#FEF3C7'};color:${c.occupancy >= 50 ? '#0B9664' : '#B45309'}">${c.occupancy}%</span></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- Hàng 4: Tiền cọc & Thanh toán + Khách hàng + Đơn hủy & Dịch vụ -->
      <div class="sd-detail-grid">
        <section class="sd-card">
          <h3 class="font-heading" style="font-size:14px;font-weight:700;color:#041310">Tiền cọc &amp; Thanh toán</h3>
          <div style="margin-top:12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">
            ${[
              ['Đã thu đủ', money(dep.paidTotal), '#0B9664'],
              ['Cọc đã nhận', money(dep.depositPaid), '#0B9664'],
              ['Cọc chờ duyệt', money(dep.depositClaimed), '#FF7A41'],
              ['Còn phải thu', money(dep.remainingCollectible), '#041310'],
              ['Hoàn cọc (' + dep.refundCount + ')', money(dep.refundedTotal), '#475569'],
              ['Giao dịch', dep.txCount, '#041310'],
            ].map(([lb, val, col]) => `<div class="sd-subbox" style="text-align:left"><p style="font-size:11px;color:#64748B">${lb}</p><p class="font-heading" style="margin-top:3px;font-size:14px;font-weight:800;color:${col}">${val}</p></div>`).join('')}
          </div>
        </section>

        <section class="sd-card">
          <h3 class="font-heading" style="font-size:14px;font-weight:700;color:#041310">Khách hàng nổi bật (${kpi.newCustomers} mới / ${kpi.returningCustomers} quay lại)</h3>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            ${d.topCustomers.slice(0, 4).map((cu, i) => `
              <div style="display:flex;align-items:center;justify-content:space-between;background:#F8FAFC;border-radius:8px;padding:7px 10px;font-size:12px">
                <span style="font-weight:600;color:#041310">${i + 1}. ${esc(cu.name)} <span style="color:#64748B;font-weight:400">(${cu.bookings} lượt)</span></span>
                <b style="color:#0B9664">${money(cu.spend)}</b>
              </div>`).join('') || '<p style="padding:16px 0;font-size:12px;color:#64748B">Chưa có khách trong kỳ.</p>'}
          </div>
        </section>

        <section class="sd-card">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <h3 class="font-heading" style="font-size:14px;font-weight:700;color:#041310">Đơn hủy &amp; Dịch vụ</h3>
            <span style="border-radius:9999px;background:#FFF7ED;color:#FF7A41;padding:2px 8px;font-size:11px;font-weight:700">Hủy ${d.cancellations.total} (${d.cancellations.rate}%)</span>
          </div>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px;font-size:12px">
            ${d.cancellations.reasons.slice(0, 2).map((rs) => `<p style="background:#F8FAFC;border-radius:6px;padding:6px 9px;color:#475569">• ${esc(rs.reason)} (<b>${rs.count}</b>)</p>`).join('')}
            ${d.services.length ? d.services.slice(0, 2).map((sv) => `<p style="display:flex;justify-content:space-between;background:#ECFDF5;border-radius:6px;padding:6px 9px"><span>${esc(sv.name)} (${sv.qty})</span><b style="color:#0B9664">${money(sv.revenue)}</b></p>`).join('') : '<p style="font-size:11px;color:#94A3B8">Chưa có dịch vụ bán kèm phát sinh.</p>'}
          </div>
        </section>
      </div>

      ${d.insights.length ? `
        <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px">
          ${d.insights.map((ins) => `<span style="display:inline-flex;align-items:center;gap:6px;border-radius:9999px;border:1px solid #A7F3D0;background:#ECFDF5;padding:5px 12px;font-size:12px;font-weight:500;color:#041310"><i class="${ins.icon}" style="color:#0B9664"></i>${esc(ins.text)}</span>`).join('')}
        </div>` : ''}
    </div>`;

    // Tooltip biểu đồ
    const tt = hostEl.querySelector('#sd-tt');
    hostEl.querySelectorAll('[data-sd-idx]').forEach((el) => {
      const item = d.series[Number(el.dataset.sdIdx)];
      if (!item || !tt) return;
      el.addEventListener('mouseenter', () => {
        hostEl.querySelector('#sd-tt-lbl').textContent = `${item.label} (${fmtDate(item.from)})`;
        hostEl.querySelector('#sd-tt-cur').textContent = `Bóng đá: ${money(item.footballRevenue || 0)} (${item.footballCount || 0} đơn)`;
        hostEl.querySelector('#sd-tt-prev').textContent = `Cầu lông: ${money(item.badmintonRevenue || 0)} (${item.badmintonCount || 0} đơn) · Tổng: ${money(item.revenue || 0)}`;
        tt.classList.remove('hidden');
      });
      el.addEventListener('mouseleave', () => tt.classList.add('hidden'));
    });

    // Dropdown Xuất báo cáo
    const expMenu = hostEl.querySelector('#sd-export-menu');
    hostEl.querySelector('#sd-export-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      expMenu?.classList.toggle('hidden');
    });
    document.addEventListener('click', () => expMenu?.classList.add('hidden'), { once: true });
    hostEl.querySelector('#sd-exp-pdf')?.addEventListener('click', () => { expMenu?.classList.add('hidden'); openPrintablePdfReport(d, state); });
    hostEl.querySelector('#sd-exp-excel')?.addEventListener('click', () => { expMenu?.classList.add('hidden'); exportCsvFn(); });
    hostEl.querySelector('#sd-exp-csv')?.addEventListener('click', () => { expMenu?.classList.add('hidden'); exportCsvFn(); });
    hostEl.querySelector('#sd-exp-png')?.addEventListener('click', () => { expMenu?.classList.add('hidden'); downloadSvgAsPng(hostEl.querySelector('#sd-main-svg'), `bieu-do-${r.from}-${r.to}.png`); });

    // Bộ lọc nhanh & dropdown
    hostEl.querySelectorAll('[data-sd-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.preset = btn.dataset.sdPreset;
        if (state.preset !== 'custom') loadAndRender();
        else render(d);
      });
    });
    hostEl.querySelector('#sd-owner')?.addEventListener('change', (e) => { state.ownerId = Number(e.target.value || 0); loadAndRender(); });
    hostEl.querySelector('#sd-court')?.addEventListener('change', (e) => { state.courtId = e.target.value || ''; loadAndRender(); });
    hostEl.querySelector('#sd-sport')?.addEventListener('change', (e) => { state.sport = e.target.value || 'all'; loadAndRender(); });
    hostEl.querySelector('#sd-custom-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fv = hostEl.querySelector('#sd-from')?.value || '';
      const tv = hostEl.querySelector('#sd-to')?.value || '';
      if (fv && tv && fv > tv) return toast('Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'error');
      state.from = fv;
      state.to = tv;
      loadAndRender();
    });
    hostEl.querySelector('#sd-reset')?.addEventListener('click', () => {
      Object.assign(state, { preset: '30d', from: '', to: '', ownerId: 0, courtId: '', sport: 'all' });
      loadAndRender();
    });
    hostEl.querySelector('#sd-refresh')?.addEventListener('click', () => loadAndRender());
    hostEl.querySelector('#sd-toggle-courts')?.addEventListener('click', () => { state.showAllCourts = !state.showAllCourts; render(d); });
    hostEl.querySelectorAll('[data-sd-sort]').forEach((btn) => {
      btn.addEventListener('click', () => { state.sortBy = btn.dataset.sdSort; render(d); });
    });
  }

  await loadAndRender();
}
