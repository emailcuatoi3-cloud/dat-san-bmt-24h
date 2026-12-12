/**
 * Kênh chủ sân — nhóm KINH DOANH: báo cáo, khách hàng, dịch vụ bán kèm, khuyến mãi, tiền cọc.
 */
import { api, esc, toast, confirmBox, setBusy, formData, on, statusBadge, emptyState, loadingBlock, errorBlock, formatDateTime, downloadCsv } from '../core/ui.js?v=20261123_04';
import { mountStatsDashboard } from '../core/statsDashboard.js?v=20261212_01';
import { describeDiscount, describeConditions, promotionState, WEEKDAY_SHORT } from '../lib/promotions.js';
import { hoursForDate, toMinutes } from '../lib/openingHours.js';
import {
  S, APP, TODAY, main, actions, BTN, BTN_OUT, BTN_SM, BTN_SM_PRI, BTN_SM_DANGER, INPUT, LABEL, CARD,
  chip, statCard, sectionTitle, modal, slotText, dateText, money, isActive, addDays, phoneKey, sourceBadge,
} from './owner-shared.js?v=20261204_01';
import { openBookingDetail, openRefundModal } from './owner-ops.js?v=20261208_08';

const table = (head, rows, min = 640) =>
  `<div class="overflow-x-auto"><table class="w-full text-sm" style="min-width:${min}px"><thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500"><tr>${head.map((h) => `<th class="px-4 py-3 ${h.startsWith('>') ? 'text-right' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody class="divide-y divide-background-200">${rows}</tbody></table></div>`;

// =====================================================================
// BÁO CÁO DOANH THU
// =====================================================================

export function renderReports() {
  mountStatsDashboard({
    hostEl: main(),
    actionsEl: actions(),
    apiSource: 'owner',
    mode: 'owner',
    bookingsUrl: '?tab=bookings',
  });
}

// =====================================================================
// KHÁCH HÀNG
// =====================================================================

const cf = { filter: 'all', sort: 'spend', q: '' };

function groupCustomers() {
  const map = new Map();
  S.bookings.forEach((b) => {
    const key = phoneKey(b.customerPhone) || b.customerName.toLowerCase();
    if (!map.has(key)) map.set(key, { key, name: b.customerName, phone: b.customerPhone, list: [] });
    map.get(key).list.push(b);
  });
  return [...map.values()].map((c) => {
    const live = c.list.filter((b) => isActive(b));
    return {
      ...c,
      visits: live.length,
      spend: live.filter((b) => b.status !== 'pending').reduce((s, b) => s + b.totalPrice, 0),
      cancelled: c.list.length - live.length,
      last: c.list.map((b) => b.date).sort().pop(),
      courts: [...new Set(c.list.map((b) => b.courtName))],
    };
  });
}

export function renderCustomers() {
  const all = groupCustomers();
  const q = cf.q.toLowerCase();
  const filters = [['all', 'Tất cả', () => true], ['regular', 'Khách quen', (c) => c.visits >= 3], ['new', 'Mới 1 lượt', (c) => c.visits === 1], ['cancel', 'Từng huỷ', (c) => c.cancelled > 0]];
  const fn = filters.find((f) => f[0] === cf.filter)[2];
  const sorters = { spend: (a, b) => b.spend - a.spend, visits: (a, b) => b.visits - a.visits, recent: (a, b) => (b.last || '').localeCompare(a.last || ''), name: (a, b) => a.name.localeCompare(b.name, 'vi') };
  const list = all.filter(fn).filter((c) => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q)).sort(sorters[cf.sort]);

  actions().innerHTML = `<button type="button" id="cu-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line"></i>Xuất danh sách</button>`;
  actions().querySelector('#cu-csv').onclick = () => downloadCsv([['Khách hàng', 'Số điện thoại', 'Số lượt chơi', 'Tổng chi tiêu (VND)', 'Lượt hủy', 'Lần gần nhất', 'Sân đã chơi'], ...list.map((c) => [c.name, c.phone, c.visits, c.spend, c.cancelled, c.last, c.courts.join('; ')])], `khach-hang-${TODAY}.csv`);

  main().innerHTML = `
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-group-line', 'Tổng khách', all.length)}
    ${statCard('ri-vip-crown-line', 'Khách quen (≥3 lượt)', all.filter((c) => c.visits >= 3).length, '', 'accent')}
    ${statCard('ri-user-add-line', 'Khách mới 1 lượt', all.filter((c) => c.visits === 1).length, '', 'secondary')}
    ${statCard('ri-money-dollar-circle-line', 'Chi tiêu TB / khách', money(all.length ? Math.round(all.reduce((s, c) => s + c.spend, 0) / all.length) : 0), '', 'neutral')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${filters.map(([k, l, f]) => `<button type="button" data-cf="${k}" class="${chip(cf.filter === k)}">${l}<span class="opacity-75">${all.filter(f).length}</span></button>`).join('')}</div>
  <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px]"><input id="cu-q" value="${esc(cf.q)}" class="${INPUT}" placeholder="Tìm tên hoặc số điện thoại..."><select id="cu-sort" class="${INPUT}">${[['spend', 'Chi tiêu nhiều nhất'], ['visits', 'Chơi nhiều nhất'], ['recent', 'Mới chơi gần đây'], ['name', 'Tên A → Z']].map(([v, l]) => `<option value="${v}" ${cf.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Khách hàng', '>Lượt chơi', '>Chi tiêu', '>Hủy', 'Gần nhất', '>Liên hệ'], list.map((c) => `<tr data-cu="${esc(c.key)}" class="cursor-pointer hover:bg-background-50">
    <td class="px-4 py-3"><div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700">${esc(c.name.split(' ').slice(-1)[0].slice(0, 2).toUpperCase())}</span><div><p class="font-semibold">${esc(c.name)} ${c.visits >= 3 ? '<i class="ri-vip-crown-fill text-accent-500"></i>' : ''}</p><p class="text-xs text-foreground-500">${esc(c.phone || '—')}</p></div></div></td>
    <td class="px-4 py-3 text-right font-semibold">${c.visits}</td><td class="px-4 py-3 text-right font-semibold text-primary-700">${money(c.spend)}</td><td class="px-4 py-3 text-right ${c.cancelled ? 'text-accent-700' : ''}">${c.cancelled}</td><td class="px-4 py-3">${dateText(c.last)}</td>
    <td class="px-4 py-3"><div class="flex justify-end gap-1.5">${c.phone ? `<a href="tel:${esc(phoneKey(c.phone))}" data-stop class="${BTN_SM}"><i class="ri-phone-line"></i>Gọi</a><a href="https://zalo.me/${esc(phoneKey(c.phone))}" target="_blank" data-stop class="${BTN_SM}">Zalo</a>` : ''}</div></td></tr>`).join(''), 760)
      : `<div class="p-4">${emptyState('ri-group-line', 'Không có khách phù hợp')}</div>`}</div>`;

  const root = main();
  on(root, 'click', '[data-cf]', (e, el) => { cf.filter = el.dataset.cf; renderCustomers(); });
  root.querySelector('#cu-q').addEventListener('change', (e) => { cf.q = e.target.value; renderCustomers(); });
  root.querySelector('#cu-sort').addEventListener('change', (e) => { cf.sort = e.target.value; renderCustomers(); });
  on(root, 'click', '[data-cu]', (e, el) => {
    if (e.target.closest('[data-stop]')) return;
    const c = all.find((x) => x.key === el.dataset.cu);
    const m = modal(
      esc(c.name),
      `<div class="grid grid-cols-3 gap-2 text-center text-xs"><div class="rounded-md bg-background-100 py-2"><p class="text-lg font-bold">${c.visits}</p>Lượt chơi</div><div class="rounded-md bg-primary-50 py-2 text-primary-800"><p class="text-lg font-bold">${money(c.spend)}</p>Chi tiêu</div><div class="rounded-md bg-accent-50 py-2 text-accent-800"><p class="text-lg font-bold">${c.cancelled}</p>Lượt hủy</div></div>
       <p class="mt-3 text-sm"><i class="ri-phone-line text-primary-600"></i> ${esc(c.phone || 'Chưa có số')}</p>
       <p class="mt-4 text-xs font-bold uppercase tracking-wide text-foreground-500">Lịch sử đặt sân</p>
       <div class="mt-2 divide-y divide-background-200 rounded-md border border-background-200">${c.list.sort((a, b) => b.date.localeCompare(a.date)).map((b) => `<button type="button" data-bk="${b.id}" class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-background-50"><div><p class="text-sm font-medium">${esc(b.courtName)}</p><p class="text-xs text-foreground-500">${dateText(b.date)} · ${slotText(b)} · ${money(b.totalPrice)}</p></div>${statusBadge(b.status)}</button>`).join('')}</div>`,
      c.phone ? `<a href="https://zalo.me/${esc(phoneKey(c.phone))}" target="_blank" class="${BTN_OUT}">Nhắn Zalo</a><a href="tel:${esc(phoneKey(c.phone))}" class="${BTN}"><i class="ri-phone-line"></i>Gọi khách</a>` : '',
      'max-w-xl',
    );
    on(m.el, 'click', '[data-bk]', (ev, b) => { m.close(); openBookingDetail(S.bookings.find((x) => x.id === b.dataset.bk)); });
  });
}

// =====================================================================
// DỊCH VỤ BÁN KÈM
// =====================================================================

const CATS = { drink: ['Nước uống', 'ri-cup-line'], rental: ['Cho thuê dụng cụ', 'ri-football-line'], food: ['Đồ ăn nhẹ', 'ri-cake-3-line'], other: ['Khác', 'ri-more-line'] };
const LOW_STOCK = 5;
const sv = { cat: 'all', list: null };

function serviceForm(item = null) {
  const s = item || { category: 'drink', sport: 'all', courtIds: [], unit: 'chai', price: 0, stock: 0, active: true, showOnBooking: true, hasVariants: false, attributesSchema: [], variants: [], isShared: false, isMine: true };
  let variants = Array.isArray(s.variants) ? JSON.parse(JSON.stringify(s.variants)) : [];
  let selectedCourts = Array.isArray(s.courtIds) ? [...s.courtIds] : [];
  const initSchema = Array.isArray(s.attributesSchema) ? s.attributesSchema : [];
  const axis1Init = initSchema[0] || { name: '', options: [] };
  const axis2Init = initSchema[1] || { name: '', options: [] };
  const isCloneMode = Boolean(item && item.isShared && item.isMine === false);

  const buildAttributesSchemaFromState = () => {
    const a1Name = fieldText('#sv-ax1-name').trim();
    const a1Opts = fieldText('#sv-ax1-opts').split(',').map((x) => x.trim()).filter(Boolean);
    const a2Name = fieldText('#sv-ax2-name').trim();
    const a2Opts = fieldText('#sv-ax2-opts').split(',').map((x) => x.trim()).filter(Boolean);
    const out = [];
    if (a1Name && a1Opts.length) out.push({ name: a1Name, options: [...new Set(a1Opts)] });
    if (a2Name && a2Opts.length) out.push({ name: a2Name, options: [...new Set(a2Opts)] });
    if (out.length) return out;

    const map = new Map();
    variants.forEach((v) => {
      if (v.attributes && typeof v.attributes === 'object') {
        Object.entries(v.attributes).forEach(([k, val]) => {
          if (!k || !val) return;
          if (!map.has(k)) map.set(k, new Set());
          map.get(k).add(String(val));
        });
      }
    });
    return Array.from(map.entries()).map(([name, opts]) => ({ name, options: Array.from(opts) }));
  };

  // Giá trị mẫu: hiển thị theo ngôn ngữ đang chọn nhưng đọc ra vẫn là tiếng Việt gốc
  const setSample = (selector, text) => {
    const field = m.el.querySelector(selector);
    if (window.I18N) window.I18N.setValue(field, text);
    else field.value = text;
  };
  const fieldText = (selector) => {
    const field = m.el.querySelector(selector);
    return (window.I18N ? window.I18N.source(field) : field?.value) || '';
  };
  let sampleNames = new Set(); // tên phân loại sinh từ nút chọn mẫu

  const renderVariantRows = () => {
    const list = m.el.querySelector('#sv-variant-list');
    if (!list) return;
    if (variants.length === 0) {
      list.innerHTML = `<p class="py-3 text-center text-xs text-foreground-400">Chưa có biến thể nào. Nhập trục thuộc tính phía trên để tạo tự động, bấm "+ Thêm dòng" hoặc chọn mẫu nhanh.</p>`;
      return;
    }
    list.innerHTML = variants.map((v, i) => `
      <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-md border border-background-200 bg-background-50 p-2 text-xs" data-vidx="${i}">
        <input type="text" data-vfield="name" ${sampleNames.has(v.name) ? 'data-i18n-value' : ''} value="${esc(v.name || '')}" placeholder="Tên phân loại (vd: Cam · Size L)" class="${INPUT} min-w-[140px] flex-1 text-xs py-1 px-2" required>
        <input type="text" data-vfield="sku" value="${esc(v.sku || '')}" placeholder="Mã SKU" class="${INPUT} w-24 text-xs py-1 px-2 font-mono">
        <input type="number" data-vfield="price" min="0" step="1000" value="${v.price || 0}" placeholder="Giá bán" class="${INPUT} w-24 text-xs py-1 px-2">
        <input type="number" data-vfield="stock" min="0" value="${v.stock || 0}" placeholder="Tồn" class="${INPUT} w-16 text-xs py-1 px-2">
        <button type="button" data-vdel="${i}" class="text-accent-600 hover:text-accent-800 p-1 text-base" title="Xóa phân loại"><i class="ri-delete-bin-line"></i></button>
      </div>
    `).join('');
  };

  const m = modal(
    isCloneMode ? `Tạo bản riêng từ "${esc(s.name)}"` : (item ? 'Sửa dịch vụ & Đa thuộc tính' : 'Thêm dịch vụ mới'),
    `<form class="grid grid-cols-2 gap-3">
      ${isCloneMode ? `<div class="col-span-2 rounded-md border border-primary-200 bg-primary-50/70 px-3 py-2 text-xs text-primary-900"><i class="ri-information-line mr-1"></i>Sản phẩm này thuộc mẫu dùng chung hệ thống. Khi lưu, hệ thống sẽ tạo <b>bản riêng cho cơ sở của bạn</b> (giá, thuộc tính và sân áp dụng hoàn toàn độc lập).</div>` : ''}
      <div class="col-span-2"><label class="${LABEL}">Tên dịch vụ / sản phẩm</label><input name="name" value="${esc(s.name || '')}" class="${INPUT}" placeholder="Nước suối Aquafina, Áo bib thi đấu..." required></div>
      <div><label class="${LABEL}">Nhóm</label><select name="category" class="${INPUT}">${Object.entries(CATS).map(([k, [l]]) => `<option value="${k}" ${s.category === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label class="${LABEL}">Môn áp dụng</label><select name="sport" class="${INPUT}"><option value="all" ${(s.sport === 'all' || !s.sport) ? 'selected' : ''}>Tất cả môn (Dùng chung)</option><option value="football" ${s.sport === 'football' ? 'selected' : ''}>Chỉ sân bóng đá</option><option value="badminton" ${s.sport === 'badminton' ? 'selected' : ''}>Chỉ sân cầu lông</option></select></div>
      <div><label class="${LABEL}">Đơn vị tính</label><input name="unit" value="${esc(s.unit)}" class="${INPUT}" placeholder="chai, bộ, cây, hộp..."></div>
      <div class="flex items-end pb-1">
        <label class="flex cursor-pointer items-center gap-2 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-800 w-full">
          <input type="checkbox" name="showOnBooking" ${s.showOnBooking !== false ? 'checked' : ''} class="h-4 w-4 accent-primary-600">
          <span>Hiện trên trang đặt sân khách hàng</span>
        </label>
      </div>

      <!-- Phạm vi từng sân cụ thể -->
      <div class="col-span-2 rounded-lg border border-background-200 bg-background-50 p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-foreground-900"><i class="ri-map-pin-2-line text-primary-600 mr-1"></i>Phạm vi sân hiển thị sản phẩm này:</span>
          <div class="flex items-center gap-3 text-xs">
            <label class="flex items-center gap-1.5 cursor-pointer font-medium">
              <input type="radio" name="courtScope" value="all" ${selectedCourts.length === 0 ? 'checked' : ''} class="accent-primary-600">Tất cả sân (${S.courts.length})
            </label>
            <label class="flex items-center gap-1.5 cursor-pointer font-medium">
              <input type="radio" name="courtScope" value="picked" ${selectedCourts.length > 0 ? 'checked' : ''} class="accent-primary-600">Chọn từng sân
            </label>
          </div>
        </div>
        <div id="sv-courts-picker" class="${selectedCourts.length > 0 ? '' : 'hidden'} mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 max-h-36 overflow-y-auto border-t border-background-200 pt-2">
          ${S.courts.map((c) => `
            <label class="flex cursor-pointer items-center gap-2 rounded border border-background-200 bg-white px-2.5 py-1.5 text-xs hover:border-primary-300">
              <input type="checkbox" name="courtIds" value="${esc(c.id)}" ${selectedCourts.includes(c.id) ? 'checked' : ''} class="accent-primary-600">
              <span class="truncate font-medium text-foreground-900">${esc(c.name)}</span>
              <span class="ml-auto shrink-0 text-[10px] text-foreground-500">${c.sport === 'football' ? 'Bóng đá' : 'Cầu lông'}</span>
            </label>`).join('')}
        </div>
      </div>

      <!-- Toggle Đa thuộc tính + Trình sinh Ma trận -->
      <div class="col-span-2 rounded-lg border border-primary-200 bg-primary-50/70 p-3">
        <label class="flex cursor-pointer items-center justify-between gap-2">
          <div>
            <span class="text-sm font-bold text-primary-950 flex items-center gap-1.5"><i class="ri-git-merge-line text-primary-600"></i>Sản phẩm có Đa thuộc tính (biến thể)</span>
            <p class="text-[11px] text-primary-800/80 mt-0.5">Tự cấu hình thuộc tính riêng (Màu sắc, Size, Dung tích, Độ căng...) với giá và tồn kho từng phân loại.</p>
          </div>
          <input type="checkbox" id="sv-has-vars" ${s.hasVariants ? 'checked' : ''} class="h-5 w-5 accent-primary-600 cursor-pointer">
        </label>

        <div id="sv-vars-container" class="${s.hasVariants ? '' : 'hidden'} mt-3 border-t border-primary-200/80 pt-3 space-y-2.5">
          <div class="rounded-md border border-background-200 bg-white p-2.5 space-y-2">
            <p class="text-[11px] font-bold text-foreground-800 flex items-center gap-1"><i class="ri-table-line text-primary-600"></i>Tạo nhanh ma trận thuộc tính (ngăn cách bằng dấu phẩy):</p>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div class="flex gap-1.5">
                <input type="text" id="sv-ax1-name" value="${esc(axis1Init.name || '')}" placeholder="Trục 1 (vd: Màu sắc)" class="${INPUT} w-28 !py-1.5 !px-2 text-xs">
                <input type="text" id="sv-ax1-opts" value="${esc((axis1Init.options || []).join(', '))}" placeholder="Cam, Xanh, Đỏ" class="${INPUT} flex-1 !py-1.5 !px-2 text-xs">
              </div>
              <div class="flex gap-1.5">
                <input type="text" id="sv-ax2-name" value="${esc(axis2Init.name || '')}" placeholder="Trục 2 (vd: Size)" class="${INPUT} w-28 !py-1.5 !px-2 text-xs">
                <input type="text" id="sv-ax2-opts" value="${esc((axis2Init.options || []).join(', '))}" placeholder="L, XL" class="${INPUT} flex-1 !py-1.5 !px-2 text-xs">
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span class="text-[11px] text-foreground-500">Sẽ dùng <b>Giá &amp; Tồn kho chuẩn</b> bên dưới cho các dòng tạo mới.</span>
              <button type="button" id="sv-btn-gen-matrix" class="cursor-pointer rounded bg-primary-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-primary-700"><i class="ri-magic-line mr-1"></i>Tạo tổ hợp phân loại</button>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-foreground-900">Danh sách phân loại hiện có:</span>
            <button type="button" id="sv-btn-add-var" class="cursor-pointer rounded bg-primary-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"><i class="ri-add-line"></i>Thêm dòng</button>
          </div>
          <div id="sv-variant-list" class="space-y-1.5 max-h-48 overflow-y-auto pr-1"></div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-foreground-500">
            <span>Mẫu nhanh:</span>
            <button type="button" data-preset="bib" class="cursor-pointer rounded bg-white px-2 py-0.5 border border-primary-300 text-primary-700 hover:bg-primary-50">Áo bib (Cam, Xanh · L, XL)</button>
            <button type="button" data-preset="racket" class="cursor-pointer rounded bg-white px-2 py-0.5 border border-primary-300 text-primary-700 hover:bg-primary-50">Vợt (Yonex, Lining)</button>
            <button type="button" data-preset="water" class="cursor-pointer rounded bg-white px-2 py-0.5 border border-primary-300 text-primary-700 hover:bg-primary-50">Nước (Lạnh, Thường, 1.5L)</button>
          </div>
        </div>
      </div>

      ${!isCloneMode && APP.user?.role === 'admin' ? `
      <div class="col-span-2">
        <label class="flex items-center gap-2 text-xs font-medium text-foreground-700 cursor-pointer">
          <input type="checkbox" name="isShared" ${s.isShared ? 'checked' : ''} class="accent-primary-500">
          Chia sẻ mẫu dùng chung cho các chủ sân khác
        </label>
      </div>` : ''}
      <div id="sv-single-price"><label class="${LABEL}">Giá bán / thuê chuẩn (đ)</label><input type="number" name="price" min="0" step="1000" value="${s.price}" class="${INPUT}"></div>
      <div id="sv-single-stock"><label class="${LABEL}">Tồn kho ban đầu</label><input type="number" name="stock" min="0" value="${s.stock}" class="${INPUT}"></div>
      <label class="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="active" ${s.active ? 'checked' : ''} class="accent-primary-500">Đang bán</label>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">${isCloneMode ? 'Lưu bản riêng cho cơ sở' : 'Lưu sản phẩm'}</button>`,
    'max-w-2xl'
  );

  const scopeRadios = m.el.querySelectorAll('input[name="courtScope"]');
  const courtsPickerEl = m.el.querySelector('#sv-courts-picker');
  scopeRadios.forEach((rb) => {
    rb.addEventListener('change', () => {
      courtsPickerEl?.classList.toggle('hidden', rb.value === 'all' && rb.checked);
    });
  });

  const hasVarsEl = m.el.querySelector('#sv-has-vars');
  const varsContEl = m.el.querySelector('#sv-vars-container');
  const addVarBtn = m.el.querySelector('#sv-btn-add-var');
  const genMatrixBtn = m.el.querySelector('#sv-btn-gen-matrix');

  hasVarsEl.addEventListener('change', () => {
    varsContEl.classList.toggle('hidden', !hasVarsEl.checked);
    if (hasVarsEl.checked && variants.length === 0) {
      variants.push({ name: 'Tiêu chuẩn', sku: 'SKU-01', price: Number(m.el.querySelector('input[name="price"]').value) || 0, stock: Number(m.el.querySelector('input[name="stock"]').value) || 10, active: true });
      renderVariantRows();
    }
  });

  if (genMatrixBtn) {
    genMatrixBtn.addEventListener('click', () => {
      const a1Name = fieldText('#sv-ax1-name').trim() || 'Phân loại';
      const a1Opts = fieldText('#sv-ax1-opts').split(',').map((x) => x.trim()).filter(Boolean);
      const a2Name = fieldText('#sv-ax2-name').trim() || 'Quy cách';
      const a2Opts = fieldText('#sv-ax2-opts').split(',').map((x) => x.trim()).filter(Boolean);
      if (!a1Opts.length) {
        return toast('Nhập ít nhất 1 lựa chọn ở Trục 1 (vd: Cam, Xanh neon).', 'warning');
      }
      const defPrice = Number(m.el.querySelector('input[name="price"]')?.value) || 0;
      const defStock = Number(m.el.querySelector('input[name="stock"]')?.value) || 10;
      const prevMap = new Map(variants.map((v) => [String(v.name || '').toLowerCase(), v]));
      const nextVars = [];
      const opt2List = a2Opts.length ? a2Opts : [''];
      let seq = 1;
      a1Opts.forEach((o1) => {
        opt2List.forEach((o2) => {
          const vName = o2 ? `${o1} · ${o2}` : o1;
          const prev = prevMap.get(vName.toLowerCase());
          const attrs = o2 ? { [a1Name]: o1, [a2Name]: o2 } : { [a1Name]: o1 };
          nextVars.push({
            id: prev?.id || '',
            name: vName,
            sku: prev?.sku || `SKU-${String(seq++).padStart(2, '0')}`,
            price: prev?.price ?? defPrice,
            stock: prev?.stock ?? defStock,
            active: true,
            attributes: attrs,
          });
        });
      });
      variants = nextVars;
      renderVariantRows();
      toast(`Đã tạo ${variants.length} phân loại theo thuộc tính đã nhập.`);
    });
  }

  addVarBtn.addEventListener('click', () => {
    variants.push({ name: '', sku: `SKU-${variants.length + 1}`, price: Number(m.el.querySelector('input[name="price"]').value) || 0, stock: 10, active: true });
    renderVariantRows();
  });

  m.el.addEventListener('click', (ev) => {
    const delBtn = ev.target.closest('[data-vdel]');
    if (delBtn) {
      const idx = Number(delBtn.dataset.vdel);
      variants.splice(idx, 1);
      renderVariantRows();
      return;
    }
    const presetBtn = ev.target.closest('[data-preset]');
    if (presetBtn) {
      const p = presetBtn.dataset.preset;
      const form = m.el.querySelector('form');
      if (p === 'bib') {
        if (form && form.sport) form.sport.value = 'football';
        setSample('#sv-ax1-name', 'Màu sắc');
        setSample('#sv-ax1-opts', 'Cam, Xanh neon');
        setSample('#sv-ax2-name', 'Kích cỡ');
        setSample('#sv-ax2-opts', 'L, XL');
        variants = [
          { name: 'Màu Cam · Size L', sku: 'BIB-CAM-L', price: 30000, stock: 12, attributes: { 'Màu sắc': 'Cam', 'Kích cỡ': 'L' } },
          { name: 'Màu Cam · Size XL', sku: 'BIB-CAM-XL', price: 30000, stock: 8, attributes: { 'Màu sắc': 'Cam', 'Kích cỡ': 'XL' } },
          { name: 'Màu Xanh neon · Size L', sku: 'BIB-XANH-L', price: 30000, stock: 15, attributes: { 'Màu sắc': 'Xanh neon', 'Kích cỡ': 'L' } },
          { name: 'Màu Xanh neon · Size XL', sku: 'BIB-XANH-XL', price: 30000, stock: 10, attributes: { 'Màu sắc': 'Xanh neon', 'Kích cỡ': 'XL' } },
        ];
      } else if (p === 'racket') {
        if (form && form.sport) form.sport.value = 'badminton';
        setSample('#sv-ax1-name', 'Dòng');
        setSample('#sv-ax1-opts', 'Yonex, Lining');
        setSample('#sv-ax2-name', 'Căng');
        setSample('#sv-ax2-opts', '10.5kg, 11.0kg');
        variants = [
          { name: 'Yonex Nanoray · 10.5 kg', sku: 'VOT-YN-105', price: 25000, stock: 6, attributes: { 'Dòng': 'Yonex', 'Căng': '10.5kg' } },
          { name: 'Yonex Nanoray · 11.0 kg', sku: 'VOT-YN-110', price: 30000, stock: 4, attributes: { 'Dòng': 'Yonex', 'Căng': '11.0kg' } },
          { name: 'Lining Windstorm · 10.5 kg', sku: 'VOT-LN-105', price: 25000, stock: 5, attributes: { 'Dòng': 'Lining', 'Căng': '10.5kg' } },
        ];
      } else if (p === 'water') {
        if (form && form.sport) form.sport.value = 'all';
        setSample('#sv-ax1-name', 'Dung tích');
        setSample('#sv-ax1-opts', '500ml, 1.5L');
        setSample('#sv-ax2-name', 'Nhiệt độ');
        setSample('#sv-ax2-opts', 'Lạnh, Phòng');
        variants = [
          { name: 'Chai 500ml · Ướp lạnh', sku: 'AQ-500-COLD', price: 10000, stock: 60, attributes: { 'Dung tích': '500ml', 'Nhiệt độ': 'Lạnh' } },
          { name: 'Chai 500ml · Thường', sku: 'AQ-500-ROOM', price: 10000, stock: 40, attributes: { 'Dung tích': '500ml', 'Nhiệt độ': 'Phòng' } },
          { name: 'Chai lớn 1.5L · Ướp lạnh', sku: 'AQ-1500-COLD', price: 20000, stock: 20, attributes: { 'Dung tích': '1.5L', 'Nhiệt độ': 'Lạnh' } },
        ];
      }
      sampleNames = new Set(variants.map((v) => v.name));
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

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const form = m.el.querySelector('form');
    const f = formData(form);
    const hasVars = hasVarsEl.checked;
    if (hasVars && variants.length === 0) {
      toast('Vui lòng thêm ít nhất một biến thể hoặc tắt đa thuộc tính.', 'error');
      return;
    }
    const scopeMode = m.el.querySelector('input[name="courtScope"]:checked')?.value || 'all';
    const pickedCourtIds = scopeMode === 'picked'
      ? [...m.el.querySelectorAll('input[name="courtIds"]:checked')].map((cb) => cb.value)
      : [];
    if (scopeMode === 'picked' && pickedCourtIds.length === 0) {
      toast('Vui lòng chọn ít nhất 1 sân hoặc chuyển về "Tất cả sân".', 'warning');
      return;
    }
    const btn = e.currentTarget;
    setBusy(btn, true, 'Đang lưu...');
    try {
      await api('owner', 'service_save', {
        ...f,
        id: item ? item.id : '',
        price: Number(f.price) || 0,
        stock: Number(f.stock) || 0,
        courtIds: pickedCourtIds,
        hasVariants: hasVars,
        attributesSchema: hasVars ? buildAttributesSchemaFromState() : [],
        variants: hasVars ? variants : [],
        active: form.active.checked,
        showOnBooking: form.showOnBooking ? form.showOnBooking.checked : true,
        isShared: isCloneMode ? false : (form.isShared ? form.isShared.checked : !!item?.isShared),
        cloneFromShared: isCloneMode,
      });
      sv.list = null;
      m.close();
      toast(isCloneMode ? 'Đã tạo bản riêng cho cơ sở bạn.' : 'Đã lưu dịch vụ và cấu hình hiển thị.');
      renderServices();
    } catch (err) { setBusy(btn, false); toast(err.message, 'error'); }
  });
}

function serviceDetailModal(s, courtNameById) {
  if (!s) return;
  const hasVars = Boolean(s.hasVariants && Array.isArray(s.variants) && s.variants.length > 0);
  const catInfo = CATS[s.category] || CATS.other;
  const sportLabel = s.sport === 'football' ? 'Bóng đá' : (s.sport === 'badminton' ? 'Cầu lông' : 'Mọi môn');
  const courtNames = (s.courtIds || []).map((cid) => courtNameById[cid]).filter(Boolean);
  const isSharedForeign = Boolean(s.isShared && !s.isMine);

  const prices = hasVars ? s.variants.map((v) => Number(v.price) || 0) : [Number(s.price) || 0];
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const priceText = minP === maxP ? money(minP) : `${money(minP)} – ${money(maxP)}`;
  const stockValue = hasVars
    ? s.variants.reduce((sum, v) => sum + (Number(v.stock) || 0) * (Number(v.price) || 0), 0)
    : (Number(s.stock) || 0) * (Number(s.price) || 0);
  const totalStock = hasVars
    ? s.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : (Number(s.stock) || 0);
  const schemaList = Array.isArray(s.attributesSchema) ? s.attributesSchema : [];

  const bodyHtml = `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <span class="inline-flex items-center gap-1 rounded-full bg-background-100 px-2.5 py-1 font-semibold text-foreground-700">
          <i class="${catInfo[1]}"></i>${esc(catInfo[0])} · ${esc(sportLabel)}
        </span>
        ${isSharedForeign
          ? '<span class="inline-flex items-center gap-1 rounded-full border border-background-200 bg-background-100 px-2.5 py-1 font-semibold text-foreground-700">Mẫu dùng chung</span>'
          : '<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 font-semibold text-primary-700">Riêng cơ sở</span>'}
        <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${s.active ? 'bg-primary-50 text-primary-700' : 'bg-background-100 text-foreground-500'}">
          ${s.active ? 'Đang bán' : 'Tạm ngưng'}
        </span>
        ${isSharedForeign
          ? `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${s.hiddenForMe ? 'bg-accent-50 text-accent-700' : 'bg-background-100 text-foreground-600'}">${s.hiddenForMe ? 'Đang ẩn ở sân bạn' : 'Hiện theo mẫu hệ thống'}</span>`
          : `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${s.showOnBooking !== false ? 'border border-primary-200 bg-primary-50 text-primary-700' : 'border border-background-200 bg-background-100 text-foreground-500'}">${s.showOnBooking !== false ? '<i class="ri-eye-line"></i>Hiện khi đặt sân online' : '<i class="ri-eye-off-line"></i>Chỉ bán tại quầy'}</span>`}
      </div>

      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] font-medium text-foreground-500">Giá bán / ${esc(s.unit)}</p>
          <p class="mt-1 text-sm font-extrabold text-primary-700">${priceText}</p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] font-medium text-foreground-500">Tổng tồn kho</p>
          <p class="mt-1 text-sm font-extrabold ${totalStock <= LOW_STOCK ? 'text-accent-700' : 'text-foreground-950'}">${totalStock} <span class="text-xs font-normal text-foreground-500">${esc(s.unit)}</span></p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] font-medium text-foreground-500">Giá trị tồn kho</p>
          <p class="mt-1 text-sm font-extrabold text-foreground-950">${money(stockValue)}</p>
        </div>
        <div class="rounded-lg border border-background-200 bg-background-50 p-3">
          <p class="text-[11px] font-medium text-foreground-500">Phân loại</p>
          <p class="mt-1 text-sm font-extrabold text-foreground-950">${hasVars ? `${s.variants.length} loại` : 'Sản phẩm đơn'}</p>
        </div>
      </div>

      <div class="rounded-lg border border-background-200 bg-white p-3">
        <p class="text-xs font-bold text-foreground-800 flex items-center gap-1.5">
          <i class="ri-map-pin-line text-primary-600"></i>Phạm vi sân áp dụng
        </p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          ${courtNames.length
            ? courtNames.map((cn) => `<span class="inline-flex items-center gap-1 rounded-md border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-800"><i class="ri-check-line"></i>${esc(cn)}</span>`).join('')
            : '<span class="inline-flex items-center gap-1 rounded-md border border-background-200 bg-background-50 px-2.5 py-1 text-xs font-medium text-foreground-700"><i class="ri-community-line text-primary-600"></i>Áp dụng cho tất cả sân thuộc cơ sở</span>'}
        </div>
      </div>

      ${hasVars ? `
        <div class="space-y-2.5">
          ${schemaList.length ? `
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span class="font-bold text-foreground-700"><i class="ri-price-tag-3-line text-primary-600"></i> Thuộc tính:</span>
              ${schemaList.map((ax) => `<span class="rounded-md border border-background-200 bg-background-50 px-2 py-0.5 text-[11px] text-foreground-700"><b>${esc(ax.name)}:</b> ${esc((ax.options || []).join(', '))}</span>`).join('')}
            </div>
          ` : ''}
          <div class="overflow-hidden rounded-lg border border-background-200">
            <div class="flex items-center justify-between border-b border-background-200 bg-background-50 px-3 py-2">
              <span class="text-xs font-bold text-foreground-800 flex items-center gap-1.5"><i class="ri-git-merge-line text-primary-600"></i>Danh sách phân loại / biến thể (${s.variants.length})</span>
            </div>
            <div class="max-h-64 overflow-y-auto divide-y divide-background-200 bg-white">
              ${s.variants.map((v) => {
                const vStock = Number(v.stock) || 0;
                const attrs = v.attributes && typeof v.attributes === 'object' ? Object.entries(v.attributes) : [];
                return `
                  <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 hover:bg-background-50">
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-foreground-950">${esc(v.name)}</p>
                      <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span class="font-mono text-[11px] text-foreground-400">${esc(v.sku || 'N/A')}</span>
                        ${attrs.map(([k, val]) => `<span class="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-medium text-foreground-700">${esc(k)}: ${esc(val)}</span>`).join('')}
                      </div>
                    </div>
                    <div class="text-right">
                      <p class="text-sm font-bold text-primary-700">${money(v.price)}</p>
                      <p class="text-xs ${vStock === 0 ? 'font-bold text-accent-700' : (vStock <= LOW_STOCK ? 'font-semibold text-accent-700' : 'text-foreground-500')}">
                        ${vStock === 0 ? '<span class="rounded bg-accent-50 px-1.5 py-0.5 text-[11px] font-bold text-accent-800">Hết hàng</span>' : `Tồn: <b>${vStock}</b>`}
                      </p>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      ` : `
        <div class="rounded-lg border border-dashed border-background-300 bg-background-50 p-3 text-xs text-foreground-600">
          Đây là sản phẩm đơn (chưa chia biến thể). Bấm <b>Chỉnh sửa</b> nếu bạn muốn bật đa thuộc tính theo màu sắc, kích cỡ hoặc nhiệt độ.
        </div>
      `}
    </div>`;

  const footerHtml = `
    <button type="button" data-close class="${BTN_OUT}">Đóng</button>
    ${!isSharedForeign ? `<button type="button" id="sv-dtl-toggle-booking" class="${BTN_OUT}">${s.showOnBooking !== false ? '<i class="ri-eye-off-line"></i>Chuyển chỉ bán quầy' : '<i class="ri-eye-line"></i>Hiện khi đặt sân'}</button>` : ''}
    <button type="button" id="sv-dtl-edit" class="${BTN}"><i class="ri-edit-line"></i>${isSharedForeign ? 'Tùy biến bản riêng' : 'Chỉnh sửa'}</button>`;

  const m = modal(esc(s.name), bodyHtml, footerHtml, 'max-w-2xl');
  m.el.querySelector('#sv-dtl-edit')?.addEventListener('click', () => {
    m.close();
    serviceForm(s);
  });
  m.el.querySelector('#sv-dtl-toggle-booking')?.addEventListener('click', async () => {
    const nextShow = s.showOnBooking === false;
    try {
      await api('owner', 'service_save', { ...s, showOnBooking: nextShow, cloneFromShared: isSharedForeign });
      sv.list = null;
      m.close();
      toast(nextShow ? 'Đã bật hiển thị lúc khách đặt sân.' : 'Đã chuyển sang chỉ bán tại quầy.');
      renderServices();
    } catch (err) { toast(err.message, 'error'); }
  });
}

export async function renderServices() {
  actions().innerHTML = `<button type="button" id="sv-add" class="${BTN}"><i class="ri-add-line"></i>Thêm dịch vụ</button>`;
  actions().querySelector('#sv-add').onclick = () => serviceForm();
  if (!sv.list) {
    main().innerHTML = loadingBlock();
    try { sv.list = await api('owner', 'services'); } catch (e) { main().innerHTML = errorBlock(e.message); return; }
  }
  const cfg = S.serviceSettings || { showServicesOnBooking: true, allowServiceVariants: true, useSharedServices: true };
  const isStaff = Boolean(APP.user?.staff);
  const all = sv.list;
  const list = all.filter((s) => sv.cat === 'all' || s.category === sv.cat);
  const low = all.filter((s) => s.active && !s.hiddenForMe && s.stock <= LOW_STOCK);
  const courtNameById = Object.fromEntries((S.courts || []).map((c) => [c.id, c.name]));

  main().innerHTML = `
  <section class="${CARD} mb-4 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-background-200">
      <div>
        <h3 class="font-heading text-sm font-bold text-foreground-950 flex items-center gap-1.5"><i class="ri-settings-4-line text-primary-600"></i>Cài đặt hiển thị dịch vụ &amp; đa thuộc tính cho khách đặt sân</h3>
        <p class="text-xs text-foreground-500 mt-0.5">Áp dụng riêng cho toàn bộ các sân thuộc cơ sở của bạn ở bước thanh toán/đặt sân online.</p>
      </div>
      ${isStaff ? '<span class="rounded bg-background-100 px-2 py-1 text-[11px] font-semibold text-foreground-500">Chỉ Chủ sân chỉnh được cài đặt này</span>' : '<button type="button" id="sv-save-cfg" class="' + BTN_SM_PRI + '"><i class="ri-save-line"></i>Lưu cấu hình</button>'}
    </div>
    <div class="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
      <label class="flex cursor-pointer items-start gap-2.5 rounded-md border border-background-200 bg-background-50 p-2.5 text-xs ${isStaff ? 'opacity-70 pointer-events-none' : ''}">
        <input type="checkbox" id="sv-cfg-booking" ${cfg.showServicesOnBooking ? 'checked' : ''} class="mt-0.5 h-4 w-4 accent-primary-600">
        <span><b class="block text-foreground-900">Hiện dịch vụ lúc đặt sân</b><span class="text-foreground-500">Cho khách chọn nước, đồ thuê trên trang thanh toán.</span></span>
      </label>
      <label class="flex cursor-pointer items-start gap-2.5 rounded-md border border-background-200 bg-background-50 p-2.5 text-xs ${isStaff ? 'opacity-70 pointer-events-none' : ''}">
        <input type="checkbox" id="sv-cfg-vars" ${cfg.allowServiceVariants ? 'checked' : ''} class="mt-0.5 h-4 w-4 accent-primary-600">
        <span><b class="block text-foreground-900">Bật chọn Đa thuộc tính</b><span class="text-foreground-500">Hiển thị phân loại màu sắc, size, nhiệt độ cho khách.</span></span>
      </label>
      <label class="flex cursor-pointer items-start gap-2.5 rounded-md border border-background-200 bg-background-50 p-2.5 text-xs ${isStaff ? 'opacity-70 pointer-events-none' : ''}">
        <input type="checkbox" id="sv-cfg-shared" ${cfg.useSharedServices ? 'checked' : ''} class="mt-0.5 h-4 w-4 accent-primary-600">
        <span><b class="block text-foreground-900">Dùng thêm mẫu hệ thống</b><span class="text-foreground-500">Tắt nếu bạn chỉ muốn bán sản phẩm do cơ sở tự tạo.</span></span>
      </label>
    </div>
  </section>

  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-store-3-line', 'Mặt hàng', all.filter((s) => !s.hiddenForMe).length, `${all.filter((s) => s.active && !s.hiddenForMe).length} đang bán`)}
    ${statCard('ri-alarm-warning-line', 'Sắp hết hàng', low.length, `Tồn ≤ ${LOW_STOCK}`, 'accent')}
    ${statCard('ri-archive-line', 'Tổng tồn kho', all.reduce((s, x) => s + (x.hiddenForMe ? 0 : x.stock), 0), 'đơn vị', 'neutral')}
    ${statCard('ri-money-dollar-circle-line', 'Giá trị tồn kho', money(all.reduce((s, x) => s + (x.hiddenForMe ? 0 : x.stock * x.price), 0)), 'Theo giá bán', 'secondary')}
  </div>
  ${low.length ? `<div class="mt-4 flex items-start gap-2 rounded-lg border border-accent-300 bg-accent-50 px-4 py-3 text-sm text-accent-800"><i class="ri-alarm-warning-line mt-0.5"></i><span>Cần nhập thêm: ${low.map((s) => `<b>${esc(s.name)}</b> (còn ${s.stock})`).join(', ')}</span></div>` : ''}
  <div class="mt-5 mb-3 flex flex-wrap gap-2"><button type="button" data-cat="all" class="${chip(sv.cat === 'all')}">Tất cả</button>${Object.entries(CATS).map(([k, [l, i]]) => `<button type="button" data-cat="${k}" class="${chip(sv.cat === k)}"><i class="${i}"></i>${l}</button>`).join('')}</div>
  <div class="${CARD} overflow-hidden">${list.length ? table(['Dịch vụ · Phạm vi sân', 'Nhóm · Thanh toán', '>Giá bán', 'Tồn kho', 'Trạng thái', '>Thao tác'], list.map((s) => {
    const hasVars = s.hasVariants && s.variants && s.variants.length > 0;
    const courtNames = (s.courtIds || []).map((cid) => courtNameById[cid]).filter(Boolean);
    const scopeText = courtNames.length ? `${courtNames.length} sân: ${courtNames.slice(0, 2).join(', ')}${courtNames.length > 2 ? '...' : ''}` : 'Tất cả sân cơ sở';
    return `
      <tr class="${s.active && !s.hiddenForMe ? '' : 'opacity-60'}">
        <td class="px-4 py-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-semibold text-foreground-950">${esc(s.name)}</span>
            ${s.isShared && !s.isMine ? `<span class="inline-flex items-center gap-1 rounded bg-background-100 text-foreground-700 px-1.5 py-0.5 text-[10px] font-semibold border border-background-200">Mẫu chung</span>` : `<span class="inline-flex items-center gap-1 rounded bg-primary-50 text-primary-700 px-1.5 py-0.5 text-[10px] font-semibold">Riêng cơ sở</span>`}
            ${hasVars ? `<span class="inline-flex items-center gap-1 rounded bg-primary-100 text-primary-800 px-2 py-0.5 text-[10px] font-bold"><i class="ri-git-merge-line"></i>${s.variants.length} phân loại</span>` : ''}
          </div>
          <p class="mt-0.5 text-xs text-foreground-500">/${esc(s.unit)} · <span class="text-primary-700 font-medium"><i class="ri-map-pin-line"></i> ${esc(scopeText)}</span></p>
        </td>
        <td class="px-4 py-3 text-xs space-y-1">
          <div><i class="${CATS[s.category][1]}"></i> ${CATS[s.category][0]} · ${(s.sport === 'football' ? 'Bóng đá' : (s.sport === 'badminton' ? 'Cầu lông' : 'Mọi môn'))}</div>
          <div>
            ${s.isMine || !s.isShared
              ? `<button type="button" data-show-booking="${s.id}" class="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${s.showOnBooking !== false ? 'bg-primary-50 text-primary-700 border border-primary-200' : 'bg-background-100 text-foreground-500 border border-background-200'}" title="Bấm để bật/tắt hiển thị lúc khách đặt sân">${s.showOnBooking !== false ? '<i class="ri-eye-line"></i>Hiện đặt sân' : '<i class="ri-eye-off-line"></i>Chỉ bán quầy'}</button>`
              : `<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${s.hiddenForMe ? 'bg-accent-50 text-accent-700' : 'bg-background-100 text-foreground-600'}">${s.hiddenForMe ? 'Đang ẩn ở sân bạn' : 'Theo mẫu hệ thống'}</span>`}
          </div>
        </td>
        <td class="px-4 py-3 text-right font-semibold">${hasVars ? `<span class="text-xs text-foreground-500 font-normal">từ </span>${money(s.price)}` : money(s.price)}</td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5">
            ${!hasVars ? `
              <button type="button" data-stock="${s.id}" data-d="-1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300">−</button>
              <span class="w-10 text-center font-semibold ${s.stock <= LOW_STOCK ? 'text-accent-700' : ''}">${s.stock}</span>
              <button type="button" data-stock="${s.id}" data-d="1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300">+</button>
              <button type="button" data-stock="${s.id}" data-d="10" class="rounded border border-background-300 px-1.5 py-1 text-[11px]">+10</button>
            ` : `
              <span class="font-bold text-foreground-900 ${s.stock <= LOW_STOCK ? 'text-accent-700' : ''}">${s.stock}</span>
              <span class="text-[11px] text-foreground-500">(${s.variants.length} loại)</span>
            `}
          </div>
        </td>
        <td class="px-4 py-3"><button type="button" data-toggle="${s.id}" class="${s.active ? 'bg-primary-50 text-primary-700' : 'bg-background-100 text-foreground-600'} rounded-full px-2.5 py-1 text-xs font-semibold">${s.active ? 'Đang bán' : 'Tạm ngưng'}</button></td>
        <td class="px-4 py-3">
          <div class="flex justify-end gap-1.5">
            <button type="button" data-detail="${s.id}" class="${BTN_SM} bg-background-100 text-foreground-800 hover:bg-background-200" title="Xem chi tiết dịch vụ &amp; phân loại"><i class="ri-list-check-2"></i>Chi tiết</button>
            <button type="button" data-edit="${s.id}" class="${BTN_SM}" title="${s.isShared && !s.isMine ? 'Tùy biến thành sản phẩm riêng của bạn' : 'Sửa'}"><i class="ri-edit-line"></i>${s.isShared && !s.isMine ? 'Tùy biến' : 'Sửa'}</button>
            ${s.isShared && !s.isMine
              ? `<button type="button" data-toggle-shared="${s.id}" class="${BTN_SM}">${s.hiddenForMe ? 'Hiện lại' : 'Ẩn'}</button>`
              : `<button type="button" data-del="${s.id}" class="${BTN_SM_DANGER}"><i class="ri-delete-bin-line"></i></button>`}
          </div>
        </td>
      </tr>
    `;
  }).join(''), 860)
      : `<div class="p-4">${emptyState('ri-cup-line', 'Chưa có dịch vụ', 'Thêm nước uống, dụng cụ cho thuê để bán kèm khi khách đến sân.')}</div>`}</div>`;

  const root = main();
  const find = (id) => sv.list.find((x) => x.id === id);
  const save = async (s) => { try { await api('owner', 'service_save', { ...s, cloneFromShared: Boolean(s.isShared && !s.isMine) }); sv.list = null; renderServices(); } catch (e) { toast(e.message, 'error'); sv.list = null; renderServices(); } };
  root.querySelector('#sv-save-cfg')?.addEventListener('click', async () => {
    try {
      const nextCfg = await api('owner', 'service_settings_save', {
        showServicesOnBooking: root.querySelector('#sv-cfg-booking')?.checked,
        allowServiceVariants: root.querySelector('#sv-cfg-vars')?.checked,
        useSharedServices: root.querySelector('#sv-cfg-shared')?.checked,
      });
      S.serviceSettings = nextCfg;
      toast('Đã lưu cài đặt hiển thị dịch vụ cho cơ sở.');
    } catch (e) { toast(e.message, 'error'); }
  });
  on(root, 'click', '[data-cat]', (e, el) => { sv.cat = el.dataset.cat; renderServices(); });
  on(root, 'click', '[data-edit]', (e, el) => serviceForm(find(el.dataset.edit)));
  on(root, 'click', '[data-detail]', (e, el) => serviceDetailModal(find(el.dataset.detail), courtNameById));
  on(root, 'click', '[data-show-booking]', (e, el) => {
    const s = find(el.dataset.showBooking);
    if (!s) return;
    s.showOnBooking = s.showOnBooking === false;
    save(s);
    toast(s.showOnBooking ? 'Đã bật hiển thị lúc khách đặt sân.' : 'Đã chuyển sang chỉ bán tại quầy.');
  });
  on(root, 'click', '[data-toggle-shared]', async (e, el) => {
    const s = find(el.dataset.toggleShared);
    if (!s) return;
    try {
      S.serviceSettings = await api('owner', 'service_toggle_shared', { id: s.id, hide: !s.hiddenForMe });
      sv.list = null;
      toast(s.hiddenForMe ? `Đã hiện lại "${s.name}" ở sân bạn.` : `Đã ẩn mẫu "${s.name}" khỏi sân bạn.`);
      renderServices();
    } catch (err) { toast(err.message, 'error'); }
  });
  on(root, 'click', '[data-stock]', (e, el) => { const s = find(el.dataset.stock); s.stock = Math.max(0, s.stock + Number(el.dataset.d)); save(s); });
  on(root, 'click', '[data-toggle]', (e, el) => { const s = find(el.dataset.toggle); s.active = !s.active; save(s); toast(s.active ? 'Đã mở bán lại.' : 'Đã tạm ngưng bán.'); });
  on(root, 'click', '[data-del]', async (e, el) => {
    const s = find(el.dataset.del);
    if (!(await confirmBox({ title: 'Xóa dịch vụ?', message: `Xóa "${esc(s.name)}" khỏi danh sách bán kèm.`, confirmText: 'Xóa', danger: true }))) return;
    await api('owner', 'service_delete', { id: s.id });
    sv.list = sv.list.filter((x) => x.id !== s.id);
    toast('Đã xóa dịch vụ.');
    renderServices();
  });
}

// =====================================================================
// KHUYẾN MÃI
// =====================================================================

const pm = { data: null, filter: 'all' };
const STATE = { active: ['Đang chạy', 'bg-primary-50 text-primary-700'], upcoming: ['Sắp diễn ra', 'bg-secondary-50 text-secondary-800'], expired: ['Đã hết hạn', 'bg-background-100 text-foreground-600'], paused: ['Tạm dừng', 'bg-accent-50 text-accent-800'] };

function promoForm(p = null) {
  const x = p || { discountType: 'percent', discountValue: 10, startDate: TODAY, endDate: addDays(TODAY, 30), weekdays: [], startTime: '', endTime: '', minOrder: 0, status: 'active' };
  const m = modal(
    p ? `Sửa mã ${esc(p.code)}` : 'Tạo mã khuyến mãi',
    `<form class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div><label class="${LABEL}">Mã giảm giá *</label><input name="code" value="${esc(x.code || '')}" class="${INPUT} font-mono uppercase" placeholder="SANGSOM20" maxlength="16"></div>
      <div><label class="${LABEL}">Tên chương trình *</label><input name="title" value="${esc(x.title || '')}" class="${INPUT}" placeholder="Giảm giá giờ sáng"></div>
      <div class="sm:col-span-2"><label class="${LABEL}">Mô tả</label><input name="description" value="${esc(x.description || '')}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Kiểu giảm</label><select name="discountType" id="pm-discount-type" class="${INPUT}"><option value="percent" ${x.discountType === 'percent' ? 'selected' : ''}>Giảm theo % (Phần trăm)</option><option value="amount" ${x.discountType === 'amount' ? 'selected' : ''}>Giảm theo số tiền (VNĐ)</option></select></div>
      <div>
        <label id="pm-discount-val-label" class="${LABEL}">Mức giảm (${x.discountType === 'amount' ? 'VNĐ' : '%'}) *</label>
        <div class="relative">
          <input type="number" name="discountValue" id="pm-discount-val-input" min="1" ${x.discountType === 'percent' ? 'max="100"' : 'step="1000"'} value="${x.discountValue}" class="${INPUT} pr-14" placeholder="${x.discountType === 'amount' ? 'VD: 30000' : 'VD: 10, 20'}">
          <span id="pm-discount-val-suffix" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-xs ${x.discountType === 'amount' ? 'text-accent-600' : 'text-primary-600'}">${x.discountType === 'amount' ? 'VNĐ' : '%'}</span>
        </div>
      </div>
      <div id="pm-max-discount-box" class="${x.discountType === 'amount' ? 'hidden' : ''}">
        <label class="${LABEL}">Giảm tối đa (đ, cho kiểu %)</label>
        <div class="relative">
          <input type="number" name="maxDiscount" min="0" step="1000" value="${x.maxDiscount || ''}" class="${INPUT} pr-12" placeholder="VD: 50000">
          <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-xs text-foreground-400">VNĐ</span>
        </div>
      </div>
      <div><label class="${LABEL}">Đơn tối thiểu (đ)</label><input type="number" name="minOrder" min="0" step="1000" value="${x.minOrder || 0}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Từ ngày</label><input type="date" name="startDate" value="${x.startDate}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Đến ngày</label><input type="date" name="endDate" value="${x.endDate}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Áp dụng từ giờ (để trống = cả ngày)</label><input type="time" name="startTime" value="${x.startTime}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Đến giờ</label><input type="time" name="endTime" value="${x.endTime}" class="${INPUT}"></div>
      <div class="sm:col-span-2"><label class="${LABEL}">Ngày trong tuần (không chọn = mọi ngày)</label><div class="flex flex-wrap gap-1.5">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<label class="cursor-pointer"><input type="checkbox" name="wd" value="${d}" ${x.weekdays.includes(d) ? 'checked' : ''} class="peer sr-only"><span class="block rounded-md border border-background-300 px-3 py-1.5 text-xs font-semibold peer-checked:border-primary-500 peer-checked:bg-primary-500 peer-checked:text-white">${WEEKDAY_SHORT[d]}</span></label>`).join('')}</div></div>
      <div><label class="${LABEL}">Giới hạn lượt dùng (để trống = không giới hạn)</label><input type="number" name="usageLimit" min="0" value="${x.usageLimit || ''}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Thời hạn đếm ngược sau khi khách lưu mã (giờ) *</label><input type="number" name="countdownHours" min="1" max="720" value="${x.countdownHours || 24}" class="${INPUT}" placeholder="Mặc định: 24 giờ"></div>
      <div><label class="${LABEL}">Trạng thái</label><select name="status" class="${INPUT}"><option value="active">Đang chạy</option><option value="paused" ${x.status === 'paused' ? 'selected' : ''}>Tạm dừng</option></select></div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">${p ? 'Lưu thay đổi' : 'Tạo mã'}</button>`,
    'max-w-2xl',
  );

  const typeSel = m.el.querySelector('#pm-discount-type');
  const valLabel = m.el.querySelector('#pm-discount-val-label');
  const valInput = m.el.querySelector('#pm-discount-val-input');
  const valSuffix = m.el.querySelector('#pm-discount-val-suffix');
  const maxBox = m.el.querySelector('#pm-max-discount-box');

  const syncDiscountType = () => {
    const isAmount = typeSel.value === 'amount';
    if (valLabel) valLabel.textContent = `Mức giảm (${isAmount ? 'VNĐ' : '%'}) *`;
    if (valSuffix) {
      valSuffix.textContent = isAmount ? 'VNĐ' : '%';
      valSuffix.className = `pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-xs ${isAmount ? 'text-accent-600' : 'text-primary-600'}`;
    }
    if (valInput) {
      if (isAmount) {
        valInput.removeAttribute('max');
        valInput.step = '1000';
        valInput.placeholder = 'VD: 30000';
        if (Number(valInput.value) <= 100 && Number(valInput.value) > 0) {
          valInput.value = valInput.value * 1000;
        }
      } else {
        valInput.max = '100';
        valInput.step = '1';
        valInput.placeholder = 'VD: 10, 20';
        if (Number(valInput.value) > 100) {
          valInput.value = 10;
        }
      }
    }
    if (maxBox) {
      maxBox.classList.toggle('hidden', isAmount);
      maxBox.style.display = isAmount ? 'none' : '';
    }
  };

  typeSel.addEventListener('change', syncDiscountType);
  syncDiscountType();

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const form = m.el.querySelector('form');
    const f = formData(form);
    const code = (f.code || '').trim().toUpperCase();
    if (!code || code.length < 3 || code.length > 16 || !/^[A-Z0-9]+$/.test(code)) {
      toast('Mã giảm giá cần 3–16 ký tự chữ hoặc số.', 'error');
      return;
    }
    if (!(f.title || '').trim()) {
      toast('Vui lòng nhập tên chương trình.', 'error');
      return;
    }
    const isAmount = f.discountType === 'amount';
    const discountVal = Number(f.discountValue) || 0;
    if (discountVal <= 0) {
      toast('Vui lòng nhập mức giảm lớn hơn 0.', 'error');
      return;
    }
    if (!isAmount && discountVal > 100) {
      toast('Mức giảm theo % không được vượt quá 100%.', 'error');
      return;
    }
    const maxDiscount = isAmount ? 0 : (Number(f.maxDiscount) || 0);
    const weekdays = [...form.querySelectorAll('[name=wd]:checked')].map((i) => Number(i.value));
    setBusy(btn, true, 'Đang lưu...');
    try {
      await api('owner', 'promotion_save', { ...f, code, id: p ? p.id : '', weekdays, discountValue: discountVal, maxDiscount, minOrder: Number(f.minOrder) || 0, usageLimit: Number(f.usageLimit) || 0, countdownHours: Number(f.countdownHours) || 24 });
      pm.data = null;
      m.close();
      toast(p ? 'Đã cập nhật mã.' : 'Đã tạo mã khuyến mãi.');
      renderPromotions();
    } catch (err) { setBusy(btn, false); toast(err.message, 'error'); }
  });
}

export async function renderPromotions() {
  actions().innerHTML = `<button type="button" id="pm-add" class="${BTN}"><i class="ri-add-line"></i>Tạo mã mới</button>`;
  actions().querySelector('#pm-add').onclick = () => promoForm();
  if (!pm.data) {
    main().innerHTML = loadingBlock();
    try { pm.data = await api('owner', 'promotions'); } catch (e) { main().innerHTML = errorBlock(e.message); return; }
  }
  const { promotions, redemptions } = pm.data;
  const valid = redemptions.filter((r) => r.status !== 'cancelled');
  const hasCode = (raw, code) => String(raw || '').split(',').map((s) => s.trim().toUpperCase()).includes(String(code || '').toUpperCase());
  const stat = (code) => { const l = valid.filter((r) => hasCode(r.code, code)); return { uses: l.length, discount: l.reduce((s, r) => s + r.discount, 0), revenue: l.reduce((s, r) => s + r.paidTotal, 0) }; };
  const list = promotions.filter((p) => {
    if (pm.filter === 'all') return true;
    if (pm.filter === 'used') return stat(p.code).uses > 0;
    return promotionState(p, TODAY) === pm.filter;
  });

  main().innerHTML = `
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-coupon-3-line', 'Mã đang chạy', promotions.filter((p) => promotionState(p, TODAY) === 'active').length, `${promotions.length} mã đã tạo`)}
    ${statCard('ri-shopping-bag-3-line', 'Lượt sử dụng', valid.length, '', 'secondary')}
    ${statCard('ri-price-tag-3-line', 'Tổng tiền đã giảm', money(valid.reduce((s, r) => s + r.discount, 0)), '', 'accent')}
    ${statCard('ri-money-dollar-circle-line', 'Doanh thu từ mã', money(valid.reduce((s, r) => s + r.paidTotal, 0)), '', 'neutral')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ['active', 'Đang chạy'], ['upcoming', 'Sắp diễn ra'], ['paused', 'Tạm dừng'], ['expired', 'Hết hạn'], ['used', 'Đã được sử dụng']].map(([k, l]) => `<button type="button" data-pf="${k}" class="${chip(pm.filter === k)}">${l}</button>`).join('')}</div>
  ${list.length ? `<div class="grid grid-cols-1 gap-4 md:grid-cols-2">${list.map((p) => {
    const st = promotionState(p, TODAY);
    const s = stat(p.code);
    const claimed = p.claimedCount !== undefined && p.claimedCount !== null ? p.claimedCount : ((p.savedCount || 0) + s.uses);
    const remaining = p.usageLimit ? (p.remainingCount !== undefined && p.remainingCount !== null ? p.remainingCount : Math.max(0, p.usageLimit - claimed)) : null;
    const isExhausted = remaining !== null && remaining <= 0;
    return `
    <article class="${CARD} p-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="font-mono text-lg font-extrabold text-primary-700">${esc(p.code)}</p>
          <p class="text-sm font-semibold text-foreground-950">${esc(p.title)}</p>
        </div>
        <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATE[st][1]}">${STATE[st][0]}</span>
      </div>
      <p class="mt-2 text-sm font-semibold text-accent-700">${esc(describeDiscount(p))}${p.minOrder ? ` · đơn từ ${money(p.minOrder)}` : ''}</p>
      <p class="mt-1 text-xs text-foreground-500">${esc(describeConditions(p))}</p>
      <div class="mt-2.5 rounded-md border ${isExhausted ? 'border-accent-200 bg-accent-50/70' : 'border-background-200 bg-background-50'} p-2.5 text-xs">
        ${p.usageLimit ? `
          <div class="mb-2">
            <div class="flex items-center justify-between text-xs font-semibold">
              <span class="flex items-center gap-1.5 ${isExhausted ? 'text-accent-700' : 'text-primary-800'}">
                <i class="ri-numbers-line ${isExhausted ? 'text-accent-600' : 'text-primary-600'}"></i>
                Số lượng còn lại:
                <b class="font-mono text-sm ${isExhausted ? 'text-accent-700' : 'text-primary-700'}">Còn ${remaining}/${p.usageLimit}</b>
                ${isExhausted ? '<span class="rounded bg-accent-100 px-1.5 py-0.2 text-[10px] font-bold text-accent-800">Đã hết số lượng</span>' : ''}
              </span>
              <span class="text-[11px] text-foreground-500">Đã nhận: <b>${claimed}/${p.usageLimit}</b></span>
            </div>
            <div class="mt-1.5 h-2 w-full rounded-full bg-background-200 overflow-hidden">
              <div class="h-full rounded-full ${isExhausted ? 'bg-accent-600' : (remaining <= 5 ? 'bg-gradient-to-r from-amber-500 to-accent-600' : 'bg-gradient-to-r from-primary-500 to-primary-600')} transition-all duration-500" style="width: ${Math.min(100, Math.round((claimed / p.usageLimit) * 100))}%"></div>
            </div>
          </div>
        ` : `
          <div class="mb-1 text-[11px] text-foreground-500 flex items-center gap-1">
            <i class="ri-infinity-line text-foreground-400"></i>Không giới hạn số lượng phát hành
          </div>
        `}
        <div class="border-t border-background-200 pt-1.5 flex items-center justify-between text-[11px]">
          <span class="text-foreground-600 flex items-center gap-1">
            <i class="ri-user-shared-line text-primary-600"></i>Khách đã lưu ví: <b class="text-foreground-900">${p.savedCount || 0}</b>
          </span>
          <span class="text-foreground-600 flex items-center gap-1">
            <i class="ri-checkbox-circle-line text-emerald-600"></i>Đã được sử dụng: <b class="text-foreground-900">${s.uses} đơn</b>
          </span>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
        <div class="rounded-md ${isExhausted ? 'bg-accent-50 border border-accent-200 text-accent-900' : 'bg-background-100'} py-2">
          <p class="font-bold text-sm ${p.usageLimit ? (isExhausted ? 'text-accent-700' : 'text-primary-700') : ''}">
            ${p.usageLimit ? `${remaining}/${p.usageLimit}` : `${p.savedCount || 0} lượt`}
          </p>
          <span class="text-[11px] font-medium text-foreground-600">${p.usageLimit ? 'Số lượng còn lại' : 'Đã phát hành'}</span>
        </div>
        <div class="rounded-md bg-background-100 py-2">
          <p class="font-bold text-sm text-foreground-950">${s.uses} lượt</p>
          <span class="text-[11px] font-medium text-foreground-600">Đã được sử dụng</span>
        </div>
        <div class="rounded-md bg-background-100 py-2"><p class="font-bold text-sm">${money(s.discount)}</p><span class="text-[11px] font-medium text-foreground-600">Đã giảm</span></div>
        <div class="rounded-md bg-background-100 py-2"><p class="font-bold text-sm">${money(s.revenue)}</p><span class="text-[11px] font-medium text-foreground-600">Doanh thu</span></div>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5"><button type="button" data-edit="${p.id}" class="${BTN_SM}"><i class="ri-edit-line"></i>Sửa</button><button type="button" data-extend="${p.id}" class="${BTN_SM}"><i class="ri-calendar-event-line"></i>Mở thêm ngày</button><button type="button" data-pause="${p.id}" class="${BTN_SM}">${p.status === 'paused' ? '<i class="ri-play-line"></i>Chạy lại' : '<i class="ri-pause-line"></i>Tạm dừng'}</button><button type="button" data-del="${p.id}" class="${BTN_SM_DANGER}"><i class="ri-delete-bin-line"></i>Xóa</button></div>
    </article>`;
  }).join('')}</div>` : emptyState('ri-coupon-3-line', pm.filter === 'used' ? 'Chưa có mã nào được sử dụng' : 'Chưa có mã khuyến mãi', pm.filter === 'used' ? 'Khi khách hàng đặt sân và áp dụng mã thành công, các mã đã sử dụng sẽ hiển thị tại đây.' : 'Tạo mã giảm giá để thu hút khách vào khung giờ vắng.')}
  <section class="${CARD} mt-6 overflow-hidden">${sectionTitle('Mục mã đã được sử dụng gần đây')}${redemptions.length ? table(['Mã', 'Đơn', 'Khách', 'Sân · ngày', '>Đã giảm', '>Khách trả', 'Trạng thái'], redemptions.slice(0, 20).map((r) => `<tr><td class="px-4 py-3 font-mono text-xs font-bold text-primary-700">${esc(r.code)}</td><td class="px-4 py-3 font-mono text-xs">${esc(r.bookingCode)}</td><td class="px-4 py-3">${esc(r.customerName)}</td><td class="px-4 py-3 text-xs">${esc(r.courtName)}<br>${dateText(r.bookingDate)}</td><td class="px-4 py-3 text-right text-accent-700">-${money(r.discount)}</td><td class="px-4 py-3 text-right font-semibold">${money(r.paidTotal)}</td><td class="px-4 py-3">${statusBadge(r.status)}</td></tr>`).join(''), 820) : '<p class="px-4 py-5 text-sm text-foreground-500">Chưa có khách nào dùng mã của bạn.</p>'}</section>`;

  const root = main();
  const find = (id) => promotions.find((p) => p.id === id);
  on(root, 'click', '[data-pf]', (e, el) => { pm.filter = el.dataset.pf; renderPromotions(); });
  on(root, 'click', '[data-edit]', (e, el) => promoForm(find(el.dataset.edit)));
  on(root, 'click', '[data-extend]', (e, el) => {
    const p = find(el.dataset.extend);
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
          ${[7, 14, 30].map((d) => `<button type="button" data-quick-days="${d}" class="${BTN_SM}">+${d} ngày</button>`).join('')}
        </div>
        <div><label class="${LABEL}">Ngày kết thúc mới</label><input type="date" name="endDate" min="${TODAY}" value="${addDays(7)}" required class="${INPUT}"></div>
      </form>
    `, 'Lưu gia hạn');
    m.el.querySelectorAll('[data-quick-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        m.el.querySelector('[name="endDate"]').value = addDays(Number(btn.dataset.quickDays));
      });
    });
    m.el.querySelector('[data-ok]').addEventListener('click', async (ev) => {
      const endDate = m.el.querySelector('[name="endDate"]').value;
      if (!endDate || endDate < TODAY) return toast('Ngày kết thúc mới phải từ hôm nay trở đi.', 'error');
      const btn = ev.currentTarget;
      setBusy(btn, true, 'Đang lưu...');
      try {
        await api('owner', 'promotion_extend', { id: p.id, endDate });
        pm.data = null;
        m.close();
        toast(`Đã mở thêm ngày mã ${p.code} đến ${endDate}.`);
        renderPromotions();
      } catch (err) { setBusy(btn, false); toast(err.message, 'error'); }
    });
  });
  on(root, 'click', '[data-pause]', async (e, el) => {
    const p = find(el.dataset.pause);
    await api('owner', 'promotion_status', { id: p.id, status: p.status === 'paused' ? 'active' : 'paused' }).catch((err) => toast(err.message, 'error'));
    pm.data = null;
    toast(p.status === 'paused' ? 'Mã đã chạy lại.' : 'Đã tạm dừng mã.');
    renderPromotions();
  });
  on(root, 'click', '[data-del]', async (e, el) => {
    const p = find(el.dataset.del);
    if (!(await confirmBox({ title: `Xóa mã ${esc(p.code)}?`, message: 'Khách sẽ không thể dùng mã này nữa. Lịch sử đơn đã dùng mã vẫn được giữ.', confirmText: 'Xóa mã', danger: true }))) return;
    await api('owner', 'promotion_delete', { id: p.id });
    pm.data = null;
    toast('Đã xóa mã.');
    renderPromotions();
  });
}

// =====================================================================
// TIỀN CỌC
// =====================================================================

const dp = { tab: 'holding', refunds: null };
window.__resetDeposits = () => { dp.refunds = null; };

export async function renderDeposits() {
  if (!dp.refunds) {
    main().innerHTML = loadingBlock();
    try { dp.refunds = await api('owner', 'refunds'); } catch (e) { main().innerHTML = errorBlock(e.message); return; }
  }
  const received = (b) => ['deposit_claimed', 'deposit_paid'].includes(b.paymentStatus);
  const online = S.bookings.filter((b) => b.source === 'online' && b.depositAmount > 0);
  const refunded = new Set(dp.refunds.map((r) => r.bookingCode));
  const holding = online.filter((b) => received(b) && ['pending', 'confirmed'].includes(b.status));
  const settle = online.filter((b) => received(b) && b.status === 'completed');
  const refund = online.filter((b) => ['refund_pending', 'deposit_claimed', 'deposit_paid', 'paid'].includes(b.paymentStatus) && b.status === 'cancelled' && b.paymentStatus !== 'refunded');
  const sum = (l, f) => l.reduce((s, b) => s + f(b), 0);
  const groups = {
    holding: ['Đang giữ cọc', holding, 'Đơn sắp chơi, khách đã chuyển cọc. Phần còn lại thu tại sân.'],
    settle: ['Cần tất toán', settle, 'Khách đã chơi xong nhưng chưa ghi nhận thu phần còn lại.'],
    refund: ['Chờ hoàn cọc', refund, 'Khách đã hủy đơn sau khi chuyển cọc — chủ sân hoàn tiền thủ công rồi bấm xác nhận.'],
    done: ['Đã hoàn cọc', null, 'Các khoản cọc chủ sân đã xác nhận hoàn trả cho khách.'],
  };
  const rows = (l) => l.map((b) => `<tr>
    <td class="px-4 py-3"><button type="button" data-detail="${b.id}" class="font-mono text-xs font-bold text-primary-700 hover:underline">${esc(b.code)}</button><p class="text-xs text-foreground-500">${esc(b.customerName)} · ${esc(b.customerPhone)}</p></td>
    <td class="px-4 py-3 text-xs">${esc(b.courtName)}<br>${dateText(b.date)} · ${slotText(b)}</td>
    <td class="px-4 py-3 text-right font-semibold">${money(b.totalPrice)}</td>
    <td class="px-4 py-3 text-right font-semibold ${dp.tab === 'refund' ? 'text-amber-700' : 'text-primary-700'}">${money(b.refundInfo?.amount || b.depositAmount)}<p class="text-[10px] font-normal text-foreground-500">${dp.tab === 'refund' ? 'Chờ hoàn tiền cọc' : (b.paymentStatus === 'deposit_claimed' ? 'Khách báo đã chuyển' : 'Đã nhận')}</p></td>
    <td class="px-4 py-3 text-right font-semibold text-accent-700">${money(Math.max(0, b.totalPrice - b.depositAmount))}</td>
    <td class="px-4 py-3"><div class="flex justify-end gap-1.5">${dp.tab === 'refund' ? `<button type="button" data-refund="${b.id}" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-amber-400 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"><i class="ri-hand-coin-line"></i>Hoàn cọc tay</button>` : `<button type="button" data-settle="${b.id}" class="${BTN_SM_PRI}"><i class="ri-hand-coin-line"></i>Thu đủ</button>`}</div></td></tr>`).join('');

  main().innerHTML = `
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-safe-2-line', 'Cọc đang giữ', money(sum(holding, (b) => b.depositAmount)), `${holding.length} đơn sắp chơi`)}
    ${statCard('ri-hand-coin-line', 'Còn phải thu tại sân', money(sum([...holding, ...settle], (b) => b.totalPrice - b.depositAmount)), '', 'secondary')}
    ${statCard('ri-refund-2-line', 'Cần hoàn cho khách', money(sum(refund, (b) => b.depositAmount)), `${refund.length} đơn đã hủy`, 'accent')}
    ${statCard('ri-checkbox-circle-line', 'Đã hoàn', money(dp.refunds.reduce((s, r) => s + r.amount, 0)), `${dp.refunds.length} phiếu`, 'neutral')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${Object.entries(groups).map(([k, [l, li]]) => `<button type="button" data-dt="${k}" class="${chip(dp.tab === k)}">${l}<span class="opacity-75">${li ? li.length : dp.refunds.length}</span></button>`).join('')}</div>
  <p class="mb-3 text-xs text-foreground-500">${groups[dp.tab][2]}</p>
  <div class="${CARD} overflow-hidden">${dp.tab === 'done'
      ? dp.refunds.length ? table(['Mã đơn', 'Khách · sân', '>Số tiền', 'Hình thức', 'Ghi chú', 'Ngày lập', ''], dp.refunds.map((r) => `<tr><td class="px-4 py-3 font-mono text-xs font-bold">${esc(r.bookingCode)}</td><td class="px-4 py-3 text-xs">${esc(r.customerName)}<br>${esc(r.courtName)}</td><td class="px-4 py-3 text-right font-semibold">${money(r.amount)}</td><td class="px-4 py-3 text-xs">${{ cash: 'Tiền mặt', transfer: 'Chuyển khoản', vietqr: 'VietQR' }[r.method]}</td><td class="px-4 py-3 text-xs">${esc(r.note)}</td><td class="px-4 py-3 text-xs">${formatDateTime(r.createdAt)}</td><td class="px-4 py-3 text-right"><button type="button" data-unrefund="${r.id}" class="${BTN_SM_DANGER}">Gỡ</button></td></tr>`).join(''), 820) : `<div class="p-4">${emptyState('ri-refund-2-line', 'Chưa có phiếu hoàn cọc')}</div>`
      : groups[dp.tab][1].length ? table(['Đơn · khách', 'Sân · giờ', '>Tổng', '>Cọc', '>Còn lại', '>Thao tác'], rows(groups[dp.tab][1]), 860) : `<div class="p-4">${emptyState('ri-safe-2-line', 'Không có đơn nào trong mục này')}</div>`
    }</div>`;

  const root = main();
  const find = (id) => S.bookings.find((b) => b.id === id);
  on(root, 'click', '[data-dt]', (e, el) => { dp.tab = el.dataset.dt; renderDeposits(); });
  on(root, 'click', '[data-detail]', (e, el) => openBookingDetail(find(el.dataset.detail)));
  on(root, 'click', '[data-settle]', async (e, el) => {
    const b = find(el.dataset.settle);
    if (!(await confirmBox({ title: 'Ghi nhận thu đủ?', message: `Xác nhận đã thu ${money(b.totalPrice - b.depositAmount)} còn lại của đơn ${esc(b.code)}.`, confirmText: 'Đã thu đủ' }))) return;
    try {
      const u = await api('owner', 'mark_paid', { id: b.id, method: 'cash' });
      Object.assign(b, u);
      toast('Đã tất toán đơn.');
      renderDeposits();
    } catch (err) { toast(err.message, 'error'); }
  });
  on(root, 'click', '[data-refund]', (e, el) => {
    const b = find(el.dataset.refund);
    if (b) openRefundModal(b);
  });
  on(root, 'click', '[data-unrefund]', async (e, el) => {
    if (!(await confirmBox({ title: 'Gỡ phiếu hoàn cọc?', message: 'Đơn sẽ quay lại danh sách cần hoàn.', confirmText: 'Gỡ phiếu', danger: true }))) return;
    await api('owner', 'refund_remove', { id: el.dataset.unrefund });
    dp.refunds = null;
    renderDeposits();
  });
}
