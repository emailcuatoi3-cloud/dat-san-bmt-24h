/**
 * Các khối tùy chọn thu gọn dùng chung cho Modal Thêm / Sửa sân (Chủ sân & Quản trị):
 * 1. mountSubCourtsOption: Mặc định 1 sân (Sân 1), thu gọn thành 1 dòng option; bấm mở hoặc "+ Thêm sân" để thêm nhiều sân con.
 * 2. mountCourtImagesOption: Tải nhiều ảnh từ máy + thu gọn tùy chọn nhập URL / ảnh mẫu + dải xem trước gọn nhẹ.
 */
import { api, esc, toast } from '../core/ui.js';

const DEFAULT_INPUT = 'w-full rounded-md border border-background-300 bg-white px-3 py-2 text-sm text-foreground-900 outline-none focus:border-primary-500';
const DEFAULT_BTN_SM = 'inline-flex cursor-pointer items-center gap-1 rounded-md border border-background-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-foreground-700 hover:border-primary-400 hover:text-primary-700';
const DEFAULT_BTN_PRI = 'inline-flex cursor-pointer items-center gap-1 rounded-md bg-primary-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600';
const DEFAULT_BTN_DANGER = 'inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100';

export function mountSubCourtsOption({
  container,
  initialSubCourts = [{ name: 'Sân 1', area: '', fieldType: '' }],
  getDefaultArea = () => '',
  areaListId = '',
  inputCls = DEFAULT_INPUT,
  btnPriCls = DEFAULT_BTN_PRI,
  btnDangerCls = DEFAULT_BTN_DANGER,
} = {}) {
  const items = (Array.isArray(initialSubCourts) && initialSubCourts.length
    ? initialSubCourts
    : [{ name: 'Sân 1', area: getDefaultArea() || '', fieldType: '' }]
  ).map((sc, i) => (typeof sc === 'string'
    ? { name: sc, area: getDefaultArea() || '', fieldType: '' }
    : { name: sc?.name || `Sân ${i + 1}`, area: sc?.area || '', fieldType: sc?.fieldType || '' }));

  let expanded = false;

  container.innerHTML = `
    <div class="rounded-md border border-background-200 bg-background-50 p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground-900">
          <input type="checkbox" data-sub-toggle class="accent-primary-500">
          <span>Sân con trong cơ sở</span>
          <span data-sub-count class="rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-bold text-primary-800">${items.length} sân</span>
          <span data-sub-summary class="hidden sm:inline max-w-[230px] truncate text-xs font-normal text-foreground-500"></span>
        </label>
        <button type="button" data-add-sub class="${btnPriCls} !py-1 !text-xs"><i class="ri-add-line"></i>Thêm sân</button>
      </div>
      <div data-sub-panel class="hidden mt-2.5 border-t border-background-200 pt-2.5">
        <p class="text-[11px] text-foreground-500">Mỗi dòng là một sân hiển thị trên lịch đặt (mặc định 1 sân; có thể đổi tên, nhập khu vực hoặc loại sân riêng).</p>
        <div class="mt-2 hidden gap-2 px-2 text-[11px] font-semibold text-foreground-500 sm:grid sm:grid-cols-[24px_1fr_1fr_1fr_30px]">
          <span>#</span><span>Tên sân *</span><span>Khu vực</span><span>Loại sân / Ghi chú</span><span></span>
        </div>
        <div data-sub-list class="mt-1.5 max-h-52 space-y-1.5 overflow-y-auto pr-0.5"></div>
      </div>
    </div>
  `;

  const toggleEl = container.querySelector('[data-sub-toggle]');
  const panelEl = container.querySelector('[data-sub-panel]');
  const listEl = container.querySelector('[data-sub-list]');
  const countEl = container.querySelector('[data-sub-count]');
  const summaryEl = container.querySelector('[data-sub-summary]');

  const rowHtml = (sc, idx) => `
    <div class="sub-court-row grid grid-cols-1 gap-1.5 rounded-md border border-background-200 bg-white p-2 text-xs sm:grid-cols-[24px_1fr_1fr_1fr_auto] sm:items-center">
      <span data-sub-idx class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-700">${idx + 1}</span>
      <input type="text" data-sub-name class="${inputCls} !py-1 text-xs" placeholder="Tên sân (VD: Sân ${idx + 1})" value="${esc(sc.name || `Sân ${idx + 1}`)}">
      <input type="text" data-sub-area ${areaListId ? `list="${esc(areaListId)}"` : ''} class="${inputCls} !py-1 text-xs" placeholder="Khu vực / vị trí" value="${esc(sc.area || '')}">
      <input type="text" data-sub-type class="${inputCls} !py-1 text-xs" placeholder="Loại / ghi chú" value="${esc(sc.fieldType || '')}">
      <button type="button" data-remove-sub class="${btnDangerCls} justify-self-end !p-1 sm:justify-self-auto" title="Xóa sân này"><i class="ri-delete-bin-line"></i></button>
    </div>
  `;

  const syncMeta = () => {
    const rows = Array.from(listEl.querySelectorAll('.sub-court-row'));
    const names = [];
    rows.forEach((row, i) => {
      const badge = row.querySelector('[data-sub-idx]');
      if (badge) badge.textContent = String(i + 1);
      const nameIn = row.querySelector('[data-sub-name]');
      if (nameIn) {
        nameIn.placeholder = `Tên sân (VD: Sân ${i + 1})`;
        if (nameIn.value.trim()) names.push(nameIn.value.trim());
      }
    });
    countEl.textContent = `${rows.length} sân`;
    summaryEl.textContent = names.length ? `(${names.join(', ')})` : '';
  };

  const setExpanded = (next) => {
    expanded = Boolean(next);
    toggleEl.checked = expanded;
    panelEl.classList.toggle('hidden', !expanded);
  };

  listEl.innerHTML = items.map((sc, i) => rowHtml(sc, i)).join('');
  syncMeta();

  toggleEl.addEventListener('change', () => setExpanded(toggleEl.checked));
  listEl.addEventListener('input', syncMeta);

  container.querySelector('[data-add-sub]').addEventListener('click', () => {
    if (!expanded) setExpanded(true);
    const nextIdx = listEl.querySelectorAll('.sub-court-row').length + 1;
    listEl.insertAdjacentHTML('beforeend', rowHtml({
      name: `Sân ${nextIdx}`,
      area: getDefaultArea() || '',
      fieldType: '',
    }, nextIdx - 1));
    syncMeta();
    const added = listEl.querySelector('.sub-court-row:last-child [data-sub-name]');
    added?.focus();
    added?.select();
  });

  listEl.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove-sub]');
    if (!rm) return;
    const rows = listEl.querySelectorAll('.sub-court-row');
    if (rows.length <= 1) {
      toast('Cơ sở cần có ít nhất 1 sân.', 'error');
      return;
    }
    rm.closest('.sub-court-row')?.remove();
    syncMeta();
  });

  return {
    getValue() {
      const subCourts = [];
      const subCourtDetails = [];
      const seen = new Set();
      let dupError = '';
      listEl.querySelectorAll('.sub-court-row').forEach((row) => {
        const sName = row.querySelector('[data-sub-name]')?.value.trim() || '';
        if (!sName) return;
        const key = sName.toLowerCase();
        if (seen.has(key)) {
          dupError = `Tên sân "${sName}" đang bị trùng, vui lòng đặt tên khác nhau.`;
          return;
        }
        seen.add(key);
        subCourts.push(sName);
        subCourtDetails.push({
          name: sName,
          area: row.querySelector('[data-sub-area]')?.value.trim() || '',
          fieldType: row.querySelector('[data-sub-type]')?.value.trim() || '',
        });
      });
      return { subCourts, subCourtDetails, error: dupError };
    },
  };
}

export function mountCourtImagesOption({
  container,
  initialImages = [],
  apiFile = 'owner',
  sampleImages = [],
  inputCls = DEFAULT_INPUT,
  btnSmCls = DEFAULT_BTN_SM,
} = {}) {
  let images = Array.from(new Set((Array.isArray(initialImages) ? initialImages : []).map((x) => String(x || '').trim()).filter(Boolean)));
  let uploading = false;
  let showUrlPanel = false;

  container.innerHTML = `
    <div class="rounded-md border border-background-200 bg-background-50 p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm font-semibold text-foreground-900"><i class="ri-image-2-line text-primary-600 mr-1"></i>Ảnh sân</span>
          <span data-img-count class="rounded-full bg-background-200 px-2 py-0.5 text-[11px] font-bold text-foreground-700">${images.length} ảnh</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <label class="${btnSmCls} !border-primary-300 !bg-primary-50 !text-primary-800 hover:!bg-primary-100">
            <i class="ri-upload-2-line"></i><span data-img-upload-lbl>Chọn ảnh từ máy</span>
            <input type="file" data-img-file accept="image/jpeg,image/png,image/webp,image/gif" multiple class="hidden">
          </label>
          <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-background-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-foreground-700 hover:border-primary-400">
            <input type="checkbox" data-img-url-toggle class="accent-primary-500">
            <span>URL / Ảnh mẫu</span>
          </label>
        </div>
      </div>
      <div data-img-thumbs class="mt-2.5"></div>
      <div data-img-url-panel class="hidden mt-2.5 border-t border-background-200 pt-2.5">
        <label class="mb-1 block text-[11px] font-semibold text-foreground-600">Đường dẫn ảnh (mỗi dòng 1 link https:// hoặc /uploads/...)</label>
        <textarea data-img-textarea rows="2" class="${inputCls} text-xs" placeholder="https://...">${esc(images.join('\n'))}</textarea>
        ${sampleImages.length ? `
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            ${sampleImages.map((u, i) => `<button type="button" data-img-sample="${esc(u)}" class="${btnSmCls} !py-1"><i class="ri-image-add-line"></i>Ảnh mẫu ${i + 1}</button>`).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;

  const countEl = container.querySelector('[data-img-count]');
  const thumbsEl = container.querySelector('[data-img-thumbs]');
  const fileInput = container.querySelector('[data-img-file]');
  const uploadLbl = container.querySelector('[data-img-upload-lbl]');
  const urlToggle = container.querySelector('[data-img-url-toggle]');
  const urlPanel = container.querySelector('[data-img-url-panel]');
  const textareaEl = container.querySelector('[data-img-textarea]');

  const syncTextarea = () => {
    if (document.activeElement !== textareaEl) {
      textareaEl.value = images.join('\n');
    }
  };

  const renderThumbs = () => {
    countEl.textContent = `${images.length} ảnh`;
    if (!images.length) {
      thumbsEl.innerHTML = '<p class="text-[11px] text-foreground-500">Chưa có ảnh — bấm <b>Chọn ảnh từ máy</b> (hỗ trợ chọn nhiều ảnh cùng lúc) hoặc bật <b>URL / Ảnh mẫu</b>.</p>';
      syncTextarea();
      return;
    }
    thumbsEl.innerHTML = `
      <div class="flex flex-wrap gap-2">
        ${images.map((src, i) => `
          <div class="group relative h-14 w-20 overflow-hidden rounded-md border ${i === 0 ? 'border-primary-500 ring-1 ring-primary-300' : 'border-background-300'} bg-white">
            <img src="${esc(src)}" alt="Ảnh sân ${i + 1}" class="h-full w-full object-cover">
            ${i === 0 ? '<span class="absolute left-0.5 top-0.5 rounded bg-primary-600/90 px-1 text-[9px] font-bold text-white">Bìa</span>' : `<button type="button" data-img-cover="${i}" title="Đặt làm ảnh bìa" class="absolute left-0.5 top-0.5 hidden h-4 w-4 cursor-pointer items-center justify-center rounded bg-black/65 text-[10px] text-white group-hover:flex"><i class="ri-arrow-up-line"></i></button>`}
            <button type="button" data-img-del="${i}" title="Xóa ảnh này" class="absolute right-0.5 top-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-black/70 text-[10px] text-white hover:bg-rose-600"><i class="ri-close-line"></i></button>
          </div>
        `).join('')}
      </div>
    `;
    syncTextarea();
  };

  renderThumbs();

  urlToggle.addEventListener('change', () => {
    showUrlPanel = urlToggle.checked;
    urlPanel.classList.toggle('hidden', !showUrlPanel);
  });

  textareaEl.addEventListener('input', () => {
    images = Array.from(new Set(textareaEl.value.split('\n').map((s) => s.trim()).filter(Boolean)));
    renderThumbs();
  });

  container.addEventListener('click', (e) => {
    const sampleBtn = e.target.closest('[data-img-sample]');
    if (sampleBtn) {
      const u = sampleBtn.dataset.imgSample;
      if (u && !images.includes(u)) {
        images.push(u);
        renderThumbs();
      }
      return;
    }
    const delBtn = e.target.closest('[data-img-del]');
    if (delBtn) {
      const idx = Number(delBtn.dataset.imgDel);
      if (!Number.isNaN(idx)) {
        images.splice(idx, 1);
        renderThumbs();
      }
      return;
    }
    const covBtn = e.target.closest('[data-img-cover]');
    if (covBtn) {
      const idx = Number(covBtn.dataset.imgCover);
      if (!Number.isNaN(idx) && idx > 0 && idx < images.length) {
        const [picked] = images.splice(idx, 1);
        images.unshift(picked);
        renderThumbs();
      }
    }
  });

  fileInput.addEventListener('change', async () => {
    const files = Array.from(fileInput.files || []).filter((f) => f && f.type.startsWith('image/'));
    fileInput.value = '';
    if (!files.length) return;

    const fd = new FormData();
    let accepted = 0;
    files.forEach((f) => {
      if (f.size > 8 * 1024 * 1024) {
        toast(`Ảnh "${f.name}" vượt quá 8MB nên được bỏ qua.`, 'error');
        return;
      }
      fd.append('images[]', f);
      accepted++;
    });
    if (!accepted) return;

    uploading = true;
    uploadLbl.textContent = `Đang tải (${accepted})...`;
    try {
      const res = await api(apiFile, 'court_upload_images', fd);
      const urls = Array.isArray(res?.urls) ? res.urls : (Array.isArray(res?.paths) ? res.paths : []);
      if (urls.length) {
        urls.forEach((u) => {
          if (u && !images.includes(u)) images.push(u);
        });
        renderThumbs();
        toast(`Đã thêm ${urls.length} ảnh sân.`);
      } else {
        toast('Không tải được ảnh lên máy chủ.', 'error');
      }
    } catch (err) {
      toast(err.message || 'Lỗi tải ảnh sân.', 'error');
    } finally {
      uploading = false;
      uploadLbl.textContent = 'Chọn ảnh từ máy';
    }
  });

  return {
    getImages: () => [...images],
    isUploading: () => uploading,
  };
}

