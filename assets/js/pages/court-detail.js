/** Chi tiết sân: thư viện ảnh, khung giờ trống hôm nay, đánh giá, sân lân cận. */
import { $, $$, PAGE, api, esc, url, statusBadge, formatVnd, toast } from '../core/ui.js';
import { bindFavoriteButtons, courtCard } from '../core/components.js';
import { openReviewModal } from '../core/reviewModal.js';
import { openReportModal } from '../core/reportModal.js';
import { buildDynamicDaySlots, pricePerHourAt } from '../lib/courtPricing.js';
import { timeToMinutes } from '../lib/booking.js';
import { formatLongDate, isPastSlot, toIsoDate } from '../lib/format.js';
import { readMyBookingCodes } from '../lib/myBookings.js';
import { subscribeSlots, createLivePulseBadge, updateLivePulseBadge } from '../core/realtime.js';

const court = PAGE.court;
const gallery = PAGE.gallery || [];

// ---- Thư viện ảnh ----
$$('[data-gallery-thumb]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const index = Number(btn.dataset.galleryThumb);
    $('[data-gallery-main]').src = gallery[index];
    $('[data-gallery-count]').textContent = `Ảnh ${index + 1} / ${gallery.length}`;
    $$('[data-gallery-thumb]').forEach((other) => {
      const active = other === btn;
      other.classList.toggle('border-primary-500', active);
      other.classList.toggle('border-transparent', !active);
    });
  }),
);
$$('[data-status-badge]').forEach((el) => (el.outerHTML = statusBadge(el.dataset.statusBadge)));

// ---- Khung giờ trống hôm nay & Đồng bộ Realtime ----
const today = toIsoDate(new Date());
const todayEl = $('[data-today-label]');
todayEl.textContent = `Hôm nay, ${formatLongDate(today)}`;
const liveBadge = createLivePulseBadge();
if (todayEl.parentElement) {
  todayEl.parentElement.classList.add('flex', 'flex-wrap', 'items-center', 'gap-2');
  todayEl.insertAdjacentElement('afterend', liveBadge);
}

let taken = [];
let courtOccDetails = [];
let courtBlocked = [];
let recentTakenSet = new Set();
let recentFreedSet = new Set();

function firstFreeSubCourtForSlot(slot) {
  const subs = Array.isArray(court.subCourts) && court.subCourts.length ? court.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
  const defaultSub = subs[0];
  if (courtBlocked.includes(slot)) return '';
  const candStart = timeToMinutes(slot);
  const candEnd = candStart + 60;
  for (const sub of subs) {
    const busy = courtOccDetails.some((item) => {
      const itemSub = item.subCourt || defaultSub;
      if (itemSub !== sub) return false;
      const iStart = typeof item.startMin === 'number' ? item.startMin : timeToMinutes(item.slot);
      const iEnd = typeof item.endMin === 'number' ? item.endMin : iStart + 60;
      return candStart < iEnd && candEnd > iStart;
    });
    if (!busy) return sub;
  }
  return courtOccDetails.length === 0 && taken.includes(slot) ? '' : '';
}

function renderSlots() {
  const slots = buildDynamicDaySlots(court, {
    occupiedDetails: courtOccDetails,
    blockedSlots: courtBlocked,
    keepSlots: [...recentTakenSet, ...recentFreedSet],
  });
  const now = Date.now();
  const closeMin = timeToMinutes(court.closeTime || '23:00');
  $('#slot-grid').innerHTML = slots
    .map((slot) => {
      const freeSub = firstFreeSubCourtForSlot(slot);
      const booked = !freeSub;
      const past = isPastSlot(today, slot, now);
      const closeExceeded = timeToMinutes(slot) + 60 > closeMin;
      const isJustTaken = recentTakenSet.has(slot);
      const isJustFreed = recentFreedSet.has(slot);

      if (booked || past || closeExceeded || court.status === 'maintenance') {
        const pulseCls = isJustTaken ? 'ring-2 ring-accent-500 bg-accent-100 text-accent-800 animate-pulse' : 'bg-background-100 text-foreground-400';
        const label = isJustTaken ? 'Vừa kín!' : past ? 'Đã qua' : closeExceeded ? `Đóng ${court.closeTime}` : 'Đã kín';
        return `<span title="${past ? 'Khung giờ đã qua' : closeExceeded ? `Không đủ 60 phút trước ${court.closeTime}` : 'Khung giờ đã kín'}" class="cursor-not-allowed rounded-md px-2 py-2 text-center text-xs font-medium transition-all ${pulseCls}">
          <span class="block line-through">${slot}</span>
          <span class="mt-0.5 block text-[10px]">${label}</span>
        </span>`;
      }

      const pulseFreeCls = isJustFreed ? 'ring-2 ring-emerald-500 bg-emerald-100 text-emerald-800 animate-bounce' : 'border-primary-200 bg-primary-50 text-primary-800 hover:border-primary-400 hover:bg-primary-100';
      return `<a href="${url(`/dat-san/${court.slug}?date=${today}&slot=${slot}&subCourt=${encodeURIComponent(freeSub)}`)}" class="rounded-md border px-2 py-2 text-center text-xs font-semibold transition-all ${pulseFreeCls}">
        <span class="block whitespace-nowrap">${slot}</span>
        <span class="mt-0.5 block whitespace-nowrap text-[10px] font-medium text-primary-600">${formatVnd(pricePerHourAt(court, slot))}</span>
      </a>`;
    })
    .join('');
}
renderSlots();
setInterval(renderSlots, 60000);

// Khởi tạo kết nối Real-time SSE đồng bộ tức thì
const realtimeSub = subscribeSlots({
  date: today,
  courtId: court.id,
  onStatusChange: (status, mode) => updateLivePulseBadge(liveBadge, status, mode),
  onUpdate: ({ occupiedDetails = {}, blocked = {}, allTaken, justTaken, justFreed }) => {
    taken = allTaken;
    courtOccDetails = Array.isArray(occupiedDetails[court.id]) ? occupiedDetails[court.id] : [];
    courtBlocked = Array.isArray(blocked[`${court.id}:${today}`]) ? blocked[`${court.id}:${today}`] : [];

    if (justTaken && justTaken.length > 0) {
      justTaken.forEach((s) => recentTakenSet.add(s));
      setTimeout(() => {
        justTaken.forEach((s) => recentTakenSet.delete(s));
        renderSlots();
      }, 4000);
      toast(`Khung giờ ${justTaken.join(', ')} vừa được khách khác đặt giữ chỗ!`, 'warning');
    }

    if (justFreed && justFreed.length > 0) {
      justFreed.forEach((s) => recentFreedSet.add(s));
      setTimeout(() => {
        justFreed.forEach((s) => recentFreedSet.delete(s));
        renderSlots();
      }, 4000);
      toast(`Khung giờ ${justFreed.join(', ')} vừa được giải phóng còn trống!`, 'success');
    }

    renderSlots();
  },
});

// ---- Sân lân cận ----
const related = $('#related');
related.innerHTML = (PAGE.related || []).map(courtCard).join('');
bindFavoriteButtons(related);

// ---- Đánh giá ----
const rv = { list: [], loading: true, error: '', star: null, tags: [], expanded: false, success: '', eligibility: null };

function summarize(list) {
  const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: list.filter((r) => Math.round(r.rating) === star).length }));
  const total = list.reduce((s, r) => s + r.rating, 0);
  return {
    count: list.length,
    average: list.length ? Math.round((total / list.length) * 10) / 10 : 0,
    recommend: list.length ? Math.round((list.filter((r) => r.rating >= 4).length / list.length) * 100) : 0,
    distribution: dist.map((d) => ({ ...d, percent: list.length ? Math.round((d.count / list.length) * 100) : 0 })),
  };
}

const starsHtml = (n, size = 'text-[11px]') =>
  Array.from({ length: 5 }, (_, i) => `<i class="${size} ${i < n ? 'ri-star-fill text-accent-500' : 'ri-star-line text-background-400'}" aria-hidden="true"></i>`).join('');

function renderReviews() {
  const s = summarize(rv.list);
  const has = s.count > 0;
  if (has) {
    $('[data-head-rating]').textContent = s.average.toFixed(1);
    $('[data-head-count]').textContent = `(${s.count} đánh giá)`;
  }
  const tagCounts = {};
  rv.list.forEach((r) => r.tags.forEach((t) => (tagCounts[t] = (tagCounts[t] || 0) + 1)));
  const tagOptions = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);
  const filtered = rv.list.filter((r) => {
    if (rv.star !== null && Math.round(r.rating) !== rv.star) return false;
    if (rv.tags.length && !rv.tags.some((t) => r.tags.includes(t))) return false;
    return true;
  });
  const filterActive = rv.star !== null || rv.tags.length > 0;
  const visible = rv.expanded ? filtered : filtered.slice(0, 3);
  const remaining = filtered.length - 3;

  const elg = rv.eligibility;
  const canReview = Boolean(elg?.canReview);
  const headerAction = rv.loading
    ? ''
    : canReview
      ? `<button type="button" data-write-review class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-star-smile-line" aria-hidden="true"></i>Viết đánh giá</button>`
      : elg?.alreadyReviewed
        ? `<span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2 text-xs font-semibold text-primary-800"><i class="ri-checkbox-circle-line" aria-hidden="true"></i>Bạn đã đánh giá sân này</span>`
        : elg?.hasUpcoming
          ? `<span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-secondary-200 bg-secondary-50 px-3.5 py-2 text-xs font-medium text-secondary-900"><i class="ri-time-line" aria-hidden="true"></i>Mở đánh giá sau giờ chơi</span>`
          : `<span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-3.5 py-2 text-xs font-medium text-foreground-600"><i class="ri-lock-line" aria-hidden="true"></i>Cần trải nghiệm sân để đánh giá</span>`;

  const viewerNotice = !rv.loading && elg && !canReview
    ? elg.alreadyReviewed
      ? `<p class="mt-3 flex items-start gap-2 rounded-md border border-primary-200 bg-primary-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-primary-900"><i class="ri-checkbox-circle-line mt-0.5 text-primary-600" aria-hidden="true"></i><span>Bạn đã đánh giá lượt chơi tại ${esc(court.name)}. Khi bạn đặt và hoàn thành lượt chơi mới, quyền đánh giá sẽ tự động mở lại.</span></p>`
      : elg.hasUpcoming
        ? `<p class="mt-3 flex items-start gap-2 rounded-md border border-secondary-200 bg-secondary-50 px-3.5 py-2.5 text-xs leading-relaxed text-secondary-900"><i class="ri-time-line mt-0.5 text-secondary-700" aria-hidden="true"></i><span>Bạn đang có lịch đặt tại ${esc(court.name)}. Sau khi lượt chơi kết thúc, bạn có thể viết đánh giá ngay tại đây hoặc trong mục <b>Tài khoản → Lịch sử</b>.</span></p>`
        : !elg.loggedIn
          ? `<p class="mt-3 flex items-start gap-2 rounded-md border border-background-200 bg-background-50 px-3.5 py-2.5 text-xs leading-relaxed text-foreground-700"><i class="ri-eye-line mt-0.5 text-foreground-500" aria-hidden="true"></i><span>Bạn chưa trải nghiệm sân này nên chỉ có thể xem đánh giá. Đã từng đặt sân? <a href="${url(`/dang-nhap?redirect=${encodeURIComponent(`/san/${court.slug}`)}`)}" class="font-semibold text-primary-700 underline hover:text-primary-800">Đăng nhập</a> để mở quyền đánh giá, hoặc <a href="${url(`/dat-san/${court.slug}`)}" class="font-semibold text-primary-700 underline hover:text-primary-800">đặt sân ngay</a>.</span></p>`
          : `<p class="mt-3 flex items-start gap-2 rounded-md border border-background-200 bg-background-50 px-3.5 py-2.5 text-xs leading-relaxed text-foreground-700"><i class="ri-eye-line mt-0.5 text-foreground-500" aria-hidden="true"></i><span>Bạn chưa có lượt chơi nào đã hoàn thành tại ${esc(court.name)} nên hiện chỉ xem được đánh giá. <a href="${url(`/dat-san/${court.slug}`)}" class="font-semibold text-primary-700 underline hover:text-primary-800">Đặt sân để trải nghiệm</a> và chia sẻ cảm nhận nhé.</span></p>`
    : '';

  $('#reviews').innerHTML = `
    <div class="flex flex-col items-start justify-between gap-3 sm:flex-row">
      <div class="min-w-0 flex-1">
        <h2 class="font-heading text-base font-bold text-foreground-950">Đánh giá từ khách hàng</h2>
        <p class="mt-1.5 text-xs leading-relaxed text-foreground-500">Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi tại ${esc(court.name)} mới có thể gửi đánh giá. Mọi người đều có thể xem toàn bộ nhận xét thực tế bên dưới.</p>
      </div>
      ${headerAction}
    </div>
    ${viewerNotice}
    ${rv.success ? `<p class="mt-3 flex items-start gap-2 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2.5 text-xs leading-relaxed text-primary-900"><i class="ri-checkbox-circle-line mt-0.5" aria-hidden="true"></i>${esc(rv.success)}</p>` : ''}
    ${rv.loading ? `<div class="mt-4 flex items-center gap-2 rounded-md border border-background-200 bg-background-50 px-4 py-3 text-xs text-foreground-600"><i class="ri-loader-4-line animate-spin text-base text-primary-600" aria-hidden="true"></i>Đang tải đánh giá của khách...</div>` : ''}
    ${!rv.loading && rv.error ? `<div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent-200 bg-accent-50 px-4 py-3"><p class="flex items-start gap-2 text-xs leading-relaxed text-accent-900"><i class="ri-error-warning-line mt-0.5" aria-hidden="true"></i>${esc(rv.error)}</p><button type="button" data-reload class="cursor-pointer whitespace-nowrap rounded-md border border-accent-300 bg-white px-3 py-1.5 text-xs font-semibold text-accent-900 transition-colors hover:bg-accent-100">Thử lại</button></div>` : ''}
    ${!rv.loading && has
      ? `<div class="mt-4 grid grid-cols-1 gap-4 rounded-md border border-background-200 bg-background-50 p-4 md:grid-cols-[200px_1fr] md:gap-6">
        <div class="flex flex-col items-start justify-center">
          <p class="font-heading text-3xl font-extrabold leading-none text-foreground-950">${s.average.toFixed(1)}</p>
          <div class="mt-2 flex items-center gap-0.5">${starsHtml(Math.round(s.average), 'text-sm')}</div>
          <p class="mt-2 text-xs text-foreground-500">${s.count} đánh giá từ khách hàng</p>
          <p class="mt-1 text-xs font-semibold text-primary-700">${s.recommend}% khách muốn quay lại</p>
        </div>
        <ul class="flex flex-col justify-center gap-1.5">
          ${s.distribution
        .map(
          (d) => `<li><button type="button" data-star-filter="${d.star}" ${d.count === 0 ? 'disabled' : ''} class="group flex w-full cursor-pointer items-center gap-2 rounded px-1 py-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${rv.star === d.star ? 'bg-accent-100' : 'hover:bg-background-100'}">
              <span class="flex w-9 shrink-0 items-center gap-0.5 text-[11px] ${rv.star === d.star ? 'font-bold text-accent-900' : 'text-foreground-600'}">${d.star}<i class="ri-star-fill text-[9px] text-accent-500" aria-hidden="true"></i></span>
              <span class="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-background-200"><span class="block h-full rounded-full bg-accent-500" style="width:${d.percent}%"></span></span>
              <span class="w-16 shrink-0 text-right text-[11px] text-foreground-500">${d.count} lượt · ${d.percent}%</span></button></li>`,
        )
        .join('')}
        </ul>
      </div>
      <div class="mt-4 rounded-md border border-background-200 bg-background-50 p-3.5">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-foreground-500">Lọc theo sao</span>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-reset-filter class="cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${!filterActive ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-300 hover:text-primary-700'}">Tất cả (${s.count})</button>
            ${[5, 4, 3, 2, 1]
        .map((star) => {
          const count = s.distribution.find((d) => d.star === star).count;
          const on = rv.star === star;
          return `<button type="button" data-star-filter="${star}" ${count === 0 ? 'disabled' : ''} class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${on ? 'border-accent-500 bg-accent-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-accent-300 hover:text-accent-900'}">${star}<i class="text-[9px] ri-star-fill ${on ? 'text-white' : 'text-accent-500'}" aria-hidden="true"></i><span class="${on ? 'text-white/80' : 'text-foreground-400'}">(${count})</span></button>`;
        })
        .join('')}
          </div>
        </div>
        ${tagOptions.length
        ? `<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-background-200 pt-3"><span class="text-[11px] font-semibold uppercase tracking-wide text-foreground-500">Lọc theo tiêu chí</span><div class="flex flex-wrap gap-1.5">${tagOptions
          .map(([label, count]) => {
            const on = rv.tags.includes(label);
            return `<button type="button" data-tag-filter="${esc(label)}" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${on ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-300 hover:text-primary-700'}">${on ? '<i class="ri-check-line text-[10px]" aria-hidden="true"></i>' : ''}${esc(label)}<span class="${on ? 'text-white/75' : 'text-foreground-400'}">(${count})</span></button>`;
          })
          .join('')}</div></div>`
        : ''
      }
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-background-200 pt-3">
          <p class="text-[11px] text-foreground-600">${filterActive ? `Tìm thấy ${filtered.length} đánh giá phù hợp` : `Đang hiển thị ${Math.min(3, rv.list.length)} mới nhất trong ${s.count} đánh giá`}</p>
          ${filterActive ? `<button type="button" data-reset-filter class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-background-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-foreground-700 transition-colors hover:border-accent-300 hover:text-accent-900"><i class="ri-close-line" aria-hidden="true"></i>Bỏ bộ lọc</button>` : ''}
        </div>
      </div>`
      : ''
    }
    ${!rv.loading && !has && !rv.error
      ? `<div class="mt-4 rounded-md border border-dashed border-background-300 bg-background-50 px-4 py-6 text-center"><span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-foreground-400"><i class="ri-chat-3-line text-xl" aria-hidden="true"></i></span><p class="mt-2.5 text-sm font-semibold text-foreground-900">Sân này chưa có đánh giá nào</p><p class="mx-auto mt-1 text-xs leading-relaxed text-foreground-500">${canReview ? `Bạn đã trải nghiệm tại ${esc(court.name)}! Hãy là người đầu tiên chia sẻ cảm nhận về sân cho cộng đồng cùng xem.` : `Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi tại ${esc(court.name)} mới có thể gửi đánh giá đầu tiên.`}</p>${canReview ? `<button type="button" data-write-review class="mt-3 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-white px-3.5 py-2 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-50"><i class="ri-edit-2-line" aria-hidden="true"></i>Đánh giá sân này</button>` : `<a href="${url(`/dat-san/${court.slug}`)}" class="mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-calendar-check-line" aria-hidden="true"></i>Đặt sân để trải nghiệm</a>`}</div>`
      : ''
    }
    ${!rv.loading && has && filtered.length === 0
      ? `<div class="mt-4 rounded-md border border-dashed border-background-300 bg-background-50 px-4 py-5 text-center"><span class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-foreground-400"><i class="ri-filter-off-line text-lg" aria-hidden="true"></i></span><p class="mt-2 text-sm font-semibold text-foreground-900">Chưa có đánh giá nào khớp bộ lọc</p><p class="mx-auto mt-1 text-xs leading-relaxed text-foreground-500">Thử chọn số sao khác hoặc bỏ bớt tiêu chí để xem thêm cảm nhận của khách tại ${esc(court.name)}.</p><button type="button" data-reset-filter class="mt-3 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-white px-3.5 py-2 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-50"><i class="ri-refresh-line" aria-hidden="true"></i>Xem tất cả đánh giá</button></div>`
      : ''
    }
    ${!rv.loading && visible.length
      ? `<ul class="mt-2 divide-y divide-background-200">${visible
        .map(
          (r) => `<li class="py-4"><div class="flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-800">${esc(r.initials)}</span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground-950">${esc(r.name)}${r.verified ? '<span class="inline-flex items-center gap-0.5 rounded-full bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700"><i class="ri-verified-badge-line" aria-hidden="true"></i>Đã chơi</span>' : ''}</p>
                  <p class="text-[11px] text-foreground-500">${esc(r.bookingLabel)} · ${esc(r.dateLabel)}</p>
                </div>
                <div class="flex items-center gap-2">
                  <div class="flex items-center gap-0.5">${starsHtml(r.rating)}</div>
                  <button type="button" data-report-review="${r.id}" data-author="${esc(r.name)}" title="Báo cáo đánh giá vi phạm" class="cursor-pointer rounded p-1 text-xs text-foreground-400 transition-colors hover:bg-background-100 hover:text-accent-600"><i class="ri-flag-line" aria-hidden="true"></i></button>
                </div>
              </div>
              ${r.comment ? `<p class="mt-2 text-sm leading-relaxed text-foreground-700">${esc(r.comment)}</p>` : ''}
              ${r.tags.length ? `<div class="mt-2 flex flex-wrap gap-1.5">${r.tags.map((t) => `<button type="button" data-tag-filter="${esc(t)}" class="cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${rv.tags.includes(t) ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-600 hover:bg-primary-50 hover:text-primary-700'}">${esc(t)}</button>`).join('')}</div>` : ''}
              ${r.ownerReply ? `<div class="mt-2.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-2"><p class="flex items-center gap-1.5 text-[11px] font-bold text-primary-800"><i class="ri-store-2-line" aria-hidden="true"></i>Phản hồi từ chủ sân</p><p class="mt-1 text-xs leading-relaxed text-primary-900">${esc(r.ownerReply)}</p></div>` : ''}
            </div></div></li>`,
        )
        .join('')}</ul>`
      : ''
    }
    ${!rv.loading && remaining > 0 ? `<div class="mt-1 border-t border-background-200 pt-4"><button type="button" data-expand-reviews class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-3.5 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-300 hover:text-primary-700"><i class="${rv.expanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}" aria-hidden="true"></i>${rv.expanded ? 'Thu gọn đánh giá' : `Xem thêm ${remaining} đánh giá khác`}</button></div>` : ''}
    <p class="mt-4 flex items-start gap-1.5 border-t border-background-200 pt-3 text-[11px] leading-relaxed text-foreground-500"><i class="ri-information-line mt-0.5" aria-hidden="true"></i>Chỉ khách hàng đã hoàn thành lượt chơi tại ${esc(court.name)} mới có quyền gửi đánh giá. Nhãn “Đã chơi” xác nhận đánh giá đến từ một đơn đặt sân thực tế.</p>`;
}

async function loadReviews() {
  rv.loading = true;
  rv.error = '';
  renderReviews();
  try {
    const [list, eligibility] = await Promise.all([
      api('reviews', 'list', { slug: court.slug }, 'GET'),
      api('reviews', 'eligibility', { slug: court.slug, codes: readMyBookingCodes() }).catch(() => ({
        canReview: false,
        eligibleBookings: [],
        alreadyReviewed: false,
        hasUpcoming: false,
        loggedIn: Boolean(window.APP?.user),
      })),
    ]);
    rv.list = list;
    rv.eligibility = eligibility;
  } catch (error) {
    rv.error = 'Chưa tải được đánh giá của khách. ' + error.message;
  }
  rv.loading = false;
  renderReviews();
}

$('#reviews').addEventListener('click', (event) => {
  const t = event.target;
  const rep = t.closest('[data-report-review]');
  if (rep) {
    return openReportModal({
      targetType: 'review',
      targetId: rep.dataset.reportReview,
      targetLabel: `Đánh giá của ${rep.dataset.author} tại ${court.name}`,
    });
  }
  if (t.closest('[data-write-review]')) {
    if (!rv.eligibility?.canReview) return;
    rv.success = '';
    return openReviewModal({
      courtName: court.name,
      courtSlug: court.slug,
      eligibleBookings: rv.eligibility.eligibleBookings || [],
      onSubmitted: (review) => {
        rv.success = `Cảm ơn ${review.name}! Đánh giá ${review.rating} sao của bạn đã được đăng công khai trên trang sân.`;
        loadReviews();
      },
    });
  }
  if (t.closest('[data-reload]')) return loadReviews();
  const star = t.closest('[data-star-filter]');
  if (star) {
    const v = Number(star.dataset.starFilter);
    rv.star = rv.star === v ? null : v;
    rv.expanded = false;
    return renderReviews();
  }
  const tag = t.closest('[data-tag-filter]');
  if (tag) {
    const v = tag.dataset.tagFilter;
    rv.tags = rv.tags.includes(v) ? rv.tags.filter((x) => x !== v) : [...rv.tags, v];
    rv.expanded = false;
    return renderReviews();
  }
  if (t.closest('[data-reset-filter]')) {
    rv.star = null;
    rv.tags = [];
    rv.expanded = false;
    return renderReviews();
  }
  if (t.closest('[data-expand-reviews]')) {
    rv.expanded = !rv.expanded;
    renderReviews();
  }
});
loadReviews();
