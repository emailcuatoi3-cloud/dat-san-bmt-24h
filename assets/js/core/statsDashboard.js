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
    :root {
      --sd-surface: oklch(var(--background-100));
      --sd-surface-alt: oklch(var(--background-50));
      --sd-subbox-bg: oklch(var(--background-50) / 0.72);
      --sd-hover-bg: oklch(var(--background-200) / 0.45);
      --sd-border: oklch(var(--background-200));
      --sd-border-soft: oklch(var(--background-200) / 0.65);
      --sd-text: oklch(var(--foreground-900));
      --sd-heading: oklch(var(--foreground-950));
      --sd-label: oklch(var(--foreground-600));
      --sd-muted: oklch(var(--foreground-500));
      --sd-primary: #34d399;
      --sd-accent: #fb923c;
      --sd-grid-line: rgba(148, 163, 184, 0.16);
      --sd-axis-line: rgba(148, 163, 184, 0.3);
      --sd-dot-stroke: #0a1d19;
      --sd-bar-empty: rgba(148, 163, 184, 0.18);
      --sd-bar-mid: rgba(16, 185, 129, 0.5);
      --sd-prog-bg: oklch(var(--background-200));
      --sd-shadow: 0 4px 16px rgba(0, 0, 0, 0.24);
      --sd-menu-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);
      --sd-tt-bg: rgba(8, 26, 22, 0.96);
      --sd-tt-border: rgba(52, 211, 153, 0.4);
      --sd-kpi-mint-bg: rgba(11, 150, 100, 0.14);
      --sd-kpi-mint-bd: rgba(16, 185, 129, 0.32);
      --sd-kpi-mint-ico-bg: rgba(16, 185, 129, 0.22);
      --sd-kpi-mint-ico-fg: #34d399;
      --sd-kpi-blue-bg: rgba(59, 130, 246, 0.14);
      --sd-kpi-blue-bd: rgba(59, 130, 246, 0.32);
      --sd-kpi-blue-ico-bg: rgba(59, 130, 246, 0.22);
      --sd-kpi-blue-ico-fg: #60a5fa;
      --sd-kpi-orange-bg: rgba(255, 122, 65, 0.14);
      --sd-kpi-orange-bd: rgba(255, 122, 65, 0.32);
      --sd-kpi-orange-ico-bg: rgba(255, 122, 65, 0.22);
      --sd-kpi-orange-ico-fg: #fb923c;
      --sd-kpi-purple-bg: rgba(139, 92, 246, 0.14);
      --sd-kpi-purple-bd: rgba(139, 92, 246, 0.32);
      --sd-kpi-purple-ico-bg: rgba(139, 92, 246, 0.22);
      --sd-kpi-purple-ico-fg: #a78bfa;
      --sd-badge-ok-bg: rgba(16, 185, 129, 0.18);
      --sd-badge-ok-fg: #34d399;
      --sd-badge-warn-bg: rgba(245, 158, 11, 0.18);
      --sd-badge-warn-fg: #fbbf24;
      --sd-badge-orange-bg: rgba(255, 122, 65, 0.18);
      --sd-badge-orange-fg: #fb923c;
      --sd-sort-active-bg: rgba(16, 185, 129, 0.18);
      --sd-service-row-bg: rgba(11, 150, 100, 0.14);
      --sd-insight-bg: rgba(11, 150, 100, 0.14);
      --sd-insight-bd: rgba(16, 185, 129, 0.35);
    }

    html.light {
      --sd-surface: #ffffff;
      --sd-surface-alt: #f8fafc;
      --sd-subbox-bg: #f8fafc;
      --sd-hover-bg: #f5f8f7;
      --sd-border: #e5e7eb;
      --sd-border-soft: #f1f5f9;
      --sd-text: #172b24;
      --sd-heading: #041310;
      --sd-label: #475569;
      --sd-muted: #64748b;
      --sd-primary: #0b9664;
      --sd-accent: #ff7a41;
      --sd-grid-line: #e5e7eb;
      --sd-axis-line: #cbd5e1;
      --sd-dot-stroke: #ffffff;
      --sd-bar-empty: #e2e8f0;
      --sd-bar-mid: #6ee7b7;
      --sd-prog-bg: #e2e8f0;
      --sd-shadow: 0 1px 3px rgba(4, 19, 16, 0.04);
      --sd-menu-shadow: 0 10px 25px rgba(4, 19, 16, 0.12);
      --sd-tt-bg: rgba(255, 255, 255, 0.97);
      --sd-tt-border: #a7f3d0;
      --sd-kpi-mint-bg: #ecfdf5;
      --sd-kpi-mint-bd: #d1fae5;
      --sd-kpi-mint-ico-bg: #d1fae5;
      --sd-kpi-mint-ico-fg: #0b9664;
      --sd-kpi-blue-bg: #eff6ff;
      --sd-kpi-blue-bd: #dbeafe;
      --sd-kpi-blue-ico-bg: #dbeafe;
      --sd-kpi-blue-ico-fg: #2563eb;
      --sd-kpi-orange-bg: #fff7ed;
      --sd-kpi-orange-bd: #ffedd5;
      --sd-kpi-orange-ico-bg: #ffedd5;
      --sd-kpi-orange-ico-fg: #ff7a41;
      --sd-kpi-purple-bg: #f5f3ff;
      --sd-kpi-purple-bd: #ede9fe;
      --sd-kpi-purple-ico-bg: #ede9fe;
      --sd-kpi-purple-ico-fg: #7c3aed;
      --sd-badge-ok-bg: #d1fae5;
      --sd-badge-ok-fg: #0b9664;
      --sd-badge-warn-bg: #fef3c7;
      --sd-badge-warn-fg: #b45309;
      --sd-badge-orange-bg: #fff7ed;
      --sd-badge-orange-fg: #ff7a41;
      --sd-sort-active-bg: #ecfdf5;
      --sd-service-row-bg: #ecfdf5;
      --sd-insight-bg: #ecfdf5;
      --sd-insight-bd: #a7f3d0;
    }

    .sd-wrap { color: var(--sd-text); font-family: var(--font-body, Inter, sans-serif); }
    .sd-filter-bar { background: var(--sd-surface); border: 1px solid var(--sd-border); border-radius: 14px; padding: 12px 14px; box-shadow: var(--sd-shadow); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .sd-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .sd-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .sd-preset-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 8px; border: 1px solid var(--sd-border); background: var(--sd-surface-alt); color: var(--sd-label); font-size: 12px; font-weight: 600; cursor: pointer; transition: all .15s; }
    .sd-preset-btn:hover { background: var(--sd-hover-bg); border-color: var(--sd-primary); color: var(--sd-heading); }
    .sd-preset-btn.is-active { background: #0B9664; border-color: #0B9664; color: #fff; }
    .sd-select, .sd-date { border: 1px solid var(--sd-border); background: var(--sd-surface-alt); color: var(--sd-heading); border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: 500; }
    .sd-btn-export { display: inline-flex; align-items: center; gap: 6px; background: #0B9664; color: #fff; border: 0; border-radius: 8px; padding: 7px 13px; font-size: 12px; font-weight: 700; cursor: pointer; transition: background .15s; }
    .sd-btn-export:hover { background: #097d53; }
    .sd-btn-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--sd-border); background: var(--sd-surface-alt); color: var(--sd-label); cursor: pointer; transition: all .15s; }
    .sd-btn-icon:hover { border-color: var(--sd-primary); color: var(--sd-primary); }
    .sd-exp-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 40; width: 178px; background: var(--sd-surface); border: 1px solid var(--sd-border); border-radius: 12px; padding: 6px 0; box-shadow: var(--sd-menu-shadow); }
    .sd-exp-item { width: 100%; display: flex; align-items: center; gap: 9px; padding: 8px 14px; font-size: 12px; font-weight: 600; color: var(--sd-text); background: transparent; border: 0; text-align: left; cursor: pointer; }
    .sd-exp-item:hover { background: var(--sd-hover-bg); }

    .sd-kpi-grid { margin-top: 16px; display: grid; grid-template-columns: repeat(1, minmax(0, 1fr)); gap: 14px; }
    @media (min-width: 640px) { .sd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 1200px) { .sd-kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .sd-kpi-card { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-radius: 16px; padding: 16px; transition: transform .15s, box-shadow .15s; }
    .sd-kpi-card:hover { transform: translateY(-2px); box-shadow: var(--sd-shadow); }
    .sd-kpi-mint { background: var(--sd-kpi-mint-bg); border: 1px solid var(--sd-kpi-mint-bd); }
    .sd-kpi-blue { background: var(--sd-kpi-blue-bg); border: 1px solid var(--sd-kpi-blue-bd); }
    .sd-kpi-orange { background: var(--sd-kpi-orange-bg); border: 1px solid var(--sd-kpi-orange-bd); }
    .sd-kpi-purple { background: var(--sd-kpi-purple-bg); border: 1px solid var(--sd-kpi-purple-bd); }
    .sd-kpi-ico { width: 46px; height: 46px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 20px; }

    .sd-card { background: var(--sd-surface); border: 1px solid var(--sd-border); border-radius: 16px; padding: 18px; box-shadow: var(--sd-shadow); }
    .sd-mid-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 1024px) { .sd-mid-grid { grid-template-columns: minmax(0, 1.68fr) minmax(0, 1fr); } }

    .sd-bot-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 768px) { .sd-bot-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 768px) and (max-width: 1179px) { .sd-bot-grid > :last-child { grid-column: 1 / -1; } }
    @media (min-width: 1180px) { .sd-bot-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr) minmax(0, 1.42fr); } }
    .sd-peak-list { margin-top: 10px; display: flex; flex-direction: column; gap: 4px; }
    .sd-peak-row { display: grid; grid-template-columns: 58px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 5px 8px; border-radius: 9px; border: 1px solid transparent; transition: background .15s, border-color .15s; }
    .sd-peak-row:hover { background: var(--sd-hover-bg); }
    .sd-peak-row.is-peak { background: var(--sd-kpi-mint-bg); border-color: var(--sd-kpi-mint-bd); }
    .sd-peak-track { position: relative; height: 9px; border-radius: 9999px; background: var(--sd-bar-empty); overflow: hidden; }
    .sd-peak-fill { height: 100%; border-radius: 9999px; transition: width .35s ease; }

    .sd-detail-grid { margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @media (min-width: 1024px) { .sd-detail-grid { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 0.85fr); } }

    .sd-seg { display: inline-flex; background: var(--sd-surface-alt); border: 1px solid var(--sd-border); border-radius: 8px; padding: 2px; gap: 2px; }
    .sd-seg-btn { border: 0; background: transparent; color: var(--sd-muted); font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; cursor: pointer; }
    .sd-seg-btn.is-active { background: #0B9664; color: #fff; }
    .sd-subbox { background: var(--sd-subbox-bg); border: 1px solid var(--sd-border-soft); border-radius: 12px; padding: 11px; text-align: center; }
    .sd-prog { height: 6px; border-radius: 9999px; background: var(--sd-prog-bg); overflow: hidden; margin-top: 8px; }
    .sd-table-wrap { overflow-x: auto; }
    .sd-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .sd-table th { background: var(--sd-surface-alt); color: var(--sd-muted); font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 9px 12px; text-align: left; border-bottom: 1px solid var(--sd-border); }
    .sd-table td { padding: 9px 12px; border-bottom: 1px solid var(--sd-border-soft); color: var(--sd-text); }
    .sd-table tr:hover td { background: var(--sd-hover-bg); }
    .sd-tt { position: absolute; right: 8px; top: 0; z-index: 25; background: var(--sd-tt-bg); border: 1px solid var(--sd-tt-border); border-radius: 10px; padding: 8px 12px; font-size: 12px; box-shadow: var(--sd-menu-shadow); pointer-events: none; }
    .sd-row-soft { background: var(--sd-subbox-bg); border: 1px solid var(--sd-border-soft); border-radius: 8px; padding: 7px 10px; }
    .sd-svg-grid { stroke: var(--sd-grid-line); }
    .sd-svg-axis { stroke: var(--sd-axis-line); }
    .sd-svg-label { fill: var(--sd-muted); }
    .sd-svg-heading { fill: var(--sd-heading); }
    .sd-svg-dot { stroke: var(--sd-dot-stroke); }
  `;
  document.head.appendChild(st);
}

function trendText(cur, prev, isPoints = false) {
  if (!prev && !cur) return '<span style="color:var(--sd-muted);font-size:11px;font-weight:500">0% so với kỳ trước</span>';
  if (!prev) return '<span style="color:var(--sd-primary);font-size:11px;font-weight:600">↑ Dữ liệu mới trong kỳ</span>';
  const diff = isPoints ? Number((cur - prev).toFixed(1)) : Number((((cur - prev) / prev) * 100).toFixed(1));
  const up = diff >= 0;
  return `<span style="color:${up ? 'var(--sd-primary)' : 'var(--sd-accent)'};font-size:11px;font-weight:700">${up ? '↑' : '↓'} ${Math.abs(diff)}%</span> <span style="color:var(--sd-muted);font-size:11px">so với kỳ trước</span>`;
}

/** Biểu đồ 2 đường cong mượt (Bóng đá #0B9664 & Cầu lông #FF7A41) giống hình mẫu */
function buildSportAreaChart(series) {
  if (!series.length) return '<p style="padding:48px 0;text-align:center;color:var(--sd-muted);font-size:13px">Không có dữ liệu trong khoảng thời gian này.</p>';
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
    return `<line class="sd-svg-grid" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E5E7EB" stroke-dasharray="4 4"/>
      <text class="sd-svg-label" x="${padL - 8}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="#64748B">${shortMoney(Math.round(maxVal * r))}</text>`;
  }).join('') + `<line class="sd-svg-axis" x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#CBD5E1"/>`;

  const points = series.map((s, i) => {
    const [fx, fy] = fbPts[i];
    const [bx, by] = bmPts[i];
    const show = i === 0 || i === series.length - 1 || i % labelEvery === 0;
    return `<g data-sd-idx="${i}" style="cursor:pointer">
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="14" fill="transparent"/>
      <circle class="sd-svg-dot" cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="4" fill="#0B9664" stroke="#ffffff" stroke-width="1.8"/>
      <circle class="sd-svg-dot" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" fill="#FF7A41" stroke="#ffffff" stroke-width="1.8"/>
      ${show ? `<text class="sd-svg-label" x="${fx.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#64748B">${esc(s.label)}</text>` : ''}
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
  }).join('') : `<circle class="sd-svg-grid" cx="65" cy="65" r="${R}" fill="transparent" stroke="#e2e8f0" stroke-width="20"/>`;

  return {
    total,
    items,
    svg: `<svg viewBox="0 0 130 130" style="width:136px;height:136px;flex-shrink:0">
      ${segments}
      <text class="sd-svg-heading" x="65" y="63" text-anchor="middle" font-size="20" font-weight="800" fill="#041310">${total}</text>
      <text class="sd-svg-label" x="65" y="79" text-anchor="middle" font-size="11" fill="#64748b">Đơn</text>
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
  const mountToken = (hostEl.__sdToken = (hostEl.__sdToken || 0) + 1);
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
  let reqSeq = 0;

  async function loadAndRender() {
    if (hostEl.__sdToken !== mountToken) return;
    const myReq = ++reqSeq;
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
      if (hostEl.__sdToken !== mountToken || myReq !== reqSeq) return;
      render(data);
    } catch (e) {
      if (hostEl.__sdToken !== mountToken || myReq !== reqSeq) return;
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
    const totalPeak = d.peakHours.reduce((sum, p) => sum + Number(p.count || 0), 0);
    const maxPeak = Math.max(0, ...d.peakHours.map((p) => Number(p.count || 0)));
    const peakSorted = [...d.peakHours].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));
    const busiestSlot = maxPeak > 0 ? peakSorted[0] : null;
    const peakShare = totalPeak > 0 && busiestSlot ? Math.round((Number(busiestSlot.count || 0) / totalPeak) * 100) : 0;
    const formatPeakSlot = (label) => {
      const m = String(label || '').match(/(\d{2}):\d{2}\D+(\d{2}):\d{2}/);
      return m ? `${m[1]}h–${m[2]}h` : esc(label || '—');
    };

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
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sd-muted)">
              <span>Cơ sở:</span>
              <select id="sd-owner" class="sd-select">
                <option value="0">Tất cả cơ sở</option>
                ${d.filters.facilities.map((f) => `<option value="${f.id}" ${state.ownerId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
              </select>
            </label>` : `
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sd-muted)">
              <span>Cơ sở / Sân:</span>
              <select id="sd-court" class="sd-select">
                <option value="">Tất cả sân</option>
                ${d.filters.courts.map((c) => `<option value="${esc(c.id)}" ${state.courtId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </label>`}

          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sd-muted)">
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
              <button type="button" id="sd-exp-excel" class="sd-exp-item"><i class="ri-file-excel-2-fill" style="color:var(--sd-primary);font-size:15px"></i>Xuất Excel</button>
              <button type="button" id="sd-exp-csv" class="sd-exp-item"><i class="ri-file-list-3-line" style="color:var(--sd-muted);font-size:15px"></i>Xuất CSV</button>
              <button type="button" id="sd-exp-png" class="sd-exp-item"><i class="ri-image-line" style="color:var(--sd-primary);font-size:15px"></i>Ảnh biểu đồ PNG</button>
            </div>
          </div>
        </div>

        ${state.preset === 'custom' ? `
          <form id="sd-custom-form" style="width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px solid var(--sd-border-soft);padding-top:10px;font-size:12px">
            <span style="font-weight:600;color:var(--sd-muted)">Khoảng ngày:</span>
            <input type="date" id="sd-from" value="${esc(state.from || r.from)}" class="sd-date">
            <span>→</span>
            <input type="date" id="sd-to" value="${esc(state.to || r.to)}" class="sd-date">
            <button type="submit" class="sd-preset-btn is-active">Áp dụng</button>
            <button type="button" id="sd-reset" class="sd-preset-btn">Đặt lại</button>
          </form>` : ''}
      </div>

      <!-- 4 KPI cards -->
      <div class="sd-kpi-grid">
        <div class="sd-kpi-card sd-kpi-mint" title="Tổng giá trị các đơn đã xác nhận & hoàn thành">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:var(--sd-kpi-mint-ico-bg);color:var(--sd-kpi-mint-ico-fg)"><i class="ri-coin-line"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)">Tổng doanh thu</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:var(--sd-heading)">${money(kpi.revenue)}</p>
              <p style="margin-top:2px">${trendText(kpi.revenue, kpi.prevRevenue)}</p>
            </div>
          </div>
          ${miniBars('var(--sd-kpi-mint-ico-fg)')}
        </div>

        <div class="sd-kpi-card sd-kpi-blue">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:var(--sd-kpi-blue-ico-bg);color:var(--sd-kpi-blue-ico-fg)"><i class="ri-calendar-check-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)">Tổng đơn đặt</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:var(--sd-heading)">${kpi.totalOrders} đơn</p>
              <p style="margin-top:2px">${trendText(kpi.bookings, kpi.prevBookings)}</p>
            </div>
          </div>
          ${miniBars('var(--sd-kpi-blue-ico-fg)')}
        </div>

        <div class="sd-kpi-card sd-kpi-orange" title="Tổng giờ đã đặt / Tổng giờ mở cửa khả dụng">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:var(--sd-kpi-orange-ico-bg);color:var(--sd-kpi-orange-ico-fg)"><i class="ri-pie-chart-2-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)">Tỷ lệ lấp đầy sân</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:var(--sd-heading)">${kpi.occupancy}%</p>
              <p style="margin-top:2px">${trendText(kpi.occupancy, kpi.prevOccupancy, true)}</p>
            </div>
          </div>
          ${miniBars('var(--sd-kpi-orange-ico-fg)')}
        </div>

        <div class="sd-kpi-card sd-kpi-purple">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="sd-kpi-ico" style="background:var(--sd-kpi-purple-ico-bg);color:var(--sd-kpi-purple-ico-fg)"><i class="ri-group-fill"></i></span>
            <div>
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)">Khách hàng</p>
              <p class="font-heading" style="margin-top:2px;font-size:20px;font-weight:800;color:var(--sd-heading)">${kpi.customers} khách</p>
              <p style="margin-top:2px;font-size:11px;font-weight:700;color:var(--sd-primary)">↑ ${kpi.newCustomers} <span style="font-weight:500;color:var(--sd-muted)">khách mới</span></p>
            </div>
          </div>
          ${miniBars('var(--sd-kpi-purple-ico-fg)')}
        </div>
      </div>

      <!-- Hàng giữa: Doanh thu Bóng đá & Cầu lông + Trạng thái đơn đặt Donut -->
      <div class="sd-mid-grid">
        <section class="sd-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
            <div>
              <h3 class="font-heading" style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:var(--sd-heading)">
                <i class="ri-bar-chart-grouped-fill" style="color:var(--sd-primary)"></i> Doanh thu theo thời gian (Bóng đá &amp; Cầu lông)
              </h3>
              <p style="font-size:11px;color:var(--sd-muted);margin-top:2px">Tách riêng 2 bộ môn · Di chuột lên điểm dữ liệu để xem chi tiết</p>
            </div>
            <div class="sd-seg">
              ${[['7d', 'Ngày'], ['30d', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']].map(([pk, pl]) =>
                `<button type="button" data-sd-preset="${pk}" class="sd-seg-btn ${state.preset === pk ? 'is-active' : ''}">${pl}</button>`
              ).join('')}
            </div>
          </div>
          <div style="margin-top:10px;display:flex;align-items:center;justify-content:flex-end;gap:16px;font-size:12px;font-weight:600;color:var(--sd-label)">
            <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:9999px;background:#0B9664;display:inline-block"></span>Bóng đá</span>
            <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:9999px;background:#FF7A41;display:inline-block"></span>Cầu lông</span>
          </div>
          <div style="position:relative;margin-top:4px">
            <div id="sd-tt" class="sd-tt hidden">
              <p id="sd-tt-lbl" style="font-weight:700;color:var(--sd-heading)"></p>
              <p id="sd-tt-cur" style="font-weight:700;color:var(--sd-primary);margin-top:2px"></p>
              <p id="sd-tt-prev" style="font-size:11px;color:var(--sd-muted);margin-top:1px"></p>
            </div>
            ${buildSportAreaChart(d.series)}
          </div>
        </section>

        <section class="sd-card">
          <h3 class="font-heading" style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:var(--sd-heading)">
            <i class="ri-line-chart-line" style="color:var(--sd-primary)"></i> Trạng thái đơn đặt
          </h3>
          <div style="margin-top:18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:18px">
            ${donut.svg}
            <ul style="flex:1;min-width:155px;display:flex;flex-direction:column;gap:9px;font-size:12px">
              ${donut.items.map(([k, lb, col]) => {
                const cnt = d.statuses[k] || 0;
                const pct = donut.total ? ((cnt / donut.total) * 100).toFixed(1) : '0.0';
                return `<li>
                  <a href="${bookingsUrl}" style="display:flex;align-items:center;justify-content:space-between;color:var(--sd-label)">
                    <span style="display:inline-flex;align-items:center;gap:8px"><span style="width:9px;height:9px;border-radius:9999px;background:${col};display:inline-block"></span>${lb}</span>
                    <b style="color:var(--sd-heading)">${pct}%</b>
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
            <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:var(--sd-heading)"><i class="ri-bar-chart-2-line" style="color:var(--sd-primary)"></i> Tỷ lệ sử dụng sân</h3>
            <span style="font-size:12px;font-weight:700;color:var(--sd-primary)">Tổng: ${kpi.occupancy}%</span>
          </div>
          <div style="margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
            <div class="sd-subbox">
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)"><i class="ri-football-line" style="color:var(--sd-primary);margin-right:4px"></i>Bóng đá</p>
              <p class="font-heading" style="margin-top:4px;font-size:18px;font-weight:800;color:var(--sd-heading)">${fb.occupancy}%</p>
              <div class="sd-prog"><div style="height:100%;border-radius:9999px;background:#0B9664;width:${Math.min(100, fb.occupancy)}%"></div></div>
              <p style="margin-top:6px;font-size:10px;color:var(--sd-muted)">${fb.bookings} đơn · ${shortMoney(fb.revenue)}</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:12px;font-weight:600;color:var(--sd-label)"><i class="ri-ping-pong-line" style="color:var(--sd-accent);margin-right:4px"></i>Cầu lông</p>
              <p class="font-heading" style="margin-top:4px;font-size:18px;font-weight:800;color:var(--sd-heading)">${bm.occupancy}%</p>
              <div class="sd-prog"><div style="height:100%;border-radius:9999px;background:#FF7A41;width:${Math.min(100, bm.occupancy)}%"></div></div>
              <p style="margin-top:6px;font-size:10px;color:var(--sd-muted)">${bm.bookings} đơn · ${shortMoney(bm.revenue)}</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:11px;color:var(--sd-muted)"><i class="ri-time-line" style="color:var(--sd-primary);margin-right:4px"></i>Giờ đã đặt</p>
              <p class="font-heading" style="margin-top:3px;font-size:16px;font-weight:800;color:var(--sd-heading)">${kpi.bookedHours}h</p>
            </div>
            <div class="sd-subbox">
              <p style="font-size:11px;color:var(--sd-muted)"><i class="ri-calendar-2-line" style="color:var(--sd-muted);margin-right:4px"></i>Giờ trống</p>
              <p class="font-heading" style="margin-top:3px;font-size:16px;font-weight:800;color:var(--sd-heading)">${freeHours}h</p>
            </div>
          </div>
        </section>

        <section class="sd-card" style="display:flex;flex-direction:column">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:var(--sd-heading)"><i class="ri-time-line" style="color:var(--sd-primary)"></i> Khung giờ đông khách</h3>
            ${busiestSlot
              ? `<span style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;background:var(--sd-badge-ok-bg);color:var(--sd-badge-ok-fg);padding:2px 9px;font-size:11px;font-weight:700;white-space:nowrap"><i class="ri-fire-fill"></i>Cao điểm: ${formatPeakSlot(busiestSlot.label)}</span>`
              : '<span style="font-size:11px;font-weight:600;color:var(--sd-muted)">Chưa có lượt đặt</span>'}
          </div>
          <p style="margin-top:3px;font-size:11px;color:var(--sd-muted)">${totalPeak > 0 ? `Tổng ${totalPeak.toLocaleString('vi-VN')} lượt · Đỉnh ${busiestSlot.count} lượt (${peakShare}%)` : 'Phân bổ mật độ đặt sân theo khung 2 giờ'}</p>
          ${d.peakHours.length ? `
            <div class="sd-peak-list">
              ${d.peakHours.map((ph) => {
                const cnt = Number(ph.count || 0);
                const isPeak = maxPeak > 0 && cnt === maxPeak;
                const ratio = maxPeak > 0 ? cnt / maxPeak : 0;
                const wPct = cnt > 0 ? Math.max(5, Math.round(ratio * 100)) : 0;
                const sharePct = totalPeak > 0 ? Math.round((cnt / totalPeak) * 100) : 0;
                const barBg = isPeak ? 'linear-gradient(90deg, #0B9664, #10b981)' : (ratio >= 0.65 ? 'var(--sd-primary)' : 'var(--sd-bar-mid)');
                return `<div class="sd-peak-row ${isPeak ? 'is-peak' : ''}" title="${esc(ph.label)}: ${cnt} lượt (${sharePct}%)">
                  <span style="font-size:12px;font-weight:${isPeak ? '700' : '600'};color:${isPeak ? 'var(--sd-heading)' : (cnt > 0 ? 'var(--sd-label)' : 'var(--sd-muted)')};font-variant-numeric:tabular-nums;white-space:nowrap">${formatPeakSlot(ph.label)}</span>
                  <div class="sd-peak-track">
                    ${cnt > 0 ? `<div class="sd-peak-fill" style="width:${wPct}%;background:${barBg}"></div>` : ''}
                  </div>
                  <div style="display:flex;align-items:baseline;justify-content:flex-end;gap:5px;font-variant-numeric:tabular-nums;white-space:nowrap">
                    <b style="font-size:12px;color:${isPeak ? 'var(--sd-primary)' : (cnt > 0 ? 'var(--sd-heading)' : 'var(--sd-muted)')}">${cnt}</b>
                    <span style="font-size:10px;color:var(--sd-muted);min-width:28px;text-align:right">${cnt > 0 ? `${sharePct}%` : '—'}</span>
                  </div>
                </div>`;
              }).join('')}
            </div>` : '<p style="padding:36px 0;text-align:center;font-size:12px;color:var(--sd-muted)">Chưa có dữ liệu khung giờ.</p>'}
        </section>

        <section class="sd-card" style="padding:0;overflow:hidden">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--sd-border-soft)">
            <h3 class="font-heading" style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:var(--sd-heading)"><i class="ri-trophy-fill" style="color:#F59E0B"></i> Top sân hoạt động tốt</h3>
            <div style="display:flex;align-items:center;gap:6px;font-size:11px">
              ${[['revenue', 'Doanh thu'], ['bookings', 'Đơn'], ['occupancy', 'Lấp đầy']].map(([sk, lb]) =>
                `<button type="button" data-sd-sort="${sk}" style="cursor:pointer;border:0;border-radius:5px;padding:3px 7px;font-weight:600;background:${state.sortBy === sk ? 'var(--sd-sort-active-bg)' : 'transparent'};color:${state.sortBy === sk ? 'var(--sd-primary)' : 'var(--sd-muted)'}">${lb}</button>`
              ).join('')}
              ${sortedCourts.length > 5 ? `<button type="button" id="sd-toggle-courts" style="cursor:pointer;border:0;background:transparent;font-weight:700;color:var(--sd-primary)">${state.showAllCourts ? 'Thu gọn' : 'Xem tất cả →'}</button>` : ''}
            </div>
          </div>
          <div class="sd-table-wrap">
            <table class="sd-table" style="min-width:440px">
              <thead><tr><th>Tên sân</th><th>Cơ sở</th><th style="text-align:right">Số đơn</th><th style="text-align:right">Doanh thu</th><th style="text-align:right">Lấp đầy</th></tr></thead>
              <tbody>
                ${(state.showAllCourts ? sortedCourts : sortedCourts.slice(0, 5)).map((c, idx) => `
                  <tr>
                    <td style="font-weight:600;color:var(--sd-heading)">${idx + 1}. ${esc(c.name)}</td>
                    <td style="color:var(--sd-muted)">${esc(c.ownerName)}</td>
                    <td style="text-align:right">${c.bookings}</td>
                    <td style="text-align:right;font-weight:700;color:var(--sd-heading)">${money(c.revenue)}</td>
                    <td style="text-align:right"><span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${c.occupancy >= 50 ? 'var(--sd-badge-ok-bg)' : 'var(--sd-badge-warn-bg)'};color:${c.occupancy >= 50 ? 'var(--sd-badge-ok-fg)' : 'var(--sd-badge-warn-fg)'}">${c.occupancy}%</span></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- Hàng 4: Tiền cọc & Thanh toán + Khách hàng + Đơn hủy & Dịch vụ -->
      <div class="sd-detail-grid">
        <section class="sd-card">
          <h3 class="font-heading" style="font-size:14px;font-weight:700;color:var(--sd-heading)">Tiền cọc &amp; Thanh toán</h3>
          <div style="margin-top:12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">
            ${[
              ['Đã thu đủ', money(dep.paidTotal), 'var(--sd-primary)'],
              ['Cọc đã nhận', money(dep.depositPaid), 'var(--sd-primary)'],
              ['Cọc chờ duyệt', money(dep.depositClaimed), 'var(--sd-accent)'],
              ['Còn phải thu', money(dep.remainingCollectible), 'var(--sd-heading)'],
              ['Hoàn cọc (' + dep.refundCount + ')', money(dep.refundedTotal), 'var(--sd-label)'],
              ['Giao dịch', dep.txCount, 'var(--sd-heading)'],
            ].map(([lb, val, col]) => `<div class="sd-subbox" style="text-align:left"><p style="font-size:11px;color:var(--sd-muted)">${lb}</p><p class="font-heading" style="margin-top:3px;font-size:14px;font-weight:800;color:${col}">${val}</p></div>`).join('')}
          </div>
        </section>

        <section class="sd-card">
          <h3 class="font-heading" style="font-size:14px;font-weight:700;color:var(--sd-heading)">Khách hàng nổi bật (${kpi.newCustomers} mới / ${kpi.returningCustomers} quay lại)</h3>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            ${d.topCustomers.slice(0, 4).map((cu, i) => `
              <div class="sd-row-soft" style="display:flex;align-items:center;justify-content:space-between;font-size:12px">
                <span style="font-weight:600;color:var(--sd-heading)">${i + 1}. ${esc(cu.name)} <span style="color:var(--sd-muted);font-weight:400">(${cu.bookings} lượt)</span></span>
                <b style="color:var(--sd-primary)">${money(cu.spend)}</b>
              </div>`).join('') || '<p style="padding:16px 0;font-size:12px;color:var(--sd-muted)">Chưa có khách trong kỳ.</p>'}
          </div>
        </section>

        <section class="sd-card">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <h3 class="font-heading" style="font-size:14px;font-weight:700;color:var(--sd-heading)">Đơn hủy &amp; Dịch vụ</h3>
            <span style="border-radius:9999px;background:var(--sd-badge-orange-bg);color:var(--sd-badge-orange-fg);padding:2px 8px;font-size:11px;font-weight:700">Hủy ${d.cancellations.total} (${d.cancellations.rate}%)</span>
          </div>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px;font-size:12px">
            ${d.cancellations.reasons.slice(0, 2).map((rs) => `<p class="sd-row-soft" style="padding:6px 9px;color:var(--sd-label)">• ${esc(rs.reason)} (<b style="color:var(--sd-heading)">${rs.count}</b>)</p>`).join('')}
            ${d.services.length ? d.services.slice(0, 2).map((sv) => `<p style="display:flex;justify-content:space-between;background:var(--sd-service-row-bg);border-radius:6px;padding:6px 9px;color:var(--sd-text)"><span>${esc(sv.name)} (${sv.qty})</span><b style="color:var(--sd-primary)">${money(sv.revenue)}</b></p>`).join('') : '<p style="font-size:11px;color:var(--sd-muted)">Chưa có dịch vụ bán kèm phát sinh.</p>'}
          </div>
        </section>
      </div>

      ${d.insights.length ? `
        <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px">
          ${d.insights.map((ins) => `<span style="display:inline-flex;align-items:center;gap:6px;border-radius:9999px;border:1px solid var(--sd-insight-bd);background:var(--sd-insight-bg);padding:5px 12px;font-size:12px;font-weight:500;color:var(--sd-heading)"><i class="${ins.icon}" style="color:var(--sd-primary)"></i>${esc(ins.text)}</span>`).join('')}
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
