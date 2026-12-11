/** Trang Khách - Viết đánh giá (/danh-gia). */
import { APP, api, esc, url, toast, setBusy, loadingBlock } from '../core/ui.js';
import { readMyBookingCodes } from '../lib/myBookings.js';
import { formatShortDate } from '../lib/format.js';

const root = document.getElementById('customer-review-root');
const state = {
  loading: true,
  eligible: [],
  selectedCode: '',
  rating: 5,
  comment: '',
  successMsg: '',
  successSlug: '',
  errorMsg: '',
};

const preselectCode = (new URLSearchParams(location.search).get('code') || '').trim().toUpperCase();

async function loadEligible() {
  state.loading = true;
  render();
  try {
    const codes = readMyBookingCodes();
    const data = await api('account', 'bookings', { codes });
    const reviewed = new Set((data.reviewed || []).map((c) => String(c).toUpperCase()));
    state.eligible = (data.bookings || []).filter(
      (b) => b.status === 'completed' && !reviewed.has(String(b.code).toUpperCase()),
    );
    if (preselectCode && state.eligible.some((b) => String(b.code).toUpperCase() === preselectCode)) {
      state.selectedCode = preselectCode;
    } else if (!state.eligible.some((b) => b.code === state.selectedCode)) {
      state.selectedCode = state.eligible[0]?.code || '';
    }
    state.errorMsg = '';
  } catch (err) {
    state.errorMsg = err.message || 'Không tải được danh sách đơn đặt sân.';
  }
  state.loading = false;
  render();
}

function render() {
  if (!root) return;
  if (state.loading) {
    root.innerHTML = `<div class="rounded-lg border border-background-200 bg-white p-6">${loadingBlock('Đang tải đơn đã hoàn thành...')}</div>`;
    return;
  }

  const inputCls = 'box-border w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none';
  const starPills = [1, 2, 3, 4, 5].map((n) => {
    const active = state.rating === n;
    return `<label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400'}">
      <input type="radio" name="rating" value="${n}" ${active ? 'checked' : ''} class="accent-primary-600">
      <span>${n}</span><span class="text-amber-500">★</span>
    </label>`;
  }).join('');

  const noBookingsNotice = !state.eligible.length ? `
    <div class="mb-4 rounded-md border border-background-200 bg-background-50 p-4 text-xs leading-relaxed text-foreground-700">
      <p class="font-semibold text-foreground-900">Bạn chưa có đơn nào đã hoàn thành và chưa đánh giá.</p>
      <p class="mt-1">${APP.user
        ? `Hãy <a href="${url('/tim-san')}" class="font-semibold text-primary-700 underline">đặt sân</a> và hoàn thành lượt chơi để gửi đánh giá thực tế.`
        : `Nếu bạn đã đặt sân, hãy <a href="${url('/dang-nhap?redirect=/danh-gia')}" class="font-semibold text-primary-700 underline">đăng nhập</a> hoặc kiểm tra đơn tại <a href="${url('/tai-khoan?tab=history')}" class="font-semibold text-primary-700 underline">Lịch sử đặt sân</a>.`}</p>
    </div>` : '';

  root.innerHTML = `
    <div class="rounded-lg border border-background-200 bg-white p-5 md:p-6">
      ${state.successMsg ? `<div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-3 text-xs text-primary-800">
        <span><i class="ri-checkbox-circle-line mr-1"></i>${esc(state.successMsg)}</span>
        ${state.successSlug ? `<a href="${url('/san/' + state.successSlug)}" class="font-semibold text-primary-700 underline">Xem đánh giá trên trang sân</a>` : ''}
      </div>` : ''}
      ${state.errorMsg ? `<div class="mb-4 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-3 text-xs text-accent-900">${esc(state.errorMsg)}</div>` : ''}
      ${noBookingsNotice}
      <form id="rv-page-form" class="space-y-4">
        <div>
          <label for="rv-booking" class="mb-1.5 block text-xs font-semibold text-foreground-700">Chọn đơn đặt sân</label>
          <select id="rv-booking" name="bookingCode" class="${inputCls}" ${state.eligible.length ? '' : 'disabled'}>
            ${state.eligible.length
              ? state.eligible.map((b) => `<option value="${esc(b.code)}" ${b.code === state.selectedCode ? 'selected' : ''}>${esc(b.code)} - ${esc(b.courtName)} - ${esc(formatShortDate(b.date))}</option>`).join('')
              : '<option value="">Không có đơn đủ điều kiện</option>'}
          </select>
          <p class="mt-1 text-[11px] text-foreground-500">Chỉ hiển thị các đơn đã hoàn thành và chưa đánh giá.</p>
        </div>

        <div>
          <span class="mb-1.5 block text-xs font-semibold text-foreground-700">Số sao</span>
          <div id="rv-stars" class="flex flex-wrap gap-2">${starPills}</div>
        </div>

        <div>
          <label for="rv-comment" class="mb-1.5 block text-xs font-semibold text-foreground-700">Nhận xét</label>
          <textarea id="rv-comment" name="comment" rows="4" maxlength="500" class="${inputCls}" placeholder="Bạn thấy sân thế nào?">${esc(state.comment)}</textarea>
        </div>

        <button type="submit" id="rv-submit-btn" ${state.eligible.length ? '' : 'disabled'} class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50">
          Gửi đánh giá
        </button>
      </form>
    </div>`;

  const form = root.querySelector('#rv-page-form');
  form?.querySelector('#rv-booking')?.addEventListener('change', (e) => {
    state.selectedCode = e.target.value;
  });
  form?.querySelectorAll('input[name="rating"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.rating = Number(e.target.value) || 5;
      state.comment = form.querySelector('#rv-comment')?.value || '';
      render();
    });
  });
  form?.querySelector('#rv-comment')?.addEventListener('input', (e) => {
    state.comment = e.target.value;
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selected = state.eligible.find((b) => b.code === state.selectedCode);
    if (!selected) return toast('Chưa có đơn đặt sân hoàn thành để đánh giá.', 'error');
    const comment = (form.querySelector('#rv-comment')?.value || '').trim();
    if (comment.length < 5) return toast('Vui lòng nhập nhận xét ít nhất 5 ký tự.', 'error');

    const btn = form.querySelector('#rv-submit-btn');
    setBusy(btn, true, 'Đang gửi...');
    try {
      await api('reviews', 'submit', {
        bookingCode: selected.code,
        courtSlug: selected.courtSlug || '',
        rating: state.rating,
        comment,
        codes: readMyBookingCodes(),
      });
      state.comment = '';
      state.rating = 5;
      state.successMsg = `Đã gửi đánh giá cho đơn ${selected.code} (${selected.courtName}) thành công!`;
      state.successSlug = selected.courtSlug || '';
      toast('Cảm ơn bạn! Đánh giá đã được gửi.');
      await loadEligible();
    } catch (err) {
      toast(err.message || 'Không gửi được đánh giá.', 'error');
      setBusy(btn, false);
    }
  });
}

loadEligible();
