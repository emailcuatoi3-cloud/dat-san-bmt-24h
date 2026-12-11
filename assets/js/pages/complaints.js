/** Trang Khách - Gửi khiếu nại & theo dõi Khiếu nại của tôi (/khieu-nai). */
import { APP, api, esc, toast, setBusy, loadingBlock, emptyState } from '../core/ui.js';
import { readMyBookingCodes } from '../lib/myBookings.js';
import { formatShortDate } from '../lib/format.js';

const REPORT_IDS_KEY = 'bmt24h_my_report_ids';
const COMPLAINT_TYPES = [
  'Cơ sở vật chất',
  'Không được hoàn tiền cọc',
  'Sân không đúng lịch / tự ý đổi hủy',
  'Thái độ phục vụ của nhân viên / chủ sân',
  'Thu tiền thừa / phụ thu không rõ ràng',
  'Thông tin giá / địa chỉ sai thực tế',
  'Vấn đề khác',
];
const RSTATUS = {
  open: ['Chờ xử lý', 'bg-amber-100 text-amber-800'],
  reviewing: ['Đang xử lý', 'bg-secondary-50 text-secondary-800'],
  resolved: ['Đã xử lý', 'bg-emerald-100 text-emerald-800'],
  rejected: ['Từ chối', 'bg-red-50 text-red-600'],
};

const root = document.getElementById('customer-complaint-root');
const state = {
  loading: true,
  bookings: [],
  reports: [],
  selectedBooking: '',
  reason: COMPLAINT_TYPES[0],
  detail: '',
  reporterName: APP.user?.fullName || '',
  reporterContact: APP.user?.phone || APP.user?.email || '',
  successMsg: '',
  errorMsg: '',
};

function readSavedReportIds() {
  try {
    const raw = localStorage.getItem(REPORT_IDS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string' && x) : [];
  } catch {
    return [];
  }
}

function saveReportId(id) {
  if (!id) return;
  try {
    const next = [id, ...readSavedReportIds().filter((x) => x !== id)].slice(0, 50);
    localStorage.setItem(REPORT_IDS_KEY, JSON.stringify(next));
  } catch {}
}

async function loadData() {
  state.loading = true;
  render();
  try {
    const codes = readMyBookingCodes();
    const reportIds = readSavedReportIds();
    const [bData, rData] = await Promise.all([
      api('account', 'bookings', { codes }),
      api('account', 'my_reports', { codes, reportIds }),
    ]);
    state.bookings = bData.bookings || [];
    state.reports = Array.isArray(rData) ? rData : [];
    const preCode = (new URLSearchParams(location.search).get('code') || '').trim().toUpperCase();
    if (preCode && state.bookings.some((b) => String(b.code).toUpperCase() === preCode)) {
      state.selectedBooking = preCode;
    } else if (!state.selectedBooking && state.bookings[0]) {
      state.selectedBooking = state.bookings[0].code;
    }
    state.errorMsg = '';
  } catch (err) {
    state.errorMsg = err.message || 'Không tải được dữ liệu khiếu nại.';
  }
  state.loading = false;
  render();
}

function render() {
  if (!root) return;
  if (state.loading) {
    root.innerHTML = `<div class="rounded-lg border border-background-200 bg-white p-6">${loadingBlock('Đang tải thông tin khiếu nại...')}</div>`;
    return;
  }

  const inputCls = 'box-border w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none';
  const needsContact = !APP.user && !state.selectedBooking;

  root.innerHTML = `
    <div class="rounded-lg border border-background-200 bg-white p-5 md:p-6">
      ${state.successMsg ? `<div class="mb-4 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-3 text-xs text-primary-800"><i class="ri-checkbox-circle-line mr-1"></i>${esc(state.successMsg)}</div>` : ''}
      ${state.errorMsg ? `<div class="mb-4 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-3 text-xs text-accent-900">${esc(state.errorMsg)}</div>` : ''}
      <form id="cp-page-form" class="space-y-4">
        <div>
          <label for="cp-booking" class="mb-1.5 block text-xs font-semibold text-foreground-700">Đơn đặt sân (nếu có)</label>
          <select id="cp-booking" name="bookingCode" class="${inputCls}">
            <option value="">-- Không chọn / Khiếu nại chung --</option>
            ${state.bookings.map((b) => `<option value="${esc(b.code)}" ${b.code === state.selectedBooking ? 'selected' : ''}>${esc(b.code)} - ${esc(b.courtName)} - ${esc(formatShortDate(b.date))}</option>`).join('')}
          </select>
        </div>

        <div>
          <label for="cp-reason" class="mb-1.5 block text-xs font-semibold text-foreground-700">Loại khiếu nại</label>
          <select id="cp-reason" name="reason" class="${inputCls}">
            ${COMPLAINT_TYPES.map((t) => `<option value="${esc(t)}" ${t === state.reason ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
        </div>

        ${needsContact ? `<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label for="cp-name" class="mb-1.5 block text-xs font-semibold text-foreground-700">Họ tên</label>
            <input id="cp-name" type="text" value="${esc(state.reporterName)}" placeholder="Nguyễn Minh Quân" class="${inputCls}">
          </div>
          <div>
            <label for="cp-contact" class="mb-1.5 block text-xs font-semibold text-foreground-700">SĐT / Email nhận phản hồi <span class="text-accent-600">*</span></label>
            <input id="cp-contact" type="text" value="${esc(state.reporterContact)}" placeholder="0912 345 678 hoặc email" class="${inputCls}">
          </div>
        </div>` : ''}

        <div>
          <label for="cp-detail" class="mb-1.5 block text-xs font-semibold text-foreground-700">Nội dung <span class="text-accent-600">*</span></label>
          <textarea id="cp-detail" name="detail" rows="4" maxlength="1000" class="${inputCls}" placeholder="Mô tả vấn đề bạn gặp">${esc(state.detail)}</textarea>
        </div>

        <button type="submit" id="cp-submit-btn" class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50">
          Gửi khiếu nại
        </button>
      </form>
    </div>

    <section class="mt-8">
      <h2 class="mb-3 font-heading text-base font-bold text-foreground-950">Khiếu nại của tôi</h2>
      <div class="overflow-hidden rounded-lg border border-background-200 bg-white">
        ${state.reports.length ? `<div class="overflow-x-auto">
          <table class="w-full text-sm" style="min-width:560px">
            <thead class="bg-background-100 text-left text-xs font-semibold text-foreground-500">
              <tr>
                <th class="px-4 py-3">Mã</th>
                <th class="px-4 py-3">Nội dung</th>
                <th class="px-4 py-3">Trạng thái</th>
                <th class="px-4 py-3">Phản hồi của sân</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-background-200">
              ${state.reports.map((r) => {
                const st = RSTATUS[r.status] || RSTATUS.open;
                return `<tr>
                  <td class="px-4 py-3 font-mono text-xs font-semibold text-foreground-700 whitespace-nowrap">${esc(r.id)}</td>
                  <td class="px-4 py-3 text-xs text-foreground-800">
                    <p class="font-semibold text-foreground-950">${esc(r.reason)}</p>
                    ${r.detail ? `<p class="mt-0.5 text-foreground-600">${esc(r.detail)}</p>` : ''}
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap"><span class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st[1]}">${st[0]}</span></td>
                  <td class="px-4 py-3 text-xs text-foreground-600">${r.resolutionNote ? esc(r.resolutionNote) : '<span class="text-foreground-400">Chưa có phản hồi</span>'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : `<div class="p-6">${emptyState('ri-flag-line', 'Bạn chưa gửi khiếu nại nào')}</div>`}
      </div>
    </section>`;

  const form = root.querySelector('#cp-page-form');
  form?.querySelector('#cp-booking')?.addEventListener('change', (e) => {
    state.selectedBooking = e.target.value;
    state.reason = form.querySelector('#cp-reason')?.value || state.reason;
    state.detail = form.querySelector('#cp-detail')?.value || '';
    render();
  });
  form?.querySelector('#cp-reason')?.addEventListener('change', (e) => {
    state.reason = e.target.value;
  });
  form?.querySelector('#cp-detail')?.addEventListener('input', (e) => {
    state.detail = e.target.value;
  });
  form?.querySelector('#cp-name')?.addEventListener('input', (e) => {
    state.reporterName = e.target.value;
  });
  form?.querySelector('#cp-contact')?.addEventListener('input', (e) => {
    state.reporterContact = e.target.value;
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const detail = (form.querySelector('#cp-detail')?.value || '').trim();
    const reason = form.querySelector('#cp-reason')?.value || state.reason;
    if (detail.length < 5) return toast('Vui lòng mô tả vấn đề bạn gặp (ít nhất 5 ký tự).', 'error');

    const selected = state.bookings.find((b) => b.code === state.selectedBooking);
    const name = APP.user?.fullName || selected?.customerName || state.reporterName.trim();
    const contact = APP.user?.phone || APP.user?.email || selected?.customerPhone || selected?.customerEmail || state.reporterContact.trim();
    if (!contact) return toast('Vui lòng nhập SĐT hoặc Email nhận phản hồi.', 'error');

    const btn = form.querySelector('#cp-submit-btn');
    setBusy(btn, true, 'Đang gửi...');
    try {
      const res = await api('reviews', 'report_submit', {
        targetType: selected ? 'booking' : 'court',
        targetId: selected ? selected.code : '',
        targetLabel: selected ? `Đơn ${selected.code} · ${selected.courtName}` : 'Khiếu nại từ khách hàng',
        reason,
        detail,
        severity: 'medium',
        reporterName: name,
        reporterContact: contact,
      });
      if (res?.id) saveReportId(res.id);
      state.detail = '';
      state.successMsg = `Đã gửi khiếu nại #${res?.id || ''} thành công! Ban Quản trị sẽ xem xét và phản hồi sớm.`;
      toast('Đã gửi khiếu nại thành công!');
      await loadData();
    } catch (err) {
      toast(err.message || 'Không gửi được khiếu nại.', 'error');
      setBusy(btn, false);
    }
  });
}

loadData();
