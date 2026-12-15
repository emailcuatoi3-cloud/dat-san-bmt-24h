/**
 * Kênh chủ sân — nhóm VẬN HÀNH: tổng quan, đơn đặt sân, sân của tôi, lịch & khung giờ, đánh giá, hóa đơn.
 */
import { api, esc, toast, confirmBox, setBusy, formData, on, statusBadge, emptyState, loadingBlock, errorBlock, formatDateTime } from '../core/ui.js?v=20261123_04';
import { openReportModal } from '../core/reportModal.js';
import { broadcastNotificationPulse } from '../core/notificationCenter.js?v=20261215_02';
import { openInvoiceModal, invoiceBadge, filterByDate, exportInvoices, bookingToInvoice, getMockInvoice } from '../core/invoice.js?v=20261123_04';
import { detectBookingConflicts, collectConflictIds } from '../lib/bookingConflicts.js?v=20261123_04';
import { parseTicketPayload } from '../lib/checkin.js?v=20261123_04';
import { VIETQR_BANKS, buildRefundVietQrUrl, readQrImageFile, resolveRefundQrSrc } from '../lib/payment.js?v=20261208_01';
import { describeDiscount, describeConditions, computeDiscount, checkPromotion, normalizePromoCode } from '../lib/promotions.js';
import { TIME_OPTIONS, WEEKDAY_KEYS, WEEKDAY_LABELS, normalizeWeeklyHours, weekdaySummary, isWeeklyCustomized, hoursForDate, toMinutes, minutesToTime } from '../lib/openingHours.js?v=20261123_04';
import { buildDynamicDaySlots, calcRawCourtPriceForRange, getPriceBands, priceBandAt } from '../lib/courtPricing.js';
import { mountSubCourtsOption, mountCourtImagesOption } from '../lib/courtFormFields.js?v=20261213_01';
import {
  S, PAGE, TODAY, main, actions, loadData, refreshBadges, BTN, BTN_OUT, BTN_DANGER, BTN_SM, BTN_SM_PRI, BTN_SM_DANGER, INPUT, LABEL, CARD,
  chip, statCard, sectionTitle, modal, slotText, dateText, longDate, money, isActive, courtById, addDays, sourceBadge, courtOptions,
} from './owner-shared.js?v=20261204_01';

const rerender = () => window.__ownerRender && window.__ownerRender();

// =====================================================================
// HÀNH ĐỘNG VỚI ĐƠN (dùng ở nhiều tab)
// =====================================================================

async function setStatus(b, status, reason = '', extra = {}) {
  const updated = await api('owner', 'booking_status', { id: b.id, status, reason, ...extra });
  const i = S.bookings.findIndex((x) => x.id === b.id);
  if (i >= 0) S.bookings[i] = updated;
  refreshBadges();
  broadcastNotificationPulse('owner_booking_status');
  return updated;
}

function paidRefundBase(b) {
  if (b.refundInfo?.amount) return Number(b.refundInfo.amount);
  if (b.paymentStatus === 'paid') return Number(b.totalPrice) || 0;
  return Number(b.depositAmount) || Math.round((Number(b.totalPrice) || 0) * 0.3);
}

function refundBankOptions(selectedBin = '', selectedName = '') {
  return `<option value="">-- Chọn ngân hàng --</option>${VIETQR_BANKS.map((bk) => {
    const sel = (selectedBin && bk.bin === selectedBin) || (selectedName && bk.name === selectedName) ? 'selected' : '';
    return `<option value="${esc(bk.bin)}" data-name="${esc(bk.name)}" ${sel}>${esc(bk.code)} — ${esc(bk.name)}</option>`;
  }).join('')}`;
}

function refundQrUploadHtml(initialQr = '') {
  const hasInit = Boolean(initialQr);
  return `
    <div class="rounded-md border border-dashed border-primary-300 bg-white p-2.5">
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-rf-qr-file class="hidden">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-700"><i class="ri-qr-code-line text-base" aria-hidden="true"></i></span>
          <div class="min-w-0">
            <p class="text-xs font-bold text-foreground-900">Tải ảnh mã QR nhận tiền của khách</p>
            <p data-rf-qr-hint class="text-[11px] text-foreground-500">${hasInit ? 'Đã có ảnh mã QR — quét trực tiếp bên dưới hoặc tải ảnh khác.' : 'Không cần nhập tay Ngân hàng/STK nếu đã tải ảnh QR (PNG/JPG ≤ 5MB)'}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-rf-qr-pick class="cursor-pointer inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-primary-400 bg-primary-50 px-2.5 py-1.5 text-[11px] font-bold text-primary-800 transition-colors hover:bg-primary-100">
            <i class="ri-upload-2-line" aria-hidden="true"></i><span data-rf-qr-pick-label>${hasInit ? 'Đổi ảnh QR' : 'Tải ảnh QR'}</span>
          </button>
          <button type="button" data-rf-qr-clear class="${hasInit ? '' : 'hidden'} cursor-pointer inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-background-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-foreground-600 transition-colors hover:border-accent-400 hover:text-accent-700" title="Xóa ảnh QR đã tải">
            <i class="ri-delete-bin-line" aria-hidden="true"></i>Xóa
          </button>
        </div>
      </div>
    </div>`;
}

function bindVietQrPreview(root, code, getAmount, initialQrImage = '', onStateChange = null) {
  const box = root.querySelector('[data-qr-box]');
  const titleEl = root.querySelector('[data-qr-title]');
  const img = root.querySelector('[data-qr-img]');
  const meta = root.querySelector('[data-qr-meta]');
  const bankEl = root.querySelector('[data-rf-bank]');
  const accEl = root.querySelector('[data-rf-acc]');
  const holderEl = root.querySelector('[data-rf-holder]');
  const methodEl = root.querySelector('[data-rf-method]');
  const fileEl = root.querySelector('[data-rf-qr-file]');
  const pickBtn = root.querySelector('[data-rf-qr-pick]');
  const pickLabel = root.querySelector('[data-rf-qr-pick-label]');
  const clearBtn = root.querySelector('[data-rf-qr-clear]');
  const hintEl = root.querySelector('[data-rf-qr-hint]');

  let uploadedQr = String(initialQrImage || '').trim();
  const refresh = () => {
    const method = methodEl ? methodEl.value : 'transfer';
    const isCash = method === 'cash';
    const hasUploaded = Boolean(uploadedQr);
    if (pickLabel) pickLabel.textContent = hasUploaded ? 'Đổi ảnh QR' : 'Tải ảnh QR';
    clearBtn?.classList.toggle('hidden', !hasUploaded);
    root.querySelectorAll('[data-rf-req]').forEach((el) => el.classList.toggle('hidden', isCash || hasUploaded));
    if (typeof onStateChange === 'function') onStateChange({ isCash, hasUploaded, qrImage: uploadedQr });

    if (!box || !img) return;
    const bin = bankEl?.value || '';
    const acc = accEl?.value.trim() || '';
    const holder = holderEl?.value.trim() || '';
    const amount = Number(getAmount()) || 0;
    const bankName = bankEl?.selectedOptions?.[0]?.dataset?.name || '';

    if (!isCash && hasUploaded) {
      img.src = resolveRefundQrSrc(uploadedQr);
      box.classList.remove('hidden');
      if (titleEl) titleEl.innerHTML = '<i class="ri-qr-code-line mr-1"></i>Quét ảnh mã QR nhận tiền để hoàn cọc cho khách';
      if (meta) {
        const parts = [bankName, acc ? `STK ${acc}` : '', holder, amount > 0 ? money(amount) : ''].filter(Boolean);
        meta.textContent = parts.length ? parts.join(' · ') : 'Ảnh mã QR đã tải lên — kiểm tra đúng số tiền trước khi chuyển.';
      }
      return;
    }

    const url = !isCash ? buildRefundVietQrUrl(bin, acc, amount, code, holder) : '';
    if (url && amount > 0) {
      img.src = url;
      box.classList.remove('hidden');
      if (titleEl) titleEl.innerHTML = '<i class="ri-qr-code-line mr-1"></i>Quét mã VietQR để chuyển khoản hoàn cọc cho khách';
      if (meta) meta.textContent = `${bankName} · STK ${acc}${holder ? ` · ${holder}` : ''} · ${money(amount)}`;
    } else {
      box.classList.add('hidden');
      img.removeAttribute('src');
    }
  };

  pickBtn?.addEventListener('click', () => fileEl?.click());
  clearBtn?.addEventListener('click', () => {
    uploadedQr = '';
    if (fileEl) fileEl.value = '';
    if (hintEl) hintEl.textContent = 'Không cần nhập tay Ngân hàng/STK nếu đã tải ảnh QR (PNG/JPG ≤ 5MB)';
    refresh();
  });
  fileEl?.addEventListener('change', async () => {
    const file = fileEl.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, decoded } = await readQrImageFile(file);
      uploadedQr = dataUrl;
      if (decoded) {
        if (bankEl && decoded.bankBin) bankEl.value = decoded.bankBin;
        if (accEl && decoded.bankAccount) accEl.value = decoded.bankAccount;
        if (holderEl && decoded.bankHolder && !holderEl.value.trim()) holderEl.value = decoded.bankHolder;
        if (hintEl) hintEl.textContent = `Đã tự nhận diện VietQR: ${decoded.bankName || decoded.bankBin} · STK ${decoded.bankAccount}.`;
        toast(`Đã đọc thông tin VietQR (${decoded.bankName || decoded.bankBin} · ${decoded.bankAccount}).`);
      } else {
        if (hintEl) hintEl.textContent = `Đã tải ảnh "${file.name}" — quét trực tiếp mã QR bên dưới để hoàn tiền.`;
        toast('Đã tải ảnh mã QR nhận hoàn.');
      }
      refresh();
    } catch (err) {
      if (fileEl) fileEl.value = '';
      toast(err.message || 'Không thể tải ảnh mã QR.', 'error');
    }
  });

  [bankEl, accEl, holderEl, methodEl, root.querySelector('[data-rf-amount]')].forEach((el) => {
    el?.addEventListener('input', refresh);
    el?.addEventListener('change', refresh);
  });
  refresh();
  return { getQrImage: () => uploadedQr, refresh };
}

let isApproving = false;

export async function approveBooking(b) {
  if (!b || isApproving) return;
  if (new Date().getHours() >= 23) {
    toast('Đã quá 23:00 — hết giờ làm việc duyệt đơn trong ngày. Vui lòng xử lý vào ngày mai.', 'error');
    return;
  }
  const conflict = detectBookingConflicts(b, S.bookings, S.blocked);
  if (conflict.hasConflict) {
    const lines = conflict.overlaps.map((o) => `<br>• <b>${esc(o.booking.code)}</b> – ${esc(o.booking.customerName)} (${o.slots.join(', ')}) · ${o.booking.status === 'pending' ? 'chờ duyệt' : 'đã xác nhận'}`).join('');
    const blocked = conflict.blockedSlots.length ? `<br>• Khung giờ đang khóa: ${conflict.blockedSlots.join(', ')}` : '';
    const ok = await confirmBox({
      title: 'Đơn này bị trùng lịch',
      message: `Đơn ${esc(b.code)} trùng với:<span class="mt-1 block text-xs">${lines}${blocked}</span><span class="mt-2 block">Bạn vẫn muốn duyệt? Hãy liên hệ khách để sắp xếp lại.</span>`,
      confirmText: 'Vẫn duyệt đơn',
      icon: 'ri-error-warning-line',
      danger: true,
    });
    if (!ok) return;
  }
  isApproving = true;
  try {
    const updated = await setStatus(b, 'confirmed');
    toast(updated?.paymentStatus === 'unpaid' ? `Đã duyệt đơn ${b.code}. Khách có 15 phút để chuyển cọc giữ sân.` : `Đã duyệt đơn ${b.code}.`);
    rerender();
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    isApproving = false;
  }
}

export function rejectBooking(b, cancelMode = false) {
  if (!b) return;
  if (b.checkedInAt || b.status === 'completed') {
    toast(b.checkedInAt ? 'Đơn đã check-in nhận sân, không thể hủy đơn.' : 'Đơn đã hoàn thành, không thể hủy đơn.', 'error');
    return;
  }
  const reasons = PAGE.rejectReasons || [];
  const hasPaid = ['deposit_paid', 'paid'].includes(b.paymentStatus);
  const paidAmt = paidRefundBase(b);
  const paidBox = hasPaid ? `
    <div class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
      <p class="font-bold flex items-center gap-1.5 text-amber-900"><i class="ri-error-warning-line text-sm"></i>Khách đã chuyển ${money(paidAmt)} (${b.paymentStatus === 'paid' ? 'thanh toán đủ' : 'tiền cọc'})</p>
      <p class="mt-1 leading-relaxed">Hủy đơn sẽ mở lại khung giờ nhưng <b>không tự động chuyển lại tiền</b>. Vui lòng chọn cách xử lý tiền hoàn:</p>
      <div class="mt-2.5 space-y-2">
        <label class="flex cursor-pointer items-start gap-2 rounded-md border border-amber-200 bg-white px-3 py-2 text-xs">
          <input type="radio" name="refundAction" value="pending" checked class="mt-0.5 accent-primary-500">
          <span><b>Hủy đơn &amp; tạo phiếu Chờ hoàn cọc</b> — chuyển khoản và xác nhận sau ở mục Hoàn cọc.</span>
        </label>
        <label class="flex cursor-pointer items-start gap-2 rounded-md border border-amber-200 bg-white px-3 py-2 text-xs">
          <input type="radio" name="refundAction" value="now" class="mt-0.5 accent-primary-500">
          <span><b>Hoàn tiền ngay (${money(paidAmt)})</b> — nhập tài khoản khách để tạo mã VietQR và đánh dấu đã hoàn.</span>
        </label>
      </div>
      <div data-rf-now-box class="mt-3 hidden space-y-2.5 rounded-md border border-amber-200 bg-white p-3">
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label class="${LABEL}">Phương thức hoàn</label>
            <select data-rf-method class="${INPUT}">
              <option value="transfer">Chuyển khoản ngân hàng</option>
              <option value="vietqr">VietQR / Ví điện tử</option>
              <option value="cash">Tiền mặt tại sân</option>
            </select>
          </div>
          <div>
            <label class="${LABEL}">Ngân hàng nhận</label>
            <select data-rf-bank class="${INPUT}">${refundBankOptions()}</select>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label class="${LABEL}">Số tài khoản khách</label>
            <input data-rf-acc class="${INPUT}" placeholder="VD: 0388888888">
          </div>
          <div>
            <label class="${LABEL}">Tên chủ tài khoản</label>
            <input data-rf-holder class="${INPUT}" placeholder="VD: NGUYEN VAN A">
          </div>
        </div>
        <div>
          <label class="${LABEL}">Ghi chú giao dịch (nếu có)</label>
          <input data-rf-note class="${INPUT}" placeholder="Mã tham chiếu chuyển khoản...">
        </div>
        ${refundQrUploadHtml(b.refundInfo?.qrImage || '')}
        <div data-qr-box class="hidden rounded-md border border-emerald-200 bg-emerald-50 p-3 text-center">
          <p data-qr-title class="text-[11px] font-bold text-emerald-900">Quét mã VietQR để chuyển hoàn ${money(paidAmt)}</p>
          <img data-qr-img alt="VietQR hoàn tiền" class="mx-auto mt-2 max-h-48 max-w-full rounded border border-background-200 bg-white object-contain p-1" style="max-height:220px;width:auto;">
          <p data-qr-meta class="mt-1.5 text-[11px] text-emerald-800"></p>
        </div>
      </div>
    </div>` : '';
  const m = modal(
    cancelMode ? `Hủy đơn ${esc(b.code)}` : `Từ chối đơn ${esc(b.code)}`,
    `<p class="text-sm text-foreground-600">Chọn lý do để gửi cho khách <b>${esc(b.customerName)}</b>:</p>
     <div class="mt-3 space-y-2">${[...reasons, PAGE.otherReason].map((r, i) => `<label class="flex cursor-pointer items-start gap-2 rounded-md border border-background-200 px-3 py-2.5 text-sm hover:border-primary-300"><input type="radio" name="reason" value="${esc(r)}" ${i === 0 ? 'checked' : ''} class="mt-0.5 accent-primary-500">${esc(r)}</label>`).join('')}</div>
     <textarea data-other rows="3" class="${INPUT} mt-3 hidden" placeholder="Nhập lý do cụ thể..."></textarea>
     ${paidBox}`,
    `<button type="button" data-close class="${BTN_OUT}">Quay lại</button><button type="button" data-ok class="${BTN} !bg-accent-600 hover:!bg-accent-700">${cancelMode ? 'Hủy đơn' : 'Từ chối đơn'}</button>`,
    hasPaid ? 'max-w-xl' : 'max-w-md',
  );
  const other = m.el.querySelector('[data-other]');
  const nowBox = m.el.querySelector('[data-rf-now-box]');
  m.el.addEventListener('change', () => {
    other.classList.toggle('hidden', m.el.querySelector('input[name=reason]:checked').value !== PAGE.otherReason);
    if (nowBox) {
      const act = m.el.querySelector('input[name=refundAction]:checked')?.value || 'pending';
      nowBox.classList.toggle('hidden', act !== 'now');
    }
  });
  const rejectQrCtrl = hasPaid ? bindVietQrPreview(m.el, b.code, () => paidAmt, b.refundInfo?.qrImage || '') : null;
  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    let reason = m.el.querySelector('input[name=reason]:checked').value;
    if (reason === PAGE.otherReason) reason = other.value.trim();
    if (reason.length < 5) return toast('Vui lòng nhập lý do (ít nhất 5 ký tự).', 'error');
    const extra = {};
    if (hasPaid) {
      const refundAction = m.el.querySelector('input[name=refundAction]:checked')?.value || 'pending';
      extra.refundAction = refundAction;
      if (refundAction === 'now') {
        const method = m.el.querySelector('[data-rf-method]')?.value || 'transfer';
        const bankEl = m.el.querySelector('[data-rf-bank]');
        const bankBin = bankEl?.value || '';
        const bankName = bankEl?.selectedOptions?.[0]?.dataset?.name || '';
        const acc = m.el.querySelector('[data-rf-acc]')?.value.trim() || '';
        const holder = m.el.querySelector('[data-rf-holder]')?.value.trim() || '';
        const note = m.el.querySelector('[data-rf-note]')?.value.trim() || '';
        const qrImage = rejectQrCtrl ? rejectQrCtrl.getQrImage() : '';
        if (method !== 'cash' && !qrImage && (!bankBin || !acc)) {
          return toast('Vui lòng tải ảnh mã QR, hoặc chọn ngân hàng và nhập số tài khoản đã hoàn tiền (hoặc chọn Tiền mặt).', 'error');
        }
        extra.refundMethod = method;
        extra.refundBankBin = bankBin;
        extra.refundBank = bankName;
        extra.refundAccount = acc;
        extra.refundName = holder;
        extra.refundNote = note;
        extra.refundQrImage = qrImage;
      }
    }
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      await setStatus(b, 'cancelled', reason, extra);
      m.close();
      toast(
        hasPaid
          ? (extra.refundAction === 'now' ? 'Đã hủy đơn và ghi nhận đã hoàn tiền cho khách.' : 'Đã hủy đơn và tạo phiếu Chờ hoàn cọc.')
          : (cancelMode ? 'Đã hủy đơn.' : 'Đã từ chối đơn và gửi lý do cho khách.'),
      );
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

function matchBookingCode(bookingCode, rawInput) {
  const parsed = parseTicketPayload(rawInput);
  const candidate = String(parsed.code || rawInput || '').trim().toUpperCase().replace(/\s+/g, '');
  const target = String(bookingCode || '').trim().toUpperCase();
  if (!candidate || !target) return { state: 'empty', matched: false, typing: false, candidate };
  const tail = target.includes('-') ? target.split('-').pop() : target.slice(-4);
  const tail4 = tail.slice(-4);
  if (candidate === target) return { state: 'exact', matched: true, typing: false, candidate };
  if (candidate.length === 4 && tail4.length === 4 && candidate === tail4) {
    return { state: 'suffix4', matched: true, typing: false, candidate };
  }
  const typing =
    (candidate.length < 4 && tail4.startsWith(candidate)) ||
    (candidate.length < target.length && target.startsWith(candidate));
  return { state: typing ? 'typing' : 'mismatch', matched: false, typing, candidate };
}

const CHECKIN_EARLY_MINS = 30;
const CHECKIN_LATE_MINS = 30;

function getCheckinWindowInfo(b) {
  const dateStr = String(b?.date || '');
  const slotStr = String(b?.startSlot || (Array.isArray(b?.slots) && b.slots[0]) || '').slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(slotStr)) return null;
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [hh, mm] = slotStr.split(':').map(Number);
  const startDt = new Date(y, mo - 1, d, hh, mm, 0, 0);
  const openDt = new Date(startDt.getTime() - CHECKIN_EARLY_MINS * 60000);
  const closeDt = new Date(startDt.getTime() + CHECKIN_LATE_MINS * 60000);
  const fmtClock = (dt) => `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  const fmtDate = (dt) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  const nowMs = Date.now();
  let state = 'open';
  let minsUntilOpen = 0;
  let minsRemaining = 0;
  if (nowMs < openDt.getTime()) {
    state = 'too_early';
    minsUntilOpen = Math.max(1, Math.ceil((openDt.getTime() - nowMs) / 60000));
  } else if (nowMs > closeDt.getTime()) {
    state = 'expired';
  } else {
    minsRemaining = Math.max(1, Math.ceil((closeDt.getTime() - nowMs) / 60000));
  }
  return {
    state,
    openClock: fmtClock(openDt),
    closeClock: fmtClock(closeDt),
    dateLabel: fmtDate(startDt),
    minsUntilOpen,
    minsRemaining,
  };
}

function formatMinutesVi(totalMins) {
  const m = Math.max(1, Number(totalMins || 0));
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h >= 24) {
    const days = Math.floor(h / 24);
    const remH = h % 24;
    return remH ? `${days} ngày ${remH} giờ` : `${days} ngày`;
  }
  return rem ? `${h} giờ ${rem} phút` : `${h} giờ`;
}

export async function checkIn(b, code = '', extra = {}) {
  try {
    const payload = { ...(b ? { id: b.id, code } : { code }), ...extra };
    const updated = await api('owner', 'checkin', payload);
    const i = S.bookings.findIndex((x) => x.id === updated.id);
    if (i >= 0) S.bookings[i] = updated;
    toast(`Đã check-in ${updated.code} – ${updated.customerName}${extra.collectPayment ? ' · Đã thu đủ' : ''}.`);
    rerender();
    return updated;
  } catch (e) {
    toast(e.message, 'error');
    if (String(e.message || '').toLowerCase().includes('quá thời hạn check-in')) {
      try {
        const fresh = await api('owner', 'init');
        if (fresh?.bookings) { S.bookings = fresh.bookings; refreshBadges(); rerender(); }
      } catch { /* ignore */ }
    }
    return null;
  }
}

export function openCheckInModal(b) {
  if (!b) return;
  if (b.checkedInAt) {
    toast(`Đơn ${b.code} đã check-in rồi.`);
    return;
  }
  const win = getCheckinWindowInfo(b);
  const windowBlocked = Boolean(win && win.state !== 'open');
  const windowBanner = !win ? '' : win.state === 'open'
    ? `<div class="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
         <p class="font-bold"><i class="ri-time-line mr-1"></i>Đang trong khung giờ check-in (${win.openClock} – ${win.closeClock})</p>
         <p class="mt-0.5 text-[11px] text-emerald-800">Cho phép check-in trước giờ chơi 30 phút và muộn tối đa 30 phút · Còn <b>${formatMinutesVi(win.minsRemaining)}</b> trước khi tự động hủy đơn.</p>
       </div>`
    : win.state === 'too_early'
      ? `<div class="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
           <p class="font-bold"><i class="ri-timer-line mr-1"></i>Chưa đến khung giờ check-in (mở lúc ${win.openClock} ngày ${win.dateLabel})</p>
           <p class="mt-0.5 text-[11px] text-amber-800">Chỉ cho phép check-in từ <b>${win.openClock}</b> đến <b>${win.closeClock}</b> (trước giờ chơi 30 phút, muộn tối đa 30 phút) · Còn <b>${formatMinutesVi(win.minsUntilOpen)}</b> nữa mới mở.</p>
         </div>`
      : `<div class="rounded-lg border st-cancelled px-3 py-2 text-xs">
           <p class="font-bold"><i class="ri-error-warning-fill mr-1"></i>Đã quá thời hạn check-in 30 phút (hạn cuối ${win.closeClock} ngày ${win.dateLabel})</p>
           <p class="mt-0.5 text-[11px] opacity-90">Đơn đã quá hạn nhận sân và sẽ được hệ thống tự động chuyển sang <b>Đã hủy</b> để mở lại khung giờ trống.</p>
         </div>`;
  const maskedCode = b.code && b.code.length > 4 ? `${b.code.slice(0, -4)}••••` : '••••';
  const total = Number(b.totalPrice) || 0;
  const deposit = Number(b.depositAmount) || 0;
  const isFullPaid = b.paymentStatus === 'paid';
  const hasDepositPaid = b.paymentStatus === 'deposit_paid' || (deposit > 0 && String(b.payment || '').toLowerCase().includes('đã nhận cọc'));
  const remain = isFullPaid ? 0 : Math.max(0, total - (hasDepositPaid ? deposit : 0));

  let scanner = null;
  let scannerClosed = false;
  const stopCamera = () => {
    scannerClosed = true;
    if (scanner) {
      try { scanner.stop().catch(() => { }); } catch { }
      scanner = null;
    }
  };

  const m = modal(
    '<span class="flex items-center gap-2"><i class="ri-qr-scan-2-line text-primary-600"></i>Xác thực Check-in nhận sân</span>',
    `<div class="space-y-4">
      <div class="rounded-lg border border-background-200 bg-white p-3.5 text-xs space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-sm font-bold text-foreground-950">${esc(b.customerName)} ${b.customerPhone ? `<span class="font-normal text-foreground-500">· ${esc(b.customerPhone)}</span>` : ''}</p>
            <p class="mt-0.5 text-foreground-600">${esc(b.courtName)} · <b>${dateText(b.date)}</b> (${slotText(b)})</p>
          </div>
          <span id="ck-code-badge" class="rounded-md border border-background-200 bg-background-50 px-2.5 py-1 font-mono text-xs font-bold text-foreground-800" title="Nhập 4 số cuối hoặc quét QR để xác thực">${esc(maskedCode)}</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-background-200/80 pt-2">
          ${isFullPaid
      ? `<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 font-semibold text-primary-700"><i class="ri-checkbox-circle-line"></i>Đã thanh toán đủ ${money(total)}</span>`
      : hasDepositPaid
        ? `<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 font-semibold text-primary-700"><i class="ri-bank-card-line"></i>Đã nhận cọc ${money(deposit)}</span>`
        : `<span class="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-0.5 font-semibold text-accent-800"><i class="ri-information-line"></i>${esc(b.payment || 'Thanh toán tại sân')}</span>`}
          ${remain > 0
      ? `<span class="font-semibold text-foreground-800">Còn lại: <b class="text-accent-700">${money(remain)}</b></span>`
      : '<span class="font-semibold text-primary-700">Không cần thu thêm</span>'}
        </div>
      </div>

      ${windowBanner}

      <form id="ck-verify-form" class="space-y-3">
        <div>
          <label for="ck-code-input" class="${LABEL}">Nhập 4 số cuối mã vé, đủ mã đơn hoặc quét QR của khách</label>
          <div class="flex flex-wrap gap-2">
            <input id="ck-code-input" name="code" autocomplete="off" ${windowBlocked ? 'disabled' : ''} class="${INPUT} flex-1 min-w-[180px] font-mono text-base font-bold uppercase tracking-wider placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:normal-case placeholder:tracking-normal disabled:cursor-not-allowed disabled:opacity-60" placeholder="VD: 9538 hoặc ${esc(b.code ? b.code.slice(0, -4) + '9538' : 'BMT20261204-9538')}">
            <button type="button" id="ck-btn-qr" ${windowBlocked ? 'disabled' : ''} class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-600 px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-primary-700 shadow-xs disabled:cursor-not-allowed disabled:opacity-50">
              <i class="ri-qr-scan-2-line text-base"></i><span>Quét QR Check-in</span>
            </button>
          </div>
        </div>

        <div id="ck-status" class="rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-xs text-foreground-600">
          <i class="ri-shield-check-line text-primary-600"></i> Đối chiếu <b>4 ký tự cuối</b> hoặc <b>mã QR vé điện tử</b> trước khi xác nhận khách nhận sân.
        </div>

        ${remain > 0 ? `
          <div class="rounded-lg border border-primary-200 bg-primary-50/40 p-3 space-y-2">
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-foreground-900">
              <span class="flex items-center gap-2">
                <input id="ck-collect-pay" type="checkbox" class="h-4 w-4 rounded accent-primary-600">
                <span>Thu luôn phần còn lại khi check-in (${money(remain)})</span>
              </span>
              <span class="rounded bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">Thu tại quầy</span>
            </label>
            <div id="ck-pay-method-wrap" class="hidden flex items-center gap-2 pl-6">
              <label for="ck-pay-method" class="shrink-0 text-[11px] font-medium text-foreground-600">Hình thức:</label>
              <select id="ck-pay-method" class="${INPUT} py-1.5 text-xs">
                <option value="cash">Tiền mặt tại sân</option>
                <option value="vietqr">VietQR quét mã</option>
                <option value="transfer">Chuyển khoản ngân hàng</option>
              </select>
            </div>
          </div>` : ''}

        <div id="ck-qr-wrap" class="hidden rounded-lg border border-primary-200 bg-background-950 p-3 text-center text-white">
          <div id="ck-qr-box" class="min-h-[220px] overflow-hidden rounded-md flex items-center justify-center text-xs text-foreground-300">
            <span><i class="ri-camera-lens-line text-2xl text-primary-400 animate-pulse block mb-1"></i>Đang mở camera quét QR...</span>
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-[11px] text-foreground-300">
            <span>Đưa mã QR vé của khách vào khung hình</span>
            <button type="button" id="ck-qr-stop" class="cursor-pointer rounded bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20">Đóng camera</button>
          </div>
        </div>
      </form>
    </div>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" id="ck-submit-btn" ${windowBlocked ? 'disabled' : ''} class="${BTN} disabled:cursor-not-allowed disabled:opacity-50"><i class="ri-checkbox-circle-line"></i>Kiểm tra &amp; Check-in</button>`,
    'max-w-lg',
    stopCamera,
  );

  const formEl = m.el.querySelector('#ck-verify-form');
  const inputEl = m.el.querySelector('#ck-code-input');
  const statusEl = m.el.querySelector('#ck-status');
  const badgeEl = m.el.querySelector('#ck-code-badge');
  const submitBtn = m.el.querySelector('#ck-submit-btn');
  const qrBtn = m.el.querySelector('#ck-btn-qr');
  const qrWrap = m.el.querySelector('#ck-qr-wrap');
  const qrBox = m.el.querySelector('#ck-qr-box');
  const qrStopBtn = m.el.querySelector('#ck-qr-stop');
  let submitting = false;

  const paintStatus = (strict = false) => {
    const res = matchBookingCode(b.code, inputEl.value);
    if (res.matched) {
      statusEl.className = 'rounded-lg border border-primary-300 bg-primary-50 px-3 py-2.5 text-xs font-semibold text-primary-800';
      statusEl.innerHTML = `<i class="ri-checkbox-circle-fill text-primary-600"></i> Mã chính xác! Khớp vé <b>${esc(b.code)}</b> (${res.state === 'suffix4' ? 'khớp 4 số cuối' : 'khớp mã đầy đủ'}).`;
      if (badgeEl) {
        badgeEl.textContent = b.code;
        badgeEl.className = 'rounded-md border border-primary-300 bg-primary-50 px-2.5 py-1 font-mono text-xs font-bold text-primary-700';
      }
    } else if (!res.candidate) {
      statusEl.className = strict
        ? 'rounded-lg border border-accent-300 bg-accent-50 px-3 py-2.5 text-xs font-semibold text-accent-800'
        : 'rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-xs text-foreground-600';
      statusEl.innerHTML = strict
        ? '<i class="ri-error-warning-fill text-accent-600"></i> Vui lòng nhập 4 số cuối mã vé hoặc quét QR để xác thực.'
        : '<i class="ri-shield-check-line text-primary-600"></i> Đối chiếu <b>4 ký tự cuối</b> hoặc <b>mã QR vé điện tử</b> trước khi xác nhận khách nhận sân.';
      if (badgeEl) {
        badgeEl.textContent = maskedCode;
        badgeEl.className = 'rounded-md border border-background-200 bg-background-50 px-2.5 py-1 font-mono text-xs font-bold text-foreground-800';
      }
    } else if (!strict && res.typing) {
      statusEl.className = 'rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-xs text-foreground-600';
      statusEl.innerHTML = '<i class="ri-edit-line text-primary-600"></i> Nhập đủ 4 số cuối hoặc toàn bộ mã vé để kiểm tra...';
    } else {
      statusEl.className = 'rounded-lg border border-accent-300 bg-accent-50 px-3 py-2.5 text-xs font-semibold text-accent-800';
      statusEl.innerHTML = `<i class="ri-close-circle-fill text-accent-600"></i> Mã <b>${esc(res.candidate)}</b> không khớp với đơn của ${esc(b.customerName)}. Vui lòng kiểm tra lại vé!`;
      if (badgeEl) {
        badgeEl.textContent = maskedCode;
        badgeEl.className = 'rounded-md border border-background-200 bg-background-50 px-2.5 py-1 font-mono text-xs font-bold text-foreground-800';
      }
    }
    return res;
  };

  const closeScannerUi = () => {
    stopCamera();
    qrWrap.classList.add('hidden');
  };

  const submitCheckIn = async () => {
    if (submitting) return;
    const curWin = getCheckinWindowInfo(b);
    if (curWin && curWin.state === 'too_early') {
      return toast(`Chưa đến khung giờ check-in (mở từ ${curWin.openClock} đến ${curWin.closeClock} ngày ${curWin.dateLabel}).`, 'error');
    }
    if (curWin && curWin.state === 'expired') {
      return toast(`Đã quá thời hạn check-in 30 phút (hạn cuối ${curWin.closeClock} ngày ${curWin.dateLabel}).`, 'error');
    }
    const res = paintStatus(true);
    if (!res.matched) {
      inputEl.focus();
      inputEl.select();
      return;
    }
    const collectEl = m.el.querySelector('#ck-collect-pay');
    const methodEl = m.el.querySelector('#ck-pay-method');
    const extra = collectEl?.checked ? { collectPayment: true, method: methodEl?.value || 'cash' } : {};
    submitting = true;
    setBusy(submitBtn, true, 'Đang xác nhận...');
    try {
      const updated = await checkIn(b, res.candidate, extra);
      if (updated) {
        closeScannerUi();
        m.close();
      } else {
        setBusy(submitBtn, false);
      }
    } finally {
      submitting = false;
    }
  };

  m.el.querySelector('#ck-collect-pay')?.addEventListener('change', (ev) => {
    m.el.querySelector('#ck-pay-method-wrap')?.classList.toggle('hidden', !ev.target.checked);
  });

  inputEl.addEventListener('input', () => paintStatus(false));
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    submitCheckIn();
  });
  submitBtn.addEventListener('click', submitCheckIn);
  qrStopBtn.addEventListener('click', closeScannerUi);

  qrBtn.addEventListener('click', () => {
    if (!qrWrap.classList.contains('hidden')) {
      closeScannerUi();
      return;
    }
    scannerClosed = false;
    qrWrap.classList.remove('hidden');
    qrBox.innerHTML = '<span><i class="ri-camera-lens-line text-2xl text-primary-400 animate-pulse block mb-1"></i>Đang mở camera quét QR...</span>';
    startQrCamera(
      'ck-qr-box',
      (inst) => { scanner = inst; },
      () => scannerClosed || qrWrap.classList.contains('hidden'),
      (decodedText) => {
        closeScannerUi();
        const parsed = parseTicketPayload(decodedText);
        const scannedCode = parsed.code || decodedText.trim();
        inputEl.value = scannedCode;
        const res = paintStatus(true);
        if (res.matched) {
          toast(`Mã QR hợp lệ (${b.code}), đang xác nhận nhận sân...`);
          submitCheckIn();
        } else {
          toast(`Mã QR (${scannedCode || '?'}) không khớp với đơn này!`, 'error');
          inputEl.focus();
        }
      },
      (errMsg) => {
        if (qrBox) {
          qrBox.innerHTML = `<div class="p-4 text-accent-300 text-xs text-center"><i class="ri-error-warning-line text-2xl mb-1 block"></i><p class="font-bold">Không thể mở camera</p><p class="mt-1 text-foreground-300">${esc(errMsg || 'Vui lòng cấp quyền camera hoặc nhập 4 số cuối mã vé ở ô bên trên.')}</p></div>`;
        }
      },
    );
  });

  setTimeout(() => inputEl.focus(), 40);
}

export function bookingStatusPill(b) {
  if ((b.status === 'pending' || b.status === 'confirmed') && b.source === 'online' && b.approvedAt && b.paymentStatus === 'unpaid' && b.holdExpiresAt) {
    return `<span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap st-hold"><span class="h-1.5 w-1.5 rounded-full st-dot-hold animate-pulse"></span>Đã duyệt · Chờ cọc 15p</span>`;
  }
  if (b.status === 'cancelled') {
    return `<span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap st-cancelled"><span class="h-1.5 w-1.5 rounded-full bg-current"></span>${esc(cancelActorText(b))}</span>`;
  }
  return statusBadge(b.status);
}

export function needsManualRefund(b) {
  return b && b.status === 'cancelled'
    && ['refund_pending', 'deposit_paid', 'paid', 'deposit_claimed'].includes(b.paymentStatus)
    && ((Number(b.depositAmount) || 0) > 0 || b.paymentStatus === 'paid' || b.paymentStatus === 'refund_pending');
}

function refundStatusBadgeOwner(b) {
  const amt = Number(b.refundInfo?.amount) || (b.paymentStatus === 'paid' ? Number(b.totalPrice) : Number(b.depositAmount)) || 0;
  if (b.paymentStatus === 'refund_pending' || needsManualRefund(b)) {
    return `<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><i class="ri-time-line"></i>Chờ hoàn tiền cọc${amt ? ` ${money(amt)}` : ''}</span>`;
  }
  if (b.paymentStatus === 'refunded') {
    return `<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"><i class="ri-checkbox-circle-fill"></i>Đã hoàn cọc${amt ? ` ${money(amt)}` : ''}</span>`;
  }
  return '';
}

function paymentStatusPill(b) {
  if (!b) return '';
  if (b.status === 'cancelled') {
    return refundStatusBadgeOwner(b) || '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-background-200 bg-background-100 px-2.5 py-1 text-xs font-semibold text-foreground-600">Chưa cọc</span>';
  }
  const total = Number(b.totalPrice) || 0;
  const dep = Number(b.depositAmount) || 0;
  const remain = Math.max(0, total - dep);
  if (b.paymentStatus === 'paid') {
    return '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"><i class="ri-checkbox-circle-fill"></i>Đã thu đủ</span>';
  }
  if (b.paymentStatus === 'deposit_paid') {
    return `<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><i class="ri-bank-card-line"></i>Đã cọc${remain > 0 ? ` · Còn ${money(remain)}` : ''}</span>`;
  }
  if (b.paymentStatus === 'deposit_claimed') {
    return '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800"><i class="ri-time-line"></i>Chờ đối chiếu CK</span>';
  }
  return '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"><i class="ri-money-dollar-circle-line"></i>Chưa thanh toán</span>';
}

function canUpdateBookingPayment(b) {
  if (!b || b.status === 'cancelled') return false;
  if (['refund_pending', 'refunded'].includes(b.paymentStatus)) return false;
  if ((b.checkedInAt || b.status === 'completed') && b.paymentStatus === 'paid') return false;
  return true;
}

export function openPaymentStatusModal(b) {
  if (!b) return;
  if (b.status === 'cancelled') {
    return toast('Đơn đã hủy — vui lòng dùng chức năng Hoàn cọc nếu khách đã chuyển tiền.', 'error');
  }
  if (['refund_pending', 'refunded'].includes(b.paymentStatus)) {
    return toast('Đơn đang ở trạng thái hoàn tiền, không thể cập nhật thu tiền.', 'error');
  }
  const lockedDone = Boolean(b.checkedInAt) || b.status === 'completed';
  if (lockedDone && b.paymentStatus === 'paid') {
    return toast('Đơn đã nhận sân / hoàn thành và đã thu đủ tiền.', 'info');
  }

  const total = Number(b.totalPrice) || 0;
  const dep = Number(b.depositAmount) || 0;
  const remain = b.paymentStatus === 'deposit_paid' ? Math.max(0, total - dep) : total;
  const allowUnpaid = !lockedDone;
  const allowDeposit = dep > 0;
  const defaultTarget = b.paymentStatus === 'unpaid' && allowDeposit && b.status === 'pending'
    ? 'deposit_paid'
    : 'paid';

  const opts = [
    {
      value: 'paid',
      show: true,
      title: `Đã thu đủ 100% (${money(total)})`,
      desc: b.paymentStatus === 'deposit_paid' && remain > 0
        ? `Khách đã cọc ${money(dep)} — xác nhận đã thu nốt ${money(remain)} còn lại.`
        : 'Xác nhận đã nhận toàn bộ tiền sân và dịch vụ kèm theo.',
    },
    {
      value: 'deposit_paid',
      show: allowDeposit,
      title: `Đã nhận tiền cọc (${money(dep)})`,
      desc: `Còn lại ${money(Math.max(0, total - dep))} sẽ thu khi khách nhận sân.`,
    },
    {
      value: 'unpaid',
      show: allowUnpaid,
      title: 'Chưa thanh toán / Thu tại sân',
      desc: 'Đặt lại trạng thái chưa ghi nhận cọc hoặc thu tiền trước.',
    },
  ].filter((o) => o.show);

  const methodVal = ['cash', 'vietqr', 'transfer'].includes(b.paymentMethod) ? b.paymentMethod : 'cash';

  const m = modal(
    `<span class="flex items-center gap-2"><i class="ri-money-dollar-circle-line text-emerald-600"></i>Cập nhật thanh toán · ${esc(b.code)}</span>`,
    `<div class="space-y-3 text-xs">
      <div class="rounded-lg border border-background-200 bg-background-50 p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="font-bold text-sm text-foreground-950">${esc(b.customerName)}</p>
          <p class="text-foreground-600">${esc(b.courtName)} · ${dateText(b.date)} (${slotText(b)})</p>
        </div>
        <div class="text-right">
          <p class="text-foreground-500">Tổng tiền đơn</p>
          <p class="font-heading text-base font-extrabold text-primary-700">${money(total)}</p>
        </div>
      </div>

      ${lockedDone ? `<div class="rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-primary-900"><i class="ri-shield-check-line mr-1"></i>Đơn ${b.checkedInAt ? 'đã nhận sân' : 'đã hoàn thành'}: không thể chuyển về chưa thanh toán hoặc hủy đơn.</div>` : ''}
      ${b.status === 'pending' ? '<div class="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sky-900"><i class="ri-information-line mr-1"></i>Nếu chọn <b>Đã nhận cọc</b> hoặc <b>Đã thu đủ</b>, đơn đang Chờ duyệt sẽ tự động xác nhận giữ sân.</div>' : ''}

      <form id="pay-status-form" class="space-y-3">
        <div class="space-y-2">
          ${opts.map((o) => `
            <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-background-200 bg-white p-3 hover:border-primary-400">
              <input type="radio" name="paymentStatus" value="${o.value}" ${o.value === defaultTarget ? 'checked' : ''} class="mt-0.5 accent-primary-600">
              <span>
                <span class="block font-bold text-foreground-900">${o.title}</span>
                <span class="mt-0.5 block text-[11px] text-foreground-600">${o.desc}</span>
              </span>
            </label>
          `).join('')}
        </div>

        <div id="pay-method-box">
          <label for="pay-method-sel" class="${LABEL}">Hình thức thanh toán</label>
          <select id="pay-method-sel" name="method" class="${INPUT}">
            <option value="cash" ${methodVal === 'cash' ? 'selected' : ''}>Tiền mặt tại quầy</option>
            <option value="vietqr" ${methodVal === 'vietqr' ? 'selected' : ''}>VietQR quét mã</option>
            <option value="transfer" ${methodVal === 'transfer' ? 'selected' : ''}>Chuyển khoản ngân hàng</option>
          </select>
        </div>
      </form>
    </div>`,
    `<button type="button" data-close class="${BTN_OUT}">Đóng</button><button type="button" data-ok class="${BTN}"><i class="ri-check-line"></i>Lưu thanh toán</button>`,
    'max-w-md',
  );

  const form = m.el.querySelector('#pay-status-form');
  const methodBox = m.el.querySelector('#pay-method-box');
  const syncMethodVis = () => {
    const chosen = form.querySelector('input[name="paymentStatus"]:checked')?.value;
    methodBox?.classList.toggle('hidden', chosen === 'unpaid');
  };
  form.addEventListener('change', syncMethodVis);
  syncMethodVis();

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const paymentStatus = form.querySelector('input[name="paymentStatus"]:checked')?.value || 'paid';
    const method = form.querySelector('select[name="method"]')?.value || 'cash';
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      const updated = await api('owner', 'booking_payment', { id: b.id, paymentStatus, method });
      const idx = S.bookings.findIndex((x) => x.id === b.id);
      if (idx >= 0 && updated) S.bookings[idx] = updated;
      refreshBadges();
      m.close();
      toast(`Đã cập nhật thanh toán cho đơn ${b.code}.`);
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

export function cancelActorText(b) {
  if (b.status !== 'cancelled') return '';
  if (b.cancelledBy === 'system') {
    const r = String(b.cancelReason || '').toLowerCase();
    if (r.includes('check-in') || r.includes('checkin')) return 'Hệ thống hủy (quá hạn check-in 30 phút)';
    return 'Hệ thống hủy (quá hạn cọc 15 phút)';
  }
  if (b.cancelledBy === 'owner' || (!b.cancelledBy && b.rejectReason)) return b.approvedAt ? 'Chủ sân đã hủy' : 'Chủ sân từ chối';
  if (b.cancelledBy && b.cancelledBy.startsWith('staff:')) return `Nhân viên hủy (${b.cancelledBy.slice(6)})`;
  if (b.cancelledBy === 'customer' || (!b.cancelledBy && b.cancelReason)) return 'Khách hủy sân';
  return 'Đã hủy';
}

function parseBookingAttributes(courtName = '', note = '', explicitSub = '') {
  const combined = `${courtName} ${note}`;
  const types = ['Sân 5 người', 'Sân 7 người', 'Sân 11 người', 'Sân VIP', 'Sân tập luyện', 'Sân tiêu chuẩn'];
  const fieldType = types.find((t) => combined.includes(t)) || '';
  const spaceType = (combined.includes('Có mái che') || combined.includes('Trong nhà') || combined.includes('indoor'))
    ? 'indoor'
    : (combined.includes('Ngoài trời') || combined.includes('outdoor') ? 'outdoor' : '');
  let subCourt = String(explicitSub || '').trim();
  if (!subCourt) {
    const m = String(courtName || '').match(/\(\s*(Sân\s+\d+(?:\s*[A-Za-zÀ-ỹ0-9]*)?)\s*(?:[-·]|$)/i);
    if (m && !/người|vip|tiêu chuẩn|tập luyện/i.test(m[1])) {
      subCourt = m[1].trim();
    }
  }
  return { fieldType, spaceType, subCourt };
}

function formatRangeTime(startSlot, durationMinutes = 60) {
  if (!startSlot) return '—';
  const start = toMinutes(startSlot);
  return `${startSlot} - ${minutesToTime(start + Number(durationMinutes || 60))}`;
}

function calcOwnerCourtPrice(court, startSlot, duration, fieldType = '', spaceType = 'outdoor', bookingType = 'single') {
  let total = calcRawCourtPriceForRange(court, startSlot, Number(duration || 60));
  const types = (Array.isArray(court.fieldTypes) && court.fieldTypes.length)
    ? court.fieldTypes
    : (court.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  const idx = types.indexOf(fieldType);
  if (idx > 0) {
    const step = Number.isFinite(Number(court.fieldPriceStep)) && court.fieldPriceStep !== null
      ? Number(court.fieldPriceStep)
      : (court.sport === 'football' ? 140000 : 30000);
    total += step * (duration / 60) * idx;
  }
  if (spaceType === 'indoor' && court.sport === 'football') {
    total += 30000 * (duration / 60);
  }
  if (bookingType === 'recurring') {
    total = Math.round((total * 0.9) / 1000) * 1000;
  }
  return Math.round(total / 1000) * 1000;
}

function computeStartSlotIssues(court, date, duration, fieldType = '', spaceType = '', excludeId = '', keepSlots = [], subCourt = '') {
  const h = hoursForDate(court, date);
  const openTime = h.open || '05:00';
  const closeTime = h.close || '23:00';
  const openMin = toMinutes(openTime);
  const closeMin = toMinutes(closeTime);
  const subs = (Array.isArray(court.subCourts) && court.subCourts.length) ? court.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
  const defaultSub = subs[0];
  const targetSub = subCourt || defaultSub;
  const dayActive = S.bookings.filter((b) => b.id !== excludeId && b.courtId === court.id && b.date === date && ['pending', 'confirmed', 'completed'].includes(b.status));
  const blockedList = S.blocked[`${court.id}:${date}`] || [];
  const jsDay = new Date(`${date}T00:00:00`).getDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;
  const dayRecurring = (S.recurring || []).filter((r) => r.status === 'active'
    && r.courtId === court.id
    && (!r.startDate || date >= r.startDate)
    && (!r.endDate || date <= r.endDate)
    && Array.isArray(r.weekdays) && r.weekdays.map(Number).includes(isoDay));
  const occupiedDetails = [
    ...dayActive.map((b) => {
      const bAttrs = parseBookingAttributes(b.courtName, b.note, b.subCourt);
      const bStart = toMinutes(b.startSlot || (b.slots && b.slots[0]) || '00:00');
      const bDur = Number(b.durationMinutes || ((b.slots && b.slots.length) || 1) * 60);
      return {
        slot: b.startSlot || (b.slots && b.slots[0]) || '00:00',
        startMin: bStart,
        endMin: bStart + bDur,
        fieldType: bAttrs.fieldType,
        spaceType: bAttrs.spaceType,
        subCourt: bAttrs.subCourt,
      };
    }),
    ...dayRecurring.map((r) => {
      const rAttrs = parseBookingAttributes(r.courtName, r.note, r.subCourt);
      const rStart = toMinutes(r.startSlot || '00:00');
      const rDur = Number(r.durationMinutes || 60);
      return {
        slot: r.startSlot || '00:00',
        startMin: rStart,
        endMin: rStart + rDur,
        fieldType: rAttrs.fieldType,
        spaceType: rAttrs.spaceType,
        subCourt: rAttrs.subCourt || r.subCourt || defaultSub,
      };
    }),
  ];
  const matchingOccDetails = occupiedDetails.filter((item) => !targetSub || (item.subCourt || defaultSub) === targetSub);
  const slots = h.closed
    ? []
    : buildDynamicDaySlots(court, {
      occupiedDetails: matchingOccDetails,
      blockedSlots: blockedList,
      fieldType,
      spaceType,
      keepSlots,
      openTime,
      closeTime,
      includeCloseTail: false,
    });
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const unavailableMap = {};
  slots.forEach((s) => {
    const sMin = toMinutes(s);
    if (date === TODAY && sMin <= nowMin) {
      unavailableMap[s] = 'Đã qua';
      return;
    }
    const endMin = sMin + duration;
    if (endMin > closeMin) {
      unavailableMap[s] = duration === 120 ? 'Không đủ 2h' : duration === 90 ? 'Không đủ 90p' : 'Hết giờ';
      return;
    }
    const blkHit = blockedList.some((bs) => {
      const bm = toMinutes(bs);
      return sMin < bm + 60 && endMin > bm;
    });
    if (blkHit) {
      unavailableMap[s] = 'Đang khóa';
      return;
    }
    const bkHit = occupiedDetails.some((item) => {
      const matchField = !item.fieldType || !fieldType || item.fieldType === fieldType;
      const matchSpace = !item.spaceType || !spaceType || item.spaceType === spaceType;
      const matchSub = !targetSub || (item.subCourt || defaultSub) === targetSub;
      if (!matchField || !matchSpace || !matchSub) return false;
      return sMin < item.endMin && endMin > item.startMin;
    });
    if (bkHit) unavailableMap[s] = 'Đã kín';
  });

  return { slots, unavailableMap, closed: h.closed };
}

function buildBookingTimeline(b) {
  if (Array.isArray(b.actionLog) && b.actionLog.length) {
    return b.actionLog;
  }
  const items = [];
  if (b.createdAt) {
    items.push({
      at: b.createdAt,
      actor: b.source === 'owner' ? 'Chủ sân / Quầy' : b.customerName,
      action: b.source === 'owner' ? 'Tạo đơn tại quầy' : 'Gửi yêu cầu đặt sân',
      detail: `${dateText(b.date)} · ${slotText(b)}`,
    });
  }
  if (b.approvedAt) {
    items.push({
      at: b.approvedAt,
      actor: 'Chủ sân',
      action: 'Đã duyệt đơn',
      detail: b.paymentStatus === 'unpaid' && b.source === 'online' ? 'Mở cổng cọc VietQR (15 phút)' : 'Xác nhận lịch chơi',
    });
  }
  if (['deposit_paid', 'paid', 'refunded'].includes(b.paymentStatus)) {
    items.push({
      at: b.approvedAt || b.createdAt,
      actor: 'Hệ thống / Quầy',
      action: b.paymentStatus === 'refunded' ? 'Đã hoàn tiền cọc' : b.paymentStatus === 'paid' ? 'Đã thanh toán đủ' : 'Đã nhận tiền cọc',
      detail: b.payment,
    });
  }
  if (b.checkedInAt) {
    items.push({
      at: b.checkedInAt,
      actor: 'Chủ sân / Quầy',
      action: 'Check-in nhận sân',
      detail: 'Khách đã nhận sân',
    });
  }
  if (b.status === 'cancelled') {
    items.push({
      at: b.createdAt,
      actor: cancelActorText(b),
      action: 'Đơn đã hủy',
      detail: b.rejectReason || b.cancelReason || 'Không có lý do chi tiết',
    });
  }
  return items;
}

export function openBookingDetail(b) {
  const row = (l, v) => `<div class="flex items-start justify-between gap-3 py-1.5 text-sm"><span class="shrink-0 text-foreground-500">${l}</span><span class="text-right font-medium text-foreground-900">${v}</span></div>`;
  const extras = (b.extras || []).map((x) => {
    const name = esc(x.label || x.name || 'Dịch vụ');
    const vname = x.variantName ? ` - ${esc(x.variantName)}` : '';
    const qty = (x.quantity && x.quantity > 1) ? ` x${x.quantity}` : '';
    const prc = money(x.total || x.price || 0);
    return `${name}${vname}${qty} (${prc})`;
  }).join(', ');
  const dur = Number(b.durationMinutes || ((b.slots && b.slots.length) || 1) * 60);
  const actorCancel = cancelActorText(b);
  const timeline = buildBookingTimeline(b);

  const btns = [];
  const isLockedCheckedIn = Boolean(b.checkedInAt) || b.status === 'completed';
  btns.push(`<button type="button" data-act="edit" class="${BTN_OUT}"><i class="ri-edit-line"></i>Sửa đơn</button>`);
  if (canUpdateBookingPayment(b)) {
    btns.push(`<button type="button" data-act="payment" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-emerald-400 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"><i class="ri-money-dollar-circle-line"></i>${b.paymentStatus === 'deposit_paid' ? 'Thu đủ tiền' : 'Thanh toán'}</button>`);
  }
  if (b.status === 'pending' && !b.approvedAt && !b.checkedInAt) {
    btns.push(`<button type="button" data-act="reject" class="${BTN_OUT}">Từ chối</button><button type="button" data-act="approve" class="${BTN}">Duyệt đơn</button>`);
  } else if (b.status === 'pending' && b.approvedAt && !isLockedCheckedIn) {
    btns.push(`<button type="button" data-act="cancel" class="${BTN_OUT}">Hủy đơn</button>`);
  }
  if (b.status === 'confirmed') {
    if (!b.checkedInAt) {
      btns.push(`<button type="button" data-act="cancel" class="${BTN_OUT}">Hủy đơn</button>`);
      btns.push(`<button type="button" data-act="checkin" class="${BTN}"><i class="ri-qr-scan-2-line"></i>Check-in</button>`);
    }
  }
  if (['pending', 'confirmed'].includes(b.status) && !b.checkedInAt) {
    btns.push(`<button type="button" data-act="reschedule" class="${BTN_OUT}"><i class="ri-calendar-event-line"></i>Đổi giờ</button>`);
  }
  // Nút xem hóa đơn trực tiếp cho thu ngân / quản lý (chỉ áp dụng cho đơn chưa hủy)
  if (b.status !== 'cancelled') {
    btns.push(`<button type="button" data-act="invoice" class="${BTN_OUT}"><i class="ri-bill-line"></i>Hóa đơn</button>`);
  }
  if ((b.depositAmount > 0 || ['deposit_paid', 'paid', 'deposit_claimed', 'refund_pending', 'refunded'].includes(b.paymentStatus)) && (b.status === 'cancelled' || b.paymentStatus === 'refunded')) {
    if (b.paymentStatus === 'refunded') {
      btns.push(`<span class="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800"><i class="ri-checkbox-circle-fill"></i>Đã hoàn cọc</span>`);
    } else {
      btns.push(`<button type="button" data-act="refund" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"><i class="ri-hand-coin-line"></i>Hoàn cọc tay</button>`);
    }
  }

  const m = modal(
    `Chi tiết đơn ${esc(b.code)}`,
    `<div class="mb-3 flex flex-wrap items-center gap-2">
       ${bookingStatusPill(b)}
       ${sourceBadge(b)}
       ${paymentStatusPill(b)}
       ${b.checkedInAt ? `<span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700"><i class="ri-checkbox-circle-line"></i>Đã nhận sân ${formatDateTime(b.checkedInAt)}</span>` : ''}
     </div>
     <div class="divide-y divide-background-200/70">
       ${row('Khách hàng', esc(b.customerName))}
       ${row('Số điện thoại', b.customerPhone ? `<a class="text-primary-700 hover:underline" href="tel:${esc(b.customerPhone)}">${esc(b.customerPhone)}</a>` : '—')}
       ${row('Email', b.customerEmail ? `<a class="text-primary-700 hover:underline" href="mailto:${esc(b.customerEmail)}">${esc(b.customerEmail)}</a>` : '—')}
       ${row('Sân & cấu hình', esc(b.courtName))}
       ${row('Ngày chơi', longDate(b.date))}
       ${row('Khung giờ', `${formatRangeTime(b.startSlot || b.slots?.[0], dur)} (${dur} phút)`)}
       ${extras ? row('Dịch vụ thêm', extras) : ''}
       ${b.promoCode ? row('Mã ưu đãi', `${esc(b.promoCode)} (-${money(b.discount)})`) : ''}
       ${row('Tổng tiền', `<b class="text-primary-700">${money(b.totalPrice)}</b>`)}
       ${b.depositAmount ? row('Tiền cọc', money(b.depositAmount)) : ''}
       ${row('Thanh toán', refundStatusBadgeOwner(b) || esc(b.payment))}
       ${b.refundInfo && (b.refundInfo.bankName || b.refundInfo.bank || b.refundInfo.bankAccount || b.refundInfo.account) ? row('TK nhận hoàn cọc', `<span class="font-medium">${esc([b.refundInfo.bankName || b.refundInfo.bank, b.refundInfo.bankAccount || b.refundInfo.account, (b.refundInfo.bankHolder || b.refundInfo.name) ? `(${b.refundInfo.bankHolder || b.refundInfo.name})` : ''].filter(Boolean).join(' · '))}</span>`) : ''}
       ${b.refundInfo?.qrImage ? row('Ảnh QR hoàn cọc', `<a href="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-primary-700 hover:underline"><img src="${esc(resolveRefundQrSrc(b.refundInfo.qrImage))}" alt="Ảnh QR hoàn cọc" class="h-12 w-12 rounded border border-background-200 bg-white object-contain p-0.5"><span class="text-xs font-semibold">Xem ảnh mã QR</span></a>`) : ''}
       ${b.note ? row('Ghi chú', `<span class="whitespace-pre-line">${esc(b.note)}</span>`) : ''}
       ${b.status === 'cancelled' && actorCancel ? row('Chi tiết hủy đơn', `<span class="font-semibold text-rose-700">${esc(actorCancel)}</span>`) : ''}
       ${b.rejectReason ? row('Lý do từ chối / hủy', `<span class="text-rose-700">${esc(b.rejectReason)}</span>`) : ''}
       ${b.cancelReason ? row('Lý do hủy đơn', `<span class="text-rose-700">${esc(b.cancelReason)}</span>`) : ''}
     </div>
     <div class="mt-4 rounded-lg border border-background-200 bg-background-50 p-3">
       <p class="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-foreground-700"><i class="ri-history-line text-primary-600"></i>Nhật ký thao tác đơn</p>
       ${timeline.length ? `<div class="space-y-2 border-l-2 border-primary-300 pl-3">${timeline.map((t) => `
         <div class="text-xs">
           <div class="flex flex-wrap items-center justify-between gap-2">
             <span class="font-semibold text-foreground-900">${esc(t.action)}</span>
             <span class="text-[11px] text-foreground-500">${t.at ? formatDateTime(t.at) : ''}</span>
           </div>
           <p class="text-[11px] text-foreground-600">Bởi: <b>${esc(t.actor || 'Hệ thống')}</b>${t.detail ? ` — ${esc(t.detail)}` : ''}</p>
         </div>`).join('')}</div>` : '<p class="text-xs text-foreground-500">Chưa có nhật ký chi tiết.</p>'}
     </div>`,
    `<button type="button" data-close class="${BTN_OUT}">Đóng</button>${btns.join('')}`,
    'max-w-2xl',
  );
  on(m.el, 'click', '[data-act]', (e, el) => {
    const act = el.dataset.act;
    m.close();
    if (act === 'approve') approveBooking(b);
    if (act === 'reject') rejectBooking(b);
    if (act === 'cancel') rejectBooking(b, true);
    if (act === 'checkin') openCheckInModal(b);
    if (act === 'edit') openEditBookingModal(b);
    if (act === 'payment') openPaymentStatusModal(b);
    if (act === 'reschedule') openRescheduleModal(b);
    if (act === 'refund') openRefundModal(b);
    if (act === 'invoice') openInvoiceModal(bookingToInvoice(b));
  });
}

const normalizeSearchText = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

function renderSearchableCourtPicker(courts, selectedId, name = 'courtId') {
  const list = Array.isArray(courts) ? courts : [];
  const active = list.find((c) => c.id === selectedId) || list[0] || null;
  const activeLabel = active ? `${active.name}${active.sportLabel ? ` (${active.sportLabel})` : ''}` : '-- Chọn sân --';
  return `
    <div class="relative" data-court-combo>
      <input type="hidden" name="${esc(name)}" value="${esc(active ? active.id : '')}">
      <button type="button" data-court-combo-trigger class="${INPUT} flex cursor-pointer items-center justify-between gap-2 text-left">
        <span data-court-combo-label class="truncate font-medium text-foreground-950">${esc(activeLabel)}</span>
        <i data-court-combo-caret class="ri-arrow-down-s-line shrink-0 text-base text-foreground-500 transition-transform" aria-hidden="true"></i>
      </button>
      <div data-court-combo-panel class="hidden absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-lg border border-background-300 bg-white shadow-lg">
        <div class="border-b border-background-200 bg-background-50 p-2">
          <div class="relative">
            <i class="ri-search-line pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-foreground-400" aria-hidden="true"></i>
            <input type="text" data-court-combo-search autocomplete="off" placeholder="Tìm tên sân, môn hoặc khu vực..." class="w-full rounded-md border border-background-300 bg-white py-1.5 pl-8 pr-7 text-xs text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
            <button type="button" data-court-combo-clear class="hidden absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-foreground-400 hover:text-foreground-700" aria-label="Xóa từ khóa"><i class="ri-close-circle-fill text-sm"></i></button>
          </div>
        </div>
        <div data-court-combo-list class="overflow-y-auto divide-y divide-background-100" style="max-height:220px;"></div>
      </div>
    </div>`;
}

function bindSearchableCourtPicker(root, courts, onSelect = null) {
  const wrap = root.querySelector('[data-court-combo]');
  if (!wrap) return null;
  const hiddenInput = wrap.querySelector('input[type="hidden"]');
  const trigger = wrap.querySelector('[data-court-combo-trigger]');
  const labelEl = wrap.querySelector('[data-court-combo-label]');
  const caretEl = wrap.querySelector('[data-court-combo-caret]');
  const panel = wrap.querySelector('[data-court-combo-panel]');
  const searchInput = wrap.querySelector('[data-court-combo-search]');
  const clearBtn = wrap.querySelector('[data-court-combo-clear]');
  const listEl = wrap.querySelector('[data-court-combo-list]');
  const list = Array.isArray(courts) ? courts : [];
  let isOpen = false;

  const formatCourtLabel = (c) => (c ? `${c.name}${c.sportLabel ? ` (${c.sportLabel})` : ''}` : '-- Chọn sân --');

  const renderOptions = (query = '') => {
    const q = normalizeSearchText(query.trim());
    clearBtn?.classList.toggle('hidden', !query);
    const filtered = q
      ? list.filter((c) => normalizeSearchText(`${c.name} ${c.sportLabel || ''} ${c.area || ''}`).includes(q))
      : list;
    const curId = hiddenInput?.value || '';
    if (!filtered.length) {
      listEl.innerHTML = '<p class="px-3 py-4 text-center text-xs text-foreground-500">Không tìm thấy sân phù hợp.</p>';
      return filtered;
    }
    listEl.innerHTML = filtered.map((c) => {
      const selected = c.id === curId;
      return `<button type="button" data-court-opt="${esc(c.id)}" class="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${selected ? 'bg-primary-50 font-bold text-primary-900' : 'bg-white text-foreground-800 hover:bg-background-100'}">
        <span class="min-w-0 flex-1">
          <span class="block truncate">${esc(c.name)}</span>
          <span class="block truncate text-[10px] font-normal ${selected ? 'text-primary-700' : 'text-foreground-500'}">${esc([c.sportLabel, c.area ? `P. ${c.area}` : ''].filter(Boolean).join(' · '))}</span>
        </span>
        ${selected ? '<i class="ri-check-line shrink-0 text-sm text-primary-600" aria-hidden="true"></i>' : ''}
      </button>`;
    }).join('');
    return filtered;
  };

  const setOpen = (next) => {
    isOpen = Boolean(next);
    panel.classList.toggle('hidden', !isOpen);
    caretEl?.classList.toggle('rotate-180', isOpen);
    if (isOpen) {
      renderOptions(searchInput?.value || '');
      requestAnimationFrame(() => searchInput?.focus());
    }
  };

  const pickCourt = (id) => {
    const found = list.find((c) => c.id === id);
    if (!found || !hiddenInput) return;
    const changed = hiddenInput.value !== found.id;
    hiddenInput.value = found.id;
    if (labelEl) labelEl.textContent = formatCourtLabel(found);
    setOpen(false);
    if (changed) {
      hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
      if (typeof onSelect === 'function') onSelect(found);
    }
  };

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    setOpen(!isOpen);
  });

  searchInput?.addEventListener('change', (e) => e.stopPropagation());
  searchInput?.addEventListener('input', () => {
    renderOptions(searchInput.value);
  });

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      trigger.focus();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = listEl.querySelector('[data-court-opt]');
      if (first) pickCourt(first.dataset.courtOpt);
    }
  });

  clearBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    renderOptions('');
    searchInput?.focus();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-court-opt]');
    if (btn) pickCourt(btn.dataset.courtOpt);
  });

  root.addEventListener('click', (e) => {
    if (isOpen && !wrap.contains(e.target)) setOpen(false);
  });

  return { setOpen, pickCourt };
}

export async function openEditBookingModal(b) {
  if (!Array.isArray(S.services)) {
    try { S.services = await api('owner', 'services'); } catch { S.services = []; }
  }
  const initCourt = courtById(b.courtId) || (S.courts || [])[0] || null;
  const canEditSchedule = ['pending', 'confirmed'].includes(b.status) && !b.checkedInAt && Boolean(initCourt);
  const editStatusOpts = [
    ['pending', 'Chờ xác nhận'],
    ['confirmed', 'Đã xác nhận'],
    ['completed', 'Hoàn thành'],
    ['cancelled', 'Đã hủy'],
  ];
  const editPayOpts = [
    ['unpaid', 'Chưa thanh toán / Chờ cọc'],
    ['deposit_claimed', 'Chờ đối chiếu CK'],
    ['deposit_paid', 'Đã nhận cọc'],
    ['paid', 'Đã thu đủ'],
    ['refund_pending', 'Chờ hoàn tiền cọc'],
    ['refunded', 'Đã hoàn cọc'],
  ];
  const parsed = parseBookingAttributes(b.courtName, b.note, b.subCourt);
  const initTypes = initCourt?.fieldTypes?.length ? initCourt.fieldTypes : (b.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  const initSubs = initCourt?.subCourts?.length ? initCourt.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
  const curDur = [60, 90, 120].includes(Number(b.durationMinutes)) ? Number(b.durationMinutes) : 60;
  const curStart = b.startSlot || (b.slots && b.slots[0]) || '18:00';
  const curSub = parsed.subCourt && initSubs.includes(parsed.subCourt) ? parsed.subCourt : initSubs[0];
  const curField = parsed.fieldType || initTypes[0];
  const curSpace = parsed.spaceType || (b.sport === 'badminton' ? 'indoor' : 'outdoor');

  const initExtras = Array.isArray(b.extras) ? b.extras.map((x) => {
    const qty = Math.max(1, Number(x.quantity) || 1);
    const price = Number(x.price) || (Number(x.total) ? Math.round(Number(x.total) / qty) : 0);
    return {
      id: String(x.id || ''),
      variantId: String(x.variantId || ''),
      label: String(x.label || x.name || 'Dịch vụ'),
      variantName: String(x.variantName || ''),
      price,
      quantity: qty,
      isCustom: Boolean(x.isCustom || !x.id || String(x.id).startsWith('custom-')),
    };
  }) : [];
  const oldExtrasSum = initExtras.reduce((acc, x) => acc + x.price * x.quantity, 0);
  const fixedCourtFee = Math.max(0, (Number(b.baseTotal) || Number(b.totalPrice) || 0) - oldExtrasSum);

  const servicesForSport = (sport) => (S.services || []).filter((s) => s.active !== false && (!s.sport || s.sport === 'all' || !sport || s.sport === sport));
  let availServices = servicesForSport(initCourt?.sport || b.sport);

  const m = modal(
    `Sửa đơn ${esc(b.code)}`,
    `<form id="edit-booking-form" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div><label class="${LABEL}">Tên khách hàng *</label><input name="customerName" value="${esc(b.customerName)}" class="${INPUT}" required></div>
      <div><label class="${LABEL}">Số điện thoại</label><input name="customerPhone" value="${esc(b.customerPhone || '')}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Email nhận thông báo / vé</label><input type="email" name="customerEmail" value="${esc(b.customerEmail || '')}" class="${INPUT}" placeholder="khach@example.com"></div>
      <div><label class="${LABEL}">Trạng thái đơn</label>
        <select name="status" class="${INPUT}">
          ${editStatusOpts.map(([v, l]) => `<option value="${v}" ${b.status === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      <div><label class="${LABEL}">Trạng thái thanh toán</label>
        <select name="paymentStatus" class="${INPUT}">
          ${editPayOpts.map(([v, l]) => `<option value="${v}" ${b.paymentStatus === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        ${!canEditSchedule && b.status !== 'cancelled' ? `<p class="mt-1 text-[11px] text-foreground-500"><i class="ri-lock-line"></i> ${b.checkedInAt ? 'Đơn đã check-in nhận sân nên không thể đổi sân/giờ.' : 'Đơn đã hoàn thành nên lịch sân được giữ nguyên.'}</p>` : ''}
      </div>
      ${canEditSchedule ? `
        <div class="sm:col-span-2"><label class="${LABEL}">Sân đặt</label>
          ${renderSearchableCourtPicker(S.courts || [], initCourt.id, 'courtId')}
        </div>
        <div><label class="${LABEL}">Ngày chơi</label><input type="date" name="date" value="${esc(b.date)}" class="${INPUT}"></div>
        <div><label class="${LABEL}">Thời lượng</label>
          <select name="durationMinutes" class="${INPUT}">
            <option value="60" ${curDur === 60 ? 'selected' : ''}>60 phút (1 giờ)</option>
            <option value="90" ${curDur === 90 ? 'selected' : ''}>90 phút (1.5 giờ)</option>
            <option value="120" ${curDur === 120 ? 'selected' : ''}>120 phút (2 giờ)</option>
          </select>
        </div>
        <div><label class="${LABEL}">Vị trí sân con</label>
          <select name="subCourt" class="${INPUT}">${initSubs.map((sc) => `<option value="${esc(sc)}" ${sc === curSub ? 'selected' : ''}>${esc(sc)}</option>`).join('')}</select>
        </div>
        <div><label class="${LABEL}">Hạng sân / Kích thước</label>
          <select name="fieldType" class="${INPUT}">${initTypes.map((t) => `<option value="${esc(t)}" ${t === curField ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        </div>
        <div><label class="${LABEL}">Không gian sân</label>
          <select name="spaceType" class="${INPUT}">
            ${initCourt.sport === 'badminton'
        ? `<option value="indoor" selected>Trong nhà</option>`
        : `<option value="outdoor" ${curSpace === 'outdoor' ? 'selected' : ''}>Ngoài trời</option><option value="indoor" ${curSpace === 'indoor' ? 'selected' : ''}>Có mái che (+30k/h)</option>`}
          </select>
        </div>
        <div><label class="${LABEL}">Giờ bắt đầu</label><select name="startSlot" class="${INPUT}"></select></div>
      ` : ''}

      <div><label class="${LABEL}">Giảm giá (đ)</label><input type="number" name="discount" min="0" step="1000" value="${Number(b.discount || 0)}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Tiền cọc (đ)</label><input type="number" name="depositAmount" min="0" step="1000" value="${Number(b.depositAmount || 0)}" class="${INPUT}"></div>

      <div class="sm:col-span-2 rounded-lg border border-background-200 bg-background-50 p-3 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs font-bold uppercase tracking-wide text-foreground-700"><i class="ri-cup-line text-primary-600 mr-1"></i>Dịch vụ &amp; Đồ uống kèm theo</p>
          <span id="ed-extras-sum" class="text-xs font-bold text-primary-700"></span>
        </div>

        <div id="ed-extras-list" class="space-y-1.5"></div>

        ${availServices.length ? `
          <div class="flex flex-wrap items-center gap-2 border-t border-background-200 pt-2.5">
            <select id="ed-svc-pick" class="${INPUT} min-w-0 flex-1 py-1.5 text-xs" style="min-width:170px;">
              <option value="">-- Chọn đồ uống / dịch vụ có sẵn --</option>
              ${availServices.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${money(s.price)})</option>`).join('')}
            </select>
            <select id="ed-var-pick" class="${INPUT} hidden min-w-0 flex-1 py-1.5 text-xs" style="min-width:140px;"></select>
            <div class="inline-flex shrink-0 items-center gap-1">
              <button type="button" id="ed-svc-qty-minus" aria-label="Giảm số lượng" class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-background-300 bg-white font-bold text-foreground-800 transition-colors hover:border-primary-400 hover:bg-background-100">−</button>
              <input type="number" id="ed-svc-qty" min="1" value="1" class="${INPUT} w-14 py-1.5 text-center font-mono text-xs font-bold" title="Số lượng">
              <button type="button" id="ed-svc-qty-plus" aria-label="Tăng số lượng" class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-background-300 bg-white font-bold text-foreground-800 transition-colors hover:border-primary-400 hover:bg-background-100">+</button>
            </div>
            <button type="button" id="ed-btn-add-svc" class="${BTN_SM_PRI} shrink-0 py-1.5"><i class="ri-add-line"></i>Thêm</button>
          </div>` : ''}
      </div>

      <div class="sm:col-span-2"><label class="${LABEL}">Ghi chú đơn</label><textarea name="note" rows="2" class="${INPUT}" placeholder="Ghi chú nội bộ hoặc yêu cầu của khách...">${esc(b.note || '')}</textarea></div>
      <div data-edit-preview class="sm:col-span-2 rounded-md border border-primary-200 bg-primary-50 px-3 py-2 text-xs text-primary-800"></div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}"><i class="ri-save-line"></i>Lưu thay đổi</button>`,
    'max-w-2xl',
  );

  const form = m.el.querySelector('#edit-booking-form');
  const courtSel = form.querySelector('[name="courtId"]');
  if (canEditSchedule) bindSearchableCourtPicker(m.el, S.courts || []);
  const fieldSel = form.querySelector('select[name="fieldType"]');
  const spaceSel = form.querySelector('select[name="spaceType"]');
  const slotSel = form.querySelector('select[name="startSlot"]');
  const preview = m.el.querySelector('[data-edit-preview]');
  const extrasListEl = m.el.querySelector('#ed-extras-list');
  const extrasSumEl = m.el.querySelector('#ed-extras-sum');
  const svcPick = m.el.querySelector('#ed-svc-pick');
  const varPick = m.el.querySelector('#ed-var-pick');
  const svcQtyEl = m.el.querySelector('#ed-svc-qty');
  const editExtras = [...initExtras];
  let prevCourtId = initCourt ? initCourt.id : '';

  const renderExtrasList = () => {
    const sum = editExtras.reduce((acc, x) => acc + x.price * x.quantity, 0);
    if (extrasSumEl) extrasSumEl.textContent = sum > 0 ? `Tổng dịch vụ: ${money(sum)}` : 'Chưa chọn dịch vụ';
    if (!editExtras.length) {
      extrasListEl.innerHTML = '<p class="text-[11px] text-foreground-500">Chưa có đồ uống hay dịch vụ kèm theo. Chọn ở danh mục bên dưới.</p>';
      return;
    }
    extrasListEl.innerHTML = editExtras.map((x, idx) => `
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-background-200 bg-white px-2.5 py-1.5 text-xs">
        <div class="min-w-0 flex-1">
          <span class="font-semibold text-foreground-900">${esc(x.label)}</span>
          ${x.variantName ? `<span class="ml-1 rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-medium text-primary-700">${esc(x.variantName)}</span>` : ''}
          ${x.isCustom ? '<span class="ml-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">Ngoài menu</span>' : ''}
          <span class="ml-1 text-foreground-500">(${money(x.price)})</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" data-ed-step="-1" data-idx="${idx}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-background-300 bg-background-50 hover:bg-background-100">−</button>
          <span class="w-6 text-center font-bold">${x.quantity}</span>
          <button type="button" data-ed-step="1" data-idx="${idx}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-background-300 bg-background-50 hover:bg-background-100">+</button>
          <span class="w-20 text-right font-bold text-primary-700">${money(x.price * x.quantity)}</span>
          <button type="button" data-ed-del="${idx}" class="ml-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-accent-200 bg-accent-50 text-accent-700 hover:bg-accent-100" title="Xóa món"><i class="ri-close-line"></i></button>
        </div>
      </div>`).join('');
  };

  const syncServiceVariants = () => {
    if (!svcPick || !varPick) return;
    const svc = availServices.find((s) => s.id === svcPick.value);
    const vars = svc && svc.hasVariants && Array.isArray(svc.variants) ? svc.variants.filter((v) => v.active !== false) : [];
    if (vars.length) {
      varPick.classList.remove('hidden');
      varPick.innerHTML = vars.map((v) => `<option value="${esc(v.id)}">${esc(v.name)} (${money(v.price)})</option>`).join('');
    } else {
      varPick.classList.add('hidden');
      varPick.innerHTML = '';
    }
  };
  svcPick?.addEventListener('change', syncServiceVariants);

  m.el.querySelector('#ed-svc-qty-minus')?.addEventListener('click', () => {
    if (!svcQtyEl) return;
    svcQtyEl.value = String(Math.max(1, Math.floor(Number(svcQtyEl.value || 1)) - 1));
  });
  m.el.querySelector('#ed-svc-qty-plus')?.addEventListener('click', () => {
    if (!svcQtyEl) return;
    svcQtyEl.value = String(Math.max(1, Math.floor(Number(svcQtyEl.value || 1)) + 1));
  });

  m.el.querySelector('#ed-btn-add-svc')?.addEventListener('click', () => {
    const svc = availServices.find((s) => s.id === svcPick?.value);
    if (!svc) return toast('Vui lòng chọn một dịch vụ/đồ uống trong danh sách.', 'warning');
    const qty = Math.max(1, Number(svcQtyEl?.value || 1));
    const vid = varPick && !varPick.classList.contains('hidden') ? varPick.value : '';
    const vObj = vid ? (svc.variants || []).find((v) => v.id === vid) : null;
    const existing = editExtras.find((x) => !x.isCustom && x.id === svc.id && x.variantId === (vObj?.id || ''));
    if (existing) {
      existing.quantity += qty;
    } else {
      editExtras.push({
        id: svc.id,
        variantId: vObj ? vObj.id : '',
        label: svc.name,
        variantName: vObj ? vObj.name : '',
        price: vObj ? Number(vObj.price) : Number(svc.price),
        quantity: qty,
        isCustom: false,
      });
    }
    if (svcQtyEl) svcQtyEl.value = '1';
    renderExtrasList();
    refreshEditPreview();
  });

  extrasListEl.addEventListener('click', (ev) => {
    const stepBtn = ev.target.closest('[data-ed-step]');
    if (stepBtn) {
      const idx = Number(stepBtn.dataset.idx);
      const d = Number(stepBtn.dataset.edStep);
      if (editExtras[idx]) {
        editExtras[idx].quantity = Math.max(1, editExtras[idx].quantity + d);
        renderExtrasList();
        refreshEditPreview();
      }
      return;
    }
    const delBtn = ev.target.closest('[data-ed-del]');
    if (delBtn) {
      const idx = Number(delBtn.dataset.edDel);
      editExtras.splice(idx, 1);
      renderExtrasList();
      refreshEditPreview();
    }
  });

  const syncCourtSelects = (pickedCourt) => {
    if (!pickedCourt || !fieldSel || !spaceSel) return;
    const types = pickedCourt.fieldTypes?.length ? pickedCourt.fieldTypes : (pickedCourt.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
    const subSel = form.querySelector('select[name="subCourt"]');
    if (subSel) {
      const subs = pickedCourt.subCourts?.length ? pickedCourt.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
      subSel.innerHTML = subs.map((sc) => `<option value="${esc(sc)}">${esc(sc)}</option>`).join('');
    }
    fieldSel.innerHTML = types.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
    spaceSel.innerHTML = pickedCourt.sport === 'badminton'
      ? '<option value="indoor">Trong nhà</option>'
      : '<option value="outdoor">Ngoài trời</option><option value="indoor">Có mái che (+30k/h)</option>';
    availServices = servicesForSport(pickedCourt.sport);
    if (svcPick) {
      svcPick.innerHTML = `<option value="">-- Chọn đồ uống / dịch vụ có sẵn --</option>${availServices.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${money(s.price)})</option>`).join('')}`;
      if (varPick) {
        varPick.innerHTML = '';
        varPick.classList.add('hidden');
      }
    }
  };

  const refreshEditPreview = () => {
    const f = formData(form);
    const extrasSum = editExtras.reduce((acc, x) => acc + x.price * x.quantity, 0);
    const disc = Math.max(0, Number(f.discount || 0));

    if (!canEditSchedule || !slotSel) {
      const newTotal = Math.max(0, fixedCourtFee + extrasSum - disc);
      preview.innerHTML = `Tiền sân <b>${money(fixedCourtFee)}</b>${extrasSum ? ` + Dịch vụ/Đồ uống <b>${money(extrasSum)}</b>` : ''}${disc ? ` − Giảm giá <b>${money(disc)}</b>` : ''} → Tổng mới: <b class="text-primary-700">${money(newTotal)}</b>`;
      return;
    }

    const pickedCourt = courtById(courtSel?.value || initCourt.id) || initCourt;
    if (pickedCourt.id !== prevCourtId) {
      prevCourtId = pickedCourt.id;
      syncCourtSelects(pickedCourt);
    }
    const fNow = formData(form);
    const dur = Number(fNow.durationMinutes || 60);
    const prevChoice = slotSel.value || curStart;
    const { slots, unavailableMap } = computeStartSlotIssues(pickedCourt, fNow.date, dur, fNow.fieldType, fNow.spaceType, b.id, [prevChoice], fNow.subCourt);
    const availableSlots = slots.filter((s) => !unavailableMap[s]);
    slotSel.innerHTML = slots.map((s) => {
      const reason = unavailableMap[s];
      return `<option value="${s}" ${reason ? 'disabled' : ''} ${s === prevChoice ? 'selected' : ''}>${s} - ${minutesToTime(toMinutes(s) + dur)}${reason ? ` (${reason})` : ''}</option>`;
    }).join('');
    if (!availableSlots.includes(slotSel.value) && availableSlots.length) slotSel.value = availableSlots[0];
    const pickedStart = slotSel.value || prevChoice;
    const courtFee = calcOwnerCourtPrice(pickedCourt, pickedStart, dur, fNow.fieldType, fNow.spaceType, 'single');
    const newTotal = Math.max(0, courtFee + extrasSum - disc);
    preview.innerHTML = `${esc(pickedCourt.name)} (${esc(fNow.subCourt || curSub)}) · <b>${formatRangeTime(pickedStart, dur)}</b> (${longDate(fNow.date)}) · Tiền sân <b>${money(courtFee)}</b>${extrasSum ? ` + Dịch vụ <b>${money(extrasSum)}</b>` : ''}${disc ? ` − Giảm <b>${money(disc)}</b>` : ''} → Tổng mới: <b class="text-primary-700">${money(newTotal)}</b>`;
  };

  renderExtrasList();
  form.addEventListener('change', refreshEditPreview);
  form.addEventListener('input', (ev) => {
    if (['discount', 'depositAmount'].includes(ev.target.name)) refreshEditPreview();
  });
  refreshEditPreview();

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const f = formData(form);
    if ((f.customerName || '').trim().length < 2) return toast('Tên khách hàng cần ít nhất 2 ký tự.', 'error');
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      const updated = await api('owner', 'booking_edit', {
        id: b.id,
        ...f,
        discount: Number(f.discount || 0),
        depositAmount: Number(f.depositAmount || 0),
        extras: editExtras.map((x) => ({
          id: x.id,
          variantId: x.variantId,
          label: x.label,
          variantName: x.variantName,
          price: x.price,
          quantity: x.quantity,
          total: x.price * x.quantity,
          isCustom: x.isCustom,
        })),
      });
      const idx = S.bookings.findIndex((x) => x.id === b.id);
      if (idx >= 0 && updated) S.bookings[idx] = updated;
      refreshBadges();
      m.close();
      toast(`Đã cập nhật đầy đủ thông tin đơn ${b.code}.`);
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

export function openRescheduleModal(b) {
  const court = courtById(b.courtId);
  if (!court) return toast('Không tìm thấy thông tin sân.', 'error');
  const m = modal(
    `Đổi giờ đơn ${esc(b.code)}`,
    `<form id="reschedule-form" class="space-y-4">
      <div class="rounded-md border border-background-200 bg-background-50 p-3 text-xs leading-relaxed">
        <p class="font-semibold text-foreground-950">${esc(b.courtName)} · Khách: ${esc(b.customerName)} (${esc(b.customerPhone || '—')})</p>
        <p class="text-foreground-600 mt-1">Lịch hiện tại: <b class="text-accent-800">${longDate(b.date)} (${slotText(b)})</b></p>
      </div>
      <div>
        <label class="${LABEL}">Chọn ngày chơi mới</label>
        <input type="date" name="date" min="${TODAY}" value="${b.date >= TODAY ? b.date : TODAY}" class="${INPUT}">
      </div>
      <div>
        <label class="${LABEL}">Khung giờ mới <span class="font-normal text-foreground-500">(chọn 1 hoặc nhiều giờ)</span></label>
        <div data-slots class="grid grid-cols-4 gap-1.5 sm:grid-cols-6"></div>
      </div>
      <p data-total class="rounded-md bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-800"></p>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}"><i class="ri-check-line"></i>Xác nhận đổi giờ</button>`,
    'max-w-xl',
  );
  const form = m.el.querySelector('#reschedule-form');
  let picked = new Set(b.slots || []);
  const priceAt = (c, s) => (c.priceBands || []).find((pb) => s >= pb.start && s < pb.end)?.price || c.pricePerHour;
  const drawSlots = () => {
    const newDate = form.date.value;
    const h = hoursForDate(court, newDate);
    const busy = new Set([
      ...S.bookings.filter((x) => x.id !== b.id && x.courtId === court.id && x.date === newDate && ['pending', 'confirmed'].includes(x.status)).flatMap((x) => x.slots),
      ...(S.blocked[`${court.id}:${newDate}`] || []),
    ]);
    const slots = [];
    if (!h.closed) for (let t = toMinutes(h.open); t + 60 <= toMinutes(h.close); t += 60) slots.push(minutesToTime(t));
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    picked = new Set([...picked].filter((s) => slots.includes(s) && !busy.has(s)));
    m.el.querySelector('[data-slots]').innerHTML = slots.length
      ? slots.map((s) => {
        const dis = busy.has(s) || (newDate === TODAY && toMinutes(s) < nowMin - 30);
        return `<button type="button" data-s="${s}" ${dis ? 'disabled' : ''} class="rounded-md border px-2 py-2 text-xs font-semibold ${dis ? 'cursor-not-allowed border-background-200 bg-background-100 text-foreground-400 line-through' : picked.has(s) ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-800 hover:border-primary-400'}">${s}</button>`;
      }).join('')
      : '<p class="col-span-full text-sm text-accent-700">Sân nghỉ vào ngày này.</p>';
    const total = [...picked].reduce((s, x) => s + priceAt(court, x), 0);
    m.el.querySelector('[data-total]').textContent = picked.size ? `Khung giờ mới: ${picked.size} giờ · ${money(total)}` : 'Vui lòng chọn khung giờ';
  };
  form.addEventListener('change', drawSlots);
  on(form, 'click', '[data-s]', (e, el) => {
    picked.has(el.dataset.s) ? picked.delete(el.dataset.s) : picked.add(el.dataset.s);
    drawSlots();
  });
  drawSlots();
  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    if (!picked.size) return toast('Vui lòng chọn ít nhất 1 khung giờ mới.', 'error');
    setBusy(e.currentTarget, true, 'Đang cập nhật...');
    try {
      const updated = await api('owner', 'booking_reschedule', { id: b.id, date: form.date.value, slots: [...picked] });
      const idx = S.bookings.findIndex((x) => x.id === b.id);
      if (idx >= 0) S.bookings[idx] = updated;
      m.close();
      toast(`Đã đổi giờ đơn ${b.code} sang ${longDate(updated.date)} (${slotText(updated)}).`);
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

export function openRefundModal(b) {
  let rf = b.refundInfo && typeof b.refundInfo === 'object' ? { ...b.refundInfo } : {};
  // Tự tìm STK từ đơn trước của cùng SĐT khách nếu đơn hiện tại chưa có
  if (!rf.bankAccount && b.customerPhone) {
    const prev = (S.bookings || []).find((x) => x.id !== b.id && x.customerPhone === b.customerPhone && x.refundInfo?.bankAccount);
    if (prev?.refundInfo) {
      rf = { ...prev.refundInfo, note: rf.note || '' };
    }
  }
  // Tự suy ra bankBin từ bankName nếu dữ liệu cũ chỉ lưu tên ngân hàng
  if (!rf.bankBin && rf.bankName) {
    const lower = rf.bankName.toLowerCase();
    const foundBank = VIETQR_BANKS.find((bk) => bk.name.toLowerCase() === lower || bk.code.toLowerCase() === lower || lower.includes(bk.name.toLowerCase()));
    if (foundBank) rf.bankBin = foundBank.bin;
  }

  const dep = paidRefundBase(b);
  const bankSummary = (rf.bankAccount || rf.bankName)
    ? `${esc(rf.bankName || '—')} · STK <b>${esc(rf.bankAccount || '—')}</b>${rf.bankHolder ? ` (${esc(rf.bankHolder)})` : ''}`
    : '';
  const m = modal(
    `Hoàn cọc tay đơn ${esc(b.code)}`,
    `<form id="refund-form" class="space-y-3.5">
      <div class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="font-bold text-sm">Khách hàng: ${esc(b.customerName)} ${b.customerPhone ? `(${esc(b.customerPhone)})` : ''}</p>
          <span class="rounded-full bg-amber-200/80 px-2.5 py-0.5 font-extrabold text-amber-950">Cần hoàn: ${money(dep)}</span>
        </div>
        <p class="mt-0.5 text-amber-900">Sân: ${esc(b.courtName)} · Ngày: ${longDate(b.date)} (${slotText(b)})</p>
        ${bankSummary
      ? `<div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-white px-2.5 py-2 text-emerald-900">
               <span><b><i class="ri-bank-card-line mr-1"></i>TK khách nhận hoàn:</b> ${bankSummary}</span>
               ${rf.bankAccount ? `<button type="button" id="rf-copy-acc" class="cursor-pointer rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"><i class="ri-file-copy-line"></i> Chép STK</button>` : ''}
             </div>`
      : rf.qrImage
        ? `<div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-white px-2.5 py-2 text-emerald-900">
                 <span><b><i class="ri-qr-code-line mr-1"></i>Khách đã gửi ảnh mã QR nhận hoàn</b> — quét trực tiếp mã QR bên dưới để chuyển hoàn.</span>
               </div>`
        : `<p class="mt-2 rounded-md border border-amber-200 bg-white/80 px-2.5 py-1.5 text-[11px] text-amber-800"><i class="ri-information-line mr-1"></i>Khách chưa nhập STK lúc hủy đơn — bạn có thể <b>tải ảnh mã QR của khách</b>, điền STK bên dưới, hoặc chọn Tiền mặt.</p>`}
      </div>

      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label class="${LABEL}">Số tiền đã hoàn cho khách (đ) *</label>
          <input type="number" name="amount" data-rf-amount min="1000" step="5000" value="${dep}" class="${INPUT}">
        </div>
        <div>
          <label class="${LABEL}">Hình thức hoàn tiền *</label>
          <select name="method" data-rf-method class="${INPUT}">
            <option value="transfer">Chuyển khoản ngân hàng</option>
            <option value="vietqr">VietQR / Ví điện tử</option>
            <option value="cash">Tiền mặt tại sân</option>
          </select>
        </div>
      </div>

      <div id="rf-bank-fields" class="space-y-2.5 rounded-lg border border-background-200 bg-background-50 p-3">
        <p class="text-[11px] font-bold uppercase tracking-wide text-foreground-600"><i class="ri-bank-line mr-1 text-primary-600"></i>Thông tin tài khoản nhận tiền của khách</p>
        ${refundQrUploadHtml(rf.qrImage || '')}
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label class="${LABEL}">Ngân hàng nhận <span data-rf-req class="text-accent-600">*</span></label>
            <select name="bankBin" data-rf-bank class="${INPUT}">${refundBankOptions(rf.bankBin || '', rf.bankName || '')}</select>
          </div>
          <div>
            <label class="${LABEL}">Số tài khoản khách <span data-rf-req class="text-accent-600">*</span></label>
            <input name="bankAccount" data-rf-acc value="${esc(rf.bankAccount || '')}" class="${INPUT} font-mono" placeholder="VD: 0388888888">
          </div>
        </div>
        <div>
          <label class="${LABEL}">Tên chủ tài khoản</label>
          <input name="bankHolder" data-rf-holder value="${esc(rf.bankHolder || '')}" class="${INPUT} uppercase" placeholder="VD: NGUYEN VAN A">
        </div>
      </div>

      <div>
        <label class="${LABEL}">Ghi chú / Mã giao dịch chuyển khoản</label>
        <input name="note" value="${esc(rf.note || '')}" class="${INPUT}" placeholder="VD: FT24339... hoặc đã hoàn tiền mặt tại quầy">
      </div>

      <div data-qr-box class="hidden rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-center">
        <p data-qr-title class="text-xs font-bold text-emerald-900"><i class="ri-qr-code-line mr-1"></i>Quét mã VietQR để chuyển khoản hoàn cọc cho khách</p>
        <img data-qr-img alt="VietQR hoàn tiền" class="mx-auto mt-2 max-h-48 max-w-full rounded border border-background-200 bg-white object-contain p-1" style="max-height:220px;width:auto;">
        <p data-qr-meta class="mt-1.5 text-[11px] font-medium text-emerald-800"></p>
      </div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN} !bg-emerald-600 hover:!bg-emerald-700"><i class="ri-checkbox-circle-line"></i>Xác nhận đã hoàn cọc</button>`,
    'max-w-lg',
  );
  const bankBox = m.el.querySelector('#rf-bank-fields');
  const qrCtrl = bindVietQrPreview(
    m.el,
    b.code,
    () => m.el.querySelector('[data-rf-amount]')?.value || dep,
    rf.qrImage || '',
    ({ isCash }) => {
      bankBox?.classList.toggle('opacity-60', isCash);
    },
  );
  m.el.querySelector('#rf-copy-acc')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(rf.bankAccount || '');
      toast(`Đã chép STK ${rf.bankAccount}`);
    } catch { toast('Không thể tự chép, vui lòng bôi đen để sao chép.'); }
  });

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const f = formData(m.el.querySelector('#refund-form'));
    const amount = Number(f.amount);
    if (!amount || amount <= 0) return toast('Số tiền hoàn phải lớn hơn 0.', 'error');
    const bankEl = m.el.querySelector('[data-rf-bank]');
    const bankName = bankEl?.selectedOptions?.[0]?.dataset?.name || '';
    const bankAccount = (f.bankAccount || '').trim();
    const qrImage = qrCtrl.getQrImage();
    if (f.method !== 'cash' && !qrImage) {
      if (!f.bankBin) {
        bankEl?.focus();
        return toast('Vui lòng tải ảnh mã QR hoặc chọn ngân hàng nhận của khách (hoặc đổi sang Tiền mặt).', 'error');
      }
      if (!bankAccount) {
        m.el.querySelector('[data-rf-acc]')?.focus();
        return toast('Vui lòng tải ảnh mã QR hoặc nhập số tài khoản của khách để đối chiếu hoàn cọc.', 'error');
      }
    }
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      const updated = await api('owner', 'refund_add', {
        bookingId: b.id,
        amount,
        method: f.method,
        bankBin: f.bankBin || '',
        bankName,
        bankAccount,
        bankHolder: (f.bankHolder || '').trim(),
        qrImage,
        note: f.note || '',
      });
      const idx = S.bookings.findIndex((x) => x.id === b.id);
      if (idx >= 0 && updated) S.bookings[idx] = updated;
      else b.paymentStatus = 'refunded';
      refreshBadges();
      if (typeof window.__resetDeposits === 'function') window.__resetDeposits();
      m.close();
      toast(`Đã chuyển đơn ${b.code} sang trạng thái Đã hoàn cọc (${money(amount)}).`);
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

/** Tạo đơn tại quầy chi tiết (hỗ trợ thời lượng 60/90/120p, thuộc tính sân, dịch vụ thêm, email gửi vé) */
export async function openCounterBooking(preset = {}) {
  if (!S.courts.length) return toast('Bạn cần thêm sân trước khi tạo đơn.', 'error');
  if (!Array.isArray(S.services)) {
    try { S.services = await api('owner', 'services'); } catch { S.services = []; }
  }
  if (!Array.isArray(S.counterPromos)) {
    try { S.counterPromos = await api('owner', 'counter_promos'); } catch { S.counterPromos = []; }
  }
  try { S.counterPromos = await api('owner', 'counter_promos'); } catch { if (!Array.isArray(S.counterPromos)) S.counterPromos = []; }
  const initCourt = courtById(preset.courtId || S.courts[0]?.id) || S.courts[0];
  let onOwnerSync = null;
  const m = modal(
    'Tạo đơn tại quầy',
    `<form id="counter-form" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div><label class="${LABEL}">Sân</label>${renderSearchableCourtPicker(S.courts || [], initCourt.id, 'courtId')}</div>
      <div><label class="${LABEL}">Ngày chơi</label><input type="date" name="date" min="${TODAY}" value="${preset.date || TODAY}" class="${INPUT}"></div>

      <div><label class="${LABEL}">Tên khách *</label><input name="customerName" class="${INPUT}" placeholder="Anh Minh"></div>
      <div><label class="${LABEL}">Số điện thoại</label><input name="customerPhone" class="${INPUT}" placeholder="0905..."></div>
      <div><label class="${LABEL}">Email nhận vé QR <span class="font-normal text-foreground-500">(tùy chọn)</span></label><input type="email" name="customerEmail" class="${INPUT}" placeholder="khach@example.com"></div>
      <div><label class="${LABEL}">Thời lượng</label>
        <div class="grid grid-cols-3 gap-1.5">
          ${[60, 90, 120].map((d) => `<button type="button" data-dur="${d}" class="rounded-md border px-2 py-2 text-xs font-semibold transition-colors">${d} phút</button>`).join('')}
        </div>
        <input type="hidden" name="durationMinutes" value="60">
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div><label class="${LABEL}">Vị trí sân con</label><select name="subCourt" class="${INPUT}"></select></div>
        <div><label class="${LABEL}">Kích thước / Hạng sân</label><select name="fieldType" class="${INPUT}"></select></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="${LABEL}">Không gian</label><select name="spaceType" class="${INPUT}"></select></div>
        <div><label class="${LABEL}">Hình thức</label>
          <select name="bookingType" class="${INPUT}">
            <option value="single">Theo buổi</option>
            <option value="recurring">Cố định (-10%)</option>
          </select>
        </div>
      </div>

      <div class="sm:col-span-2">
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <label class="${LABEL} mb-0">Chọn giờ bắt đầu (bước 30 phút · lưới sân con)</label>
          <span data-slot-range class="text-xs font-semibold text-primary-600"></span>
        </div>
        <div data-today-note></div>
        <div data-slots></div>
      </div>

      <div class="sm:col-span-2">
        <label class="${LABEL}">Dịch vụ thêm <span class="font-normal text-foreground-500">(chọn và nhập số lượng)</span></label>
        <div data-services-box class="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-36 overflow-y-auto pr-1"></div>
      </div>

      <div class="sm:col-span-2 rounded-lg border border-background-200 bg-background-50 p-3">
        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <label for="cf-promo-input" class="${LABEL} mb-0"><i class="ri-coupon-3-line mr-1 text-primary-600"></i>Mã giảm giá <span class="font-normal text-foreground-500">(chọn nhiều mã từ kho voucher hoặc nhập mã)</span></label>
          <div class="flex items-center gap-2">
            <span data-cf-promo-summary class="text-[11px] font-bold text-primary-700"></span>
            <button type="button" data-cf-clear-promos class="hidden cursor-pointer text-[11px] font-semibold text-foreground-500 underline hover:text-accent-700">Bỏ tất cả</button>
          </div>
        </div>
        <div class="mt-2 flex flex-col gap-2 sm:flex-row">
          <input type="text" id="cf-promo-input" maxlength="60" placeholder="Nhập 1 hoặc nhiều mã (vd: CHAOMUNG, GIOVANG)" class="${INPUT} flex-1 font-mono font-semibold uppercase tracking-wider">
          <div class="flex shrink-0 items-center gap-1.5">
            <button type="button" data-cf-apply-promo class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-600">
              <i class="ri-price-tag-3-line" aria-hidden="true"></i>Áp dụng
            </button>
            <button type="button" data-cf-open-vault class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3 py-2 text-xs font-bold text-primary-700 transition-colors hover:border-primary-400 hover:bg-primary-100">
              <i class="ri-coupon-3-line" aria-hidden="true"></i><span data-cf-vault-btn-text>Kho voucher</span>
            </button>
          </div>
        </div>
        <div data-cf-applied-promos class="mt-2 hidden flex-wrap items-center gap-1.5"></div>
        <div data-cf-quick-promos class="mt-2"></div>
        <p data-cf-promo-err class="mt-1.5 hidden text-xs font-medium text-accent-700"></p>
        <div data-cf-vault class="mt-3 hidden overflow-hidden rounded-lg border border-primary-200 bg-white shadow-sm"></div>
      </div>

      <div><label class="${LABEL}">Thanh toán</label>
        <select name="payment" class="${INPUT}">
          <option value="later">Thu tại sân sau</option>
          <option value="deposit">Khách đã cọc</option>
          <option value="paid">Đã thu đủ</option>
        </select>
      </div>
      <div data-meth class="hidden"><label class="${LABEL}">Hình thức thu</label>
        <select name="method" class="${INPUT}">
          <option value="cash">Tiền mặt</option>
          <option value="transfer">Chuyển khoản</option>
          <option value="vietqr">VietQR</option>
        </select>
      </div>
      <div data-dep class="hidden sm:col-span-2"><label class="${LABEL}">Số tiền cọc (đ)</label><input type="number" name="deposit" min="0" step="1000" class="${INPUT}"></div>

      <div class="sm:col-span-2"><label class="${LABEL}">Ghi chú</label><input name="note" class="${INPUT}" placeholder="Ví dụ: khách quen, mang bóng riêng"></div>
      <div data-total class="sm:col-span-2 rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-xs leading-relaxed text-primary-900"></div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}"><i class="ri-add-line"></i>Tạo đơn</button>`,
    'max-w-3xl',
    () => {
      if (onOwnerSync) window.removeEventListener('bmt24h-owner-data-updated', onOwnerSync);
    },
  );

  const form = m.el.querySelector('#counter-form');
  bindSearchableCourtPicker(m.el, S.courts || []);
  let selectedStart = (preset.slots && preset.slots[0]) || '';
  let sessionTab = '';
  let lastCourtId = '';
  const pickedExtras = new Map(); // id -> { qty }
  let appliedPromoCodes = []; // ['CHAOMUNG', ...]
  let promoErrMsg = '';
  let lastEvalPromos = []; // [{ promotion, discount }]
  let vaultOpen = false;
  let vaultTab = 'all';
  let vaultQuery = '';

  const evaluatePromoList = (c, dateStr, startStr, baseTotal) => {
    return (S.counterPromos || []).map((p) => {
      let eligible = true;
      let reason = '';
      let discountAmount = 0;
      if (p.ownerId && c.ownerId && Number(p.ownerId) !== Number(c.ownerId)) {
        eligible = false;
        reason = `Chỉ áp dụng cho sân của ${p.ownerName || 'cơ sở khác'}`;
      } else if (!p.isUserVoucher && p.usageLimit && p.remainingCount !== null && p.remainingCount !== undefined && p.remainingCount <= 0) {
        eligible = false;
        reason = 'Mã ưu đãi này đã hết số lượng phát hành.';
      } else if (!startStr) {
        if (p.minOrder > 0) {
          eligible = false;
          reason = `Đơn tối thiểu ${money(p.minOrder)} (vui lòng chọn giờ chơi để tính tiền đơn)`;
        }
      } else {
        const check = checkPromotion(p, { date: dateStr, startSlot: startStr, orderTotal: baseTotal, usedCount: 0 });
        if (!check.ok) {
          eligible = false;
          if (p.minOrder > 0 && baseTotal < p.minOrder) {
            reason = `Đơn tối thiểu ${money(p.minOrder)} (đơn hiện tại: ${money(baseTotal)}, thiếu ${money(p.minOrder - baseTotal)})`;
          } else {
            reason = check.message;
          }
        } else {
          discountAmount = computeDiscount(p, baseTotal);
        }
      }
      return { ...p, eligible, reason, discountAmount };
    });
  };

  const findCounterPromo = (code) => {
    const norm = normalizePromoCode(code);
    return (S.counterPromos || []).find((p) => normalizePromoCode(p.code) === norm) || null;
  };

  const evaluateCounterPromos = (c, dateStr, startStr, baseTotal) => {
    const valid = [];
    const dropped = [];
    let remaining = Math.max(0, baseTotal);
    for (const code of appliedPromoCodes) {
      const p = findCounterPromo(code);
      if (!p) {
        dropped.push(`${code}: không tồn tại hoặc đã ngừng áp dụng`);
        continue;
      }
      if (p.ownerId && c.ownerId && Number(p.ownerId) !== Number(c.ownerId)) {
        dropped.push(`${code}: chỉ áp dụng cho cơ sở ${p.ownerName || 'khác'}`);
        continue;
      }
      if (p.usageLimit && p.remainingCount !== null && p.remainingCount !== undefined && p.remainingCount <= 0) {
        dropped.push(`${code}: đã hết lượt sử dụng`);
        continue;
      }
      if (!startStr) {
        valid.push({ promotion: p, discount: 0 });
        continue;
      }
      const check = checkPromotion(p, { date: dateStr, startSlot: startStr, orderTotal: baseTotal, usedCount: 0 });
      if (!check.ok) {
        dropped.push(`${code}: ${check.message}`);
        continue;
      }
      const rawDisc = computeDiscount(p, baseTotal);
      const actual = Math.min(rawDisc, remaining);
      if (actual <= 0) {
        dropped.push(`${code}: đơn đã đạt mức giảm tối đa`);
        continue;
      }
      remaining -= actual;
      valid.push({ promotion: p, discount: actual });
    }
    return { valid, dropped, totalDiscount: valid.reduce((s, x) => s + x.discount, 0) };
  };

  const renderCourtAttrs = (c) => {
    const subSel = form.querySelector('select[name="subCourt"]');
    const fieldSel = form.querySelector('select[name="fieldType"]');
    const spaceSel = form.querySelector('select[name="spaceType"]');
    const subs = c.subCourts?.length ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
    if (subSel) subSel.innerHTML = subs.map((sc) => `<option value="${esc(sc)}">${esc(sc)}</option>`).join('');
    const types = c.fieldTypes?.length ? c.fieldTypes : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
    fieldSel.innerHTML = types.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
    spaceSel.innerHTML = c.sport === 'badminton'
      ? '<option value="indoor">Trong nhà</option>'
      : '<option value="outdoor">Ngoài trời</option><option value="indoor">Có mái che (+30k/h)</option>';

    const svcs = (S.services || []).filter((s) => s.active !== false && (s.sport === 'all' || !s.sport || s.sport === c.sport));
    const box = m.el.querySelector('[data-services-box]');
    if (!svcs.length) {
      box.innerHTML = '<p class="col-span-full text-xs text-foreground-500">Chưa có dịch vụ thêm khả dụng.</p>';
    } else {
      box.innerHTML = svcs.map((s) => {
        const checked = pickedExtras.has(s.id);
        const qty = pickedExtras.get(s.id)?.qty || 1;
        const maxQty = Math.max(1, Number(s.stock || 99));
        return `<div data-svc-row="${esc(s.id)}" class="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${checked ? 'border-primary-500 bg-primary-50/60' : 'border-background-200 bg-background-50'}">
          <label class="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
            <input type="checkbox" data-svc-chk="${esc(s.id)}" ${checked ? 'checked' : ''} class="accent-primary-500">
            <span class="truncate font-medium text-foreground-900">${esc(s.name)} <span class="text-foreground-500">(${money(s.price)})</span></span>
          </label>
          <div class="inline-flex shrink-0 items-center gap-1">
            <button type="button" data-svc-step="${esc(s.id)}" data-delta="-1" aria-label="Giảm số lượng ${esc(s.name)}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-background-300 bg-white font-bold text-foreground-800 transition-colors hover:border-primary-400 hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-45" ${checked ? '' : 'disabled'}>-</button>
            <input type="number" min="1" max="${maxQty}" value="${qty}" data-svc-qty="${esc(s.id)}" class="w-11 rounded border border-background-300 bg-white px-1 py-0.5 text-center font-mono text-xs font-bold text-foreground-900 focus:border-primary-400 focus:outline-none disabled:bg-background-100 disabled:text-foreground-400" ${checked ? '' : 'disabled'}>
            <button type="button" data-svc-step="${esc(s.id)}" data-delta="1" aria-label="Tăng số lượng ${esc(s.name)}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-background-300 bg-white font-bold text-foreground-800 transition-colors hover:border-primary-400 hover:bg-background-100">+</button>
          </div>
        </div>`;
      }).join('');
    }
  };

  const drawCounter = (courtChanged = false) => {
    const f = formData(form);
    const c = courtById(f.courtId) || initCourt;
    if (courtChanged || c.id !== lastCourtId) {
      lastCourtId = c.id;
      pickedExtras.clear();
      renderCourtAttrs(c);
    }
    const f2 = formData(form);
    const dur = Number(f2.durationMinutes || 60);
    m.el.querySelectorAll('[data-dur]').forEach((btn) => {
      const onDur = Number(btn.dataset.dur) === dur;
      btn.className = `rounded-md border px-2 py-2 text-xs font-semibold cursor-pointer transition-colors ${onDur ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-background-100 text-foreground-800 hover:border-primary-400'}`;
    });

    const h = hoursForDate(c, f2.date);
    const openMin = toMinutes(h.open || c.openTime || '05:00');
    const closeMin = toMinutes(h.close || c.closeTime || '23:00');
    const subCourts = (Array.isArray(c.subCourts) && c.subCourts.length) ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
    const defaultSub = subCourts[0];
    const activeSub = (f2.subCourt && subCourts.includes(f2.subCourt)) ? f2.subCourt : defaultSub;

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const isToday = f2.date === TODAY;
    const isPastMin = (minVal) => isToday && minVal <= nowMin;

    const dayActive = S.bookings.filter((b) => b.courtId === c.id && b.date === f2.date && ['pending', 'confirmed', 'completed'].includes(b.status));
    const blockedList = S.blocked[`${c.id}:${f2.date}`] || [];
    const jsDay = new Date(`${f2.date}T00:00:00`).getDay();
    const isoDay = jsDay === 0 ? 7 : jsDay;
    const dayRecurring = (S.recurring || []).filter((r) => r.status === 'active'
      && r.courtId === c.id
      && (!r.startDate || f2.date >= r.startDate)
      && (!r.endDate || f2.date <= r.endDate)
      && Array.isArray(r.weekdays) && r.weekdays.map(Number).includes(isoDay));

    const occEntries = [
      ...dayActive.map((b) => {
        const bAttrs = parseBookingAttributes(b.courtName, b.note, b.subCourt);
        const bStart = toMinutes(b.startSlot || (b.slots && b.slots[0]) || '00:00');
        const bDur = Number(b.durationMinutes || ((b.slots && b.slots.length) || 1) * 60);
        return { startMin: bStart, endMin: bStart + bDur, fieldType: bAttrs.fieldType, spaceType: bAttrs.spaceType, subCourt: bAttrs.subCourt || defaultSub };
      }),
      ...dayRecurring.map((r) => {
        const rAttrs = parseBookingAttributes(r.courtName, r.note, r.subCourt);
        const rStart = toMinutes(r.startSlot || '00:00');
        const rDur = Number(r.durationMinutes || 60);
        return { startMin: rStart, endMin: rStart + rDur, fieldType: rAttrs.fieldType, spaceType: rAttrs.spaceType, subCourt: rAttrs.subCourt || r.subCourt || defaultSub };
      }),
    ];

    const isRangeBusy = (startM, endM, subName) => {
      const blkHit = blockedList.some((bs) => {
        const bm = toMinutes(bs);
        return startM < bm + 60 && endM > bm;
      });
      if (blkHit) return true;
      return occEntries.some((item) => {
        const matchField = !item.fieldType || !f2.fieldType || item.fieldType === f2.fieldType;
        const matchSpace = !item.spaceType || !f2.spaceType || item.spaceType === f2.spaceType;
        const matchSub = (item.subCourt || defaultSub) === subName;
        return matchField && matchSpace && matchSub && startM < item.endMin && endM > item.startMin;
      });
    };

    const isHalfBusy = (startM, subName) => isRangeBusy(startM, startM + 30, subName);
    const canStartAt = (startM, subName) => {
      if (isPastMin(startM)) return false;
      if (startM + dur > closeMin) return false;
      return !isRangeBusy(startM, startM + dur, subName);
    };

    if (selectedStart && !canStartAt(toMinutes(selectedStart), activeSub)) {
      selectedStart = '';
    }

    const todayNoteEl = m.el.querySelector('[data-today-note]');
    if (todayNoteEl) {
      todayNoteEl.innerHTML = isToday && !h.closed
        ? '<p class="mb-2.5 flex items-start gap-2 rounded-md border border-background-300 bg-background-100 px-3 py-2 text-xs leading-relaxed text-foreground-700"><i class="ri-information-line mt-0.5 text-primary-500" aria-hidden="true"></i>Hôm nay chỉ tạo đơn từ khung giờ sắp tới (đồng bộ với trang khách đặt sân). Các ô đã qua được đánh dấu xám.</p>'
        : '';
    }

    const slotsHost = m.el.querySelector('[data-slots]');
    if (h.closed || closeMin - openMin < 30) {
      slotsHost.innerHTML = '<p class="rounded-lg border border-dashed border-background-300 bg-background-50 p-4 text-center text-sm text-accent-600">Sân nghỉ vào ngày này.</p>';
    } else {
      const bands = getPriceBands(c);
      const minBandPrice = bands.length ? Math.min(...bands.map((b) => Number(b.price) || 0)) : Number(c.pricePerHour || 0);
      const baseDefs = [
        { id: 'morning', label: 'Sáng', start: Math.min(300, openMin), end: 660 },
        { id: 'afternoon', label: 'Chiều', start: 660, end: 1020 },
        { id: 'evening', label: 'Tối', start: 1020, end: Math.max(1380, closeMin) },
      ];
      const sessions = baseDefs
        .map((def) => {
          const sStart = Math.max(openMin, def.start);
          const sEnd = Math.min(closeMin, def.end);
          if (sEnd - sStart < 30) return null;
          const repMin = sStart + Math.floor((sEnd - sStart) / 60) * 30;
          const repSlot = minutesToTime(repMin % 1440);
          const hourPrice = calcOwnerCourtPrice(c, repSlot, 60, f2.fieldType, f2.spaceType, f2.bookingType);
          const band = priceBandAt(c, repSlot);
          const isPeak = Boolean(band?.peak || (band && Number(band.price) > minBandPrice));
          let freeHalfCount = 0;
          const halfSlots = [];
          for (let mm = sStart; mm + 30 <= sEnd; mm += 30) {
            halfSlots.push({ min: mm, slot: minutesToTime(mm % 1440) });
            for (const sub of subCourts) {
              if (!isPastMin(mm) && !isHalfBusy(mm, sub)) freeHalfCount += 1;
            }
          }
          const freeHours = freeHalfCount * 0.5;
          const freeHoursStr = freeHours % 1 === 0 ? String(freeHours) : String(freeHours).replace('.', ',');
          return {
            id: def.id,
            label: def.label,
            start: sStart,
            end: sEnd,
            startStr: minutesToTime(sStart % 1440),
            endStr: minutesToTime(sEnd % 1440),
            hourPrice,
            isPeak,
            freeHalfCount,
            freeLabel: freeHalfCount > 0 ? `Còn ${freeHoursStr} giờ trống` : 'Hết chỗ',
            halfSlots,
          };
        })
        .filter(Boolean);

      const selectedSessId = selectedStart
        ? (sessions.find((ss) => {
          const sm = toMinutes(selectedStart);
          return sm >= ss.start && sm < ss.end;
        })?.id || '')
        : '';
      if (!sessions.some((ss) => ss.id === sessionTab)) {
        if (selectedSessId) sessionTab = selectedSessId;
        else sessionTab = (sessions.find((ss) => ss.freeHalfCount > 0) || sessions[0])?.id || 'morning';
      }
      const activeSess = sessions.find((ss) => ss.id === sessionTab) || sessions[0];
      const halfSlots = activeSess ? activeSess.halfSlots : [];
      const selStartMin = selectedStart ? toMinutes(selectedStart) : null;
      const selEndMin = selStartMin !== null ? selStartMin + dur : null;

      const tabsHtml = `<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">${sessions.map((ss) => {
        const onTab = ss.id === sessionTab;
        const hasPickedHere = selectedSessId === ss.id;
        return `<button type="button" data-cf-sess="${ss.id}" class="cursor-pointer rounded-xl border p-2.5 text-left transition-all ${onTab ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500/20 shadow-sm' : 'border-background-200 bg-background-50 hover:border-primary-300'}">
          <div class="flex items-center justify-between gap-1.5">
            <div class="flex items-baseline gap-1.5">
              <span class="font-heading text-xs font-bold text-foreground-950">${ss.label}</span>
              <span class="text-[11px] font-medium text-foreground-500">${ss.startStr}–${ss.endStr}</span>
            </div>
            ${hasPickedHere && !onTab ? `<span class="rounded-full bg-primary-500 px-2 py-0.5 text-[10px] font-bold text-white">Đã chọn ${esc(selectedStart)}</span>` : ''}
          </div>
          <p class="mt-0.5 text-xs font-bold ${ss.isPeak ? 'text-accent-600' : 'text-primary-600'}">${money(ss.hourPrice)}/giờ${ss.isPeak ? ' · cao điểm' : ''}</p>
          <p class="mt-0.5 text-[11px] text-foreground-500">${ss.freeLabel}</p>
        </button>`;
      }).join('')}</div>`;

      const gridColsStyle = `display:grid;grid-template-columns:72px repeat(${halfSlots.length},minmax(38px,1fr));gap:5px;align-items:center`;
      const rulerCells = ['<span></span>'];
      for (let i = 0; i < halfSlots.length;) {
        const hs = halfSlots[i];
        if (hs.min % 60 === 0 && i + 1 < halfSlots.length) {
          rulerCells.push(`<span class="text-[11px] font-medium text-foreground-500" style="grid-column:span 2">${hs.slot}</span>`);
          i += 2;
        } else {
          rulerCells.push(`<span class="text-[11px] font-medium text-foreground-500">${hs.slot}</span>`);
          i += 1;
        }
      }

      const rowsHtml = subCourts.map((subName) => {
        const cells = halfSlots.map(({ min, slot }) => {
          const past = isPastMin(min);
          const occupied = !past && isHalfBusy(min, subName);
          const isSelected = Boolean(selectedStart) && activeSub === subName && selStartMin !== null && min >= selStartMin && min < selEndMin;
          const okStart = !past && !occupied && canStartAt(min, subName);

          if (isSelected) {
            const isStartTile = min === selStartMin;
            return `<button type="button" ${okStart ? `data-s="${slot}" data-sub="${esc(subName)}"` : 'disabled'} title="${esc(`${subName} · ${formatRangeTime(selectedStart, dur)}`)}" class="flex h-9 items-center justify-center rounded-lg border border-primary-600 bg-primary-600 text-white shadow-sm ${okStart ? 'cursor-pointer' : 'cursor-default'}">
              ${isStartTile ? `<span class="text-[11px] font-bold tracking-tight">${slot}</span>` : `<span class="text-[10px] font-medium text-white/70">${slot}</span>`}
            </button>`;
          }
          if (past) {
            return `<span title="${esc(`${subName} · ${slot} đã qua`)}" class="h-9 rounded-lg border border-transparent bg-background-200/70 opacity-60 cursor-not-allowed"></span>`;
          }
          if (occupied) {
            return `<span title="${esc(`${subName} · ${slot} đã có người đặt hoặc đang khóa`)}" class="h-9 rounded-lg border border-background-300 cursor-not-allowed" style="background-color:rgba(148,163,184,0.12);background-image:repeating-linear-gradient(-45deg,rgba(148,163,184,0.32) 0 4px,transparent 4px 8px)"></span>`;
          }
          if (!okStart) {
            return `<span title="${esc(`${subName} · ${slot} không đủ ${dur} phút liên tiếp`)}" class="h-9 rounded-lg border border-dashed border-background-300 bg-background-50/70 cursor-not-allowed"></span>`;
          }
          const cellPrice = calcOwnerCourtPrice(c, slot, dur, f2.fieldType, f2.spaceType, f2.bookingType);
          return `<button type="button" data-s="${slot}" data-sub="${esc(subName)}" title="${esc(`${subName} · ${formatRangeTime(slot, dur)} (${money(cellPrice)})`)}" class="group flex h-9 cursor-pointer items-center justify-center rounded-lg border border-background-300 bg-background-50 transition-all hover:border-primary-500 hover:bg-primary-50/70">
            <span class="text-[10px] font-semibold text-foreground-700 transition-colors group-hover:text-primary-600">${slot}</span>
          </button>`;
        }).join('');
        return `<div style="${gridColsStyle}">
          <span class="truncate pr-1.5 text-xs font-bold ${activeSub === subName ? 'text-primary-600' : 'text-foreground-900'}">${esc(subName)}</span>
          ${cells}
        </div>`;
      }).join('');

      const legendHtml = `<div class="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-background-200 pt-2.5 text-[11px] text-foreground-600">
        <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3.5 w-3.5 shrink-0 rounded border border-background-300 bg-background-50"></span> Trống</span>
        <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3.5 w-3.5 shrink-0 rounded border border-dashed border-background-300 bg-background-50"></span> Không đủ thời lượng</span>
        <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3.5 w-3.5 shrink-0 rounded border border-background-300" style="background-color:rgba(148,163,184,0.12);background-image:repeating-linear-gradient(-45deg,rgba(148,163,184,0.32) 0 3px,transparent 3px 6px)"></span> Đã đặt / Khóa</span>
        <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3.5 w-3.5 shrink-0 rounded border border-transparent bg-background-200/70 opacity-60"></span> Đã qua</span>
        <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3.5 w-3.5 shrink-0 rounded bg-primary-600"></span> Đang chọn</span>
      </div>`;

      slotsHost.innerHTML = `${tabsHtml}
        <div class="mt-2.5 rounded-xl border border-background-200 bg-background-100/40 p-3">
          <div class="overflow-x-auto pb-1">
            <div class="space-y-2" style="min-width:520px">
              <div style="${gridColsStyle}">${rulerCells.join('')}</div>
              ${rowsHtml}
            </div>
          </div>
          ${legendHtml}
        </div>`;
    }

    m.el.querySelector('[data-slot-range]').textContent = selectedStart ? `${activeSub} · ${formatRangeTime(selectedStart, dur)} (${dur} phút)` : 'Chưa chọn giờ';

    let extrasSum = 0;
    const svcsById = new Map((S.services || []).map((s) => [s.id, s]));
    pickedExtras.forEach((v, id) => {
      const s = svcsById.get(id);
      if (s) extrasSum += Number(s.price || 0) * Number(v.qty || 1);
    });

    const courtFee = selectedStart ? calcOwnerCourtPrice(c, selectedStart, dur, f2.fieldType, f2.spaceType, f2.bookingType) : 0;
    const baseTotal = courtFee + extrasSum;
    const promoEval = evaluateCounterPromos(c, f2.date, selectedStart, baseTotal);
    if (promoEval.dropped.length && selectedStart) {
      appliedPromoCodes = promoEval.valid.map((x) => x.promotion.code);
      promoErrMsg = `Đã gỡ mã không đủ điều kiện: ${promoEval.dropped.join('; ')}`;
    }
    lastEvalPromos = promoEval.valid;
    const promoDiscount = selectedStart ? promoEval.totalDiscount : 0;
    const total = Math.max(0, baseTotal - promoDiscount);

    // Render khu vực mã giảm giá đang áp dụng, gợi ý nhanh & kho voucher
    const appliedWrap = m.el.querySelector('[data-cf-applied-promos]');
    const summaryEl = m.el.querySelector('[data-cf-promo-summary]');
    const clearAllBtn = m.el.querySelector('[data-cf-clear-promos]');
    const quickEl = m.el.querySelector('[data-cf-quick-promos]');
    const errEl = m.el.querySelector('[data-cf-promo-err]');
    const vaultEl = m.el.querySelector('[data-cf-vault]');
    const vaultBtnText = m.el.querySelector('[data-cf-vault-btn-text]');
    const evaluatedAll = evaluatePromoList(c, f2.date, selectedStart, baseTotal);
    const eligibleAll = evaluatedAll.filter((x) => x.eligible);
    const ineligibleAll = evaluatedAll.filter((x) => !x.eligible);

    if (summaryEl) {
      summaryEl.textContent = lastEvalPromos.length
        ? `Đã áp ${lastEvalPromos.length} mã${promoDiscount > 0 ? ` · -${money(promoDiscount)}` : ''}`
        : '';
    }
    clearAllBtn?.classList.toggle('hidden', lastEvalPromos.length < 2);
    if (vaultBtnText) {
      vaultBtnText.textContent = vaultOpen
        ? 'Ẩn kho voucher'
        : (lastEvalPromos.length ? `Chọn thêm (${evaluatedAll.length})` : `Kho voucher (${evaluatedAll.length})`);
    }
    if (appliedWrap) {
      if (lastEvalPromos.length) {
        appliedWrap.classList.remove('hidden');
        appliedWrap.classList.add('flex');
        appliedWrap.innerHTML = lastEvalPromos.map((x) => `
          <span class="inline-flex items-center gap-1 rounded-full border border-primary-300 bg-primary-50 px-2.5 py-1 font-mono text-[11px] font-bold text-primary-900">
            <i class="ri-coupon-3-fill text-primary-600" aria-hidden="true"></i>${esc(x.promotion.code)}
            ${x.discount > 0 ? `<span class="font-sans font-semibold text-accent-700">-${money(x.discount)}</span>` : ''}
            <button type="button" data-cf-remove-promo="${esc(x.promotion.code)}" class="ml-0.5 cursor-pointer text-foreground-500 hover:text-accent-700" aria-label="Bỏ mã ${esc(x.promotion.code)}"><i class="ri-close-line"></i></button>
          </span>
        `).join('');
      } else {
        appliedWrap.classList.add('hidden');
        appliedWrap.classList.remove('flex');
        appliedWrap.innerHTML = '';
      }
    }
    if (quickEl) {
      const quickList = eligibleAll.length ? eligibleAll : evaluatedAll.filter((p) => !p.ownerId || !c.ownerId || Number(p.ownerId) === Number(c.ownerId));
      if (quickList.length) {
        quickEl.innerHTML = `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[11px] text-foreground-500">Chọn nhanh:</span>${quickList.slice(0, 6).map((p) => {
          const on = appliedPromoCodes.includes(normalizePromoCode(p.code));
          return `<button type="button" data-cf-pick-promo="${esc(p.code)}" class="cursor-pointer inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${on ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400 hover:text-primary-800'}" title="${esc(p.title)} · ${esc(describeDiscount(p))}">
            <span class="font-mono font-bold">${esc(p.code)}</span>
            <span class="opacity-85">${esc(p.discountType === 'percent' ? `-${p.discountValue}%` : `-${Math.round(p.discountValue / 1000)}K`)}</span>
          </button>`;
        }).join('')}</div>`;
      } else {
        quickEl.innerHTML = '';
      }
    }
    if (errEl) {
      errEl.textContent = promoErrMsg;
      errEl.classList.toggle('hidden', !promoErrMsg);
    }
    if (vaultEl) {
      vaultEl.classList.toggle('hidden', !vaultOpen);
      if (vaultOpen) {
        const prevListEl = vaultEl.querySelector('[data-cf-vault-list]');
        const prevScroll = prevListEl ? prevListEl.scrollTop : 0;
        const hadSearchFocus = document.activeElement?.matches?.('[data-cf-vault-search]');
        const qNorm = normalizeSearchText(vaultQuery.trim());
        const baseList = vaultTab === 'eligible' ? eligibleAll : vaultTab === 'ineligible' ? ineligibleAll : evaluatedAll;
        const shown = qNorm
          ? baseList.filter((p) => normalizeSearchText(`${p.code} ${p.title} ${p.ownerName || ''}`).includes(qNorm))
          : baseList;
        const renderCard = (item) => {
          const codeNorm = normalizePromoCode(item.code);
          const appliedEntry = lastEvalPromos.find((x) => normalizePromoCode(x.promotion.code) === codeNorm);
          const isSelected = Boolean(appliedEntry);
          const shownDisc = isSelected ? appliedEntry.discount : item.discountAmount;
          const badgeVal = item.discountType === 'percent'
            ? `${item.discountValue}%`
            : (item.discountValue >= 1000 ? `${Math.round(item.discountValue / 1000)}K` : money(item.discountValue));
          const endFmt = item.endDate ? item.endDate.split('-').reverse().join('/') : '';
          if (item.eligible) {
            return `<div class="flex flex-col justify-between gap-2.5 rounded-lg border-2 p-2.5 transition-all sm:flex-row sm:items-center ${isSelected ? 'border-primary-500 bg-primary-50/60' : 'border-background-200 bg-white hover:border-primary-300'}">
              <div class="flex min-w-0 flex-1 items-start gap-2.5">
                <div class="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-primary-600 text-white">
                  <span class="text-xs font-extrabold leading-none">${esc(badgeVal)}</span>
                  <span class="mt-0.5 text-[9px] font-bold uppercase opacity-90">GIẢM</span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1">
                    <span class="rounded bg-primary-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary-900">${esc(item.code)}</span>
                    ${item.isUserVoucher
                ? '<span class="rounded bg-accent-100 px-1.5 py-0.5 text-[10px] font-bold text-accent-800">Ví khách hàng</span>'
                : (item.ownerName ? `<span class="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-medium text-foreground-600">${esc(item.ownerName)}</span>` : '<span class="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">Toàn hệ thống</span>')}
                  </div>
                  <p class="mt-0.5 text-xs font-bold leading-snug text-foreground-950 break-words">${esc(item.title)}</p>
                  <p class="mt-0.5 text-[11px] leading-relaxed text-foreground-600 break-words">${esc(describeDiscount(item))} &bull; ${esc(describeConditions(item))}</p>
                  <div class="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                    ${endFmt ? `<span class="text-foreground-400"><i class="ri-time-line mr-0.5"></i>Hạn sử dụng: ${esc(endFmt)}</span>` : ''}
                    ${shownDisc > 0 ? `<span class="font-bold text-emerald-700"><i class="ri-checkbox-circle-fill mr-0.5"></i>Tiết kiệm: -${money(shownDisc)}</span>` : ''}
                    ${item.usageLimit ? `<span class="font-mono text-foreground-500">Còn ${item.remainingCount ?? item.usageLimit}/${item.usageLimit}</span>` : ''}
                  </div>
                </div>
              </div>
              <button type="button" data-cf-pick-promo="${esc(item.code)}" class="shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${isSelected ? 'border border-primary-500 bg-primary-500 text-white hover:bg-primary-600' : 'border border-primary-400 bg-primary-50 text-primary-800 hover:bg-primary-100'}">
                ${isSelected ? '<i class="ri-check-line mr-1"></i>Đang dùng' : '<i class="ri-add-line mr-0.5"></i>Chọn mã'}
              </button>
            </div>`;
          }
          return `<div class="flex flex-col justify-between gap-2 rounded-lg border border-background-200 bg-background-50/70 p-2.5 opacity-80 sm:flex-row sm:items-center">
            <div class="flex min-w-0 flex-1 items-start gap-2.5">
              <div class="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-background-200 text-foreground-500">
                <span class="text-xs font-extrabold leading-none">${esc(badgeVal)}</span>
                <span class="mt-0.5 text-[9px] font-bold uppercase opacity-80">GIẢM</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1">
                  <span class="rounded bg-background-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground-600">${esc(item.code)}</span>
                  ${item.ownerName ? `<span class="text-[10px] text-foreground-500">${esc(item.ownerName)}</span>` : ''}
                </div>
                <p class="mt-0.5 text-xs font-semibold leading-snug text-foreground-800 break-words">${esc(item.title)}</p>
                <p class="mt-0.5 text-[11px] leading-relaxed text-foreground-500 break-words">${esc(describeDiscount(item))} &bull; ${esc(describeConditions(item))}</p>
                <p class="mt-1 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800"><i class="ri-error-warning-line mr-1"></i>${esc(item.reason)}</p>
              </div>
            </div>
            <span class="shrink-0 whitespace-nowrap rounded-md border border-background-300 bg-background-200 px-2.5 py-1 text-center text-[11px] font-medium text-foreground-500">Chưa đủ điều kiện</span>
          </div>`;
        };
        vaultEl.innerHTML = `
          <div class="border-b border-background-200 bg-background-50 px-3 py-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs font-bold text-foreground-900"><i class="ri-coupon-3-fill mr-1 text-primary-600"></i>Kho voucher — chọn nhiều mã cùng lúc</p>
              <div class="flex flex-wrap items-center gap-1">
                <button type="button" data-cf-vtab="all" class="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${vaultTab === 'all' ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Tất cả (${evaluatedAll.length})</button>
                <button type="button" data-cf-vtab="eligible" class="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${vaultTab === 'eligible' ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Khả dụng (${eligibleAll.length})</button>
                <button type="button" data-cf-vtab="ineligible" class="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${vaultTab === 'ineligible' ? 'bg-primary-500 text-white' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">Chưa đủ điều kiện (${ineligibleAll.length})</button>
              </div>
            </div>
            <div class="relative mt-2">
              <i class="ri-search-line pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-foreground-400"></i>
              <input type="text" data-cf-vault-search value="${esc(vaultQuery)}" placeholder="Tìm mã voucher hoặc tên chương trình..." class="w-full rounded-md border border-background-300 bg-white py-1.5 pl-8 pr-3 text-xs text-foreground-950 focus:border-primary-400 focus:outline-none">
            </div>
          </div>
          <div data-cf-vault-list class="space-y-2 overflow-y-auto p-3" style="max-height:260px;">
            ${shown.length ? shown.map(renderCard).join('') : '<p class="py-6 text-center text-xs text-foreground-500">Không có voucher nào phù hợp.</p>'}
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-background-200 bg-background-50 px-3 py-2 text-xs">
            <span class="text-foreground-600">${lastEvalPromos.length ? `Đã chọn <b class="text-primary-800">${lastEvalPromos.length} mã</b> · Giảm <b class="text-accent-700">-${money(promoDiscount)}</b>` : 'Bấm "Chọn mã" trên nhiều voucher để áp cùng lúc.'}</span>
            <button type="button" data-cf-close-vault class="cursor-pointer rounded-md bg-primary-500 px-3 py-1 text-xs font-bold text-white hover:bg-primary-600">Xong</button>
          </div>`;
        const nextListEl = vaultEl.querySelector('[data-cf-vault-list]');
        if (nextListEl) nextListEl.scrollTop = prevScroll;
        if (hadSearchFocus) {
          const inp = vaultEl.querySelector('[data-cf-vault-search]');
          if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        }
      }
    }

    m.el.querySelector('[data-dep]').classList.toggle('hidden', f2.payment !== 'deposit');
    m.el.querySelector('[data-meth]').classList.toggle('hidden', f2.payment === 'later');
    const depInput = form.querySelector('input[name="deposit"]');
    if (f2.payment === 'deposit' && (!depInput.value || depInput.dataset.auto === '1') && total > 0) {
      depInput.value = String(Math.round((total * 0.3) / 1000) * 1000);
      depInput.dataset.auto = '1';
    }
    const collected = f2.payment === 'paid' ? total : f2.payment === 'deposit' ? Math.min(total, Number(depInput.value || 0)) : 0;
    const remaining = Math.max(0, total - collected);

    m.el.querySelector('[data-total]').innerHTML = selectedStart
      ? `<div class="flex flex-wrap items-center justify-between gap-2">
           <span>Tiền sân (${dur}p · ${esc(f2.fieldType)}): <b>${money(courtFee)}</b>${extrasSum ? ` · Dịch vụ: <b>${money(extrasSum)}</b>` : ''}${promoDiscount > 0 ? ` · <span class="text-accent-700">Giảm giá (${esc(lastEvalPromos.map((x) => x.promotion.code).join(', '))}): <b>-${money(promoDiscount)}</b></span>` : ''}</span>
           <span class="text-sm font-bold text-primary-700">Tổng: ${money(total)}</span>
         </div>
         <div class="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground-600">
           <span>Đã thu / Cọc: <b>${money(collected)}</b></span>
           <span>Còn thu tại sân: <b>${money(remaining)}</b></span>
         </div>`
      : 'Vui lòng chọn khung giờ bắt đầu để tính tổng chi phí chi tiết.';
  };

  const tryAddCounterPromos = (rawInput) => {
    const tokens = String(rawInput || '')
      .split(/[\s,;]+/)
      .map((s) => normalizePromoCode(s))
      .filter(Boolean);
    if (!tokens.length) {
      promoErrMsg = 'Vui lòng nhập mã giảm giá hoặc bấm "Kho voucher" để chọn.';
      return drawCounter(false);
    }
    const fNow = formData(form);
    const cNow = courtById(fNow.courtId) || initCourt;
    const dur = Number(fNow.durationMinutes || 60);
    let ex = 0;
    const svcsById = new Map((S.services || []).map((s) => [s.id, s]));
    pickedExtras.forEach((v, id) => { const s = svcsById.get(id); if (s) ex += Number(s.price || 0) * Number(v.qty || 1); });
    const base = selectedStart ? calcOwnerCourtPrice(cNow, selectedStart, dur, fNow.fieldType, fNow.spaceType, fNow.bookingType) + ex : 0;

    const errs = [];
    let addedCount = 0;
    for (const code of tokens) {
      if (appliedPromoCodes.includes(code)) {
        errs.push(`Mã ${code} đã được áp dụng.`);
        continue;
      }
      const p = findCounterPromo(code);
      if (!p) {
        errs.push(`Mã ${code} không tồn tại hoặc đã ngừng áp dụng.`);
        continue;
      }
      if (p.ownerId && cNow.ownerId && Number(p.ownerId) !== Number(cNow.ownerId)) {
        errs.push(`Mã ${code} chỉ áp dụng cho sân của ${p.ownerName || 'cơ sở khác'}.`);
        continue;
      }
      if (!p.isUserVoucher && p.usageLimit && p.remainingCount !== null && p.remainingCount !== undefined && p.remainingCount <= 0) {
        errs.push(`Mã ${code} đã hết lượt sử dụng.`);
        continue;
      }
      if (selectedStart) {
        const check = checkPromotion(p, { date: fNow.date, startSlot: selectedStart, orderTotal: base, usedCount: 0 });
        if (!check.ok) {
          errs.push(`${code}: ${check.message}`);
          continue;
        }
        const prev = evaluateCounterPromos(cNow, fNow.date, selectedStart, base);
        if (base - prev.totalDiscount <= 0) {
          errs.push('Đơn hàng đã đạt mức giảm tối đa, không thể áp thêm mã.');
          break;
        }
      }
      appliedPromoCodes = [...appliedPromoCodes, code];
      addedCount++;
    }
    promoErrMsg = errs.join(' ');
    if (addedCount > 0) {
      const inp = form.querySelector('#cf-promo-input');
      if (inp) inp.value = '';
    }
    drawCounter(false);
  };

  const syncServiceRowUi = (id) => {
    const row = form.querySelector(`[data-svc-row="${id}"]`);
    const chk = form.querySelector(`[data-svc-chk="${id}"]`);
    const qtyEl = form.querySelector(`[data-svc-qty="${id}"]`);
    const minusBtn = form.querySelector(`[data-svc-step="${id}"][data-delta="-1"]`);
    const entry = pickedExtras.get(id);
    const on = Boolean(entry);
    if (chk) chk.checked = on;
    if (qtyEl) {
      qtyEl.disabled = !on;
      qtyEl.value = String(on ? entry.qty : 1);
    }
    if (minusBtn) minusBtn.disabled = !on;
    if (row) {
      row.classList.toggle('border-primary-500', on);
      row.classList.toggle('bg-primary-50/60', on);
      row.classList.toggle('border-background-200', !on);
      row.classList.toggle('bg-background-50', !on);
    }
  };

  form.addEventListener('change', async (e) => {
    if (e.target.matches('[data-cf-vault-search], #cf-promo-input')) return;
    if (e.target.name === 'customerPhone' || e.target.name === 'customerEmail') {
      const fNow = formData(form);
      try {
        S.counterPromos = await api('owner', 'counter_promos', {
          customerPhone: fNow.customerPhone || '',
          customerEmail: fNow.customerEmail || '',
        });
      } catch { /* giữ danh sách hiện có */ }
      drawCounter(false);
      return;
    }
    if (e.target.name === 'deposit') e.target.dataset.auto = '0';
    if (e.target.matches('[data-svc-chk]')) {
      const id = e.target.dataset.svcChk;
      const qtyEl = form.querySelector(`[data-svc-qty="${id}"]`);
      const maxQ = Math.max(1, Number(qtyEl?.max || 99));
      if (e.target.checked) {
        pickedExtras.set(id, { qty: Math.min(maxQ, Math.max(1, Number(qtyEl?.value || 1))) });
      } else {
        pickedExtras.delete(id);
      }
      syncServiceRowUi(id);
      drawCounter(false);
      return;
    }
    if (e.target.matches('[data-svc-qty]')) {
      const id = e.target.dataset.svcQty;
      const maxQ = Math.max(1, Number(e.target.max || 99));
      if (pickedExtras.has(id)) {
        const clamped = Math.min(maxQ, Math.max(1, Math.floor(Number(e.target.value || 1))));
        pickedExtras.set(id, { qty: clamped });
        e.target.value = String(clamped);
      }
      drawCounter(false);
      return;
    }
    if (e.target.name === 'courtId' || e.target.name === 'date') {
      sessionTab = '';
    }
    drawCounter(e.target.name === 'courtId');
  });

  form.addEventListener('input', (e) => {
    if (e.target.matches('[data-cf-vault-search]')) {
      vaultQuery = e.target.value;
      drawCounter(false);
      return;
    }
    if (e.target.matches('#cf-promo-input') && promoErrMsg) {
      promoErrMsg = '';
      m.el.querySelector('[data-cf-promo-err]')?.classList.add('hidden');
      return;
    }
    if (e.target.matches('[data-svc-qty]')) {
      const id = e.target.dataset.svcQty;
      const maxQ = Math.max(1, Number(e.target.max || 99));
      const val = Math.floor(Number(e.target.value || 0));
      if (pickedExtras.has(id) && val >= 1) {
        pickedExtras.set(id, { qty: Math.min(maxQ, val) });
        drawCounter(false);
      }
    }
  });

  on(form, 'click', '[data-svc-step]', (e, el) => {
    const id = el.dataset.svcStep;
    const delta = Number(el.dataset.delta || 0);
    const qtyEl = form.querySelector(`[data-svc-qty="${id}"]`);
    const maxQ = Math.max(1, Number(qtyEl?.max || 99));
    const cur = pickedExtras.get(id)?.qty || 0;
    const next = cur + delta;
    if (next <= 0) {
      pickedExtras.delete(id);
    } else {
      pickedExtras.set(id, { qty: Math.min(maxQ, next) });
    }
    syncServiceRowUi(id);
    drawCounter(false);
  });

  on(form, 'click', '[data-dur]', (e, el) => {
    form.querySelector('input[name="durationMinutes"]').value = el.dataset.dur;
    drawCounter(false);
  });
  on(form, 'click', '[data-cf-sess]', (e, el) => {
    sessionTab = el.dataset.cfSess || '';
    drawCounter(false);
  });
  on(form, 'click', '[data-s]', (e, el) => {
    selectedStart = el.dataset.s;
    if (el.dataset.sub) {
      const subSel = form.querySelector('select[name="subCourt"]');
      if (subSel) subSel.value = el.dataset.sub;
    }
    drawCounter(false);
  });
  onOwnerSync = () => drawCounter(false);
  window.addEventListener('bmt24h-owner-data-updated', onOwnerSync);
  on(form, 'click', '[data-cf-apply-promo]', () => {
    const inp = form.querySelector('#cf-promo-input');
    tryAddCounterPromos(inp ? inp.value : '');
  });
  on(form, 'click', '[data-cf-open-vault]', async () => {
    vaultOpen = !vaultOpen;
    promoErrMsg = '';
    if (vaultOpen) {
      const fNow = formData(form);
      try {
        S.counterPromos = await api('owner', 'counter_promos', {
          customerPhone: fNow.customerPhone || '',
          customerEmail: fNow.customerEmail || '',
        });
      } catch { /* giữ danh sách đã tải */ }
    }
    drawCounter(false);
  });
  on(form, 'click', '[data-cf-close-vault]', () => {
    vaultOpen = false;
    drawCounter(false);
  });
  on(form, 'click', '[data-cf-vtab]', (e, el) => {
    vaultTab = el.dataset.cfVtab || 'all';
    drawCounter(false);
  });
  on(form, 'click', '[data-cf-clear-promos]', () => {
    appliedPromoCodes = [];
    promoErrMsg = '';
    drawCounter(false);
  });
  on(form, 'click', '[data-cf-pick-promo]', (e, el) => {
    const code = normalizePromoCode(el.dataset.cfPickPromo);
    if (appliedPromoCodes.includes(code)) {
      appliedPromoCodes = appliedPromoCodes.filter((c) => c !== code);
      promoErrMsg = '';
      return drawCounter(false);
    }
    tryAddCounterPromos(code);
  });
  on(form, 'click', '[data-cf-remove-promo]', (e, el) => {
    const code = normalizePromoCode(el.dataset.cfRemovePromo);
    appliedPromoCodes = appliedPromoCodes.filter((c) => c !== code);
    promoErrMsg = '';
    drawCounter(false);
  });
  form.querySelector('#cf-promo-input')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      tryAddCounterPromos(ev.target.value);
    }
  });

  drawCounter(true);

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const f = formData(form);
    if ((f.customerName || '').trim().length < 2) return toast('Vui lòng nhập tên khách hàng.', 'error');
    if (!selectedStart) return toast('Vui lòng chọn khung giờ bắt đầu.', 'error');
    const extras = [...pickedExtras.entries()].map(([id, v]) => ({ id, quantity: v.qty }));
    const finalCodes = lastEvalPromos.map((x) => x.promotion.code);
    setBusy(e.currentTarget, true, 'Đang tạo...');
    try {
      const b = await api('owner', 'counter_create', {
        ...f,
        startSlot: selectedStart,
        slots: [selectedStart],
        extras,
        promoCodes: finalCodes,
        promoCode: finalCodes.join(', '),
      });
      S.bookings.unshift(b);
      refreshBadges();
      m.close();
      toast(`Đã tạo đơn ${b.code} cho ${b.customerName}.`);
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

// Dòng đơn rút gọn dùng trong tổng quan
const miniRow = (b, right = '') => `<div class="flex items-center justify-between gap-3 px-4 py-3">
  <button type="button" data-detail="${esc(b.id)}" class="min-w-0 cursor-pointer text-left">
    <p class="truncate text-sm font-semibold text-foreground-950">${esc(b.customerName)} <span class="font-mono text-[11px] font-medium text-foreground-500">${esc(b.code)}</span></p>
    <p class="truncate text-xs text-foreground-500">${esc(b.courtName)} · ${dateText(b.date)} · ${slotText(b)}</p>
  </button>
  <div class="flex shrink-0 items-center gap-1.5">${right}</div></div>`;

let bookingActionsBound = false;
function bindBookingActions(root = main()) {
  if (bookingActionsBound) return;
  const target = document.getElementById('owner-main') || document.body;
  if (!target) return;
  bookingActionsBound = true;
  const find = (id) => S.bookings.find((b) => b.id === id);
  on(target, 'click', '[data-detail]', (e, el) => {
    const b = find(el.dataset.detail);
    if (b) openBookingDetail(b);
  });
  on(target, 'click', '[data-approve]', (e, el) => {
    const b = find(el.dataset.approve);
    if (b) approveBooking(b);
  });
  on(target, 'click', '[data-reject]', (e, el) => {
    const b = find(el.dataset.reject);
    if (b) rejectBooking(b);
  });
  on(target, 'click', '[data-cancel]', (e, el) => {
    const b = find(el.dataset.cancel);
    if (b) rejectBooking(b, true);
  });
  on(target, 'click', '[data-checkin]', (e, el) => {
    const b = find(el.dataset.checkin);
    if (b) openCheckInModal(b);
  });
  on(target, 'click', '[data-edit]', (e, el) => {
    const b = find(el.dataset.edit);
    if (b) openEditBookingModal(b);
  });
  on(target, 'click', '[data-pay]', (e, el) => {
    const b = find(el.dataset.pay);
    if (b) openPaymentStatusModal(b);
  });
  on(target, 'click', '[data-refund]', (e, el) => {
    const b = find(el.dataset.refund);
    if (b) openRefundModal(b);
  });
  on(target, 'click', '[data-invoice]', (e, el) => {
    const b = find(el.dataset.invoice);
    if (b) openInvoiceModal(bookingToInvoice(b));
  });
}

// =====================================================================
// TỔNG QUAN
// =====================================================================

function weekRange() {
  const d = new Date(`${TODAY}T00:00:00`);
  const dow = d.getDay() === 0 ? 7 : d.getDay();
  const start = addDays(TODAY, 1 - dow);
  return [start, addDays(start, 6)];
}

function openHoursInRange(court, from, to) {
  let total = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const h = hoursForDate(court, d);
    if (!h.closed) total += Math.max(0, (toMinutes(h.close) - toMinutes(h.open)) / 60);
  }
  return total;
}

export function renderOverview() {
  actions().innerHTML = `
    <button type="button" id="ov-scan" class="${BTN_OUT} !border-primary-300 !bg-primary-50 !text-primary-800 hover:!bg-primary-100"><i class="ri-qr-scan-2-line text-primary-600"></i>Quét QR Check-in</button>
    <button type="button" id="ov-block" class="${BTN_OUT}"><i class="ri-tools-line text-accent-600"></i>Khóa bảo trì</button>
    <button type="button" id="ov-add" class="${BTN}"><i class="ri-add-line"></i>Tạo đơn tại quầy</button>
  `;
  actions().querySelector('#ov-scan').onclick = () => openQuickScanCheckIn();
  actions().querySelector('#ov-add').onclick = () => openCounterBooking();
  actions().querySelector('#ov-block').onclick = () => openQuickBlockModal();

  const live = S.bookings.filter(isActive);
  const today = live.filter((b) => b.date === TODAY);
  const pending = S.bookings.filter((b) => b.status === 'pending' && !b.approvedAt);
  const month = TODAY.slice(0, 7);
  const revMonth = live.filter((b) => b.date.startsWith(month) && b.status !== 'pending').reduce((s, b) => s + b.totalPrice, 0);
  const revToday = today.filter((b) => b.status !== 'pending').reduce((s, b) => s + b.totalPrice, 0);
  const upcoming = live.filter((b) => b.status === 'confirmed' && b.date >= TODAY).sort((a, b) => (a.date + a.startSlot).localeCompare(b.date + b.startSlot)).slice(0, 6);
  const [ws, we] = weekRange();
  const fill = S.courts.map((c) => {
    const booked = live.filter((b) => b.courtId === c.id && b.date >= ws && b.date <= we).reduce((s, b) => s + b.slots.length, 0);
    const open = openHoursInRange(c, ws, we);
    return { c, booked, pct: open ? Math.min(100, Math.round((booked / open) * 100)) : 0 };
  });
  const top = S.courts.map((c) => ({ c, n: live.filter((b) => b.courtId === c.id).length })).sort((a, b) => b.n - a.n).slice(0, 4);
  const recent = [...S.bookings].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 6);
  const activeCourts = S.courts.filter((c) => c.status === 'active').length;
  const notCheckedIn = today.filter((b) => b.status === 'confirmed' && !b.checkedInAt).length;

  const nowHour = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  const blockedUpcoming = (S.blockedList || []).filter((b) => b.date >= TODAY);

  const liveCourts = S.courts.map((c) => {
    const h = hoursForDate(c, TODAY);
    const b = today.find((x) => x.courtId === c.id && (x.slots || []).includes(nowHour));
    const isBlk = (S.blocked[`${c.id}:${TODAY}`] || []).includes(nowHour);
    const isClosed = h.closed || nowHour < h.open || nowHour >= h.close;
    return { c, h, booking: b, isBlocked: isBlk, isClosed };
  });

  main().innerHTML = `
  <!-- Thanh tác vụ nhanh (Quick Actions) -->
  <div class="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-background-200 bg-white p-3">
    <span class="mr-1 text-xs font-bold uppercase tracking-wider text-foreground-500"><i class="ri-flashlight-line text-accent-500"></i> Thao tác nhanh:</span>
    <button type="button" id="qa-scan" class="${BTN_SM} !border-primary-300 !bg-primary-50 !text-primary-800 hover:!bg-primary-100"><i class="ri-qr-scan-2-line text-primary-600"></i>Quét QR Check-in</button>
    <button type="button" id="qa-counter" class="${BTN_SM_PRI}"><i class="ri-add-line"></i>Tạo đơn tại quầy</button>
    <button type="button" id="qa-block" class="${BTN_SM}"><i class="ri-tools-line text-accent-600"></i>Khóa sân bảo trì</button>
    <a href="?tab=bookings&sub=calendar" class="${BTN_SM}"><i class="ri-calendar-schedule-line text-primary-600"></i>Lịch sân trực quan</a>
    <a href="?tab=courts&sub=schedule" class="${BTN_SM}"><i class="ri-time-line text-secondary-600"></i>Bảng giá &amp; Khung giờ</a>
    <a href="?tab=courts&sub=blocked" class="${BTN_SM}"><i class="ri-lock-2-line text-foreground-600"></i>Khung giờ bị khóa (${blockedUpcoming.length})</a>
  </div>

  ${blockedUpcoming.length ? `
    <div class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent-300 bg-accent-50 px-4 py-2.5 text-xs text-accent-900">
      <div class="flex items-center gap-2">
        <i class="ri-alert-line text-base text-accent-600"></i>
        <span>Đang có <b>${blockedUpcoming.length} khung giờ</b> bị khóa bảo trì từ hôm nay trở đi.</span>
      </div>
      <a href="?tab=courts&sub=blocked" class="font-bold underline hover:text-accent-700">Xem &amp; quản lý mở khóa →</a>
    </div>
  ` : ''}

  <!-- Tình trạng sân trực tiếp lúc này (Realtime) -->
  <section class="${CARD} mb-5 p-4">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-background-200 pb-3">
      <div>
        <h3 class="flex items-center gap-2 font-heading text-sm font-bold text-foreground-950">
          <span class="relative flex h-2.5 w-2.5">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75"></span>
            <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary-500"></span>
          </span>
          Trạng thái sân trực tiếp lúc này (${nowHour})
        </h3>
        <p class="mt-0.5 text-xs text-foreground-500">Theo dõi trực quan sân nào đang có khách, sân nào đang trống hoặc bảo trì</p>
      </div>
      <div class="flex items-center gap-3 text-xs text-foreground-700">
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-primary-500"></span> Có khách (${liveCourts.filter((x) => x.booking).length})</span>
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-secondary-500"></span> Trống (${liveCourts.filter((x) => !x.booking && !x.isBlocked && !x.isClosed).length})</span>
        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-accent-500"></span> Khóa (${liveCourts.filter((x) => x.isBlocked).length})</span>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${liveCourts.map(({ c, h, booking, isBlocked, isClosed }) => {
    if (booking) {
      return `
            <div class="rounded-lg border border-primary-200 bg-primary-50 p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-bold text-foreground-950">${esc(c.name)}</span>
                <span class="shrink-0 rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800">Có khách</span>
              </div>
              <p class="mt-2 truncate text-xs font-semibold text-primary-900">${esc(booking.customerName)} (${esc(booking.customerPhone || '—')})</p>
              <p class="text-[11px] text-primary-700">Đơn ${esc(booking.code)} · ${booking.startSlot} - ${booking.endSlot}</p>
              <div class="mt-3 flex gap-1">
                <button type="button" data-detail="${booking.id}" class="${BTN_SM} w-full !py-1 !text-xs">Xem chi tiết đơn</button>
              </div>
            </div>
          `;
    }
    if (isBlocked) {
      return `
            <div class="rounded-lg border border-accent-200 bg-accent-50 p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-bold text-foreground-950">${esc(c.name)}</span>
                <span class="shrink-0 rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold text-accent-800"><i class="ri-lock-line"></i> Đang khóa</span>
              </div>
              <p class="mt-2 text-xs text-accent-800">Khung giờ ${nowHour} đang khóa bảo trì</p>
              <p class="text-[11px] text-foreground-500">Khách không thể đặt trực tuyến</p>
              <div class="mt-3 flex gap-1">
                <button type="button" data-quick-unblock="${c.id}:${TODAY}:${nowHour}" class="${BTN_SM} w-full !py-1 !text-xs text-accent-700"><i class="ri-lock-unlock-line"></i> Mở khóa ngay</button>
              </div>
            </div>
          `;
    }
    if (isClosed) {
      return `
            <div class="rounded-lg border border-background-200 bg-background-100 p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-bold text-foreground-950">${esc(c.name)}</span>
                <span class="shrink-0 rounded-full bg-background-200 px-2 py-0.5 text-[10px] font-bold text-foreground-600">Đóng cửa</span>
              </div>
              <p class="mt-2 text-xs text-foreground-600">${h.closed ? 'Nghỉ cả ngày' : `Mở cửa: ${h.open} - ${h.close}`}</p>
              <p class="text-[11px] text-foreground-500">Ngoài giờ hoạt động</p>
              <div class="mt-3 flex gap-1">
                <a href="?tab=courts&sub=schedule" class="${BTN_SM} w-full !py-1 text-center !text-xs">Chỉnh giờ</a>
              </div>
            </div>
          `;
    }
    return `
          <div class="rounded-lg border border-secondary-200 bg-secondary-50 p-3">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-sm font-bold text-foreground-950">${esc(c.name)}</span>
              <span class="shrink-0 rounded-full bg-secondary-100 px-2 py-0.5 text-[10px] font-bold text-secondary-800">Đang trống</span>
            </div>
            <p class="mt-2 text-xs font-medium text-foreground-800">Khung ${nowHour} sẵn sàng nhận khách</p>
            <p class="text-[11px] font-semibold text-primary-700">${money(c.pricePerHour)}/giờ</p>
            <div class="mt-3 flex gap-1">
              <button type="button" data-quick-book="${c.id}:${TODAY}:${nowHour}" class="${BTN_SM_PRI} w-full !py-1 !text-xs"><i class="ri-add-line"></i> Đặt tại quầy ngay</button>
            </div>
          </div>
        `;
  }).join('')}
    </div>
  </section>

  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-calendar-event-line', 'Đơn hôm nay', today.length, notCheckedIn ? `${notCheckedIn} đơn chưa nhận sân` : 'Tất cả đã nhận sân')}
    ${statCard('ri-time-line', 'Chờ bạn duyệt', pending.length, pending.length ? 'Duyệt sớm để giữ chân khách' : 'Không có đơn tồn', 'accent')}
    ${statCard('ri-money-dollar-circle-line', 'Doanh thu hôm nay', money(revToday), `Tháng này: ${money(revMonth)}`, 'secondary')}
    ${statCard('ri-football-line', 'Sân đang mở', `${activeCourts}/${S.courts.length}`, 'Sân hiển thị trên trang tìm sân', 'neutral')}
  </div>
  <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
    <div class="space-y-5">
      <section class="${CARD}">${sectionTitle(`Đơn chờ bạn duyệt <span class="ml-1 rounded-full bg-accent-50 px-2 py-0.5 text-[11px] text-accent-800">${pending.length}</span>`, `<a href="?tab=bookings" class="text-xs font-semibold text-primary-700">Xem tất cả</a>`)}
        <div class="divide-y divide-background-200">${pending.length ? pending.slice(0, 5).map((b) => miniRow(b, `<button type="button" data-reject="${b.id}" class="${BTN_SM}">Từ chối</button><button type="button" data-approve="${b.id}" class="${BTN_SM_PRI}">Duyệt</button>`)).join('') : '<p class="px-4 py-6 text-center text-sm text-foreground-500">Không có đơn nào chờ duyệt.</p>'}</div></section>
      <section class="${CARD}">${sectionTitle('Lịch sắp tới')}
        <div class="divide-y divide-background-200">${upcoming.length ? upcoming.map((b) => miniRow(b, `<span class="text-xs font-semibold text-primary-700">${money(b.totalPrice)}</span>${b.date === TODAY && !b.checkedInAt ? `<button type="button" data-checkin="${b.id}" class="${BTN_SM}"><i class="ri-qr-scan-2-line"></i>Check-in</button>` : ''}`)).join('') : '<p class="px-4 py-6 text-center text-sm text-foreground-500">Chưa có lịch sắp tới.</p>'}</div></section>
      <section class="${CARD}">${sectionTitle('Hoạt động gần đây')}
        <div class="divide-y divide-background-200">${recent.map((b) => miniRow(b, statusBadge(b.status))).join('') || '<p class="px-4 py-6 text-center text-sm text-foreground-500">Chưa có hoạt động.</p>'}</div></section>
    </div>
    <div class="space-y-5">
      <section class="${CARD}">${sectionTitle('Sân bạn đang quản lý', `<a href="?tab=courts" class="text-xs font-semibold text-primary-700">Quản lý</a>`)}
        <div class="divide-y divide-background-200">${S.courts.map((c) => `<div class="flex items-center gap-3 px-4 py-3"><img src="${esc(c.image)}" alt="" class="h-10 w-14 shrink-0 rounded object-cover bg-background-200" loading="lazy"><div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold text-foreground-950">${esc(c.name)}</p><p class="text-xs text-foreground-500">${esc(c.sportLabel)} · ${c.openTime} - ${c.closeTime}</p></div>${statusBadge(c.status)}</div>`).join('') || '<p class="px-4 py-6 text-center text-sm text-foreground-500">Chưa có sân.</p>'}</div></section>
      <section class="${CARD}">${sectionTitle('Tỷ lệ lấp đầy tuần này', `<span class="text-[11px] text-foreground-500">${dateText(ws)} – ${dateText(we)}</span>`)}
        <div class="space-y-3 p-4">${fill.map((f) => `<div><div class="flex justify-between text-xs"><span class="truncate font-medium text-foreground-800">${esc(f.c.name)}</span><span class="font-semibold text-foreground-950">${f.pct}% <span class="font-normal text-foreground-500">(${f.booked} giờ)</span></span></div><div class="mt-1.5 h-2 rounded-full bg-background-200"><div class="h-2 rounded-full bg-primary-500" style="width:${f.pct}%"></div></div></div>`).join('') || '<p class="text-sm text-foreground-500">Chưa có dữ liệu.</p>'}</div></section>
      <section class="${CARD}">${sectionTitle('Sân được đặt nhiều')}
        <ol class="space-y-2 p-4">${top.map((t, i) => `<li class="flex items-center gap-3 text-sm"><span class="flex h-6 w-6 items-center justify-center rounded-full ${i === 0 ? 'bg-accent-500 text-white' : 'bg-background-200 text-foreground-700'} text-xs font-bold">${i + 1}</span><span class="flex-1 truncate">${esc(t.c.name)}</span><span class="font-semibold">${t.n} đơn</span></li>`).join('')}</ol></section>
      <section class="rounded-lg border border-secondary-200 bg-secondary-50 p-4">
        <p class="flex items-center gap-1.5 text-sm font-bold text-secondary-900"><i class="ri-lightbulb-flash-line text-accent-600"></i>Mẹo tăng lượt đặt sân</p>
        <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-secondary-800">
          <li>• Duyệt đơn trong 15 phút giúp khách yên tâm và quay lại.</li>
          <li>• Tạo mã giảm giá cho khung giờ vắng (sáng, đầu giờ chiều).</li>
          <li>• Cập nhật ảnh sân rõ nét và phản hồi đánh giá của khách.</li>
        </ul></section>
    </div>
  </div>`;
  const root = main();
  bindBookingActions(root);

  const qaScan = root.querySelector('#qa-scan');
  const qaCounter = root.querySelector('#qa-counter');
  const qaBlock = root.querySelector('#qa-block');
  if (qaScan) qaScan.onclick = () => openQuickScanCheckIn();
  if (qaCounter) qaCounter.onclick = () => openCounterBooking();
  if (qaBlock) qaBlock.onclick = () => openQuickBlockModal();

  on(root, 'click', '[data-quick-book]', (e, el) => {
    const [courtId, date, slot] = el.dataset.quickBook.split(':');
    openCounterBooking({ courtId, date, slots: [slot] });
  });

  on(root, 'click', '[data-quick-unblock]', async (e, el) => {
    const [courtId, date, slot] = el.dataset.quickUnblock.split(':');
    try {
      const res = await api('owner', 'block_slots', { courtId, date, slots: [slot], blocked: false });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      if (res.courtBlocked) S.blocked[`${courtId}:${date}`] = res.courtBlocked;
      toast('Đã mở khóa khung giờ thành công.');
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
}

// =====================================================================
// ĐƠN ĐẶT SÂN
// =====================================================================

const bf = { status: 'all', payment: 'all', court: '', q: '', date: '', todayOnly: false };

export function renderBookings() {
  actions().innerHTML = `
    <button type="button" id="bk-scan" class="${BTN_OUT} !border-primary-300 !bg-primary-50 !text-primary-800 hover:!bg-primary-100"><i class="ri-qr-scan-2-line text-primary-600"></i>Quét QR Check-in</button>
    <button type="button" id="bk-add" class="${BTN}"><i class="ri-add-line"></i>Tạo đơn tại quầy</button>
  `;
  actions().querySelector('#bk-scan').onclick = () => openQuickScanCheckIn();
  actions().querySelector('#bk-add').onclick = () => openCounterBooking();

  const conflicts = collectConflictIds(S.bookings, S.blocked);
  const counts = { all: S.bookings.length };
  ['pending', 'confirmed', 'completed', 'cancelled'].forEach((s) => (counts[s] = S.bookings.filter((b) => b.status === s).length));
  const q = bf.q.toLowerCase();
  const ownerBookingPriority = (b) => {
    if (b.status === 'pending' && !b.approvedAt) return 0;
    if (needsManualRefund(b) || (b.status !== 'cancelled' && b.paymentStatus === 'deposit_claimed')) return 1;
    if (b.status === 'confirmed' && !b.checkedInAt && b.date === TODAY) return 2;
    if (b.status === 'pending' || b.status === 'confirmed') return 3;
    return 4;
  };
  const list = S.bookings
    .filter((b) => bf.status === 'all' || b.status === bf.status)
    .filter((b) => {
      if (bf.payment === 'all') return true;
      if (bf.payment === 'unpaid') return b.status !== 'cancelled' && ['unpaid', 'deposit_claimed'].includes(b.paymentStatus);
      if (bf.payment === 'deposit_paid') return b.status !== 'cancelled' && b.paymentStatus === 'deposit_paid';
      if (bf.payment === 'paid') return b.status !== 'cancelled' && b.paymentStatus === 'paid';
      if (bf.payment === 'refund') return ['refund_pending', 'refunded'].includes(b.paymentStatus) || needsManualRefund(b);
      return true;
    })
    .filter((b) => !bf.court || b.courtId === bf.court)
    .filter((b) => !bf.date || b.date === bf.date)
    .filter((b) => !bf.todayOnly || b.date === TODAY)
    .filter((b) => !q || `${b.code} ${b.customerName} ${b.customerPhone}`.toLowerCase().includes(q))
    .sort((a, b) =>
      ownerBookingPriority(a) - ownerBookingPriority(b)
      || (b.createdAt || b.date || '').localeCompare(a.createdAt || a.date || '')
      || (b.date || '').localeCompare(a.date || ''),
    );
  const waiting = S.bookings.filter((b) => b.date === TODAY && b.status === 'confirmed' && !b.checkedInAt);
  const tabs = [['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['confirmed', 'Đã xác nhận'], ['completed', 'Hoàn thành'], ['cancelled', 'Đã hủy']];
  const payFilterOpts = [
    ['all', 'Tất cả thanh toán'],
    ['unpaid', 'Chưa thanh toán / Chờ đối chiếu'],
    ['deposit_paid', 'Đã nhận cọc'],
    ['paid', 'Đã thu đủ'],
    ['refund', 'Chờ hoàn / Đã hoàn cọc'],
  ];

  main().innerHTML = `
  <section class="${CARD} mb-5 p-4">
    <div class="flex flex-col gap-3 md:flex-row md:items-end">
      <div class="flex-1"><label class="${LABEL}"><i class="ri-qr-scan-2-line text-primary-600"></i> Check-in nhanh bằng mã vé</label>
        <form id="quick-checkin" class="flex flex-wrap gap-2">
          <input name="code" class="${INPUT} flex-1 min-w-[200px] font-mono uppercase placeholder:font-sans placeholder:normal-case" placeholder="Nhập mã vé, 4 số cuối hoặc dán QR (VD: 9538 hoặc BMT20261109-1234)">
          <button class="${BTN}">Nhận sân</button>
          <button type="button" id="btn-scan-qr" class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-700 shadow-sm"><i class="ri-qr-scan-2-line text-base"></i> Quét QR Check-in</button>
        </form>
      </div>
      <p class="text-xs text-foreground-500 md:w-56">Đơn hôm nay chưa nhận sân: <b class="text-foreground-900">${waiting.length}</b></p>
    </div>
    ${waiting.length ? `<div class="mt-3 flex flex-wrap gap-2">${waiting.map((b) => `<button type="button" data-checkin="${b.id}" class="${BTN_SM}"><i class="ri-login-circle-line"></i>${b.startSlot} · ${esc(b.customerName)} · ${esc(b.courtName)}</button>`).join('')}</div>` : ''}
  </section>
  <div class="mb-3 flex flex-wrap gap-2">${tabs.map(([k, l]) => `<button type="button" data-st="${k}" class="${chip(bf.status === k)}">${l}<span class="opacity-75">${counts[k]}</span></button>`).join('')}</div>
  <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_185px_185px_160px_auto]">
    <input id="bk-q" value="${esc(bf.q)}" class="${INPUT}" placeholder="Tìm theo mã đơn, tên khách, số điện thoại...">
    <select id="bk-pay" class="${INPUT}">${payFilterOpts.map(([k, l]) => `<option value="${k}" ${bf.payment === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <select id="bk-court" class="${INPUT}">${courtOptions(bf.court)}</select>
    <input id="bk-date" type="date" value="${bf.date}" class="${INPUT}">
    <label class="flex cursor-pointer items-center gap-2 rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm font-medium"><input id="bk-today" type="checkbox" ${bf.todayOnly ? 'checked' : ''} class="accent-primary-500">Chỉ hôm nay</label>
  </div>
  <div class="${CARD} overflow-hidden">
    ${list.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[1020px] text-sm">
      <thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500"><tr><th class="px-4 py-3">Đơn</th><th class="px-4 py-3">Khách hàng</th><th class="px-4 py-3">Sân & giờ</th><th class="px-4 py-3 text-right">Tiền</th><th class="px-4 py-3">Trạng thái thanh toán</th><th class="px-4 py-3">Trạng thái đơn</th><th class="px-4 py-3 text-right">Thao tác</th></tr></thead>
      <tbody class="divide-y divide-background-200">${list.map((b) => {
    const methodLbl = { cash: 'Tiền mặt', vietqr: 'VietQR', transfer: 'Chuyển khoản' }[b.paymentMethod] || '';
    const paySub = b.status === 'cancelled'
      ? ''
      : b.paymentStatus === 'paid'
        ? (methodLbl ? `<p class="mt-1 text-[11px] text-foreground-500 whitespace-nowrap">Qua ${esc(methodLbl)}</p>` : '')
        : `<p class="mt-1 text-[11px] text-foreground-500 whitespace-nowrap">${esc(b.payment)}</p>`;
    const orderSub = b.status === 'cancelled'
      ? ''
      : b.checkedInAt
        ? '<p class="mt-1 text-[11px] font-semibold text-primary-700 whitespace-nowrap"><i class="ri-checkbox-circle-line"></i> Đã nhận sân</p>'
        : b.status === 'confirmed' && b.date <= TODAY
          ? '<p class="mt-1 text-[11px] text-foreground-500 whitespace-nowrap">Chưa check-in</p>'
          : '';
    return `<tr class="hover:bg-background-50">
        <td class="px-4 py-3"><button type="button" data-detail="${b.id}" class="font-mono text-xs font-bold text-primary-700 hover:underline">${esc(b.code)}</button><div class="mt-1">${sourceBadge(b)}</div></td>
        <td class="px-4 py-3"><p class="font-semibold text-foreground-950">${esc(b.customerName)}</p><p class="text-xs text-foreground-500">${esc(b.customerPhone || '—')}</p></td>
        <td class="px-4 py-3"><p class="font-medium text-foreground-900">${esc(b.courtName)}</p><p class="text-xs text-foreground-500">${dateText(b.date)} · ${slotText(b)}</p>${conflicts.has(b.id) ? '<p class="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-accent-700"><i class="ri-error-warning-line"></i>Trùng lịch</p>' : ''}</td>
        <td class="px-4 py-3 text-right whitespace-nowrap"><p class="font-semibold text-foreground-950">${money(b.totalPrice)}</p>${b.depositAmount > 0 ? `<p class="mt-0.5 text-[11px] text-foreground-500">Cọc: ${money(b.depositAmount)}</p>` : ''}${b.discount > 0 ? `<p class="text-[11px] text-emerald-700">Giảm: -${money(b.discount)}</p>` : ''}</td>
        <td class="px-4 py-3">${paymentStatusPill(b)}${paySub}</td>
        <td class="px-4 py-3">${bookingStatusPill(b)}${orderSub}</td>
        <td class="px-4 py-3"><div class="flex flex-wrap justify-end gap-1.5">${(() => {
        const payBtn = canUpdateBookingPayment(b) && b.paymentStatus !== 'paid'
          ? `<button type="button" data-pay="${b.id}" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100" title="Cập nhật trạng thái thanh toán"><i class="ri-money-dollar-circle-line"></i>${b.paymentStatus === 'deposit_paid' ? 'Thu đủ' : 'Thu tiền'}</button>`
          : '';
        if (b.status === 'pending') {
          return !b.approvedAt
            ? `<button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button><button type="button" data-invoice="${b.id}" class="${BTN_SM}" title="Xem &amp; in hóa đơn"><i class="ri-bill-line"></i>Hóa đơn</button>${payBtn}<button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button>${!b.checkedInAt ? `<button type="button" data-reject="${b.id}" class="${BTN_SM}">Từ chối</button>` : ''}<button type="button" data-approve="${b.id}" class="${BTN_SM_PRI}">Duyệt</button>`
            : `<button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button><button type="button" data-invoice="${b.id}" class="${BTN_SM}" title="Xem &amp; in hóa đơn"><i class="ri-bill-line"></i>Hóa đơn</button>${payBtn}<button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button>${!b.checkedInAt ? `<button type="button" data-cancel="${b.id}" class="${BTN_SM}">Hủy</button>` : ''}`;
        }
        if (b.status === 'confirmed') {
          return `<button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button><button type="button" data-invoice="${b.id}" class="${BTN_SM}" title="Xem &amp; in hóa đơn"><i class="ri-bill-line"></i>Hóa đơn</button>${payBtn}<button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button>${!b.checkedInAt ? `<button type="button" data-checkin="${b.id}" class="${BTN_SM_PRI}">Check-in</button><button type="button" data-cancel="${b.id}" class="${BTN_SM}">Hủy</button>` : ''}`;
        }
        if (b.status === 'cancelled' && needsManualRefund(b)) {
          return `<button type="button" data-refund="${b.id}" class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-amber-400 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100"><i class="ri-hand-coin-line"></i>Hoàn cọc tay</button><button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button><button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button>`;
        }
        if (b.status === 'cancelled') {
          return `<button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button><button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button>`;
        }
        return `<button type="button" data-detail="${b.id}" class="${BTN_SM}">Chi tiết</button><button type="button" data-invoice="${b.id}" class="${BTN_SM}" title="Xem &amp; in hóa đơn"><i class="ri-bill-line"></i>Hóa đơn</button>${payBtn}<button type="button" data-edit="${b.id}" class="${BTN_SM}">Sửa</button>`;
      })()}</div></td></tr>`;
  }).join('')}</tbody></table></div>`
      : `<div class="p-4">${emptyState('ri-calendar-close-line', 'Không có đơn phù hợp', 'Thử đổi bộ lọc hoặc xem tất cả đơn.')}</div>`}
  </div>`;

  const root = main();
  bindBookingActions(root);
  on(root, 'click', '[data-st]', (e, el) => { bf.status = el.dataset.st; rerender(); });
  root.querySelector('#bk-q').addEventListener('input', (e) => { bf.q = e.target.value; clearTimeout(bf.t); bf.t = setTimeout(() => { rerender(); const i = main().querySelector('#bk-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
  root.querySelector('#bk-pay').addEventListener('change', (e) => { bf.payment = e.target.value; rerender(); });
  root.querySelector('#bk-court').addEventListener('change', (e) => { bf.court = e.target.value; rerender(); });
  root.querySelector('#bk-date').addEventListener('change', (e) => { bf.date = e.target.value; rerender(); });
  root.querySelector('#bk-today').addEventListener('change', (e) => { bf.todayOnly = e.target.checked; rerender(); });
  root.querySelector('#quick-checkin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = parseTicketPayload(e.target.code.value).code;
    if (!code) return toast('Vui lòng nhập mã vé.', 'error');
    await checkIn(null, code);
  });
  root.querySelector('#btn-scan-qr')?.addEventListener('click', () => {
    openCameraScanner((scannedText) => {
      const parsed = parseTicketPayload(scannedText);
      const code = parsed.code || scannedText.trim();
      if (code) {
        toast(`Đã nhận diện vé: ${code}`);
        checkIn(null, code);
      } else {
        toast('Không tìm thấy mã vé trong QR.', 'error');
      }
    });
  });
}

const _loadedScripts = new Map();
function loadScript(src) {
  if (_loadedScripts.has(src)) return _loadedScripts.get(src);
  const p = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === '1') return resolve();
    const s = existing || document.createElement('script');
    s.src = src;
    s.addEventListener('load', () => { s.dataset.loaded = '1'; resolve(); }, { once: true });
    s.addEventListener('error', () => { _loadedScripts.delete(src); reject(new Error('Script load failed')); }, { once: true });
    if (!existing) document.head.appendChild(s);
  });
  _loadedScripts.set(src, p);
  return p;
}

async function ensureQrScannerLib() {
  if (window.Html5Qrcode) return window.Html5Qrcode;
  const cdns = [
    'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
    'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
  ];
  for (const src of cdns) {
    try {
      await loadScript(src);
      if (window.Html5Qrcode) return window.Html5Qrcode;
    } catch { /* thử CDN dự phòng */ }
  }
  throw new Error('Không tải được thư viện quét QR. Vui lòng kiểm tra kết nối mạng.');
}

async function startQrCamera(elementId, onInstance, isClosed, onDecoded, onError) {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    if (onError) onError('Trình duyệt chỉ cho phép mở camera trên HTTPS hoặc localhost. Bạn có thể chọn ảnh QR hoặc nhập mã vé thủ công.');
    return;
  }
  let handled = false;
  try {
    const Html5Qrcode = await ensureQrScannerLib();
    if (isClosed && isClosed()) return;
    const instance = new Html5Qrcode(elementId);
    onInstance(instance);
    const cfg = { fps: 10, qrbox: { width: 220, height: 220 } };
    const handleOk = (decodedText) => {
      if (handled || (isClosed && isClosed())) return;
      handled = true;
      onDecoded(decodedText);
    };
    try {
      await instance.start({ facingMode: 'environment' }, cfg, handleOk, () => { });
    } catch {
      if (isClosed && isClosed()) return;
      const cams = await Html5Qrcode.getCameras().catch(() => []);
      if (!cams || !cams.length) throw new Error('Không tìm thấy camera hoặc bạn chưa cấp quyền truy cập camera.');
      const preferred = cams.find((c) => /back|rear|environment/i.test(c.label || '')) || cams[0];
      await instance.start(preferred.id, cfg, handleOk, () => { });
    }
    if (isClosed && isClosed()) {
      try { await instance.stop(); } catch { }
    }
  } catch (err) {
    if (isClosed && isClosed()) return;
    const msg = err?.message || 'Vui lòng cấp quyền camera cho trình duyệt, chọn ảnh QR hoặc nhập mã vé thủ công.';
    if (onError) onError(msg);
  }
}

export function openQuickScanCheckIn() {
  let scanner = null;
  let closed = false;
  const stop = () => {
    closed = true;
    if (scanner) {
      try { scanner.stop().catch(() => { }); } catch { }
      scanner = null;
    }
  };
  const m = modal(
    '<span class="flex items-center gap-2"><i class="ri-qr-scan-2-line text-primary-600"></i> Quét QR Check-in</span>',
    `<div class="space-y-4">
                      <div class="text-center">
                        <p class="mb-2.5 text-xs text-foreground-600">Hướng camera về phía mã QR trên vé điện tử của khách hàng</p>
                        <div id="qr-quick-camera-box" class="flex min-h-[240px] items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-primary-300 bg-background-950 text-xs text-white">
                          <div class="p-4 text-center">
                            <i class="ri-camera-lens-line mb-2 block animate-pulse text-3xl text-primary-400"></i>
                            <span class="font-medium text-foreground-300">Đang khởi động camera...</span>
                          </div>
                        </div>
                        <div class="mt-2.5 flex items-center justify-center">
                          <input type="file" id="qr-quick-file" accept="image/*" class="hidden">
                          <button type="button" id="qr-quick-file-btn" class="${BTN_SM}"><i class="ri-image-line text-primary-600"></i>Chọn ảnh mã QR từ máy</button>
                        </div>
                      </div>
                      <form id="qr-quick-manual-form" class="border-t border-background-200 pt-3">
                        <label class="${LABEL}">Hoặc nhập / dán mã vé thủ công</label>
                        <div class="flex gap-2">
                          <input name="code" class="${INPUT} flex-1 font-mono uppercase placeholder:font-sans placeholder:normal-case" placeholder="VD: 8540 hoặc BMT20261215-8540" autocomplete="off">
                          <button type="submit" class="${BTN} shrink-0"><i class="ri-login-circle-line"></i>Check-in</button>
                        </div>
                      </form>
                    </div>`,
    '<button type="button" data-close class="rounded-md border border-background-300 px-4 py-2 text-xs font-semibold text-foreground-800 hover:bg-background-100">Đóng</button>',
    'max-w-md',
    stop,
  );
  m.el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', stop));

  const handleCode = (raw) => {
    const parsed = parseTicketPayload(raw);
    const code = parsed.code || String(raw || '').trim();
    if (!code) return toast('Không tìm thấy mã vé hợp lệ.', 'error');
    stop();
    m.close();
    checkIn(null, code);
  };

  m.el.querySelector('#qr-quick-manual-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    handleCode(ev.target.code.value);
  });

  const fileInput = m.el.querySelector('#qr-quick-file');
  m.el.querySelector('#qr-quick-file-btn')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const Html5Qrcode = await ensureQrScannerLib();
      if (scanner) { try { await scanner.stop(); } catch { } scanner = null; }
      const fileScanner = new Html5Qrcode('qr-quick-camera-box');
      const decoded = await fileScanner.scanFile(file, false);
      toast('Đã nhận diện mã QR từ ảnh!');
      handleCode(decoded);
    } catch {
      toast('Không đọc được mã QR trong ảnh. Vui lòng thử ảnh rõ nét hơn hoặc nhập mã vé.', 'error');
    } finally {
      fileInput.value = '';
    }
  });

  startQrCamera(
    'qr-quick-camera-box',
    (inst) => { scanner = inst; },
    () => closed,
    (decodedText) => {
      toast('Đã nhận diện mã QR!');
      handleCode(decodedText);
    },
    (errMsg) => {
      const box = m.el.querySelector('#qr-quick-camera-box');
      if (box) {
        box.innerHTML = `<div class="p-4 text-center text-xs text-accent-400">
                          <i class="ri-error-warning-line mb-1 block text-2xl"></i>
                          <p class="font-bold">Không thể mở camera</p>
                          <p class="mt-1 text-foreground-300">${esc(errMsg)}</p>
                        </div>`;
      }
    },
  );
}

function openCameraScanner(onScanned) {
  let scanner = null;
  let closed = false;
  const stop = () => {
    closed = true;
    if (scanner) {
      try { scanner.stop().catch(() => { }); } catch { }
      scanner = null;
    }
  };
  const m = modal(
    '<span class="flex items-center gap-2"><i class="ri-qr-scan-2-line text-primary-600"></i> Quét QR Check-in</span>',
    `
      <div class="p-1 text-center">
        <p class="text-xs text-foreground-600 mb-3">Hướng camera về phía mã QR trên vé điện tử của khách hàng</p>
        <div id="qr-camera-box" class="overflow-hidden rounded-lg border-2 border-dashed border-primary-300 bg-background-950 min-h-[260px] flex items-center justify-center text-white text-xs">
          <div class="p-4 text-center">
            <i class="ri-camera-lens-line text-3xl text-primary-400 animate-pulse block mb-2"></i>
            <span class="text-foreground-300 font-medium">Đang khởi động camera...</span>
          </div>
        </div>
        <div class="mt-2.5 flex items-center justify-center">
          <input type="file" id="qr-cam-file" accept="image/*" class="hidden">
          <button type="button" id="qr-cam-file-btn" class="${BTN_SM}"><i class="ri-image-line text-primary-600"></i>Chọn ảnh mã QR từ máy</button>
        </div>
        <p class="mt-2.5 text-[11px] text-foreground-500">Camera sẽ tự động nhận diện và hoàn tất check-in ngay khi thấy mã QR.</p>
      </div>
    `,
    '<button type="button" data-close class="rounded-md border border-background-300 px-4 py-2 text-xs font-semibold text-foreground-800 hover:bg-background-100">Đóng</button>',
    'max-w-md',
    stop,
  );
  m.el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', stop));

  const camFileInput = m.el.querySelector('#qr-cam-file');
  m.el.querySelector('#qr-cam-file-btn')?.addEventListener('click', () => camFileInput?.click());
  camFileInput?.addEventListener('change', async () => {
    const file = camFileInput.files?.[0];
    if (!file) return;
    try {
      const Html5Qrcode = await ensureQrScannerLib();
      if (scanner) { try { await scanner.stop(); } catch { } scanner = null; }
      const fileScanner = new Html5Qrcode('qr-camera-box');
      const decoded = await fileScanner.scanFile(file, false);
      stop();
      m.close();
      if (onScanned) onScanned(decoded);
    } catch {
      toast('Không đọc được mã QR trong ảnh. Vui lòng thử ảnh rõ nét hơn.', 'error');
    } finally {
      camFileInput.value = '';
    }
  });

  startQrCamera(
    'qr-camera-box',
    (inst) => { scanner = inst; },
    () => closed,
    (decodedText) => {
      stop();
      m.close();
      if (onScanned) onScanned(decodedText);
    },
    (errMsg) => {
      const box = m.el.querySelector('#qr-camera-box');
      if (box) {
        box.innerHTML = `
          <div class="p-4 text-accent-400 text-xs text-center">
            <i class="ri-error-warning-line text-2xl mb-1 block"></i>
            <p class="font-bold">Không thể mở camera</p>
            <p class="mt-1 text-foreground-300">${esc(errMsg)}</p>
          </div>
        `;
      }
    },
  );
}

// =====================================================================
// HÓA ĐƠN
// =====================================================================

const inf = { status: 'all', from: '', to: '', q: '', list: null };

export async function renderInvoices() {
  if (!inf.list) {
    main().innerHTML = loadingBlock('Đang tải hóa đơn...');
    try { inf.list = await api('owner', 'invoices'); } catch (e) { main().innerHTML = errorBlock(e.message); return; }
  }
  const q = inf.q.toLowerCase();
  const ranged = filterByDate(inf.list, inf.from, inf.to);
  const list = ranged.filter((i) => inf.status === 'all' || i.status === inf.status).filter((i) => !q || `${i.code} ${i.customerName} ${i.customerPhone} ${i.courtName}`.toLowerCase().includes(q));
  const sum = (k) => ranged.reduce((s, i) => s + i[k], 0);
  const curCourtName = S.courts[0]?.name || 'Sân bóng BMT Arena';

  actions().innerHTML = `
    <button type="button" id="inv-mock" class="${BTN_OUT} border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100"><i class="ri-file-text-line text-amber-600"></i>Xem hóa đơn mẫu (Sandbox)</button>
    <button type="button" id="inv-csv" class="${BTN_OUT}"><i class="ri-file-excel-2-line"></i>Xuất Excel (CSV)</button>
  `;
  actions().querySelector('#inv-csv').onclick = () => exportInvoices(list, `hoa-don-${TODAY}.csv`);
  actions().querySelector('#inv-mock').onclick = () => openInvoiceModal(getMockInvoice(curCourtName));

  main().innerHTML = `
  <!-- Thông báo chế độ thử nghiệm Sandbox & Cổng thanh toán -->
  <div class="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900 shadow-2xs">
    <div class="flex items-start gap-3">
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
        <i class="ri-alert-line text-xl" aria-hidden="true"></i>
      </span>
      <div class="min-w-0 flex-1 text-xs sm:text-sm">
        <div class="flex flex-wrap items-center gap-2">
          <p class="font-bold text-amber-950">Chế độ thu ngân &amp; hóa đơn điện tử thử nghiệm (Sandbox)</p>
          <span class="rounded bg-amber-200/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-950">Thử nghiệm</span>
        </div>
        <p class="mt-1 leading-relaxed text-amber-800">
          Chức năng cổng thanh toán trực tuyến của nền tảng hiện đang chạy thử nghiệm sandbox. Danh sách bên dưới hiển thị hóa đơn từ các đơn đặt sân thuộc cơ sở của bạn và hỗ trợ xem hóa đơn mẫu mô phỏng. Khi chức năng thanh toán hoàn thiện, toàn bộ hóa đơn sẽ được đồng bộ và cập nhật chính xác từ giao dịch thực tế.
        </p>
      </div>
    </div>
  </div>

  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    ${statCard('ri-bill-line', 'Số hóa đơn', ranged.length)}
    ${statCard('ri-money-dollar-circle-line', 'Tổng tiền', money(sum('total')), '', 'secondary')}
    ${statCard('ri-checkbox-circle-line', 'Đã thu', money(sum('paid')))}
    ${statCard('ri-error-warning-line', 'Còn phải thu', money(sum('debt')), `${ranged.filter((i) => i.debt > 0).length} hóa đơn`, 'accent')}
  </div>
  <div class="mt-5 mb-3 flex flex-wrap gap-2">${[['all', 'Tất cả'], ['paid', 'Đã thanh toán'], ['partial', 'Còn nợ'], ['unpaid', 'Chưa thu']].map(([k, l]) => `<button type="button" data-st="${k}" class="${chip(inf.status === k)}">${l}</button>`).join('')}</div>
  <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_170px_170px]">
    <input id="inv-q" value="${esc(inf.q)}" class="${INPUT}" placeholder="Tìm mã hóa đơn, khách, sân...">
    <input id="inv-from" type="date" value="${inf.from}" class="${INPUT}" title="Từ ngày">
    <input id="inv-to" type="date" value="${inf.to}" class="${INPUT}" title="Đến ngày">
  </div>
  <div class="${CARD} overflow-hidden">${list.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[780px] text-sm">
    <thead class="bg-background-100 text-left text-xs font-semibold uppercase tracking-wide text-foreground-500"><tr><th class="px-4 py-3">Hóa đơn</th><th class="px-4 py-3">Khách</th><th class="px-4 py-3">Sân · ngày</th><th class="px-4 py-3 text-right">Tổng</th><th class="px-4 py-3 text-right">Còn thu</th><th class="px-4 py-3">Trạng thái</th></tr></thead>
    <tbody class="divide-y divide-background-200">${list.map((i) => `<tr data-inv="${esc(i.id)}" class="cursor-pointer hover:bg-background-50">
      <td class="px-4 py-3"><p class="font-mono text-xs font-bold text-primary-700">${esc(i.code)}</p><p class="text-[11px] text-foreground-500">${i.source === 'customer' ? 'Khách đặt online' : 'Chủ sân nhập'}</p></td>
      <td class="px-4 py-3"><p class="font-semibold">${esc(i.customerName)}</p><p class="text-xs text-foreground-500">${esc(i.customerPhone || '')}</p></td>
      <td class="px-4 py-3"><p class="font-semibold text-foreground-900">${esc(i.courtName)}</p><p class="text-xs text-foreground-500">${dateText(i.bookingDate)}</p></td>
      <td class="px-4 py-3 text-right font-semibold">${money(i.total)}</td>
      <td class="px-4 py-3 text-right font-semibold ${i.debt ? 'text-accent-700' : 'text-primary-700'}">${money(i.debt)}</td>
      <td class="px-4 py-3">${invoiceBadge(i.status)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="p-8 text-center">
        ${emptyState('ri-bill-line', 'Chưa có hóa đơn nào', 'Hóa đơn được tạo tự động khi khách đặt sân hoặc tạo đơn tại quầy.')}
        <button type="button" data-mock-btn class="${BTN} mt-4"><i class="ri-file-text-line mr-1.5"></i>Xem hóa đơn mẫu mô phỏng (Sandbox)</button>
      </div>`}</div>`;

  const root = main();
  on(root, 'click', '[data-st]', (e, el) => { inf.status = el.dataset.st; rerender(); });
  root.querySelector('#inv-q').addEventListener('change', (e) => { inf.q = e.target.value; rerender(); });
  root.querySelector('#inv-from').addEventListener('change', (e) => { inf.from = e.target.value; rerender(); });
  root.querySelector('#inv-to').addEventListener('change', (e) => { inf.to = e.target.value; rerender(); });
  on(root, 'click', '[data-mock-btn]', () => {
    openInvoiceModal(getMockInvoice(curCourtName));
  });
  on(root, 'click', '[data-inv]', (e, el) => {
    const inv = inf.list.find((i) => i.id === el.dataset.inv);
    if (!inv) return;
    const extra = inv.debt > 0
      ? `<select data-method class="rounded-md border border-background-300 bg-white px-3 py-2 text-sm text-foreground-900"><option value="cash">Tiền mặt</option><option value="transfer">Chuyển khoản</option><option value="vietqr">VietQR</option></select><button type="button" data-pay class="${BTN}"><i class="ri-hand-coin-line"></i>Ghi nhận đã thu đủ</button>`
      : '';
    const m = openInvoiceModal(inv, extra);
    const pay = m.el.querySelector('[data-pay]');
    if (pay) pay.addEventListener('click', async () => {
      setBusy(pay, true, 'Đang lưu...');
      try {
        const b = await api('owner', 'mark_paid', { id: inv.bookingId, method: m.el.querySelector('[data-method]').value });
        const k = S.bookings.findIndex((x) => x.id === b.id);
        if (k >= 0) S.bookings[k] = b;
        inf.list = null;
        m.close();
        toast('Đã ghi nhận thu đủ tiền.');
        rerender();
      } catch (err) { setBusy(pay, false); toast(err.message, 'error'); }
    });
  });
}
export const resetInvoices = () => (inf.list = null);

// =====================================================================
// SÂN CỦA TÔI
// =====================================================================

const timeSelect = (name, value, cls = INPUT) => `<select name="${name}" class="${cls}">${TIME_OPTIONS.map((t) => `<option ${t === value ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

export function openCourtForm(court = null) {
  const c = court || {
    sport: 'football', status: 'active', openTime: '05:00', closeTime: '23:00',
    images: [], fieldTypes: [], subCourts: ['Sân 1'],
    subCourtDetails: [{ name: 'Sân 1', area: '', fieldType: '' }],
    highlights: [], facilities: [], priceBands: [],
  };
  const peakBand = (c.priceBands || []).find((b) => b.peak);
  const weekly = normalizeWeeklyHours(c.weeklyHours, c.openTime, c.closeTime);
  const custom = court ? isWeeklyCustomized(c) : false;
  const hasCustomBands = (c.priceBands || []).length > 1;
  const initialSubCourts = (Array.isArray(c.subCourtDetails) && c.subCourtDetails.length)
    ? c.subCourtDetails
    : ((Array.isArray(c.subCourts) && c.subCourts.length ? c.subCourts : ['Sân 1']).map((n) => ({ name: n, area: c.area || '', fieldType: '' })));

  const bandRowHtml = (b = {}) => `
    <div class="band-row flex flex-wrap items-center gap-2 rounded-md border border-background-200 bg-white p-2 text-xs">
      <input type="text" data-band-label class="${INPUT} !w-32 !py-1 text-xs" placeholder="Tên khung" value="${esc(b.label || b.shortLabel || '')}">
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-foreground-500">Từ</span>
        ${timeSelect('b_start', b.start || '05:00', `${INPUT} !w-24 !py-1 text-xs`)}
      </div>
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-foreground-500">Đến</span>
        ${timeSelect('b_end', b.end || '17:00', `${INPUT} !w-24 !py-1 text-xs`)}
      </div>
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-foreground-500">Giá</span>
        <input type="number" step="10000" min="0" data-band-price class="${INPUT} !w-28 !py-1 text-xs" placeholder="đ/giờ" value="${b.price || ''}">
      </div>
      <label class="flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-foreground-700">
        <input type="checkbox" data-band-peak ${b.peak ? 'checked' : ''} class="accent-accent-500"> Giờ vàng/Cao điểm
      </label>
      <button type="button" data-remove-band class="${BTN_SM_DANGER} ml-auto !p-1" title="Xóa khung này"><i class="ri-delete-bin-line"></i></button>
    </div>
  `;

  const m = modal(
    court ? `Sửa sân: ${esc(c.name)}` : 'Thêm sân mới',
    `<form id="court-form" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="sm:col-span-2"><label class="${LABEL}">Tên sân *</label><input name="name" value="${esc(c.name || '')}" class="${INPUT}" placeholder="Sân bóng Hưng Phát"></div>
      <div><label class="${LABEL}">Môn thể thao</label><select name="sport" class="${INPUT}"><option value="football" ${c.sport === 'football' ? 'selected' : ''}>Bóng đá</option><option value="badminton" ${c.sport === 'badminton' ? 'selected' : ''}>Cầu lông</option></select></div>
      <div><label class="${LABEL}">Khu vực</label><input name="area" list="area-list" value="${esc(c.area || '')}" class="${INPUT}"><datalist id="area-list">${(PAGE.areas || []).map((a) => `<option value="${esc(a)}">`).join('')}</datalist></div>
      <div class="sm:col-span-2"><label class="${LABEL}">Địa chỉ</label><input name="address" value="${esc(c.address || '')}" class="${INPUT}" placeholder="Số nhà, đường, phường, TP. Buôn Ma Thuột"></div>
      <div><label class="${LABEL}">Giá thường / giờ (đ) *</label><input type="number" name="pricePerHour" min="0" step="10000" value="${c.pricePerHour || ''}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Giá giờ cao điểm / giờ (đ)</label><input type="number" name="peakPrice" min="0" step="10000" value="${c.peakPrice || ''}" class="${INPUT}"></div>
      <div><label class="${LABEL}">Giờ cao điểm bắt đầu từ</label>${timeSelect('peakStart', peakBand ? peakBand.start : '17:00')}</div>
      <div><label class="${LABEL}">Trạng thái</label><select name="status" class="${INPUT}">${[['active', 'Đang hoạt động'], ['maintenance', 'Đang bảo trì'], ['paused', 'Tạm dừng']].map(([v, l]) => `<option value="${v}" ${c.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label class="${LABEL}">Giờ mở cửa</label>${timeSelect('openTime', c.openTime)}</div>
      <div><label class="${LABEL}">Giờ đóng cửa</label>${timeSelect('closeTime', c.closeTime)}</div>

      <div id="ow-subcourts-slot" class="sm:col-span-2"></div>

      <div class="sm:col-span-2 rounded-md border border-background-200 bg-background-50 p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground-900">
            <input type="checkbox" name="customPriceBands" ${hasCustomBands ? 'checked' : ''} class="accent-primary-500">
            Bảng giá chi tiết theo khung giờ (Sáng / Chiều / Giờ vàng / Tối)
          </label>
          <div data-preset-wrap class="${hasCustomBands ? '' : 'hidden'} flex flex-wrap gap-1">
            <button type="button" data-preset="2bands" class="${BTN_SM} !py-0.5 !text-[11px]">Mẫu 2 khung (Sáng/Tối)</button>
            <button type="button" data-preset="3bands" class="${BTN_SM} !py-0.5 !text-[11px]">Mẫu 3 khung (Giờ vàng)</button>
            <button type="button" data-preset="4bands" class="${BTN_SM} !py-0.5 !text-[11px]">Mẫu 4 khung</button>
          </div>
        </div>
        <p class="mt-1 text-xs text-foreground-500">Thiết lập giá chi tiết cho từng khoảng thời gian trong ngày. Khách đặt slot nào sẽ tự động tính giá theo khung giờ đó.</p>
        <div data-bands-list class="${hasCustomBands ? '' : 'hidden'} mt-3 space-y-2"></div>
        <button type="button" data-add-band class="${BTN_SM} mt-2 ${hasCustomBands ? '' : 'hidden'}"><i class="ri-add-line"></i>Thêm khung giờ giá</button>
      </div>

      <div class="sm:col-span-2 rounded-md border border-background-200 p-3">
        <label class="flex cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" name="customWeek" ${custom ? 'checked' : ''} class="accent-primary-500">Giờ mở cửa riêng cho từng ngày trong tuần</label>
        <div data-week class="${custom ? '' : 'hidden'} mt-3 space-y-2">${WEEKDAY_KEYS.map((k) => `<div class="grid grid-cols-[80px_auto_1fr_1fr] items-center gap-2 text-sm"><span class="font-medium">${WEEKDAY_LABELS[k]}</span><label class="flex items-center gap-1 text-xs"><input type="checkbox" data-closed="${k}" ${weekly[k].closed ? 'checked' : ''} class="accent-accent-500">Nghỉ</label>${timeSelect(`wo_${k}`, weekly[k].open, `${INPUT} !py-1.5`)}${timeSelect(`wc_${k}`, weekly[k].close, `${INPUT} !py-1.5`)}</div>`).join('')}</div>
      </div>
      <div id="ow-images-slot" class="sm:col-span-2"></div>
      <div><label class="${LABEL}">Loại sân (phân cách bằng dấu phẩy)</label><input name="fieldTypes" value="${esc((c.fieldTypes || []).join(', '))}" class="${INPUT}" placeholder="Sân 5, Sân 7"></div>
      <div><label class="${LABEL}">Tiện ích (phân cách bằng dấu phẩy)</label><input name="facilities" value="${esc((c.facilities || []).join(', '))}" class="${INPUT}" placeholder="Wifi, Gửi xe, Nước uống"></div>
      <div class="sm:col-span-2"><label class="${LABEL}">Điểm nổi bật (mỗi dòng 1 ý)</label><textarea name="highlights" rows="2" class="${INPUT}">${esc((c.highlights || []).join('\n'))}</textarea></div>
      <div class="sm:col-span-2"><label class="${LABEL}">Mô tả</label><textarea name="description" rows="3" class="${INPUT}">${esc(c.description || '')}</textarea></div>
      <div><label class="${LABEL}">Ghi chú giá</label><input name="priceNote" value="${esc(c.priceNote || '')}" class="${INPUT}" placeholder="Giá đã gồm nước uống"></div>
      <div><label class="${LABEL}">Ghi chú nội bộ</label><input name="note" value="${esc(c.note || '')}" class="${INPUT}"></div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}"><i class="ri-save-3-line"></i>${court ? 'Lưu thay đổi' : 'Thêm sân'}</button>`,
    'max-w-3xl',
  );
  const form = m.el.querySelector('#court-form');
  form.customWeek.addEventListener('change', () => m.el.querySelector('[data-week]').classList.toggle('hidden', !form.customWeek.checked));

  const subCtrl = mountSubCourtsOption({
    container: m.el.querySelector('#ow-subcourts-slot'),
    initialSubCourts,
    getDefaultArea: () => form.area.value.trim(),
    areaListId: 'area-list',
    inputCls: INPUT,
    btnPriCls: BTN_SM_PRI,
    btnDangerCls: BTN_SM_DANGER,
  });

  const imgCtrl = mountCourtImagesOption({
    container: m.el.querySelector('#ow-images-slot'),
    initialImages: c.images || [],
    apiFile: 'owner',
    sampleImages: PAGE.facilityImages || [],
    inputCls: INPUT,
    btnSmCls: BTN_SM,
  });

  const bandsList = m.el.querySelector('[data-bands-list]');
  const presetWrap = m.el.querySelector('[data-preset-wrap]');
  const addBandBtn = m.el.querySelector('[data-add-band]');
  const initialBands = (c.priceBands && c.priceBands.length) ? c.priceBands : [
    { label: 'Sáng – chiều', start: c.openTime || '05:00', end: '17:00', price: c.pricePerHour || 150000, peak: false },
    { label: 'Giờ vàng / Buổi tối', start: '17:00', end: c.closeTime || '23:00', price: c.peakPrice || 250000, peak: true },
  ];
  bandsList.innerHTML = initialBands.map(bandRowHtml).join('');

  form.customPriceBands.addEventListener('change', () => {
    const show = form.customPriceBands.checked;
    bandsList.classList.toggle('hidden', !show);
    presetWrap.classList.toggle('hidden', !show);
    addBandBtn.classList.toggle('hidden', !show);
  });

  addBandBtn.addEventListener('click', () => {
    bandsList.insertAdjacentHTML('beforeend', bandRowHtml({ label: 'Khung giờ mới', start: '17:00', end: '21:00', price: c.peakPrice || 200000, peak: false }));
  });

  on(bandsList, 'click', '[data-remove-band]', (e, el) => {
    const row = el.closest('.band-row');
    if (bandsList.querySelectorAll('.band-row').length > 1) {
      row.remove();
    } else {
      toast('Cần ít nhất 1 khung giờ giá.', 'error');
    }
  });

  on(m.el, 'click', '[data-preset]', (e, el) => {
    const p = el.dataset.preset;
    const op = form.openTime.value || '05:00';
    const cl = form.closeTime.value || '23:00';
    const baseP = Number(form.pricePerHour.value) || 150000;
    const peakP = Number(form.peakPrice.value) || 250000;
    let bds = [];
    if (p === '2bands') {
      bds = [
        { label: 'Sáng – chiều', start: op, end: '17:00', price: baseP, peak: false },
        { label: 'Buổi tối', start: '17:00', end: cl, price: peakP, peak: true },
      ];
    } else if (p === '3bands') {
      bds = [
        { label: 'Buổi sáng', start: op, end: '16:00', price: baseP, peak: false },
        { label: 'Giờ vàng (Cao điểm)', start: '16:00', end: '20:00', price: peakP, peak: true },
        { label: 'Buổi tối muộn', start: '20:00', end: cl, price: Math.round((baseP + peakP) / 2), peak: false },
      ];
    } else if (p === '4bands') {
      bds = [
        { label: 'Sáng sớm thể dục', start: op, end: '08:00', price: baseP, peak: false },
        { label: 'Ban ngày vắng khách', start: '08:00', end: '16:00', price: Math.max(80000, baseP - 20000), peak: false },
        { label: 'Giờ vàng tan ca', start: '16:00', end: '21:00', price: peakP, peak: true },
        { label: 'Khung đêm', start: '21:00', end: cl, price: baseP, peak: false },
      ];
    }
    bandsList.innerHTML = bds.map(bandRowHtml).join('');
    toast(`Đã áp dụng mẫu ${el.textContent}`);
  });

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const f = formData(form);
    const split = (v, sep) => (v || '').split(sep).map((s) => s.trim()).filter(Boolean);
    let weeklyHours = null;
    if (form.customWeek.checked) {
      weeklyHours = {};
      WEEKDAY_KEYS.forEach((k) => (weeklyHours[k] = { closed: form.querySelector(`[data-closed="${k}"]`).checked, open: f[`wo_${k}`], close: f[`wc_${k}`] }));
    }

    let priceBands = null;
    let pricePerHour = Number(f.pricePerHour) || 0;
    let peakPrice = Number(f.peakPrice) || 0;
    if (form.customPriceBands.checked) {
      priceBands = [];
      bandsList.querySelectorAll('.band-row').forEach((row, idx) => {
        const lbl = row.querySelector('[data-band-label]').value.trim();
        const st = row.querySelector('select[name="b_start"]').value;
        const en = row.querySelector('select[name="b_end"]').value;
        const pr = Number(row.querySelector('[data-band-price]').value) || 0;
        const pk = row.querySelector('[data-band-peak]').checked;
        if (st && en && st < en && pr > 0) {
          priceBands.push({ id: `band_${idx + 1}`, label: lbl || `${st} - ${en}`, shortLabel: lbl || `${st} - ${en}`, start: st, end: en, price: pr, peak: pk });
        }
      });
      if (priceBands.length) {
        const prs = priceBands.map((x) => x.price);
        pricePerHour = Math.min(...prs);
        peakPrice = Math.max(...prs);
      }
    }

    if (imgCtrl.isUploading()) return toast('Đang tải ảnh lên máy chủ, vui lòng chờ giây lát...', 'error');
    const { subCourts, subCourtDetails, error: subDupError } = subCtrl.getValue();
    if (subDupError) return toast(subDupError, 'error');
    if (!subCourts.length) return toast('Vui lòng nhập ít nhất 1 sân con (VD: Sân 1).', 'error');

    const body = {
      id: court ? court.id : '', name: f.name, sport: f.sport, area: f.area, address: f.address, pricePerHour, peakPrice,
      peakStart: f.peakStart, status: f.status, openTime: f.openTime, closeTime: f.closeTime, weeklyHours, priceBands, images: imgCtrl.getImages(), fieldTypes: split(f.fieldTypes, ','), subCourts, subCourtDetails,
      facilities: split(f.facilities, ','), highlights: split(f.highlights, '\n'), description: f.description, priceNote: f.priceNote, note: f.note,
    };
    setBusy(e.currentTarget, true, 'Đang lưu...');
    try {
      await api('owner', 'court_save', body);
      await loadData();
      m.close();
      toast(court ? 'Đã cập nhật thông tin sân.' : 'Đã thêm sân mới.');
      rerender();
    } catch (err) { setBusy(e.currentTarget, false); toast(err.message, 'error'); }
  });
}

const courtViewState = { mode: 'list', status: 'all', sport: 'all', q: '' };

export function renderCourts() {
  actions().innerHTML = `<button type="button" id="court-add" class="${BTN}"><i class="ri-add-line"></i>Thêm sân</button>`;
  actions().querySelector('#court-add').onclick = () => openCourtForm();
  const count = (id) => S.bookings.filter((b) => b.courtId === id && isActive(b)).length;

  const totalAll = S.courts.length;
  const totalActive = S.courts.filter((c) => c.status === 'active').length;
  const totalPaused = totalAll - totalActive;

  main().innerHTML = `
  ${totalAll ? `
    <div id="ow-courts-toolbar" class="mb-4 flex flex-col gap-3 rounded-lg border border-background-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" data-c-status="all" class="${chip(courtViewState.status === 'all')}">Tất cả (${totalAll})</button>
        <button type="button" data-c-status="active" class="${chip(courtViewState.status === 'active')}">Đang hoạt động (${totalActive})</button>
        <button type="button" data-c-status="paused_group" class="${chip(courtViewState.status === 'paused_group')}">Bảo trì / Dừng (${totalPaused})</button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <select id="ow-court-sport" aria-label="Lọc theo môn" class="rounded-md border border-background-300 bg-white px-2.5 py-2 text-xs font-semibold text-foreground-800 outline-none focus:border-primary-500">
          <option value="all" ${courtViewState.sport === 'all' ? 'selected' : ''}>Tất cả môn</option>
          <option value="football" ${courtViewState.sport === 'football' ? 'selected' : ''}>Bóng đá</option>
          <option value="badminton" ${courtViewState.sport === 'badminton' ? 'selected' : ''}>Cầu lông</option>
        </select>
        <div class="relative min-w-[200px] flex-1 sm:w-60 sm:flex-none">
          <i class="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400"></i>
          <input type="search" id="ow-court-search" value="${esc(courtViewState.q)}" placeholder="Tìm tên sân, khu vực..." class="${INPUT} !py-2 !pl-9 !text-xs">
        </div>
        <div class="inline-flex rounded-md border border-background-200 bg-background-100 p-0.5" role="group" aria-label="Kiểu hiển thị">
          <button type="button" data-c-mode="list" class="inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${courtViewState.mode === 'list' ? 'bg-white text-primary-700 shadow-sm' : 'text-foreground-600 hover:text-foreground-950'}"><i class="ri-list-check-2"></i>Danh sách</button>
          <button type="button" data-c-mode="grid" class="inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${courtViewState.mode === 'grid' ? 'bg-white text-primary-700 shadow-sm' : 'text-foreground-600 hover:text-foreground-950'}"><i class="ri-layout-grid-line"></i>Dạng thẻ</button>
        </div>
      </div>
    </div>
  ` : ''}
  <div id="ow-courts-body"></div>
  <section class="${CARD} mt-6">${sectionTitle(`<i class="ri-delete-bin-6-line text-foreground-500"></i> Thùng rác (${S.trash.length})`)}
    ${S.trash.length ? `<div class="divide-y divide-background-200">${S.trash.map((c) => `<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div><p class="text-sm font-semibold">${esc(c.name)}</p><p class="text-xs text-foreground-500">Đã xóa lúc ${formatDateTime(c.deletedAt)}</p></div><div class="flex gap-1.5"><button type="button" data-restore="${c.id}" class="${BTN_SM}"><i class="ri-arrow-go-back-line"></i>Khôi phục</button><button type="button" data-purge="${c.id}" class="${BTN_SM_DANGER}">Xóa vĩnh viễn</button></div></div>`).join('')}</div>` : '<p class="px-4 py-5 text-sm text-foreground-500">Thùng rác trống. Sân bị xóa sẽ nằm ở đây để bạn khôi phục khi cần.</p>'}
  </section>`;

  const root = main();
  const bodyEl = root.querySelector('#ow-courts-body');

  const renderCourtItems = () => {
    if (!totalAll) {
      bodyEl.innerHTML = emptyState('ri-football-line', 'Bạn chưa có sân nào', 'Thêm sân đầu tiên để khách có thể tìm và đặt sân online.', `<button type="button" data-add class="${BTN}">Thêm sân</button>`);
      return;
    }

    const q = courtViewState.q.trim().toLowerCase();
    const list = S.courts.filter((c) => {
      if (courtViewState.status === 'active' && c.status !== 'active') return false;
      if (courtViewState.status === 'paused_group' && c.status === 'active') return false;
      if (courtViewState.sport !== 'all' && c.sport !== courtViewState.sport) return false;
      if (q) {
        const hay = `${c.name || ''} ${c.address || ''} ${c.area || ''} ${c.sportLabel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      bodyEl.innerHTML = `<div class="${CARD} p-8 text-center">${emptyState('ri-search-line', 'Không tìm thấy sân phù hợp', 'Thử xóa từ khóa tìm kiếm hoặc chọn lại bộ lọc.', `<button type="button" data-c-reset class="${BTN_SM}">Đặt lại bộ lọc</button>`)}</div>`;
      return;
    }

    if (courtViewState.mode === 'list') {
      bodyEl.innerHTML = `
      <section class="${CARD} overflow-hidden">
        ${sectionTitle(`Danh sách sân (${list.length}/${totalAll})`, '<span class="text-xs text-foreground-500">Hiển thị gọn giúp tra cứu nhanh nhiều sân</span>')}
        <div class="overflow-x-auto">
          <table class="w-full text-sm" style="min-width:860px">
            <thead class="bg-background-100 text-left text-[11px] font-bold uppercase tracking-wider text-foreground-500">
              <tr>
                <th class="px-4 py-3">Sân thể thao &amp; Địa chỉ</th>
                <th class="px-3 py-3">Môn</th>
                <th class="px-3 py-3">Giá / giờ</th>
                <th class="px-3 py-3">Giờ mở cửa</th>
                <th class="px-3 py-3 text-right">Đánh giá · Đơn</th>
                <th class="px-3 py-3">Trạng thái</th>
                <th class="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-background-200">
              ${list.map((c) => {
        const sportLabel = c.sport === 'football' ? 'Bóng đá' : c.sport === 'badminton' ? 'Cầu lông' : (c.sportLabel || c.sport || '');
        const subList = (Array.isArray(c.subCourts) && c.subCourts.length) ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
        const priceSummary = `${money(c.pricePerHour)}${c.peakPrice > c.pricePerHour ? ` – ${money(c.peakPrice)}` : ''}`;
        return `
                <tr class="transition-colors hover:bg-background-50/70">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-3 min-w-0 max-w-[300px]">
                      <img src="${esc(c.image)}" alt="${esc(c.name)}" class="h-11 w-14 shrink-0 rounded-md border border-background-200 object-cover bg-background-100" loading="lazy">
                      <div class="min-w-0">
                        <button type="button" data-edit="${c.id}" class="truncate text-left font-heading text-sm font-bold text-foreground-950 hover:text-primary-600 cursor-pointer block max-w-full" title="${esc(c.name)}">${esc(c.name)}</button>
                        <p class="mt-0.5 truncate text-xs text-foreground-500" title="${esc(c.address || c.area)}"><i class="ri-map-pin-line mr-0.5 text-foreground-400"></i>${esc(c.address || c.area)}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap">
                    <span class="inline-flex items-center gap-1 rounded-full border border-background-200 bg-background-50 px-2.5 py-0.5 text-xs font-semibold text-foreground-700">${esc(sportLabel)}</span>
                    <span class="mt-1 inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700" title="${esc(subList.join(', '))}"><i class="ri-layout-grid-line"></i>${subList.length} sân</span>
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap">
                    <p class="font-bold text-foreground-950">${priceSummary}</p>
                    ${c.peakPrice > c.pricePerHour ? '<p class="text-[10px] font-medium text-accent-700">Có khung giờ vàng</p>' : ''}
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap text-xs font-medium text-foreground-700">
                    <span>${c.openTime} – ${c.closeTime}</span>
                    ${isWeeklyCustomized(c) ? '<span class="block text-[10px] text-primary-600">Lịch theo thứ riêng</span>' : ''}
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap text-right text-xs">
                    <p class="font-bold text-foreground-950"><i class="ri-star-fill text-accent-500"></i> ${c.rating.toFixed(1)} <span class="font-normal text-foreground-500">(${c.reviewCount})</span></p>
                    <p class="mt-0.5 text-foreground-500">${count(c.id)} đơn</p>
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap">
                    <select data-status="${c.id}" aria-label="Trạng thái ${esc(c.name)}" class="rounded-md border border-background-300 bg-white px-2 py-1 text-xs font-semibold text-foreground-900">
                      ${[['active', 'Đang hoạt động'], ['maintenance', 'Bảo trì'], ['paused', 'Tạm dừng']].map(([v, l]) => `<option value="${v}" ${c.status === v ? 'selected' : ''}>${l}</option>`).join('')}
                    </select>
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap text-right">
                    <div class="inline-flex items-center gap-1">
                      <button type="button" data-edit="${c.id}" class="${BTN_SM_PRI}" title="Sửa thông tin sân & bảng giá"><i class="ri-edit-line"></i>Sửa</button>
                      <a href="${esc((window.APP.base || '') + '/san/' + c.slug)}" target="_blank" class="${BTN_SM}" title="Mở trang công khai"><i class="ri-external-link-line"></i></a>
                      <button type="button" data-trash="${c.id}" class="${BTN_SM_DANGER}" title="Chuyển vào thùng rác"><i class="ri-delete-bin-line"></i></button>
                    </div>
                  </td>
                </tr>`;
      }).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
      return;
    }

    bodyEl.innerHTML = `<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">${list.map((c) => `
      <article class="${CARD} overflow-hidden">
        <div class="relative h-36 bg-background-200"><img src="${esc(c.image)}" alt="${esc(c.name)}" class="h-full w-full object-cover" loading="lazy"><span class="absolute left-3 top-3">${statusBadge(c.status)}</span></div>
        <div class="p-4">
          <h3 class="font-heading text-base font-bold text-foreground-950">${esc(c.name)}</h3>
          <p class="mt-1 flex items-start gap-1 text-xs text-foreground-500"><i class="ri-map-pin-line mt-0.5"></i>${esc(c.address || c.area)}</p>
          <div class="mt-2 flex flex-wrap gap-1">
            <span class="inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700"><i class="ri-layout-grid-line"></i>${((c.subCourts && c.subCourts.length) || 3)} sân: ${esc(((c.subCourts && c.subCourts.length) ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3']).join(', '))}</span>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div class="rounded-md bg-background-100 px-2.5 py-2"><p class="text-foreground-500">Giá / giờ</p><p class="font-bold text-foreground-950">${money(c.pricePerHour)}${c.peakPrice > c.pricePerHour ? ` – ${money(c.peakPrice)}` : ''}</p></div>
            <div class="rounded-md bg-background-100 px-2.5 py-2"><p class="text-foreground-500">Giờ mở cửa</p><p class="font-bold text-foreground-950">${c.openTime} - ${c.closeTime}</p></div>
            <div class="rounded-md bg-background-100 px-2.5 py-2"><p class="text-foreground-500">Đánh giá</p><p class="font-bold text-foreground-950"><i class="ri-star-fill text-accent-500"></i> ${c.rating.toFixed(1)} (${c.reviewCount})</p></div>
            <div class="rounded-md bg-background-100 px-2.5 py-2"><p class="text-foreground-500">Tổng đơn</p><p class="font-bold text-foreground-950">${count(c.id)}</p></div>
          </div>
          ${isWeeklyCustomized(c) ? `<p class="mt-2 text-[11px] text-foreground-500">${esc(weekdaySummary(c.weeklyHours))}</p>` : ''}
          ${(c.priceBands && c.priceBands.length > 1) ? `
            <div class="mt-2.5 rounded-md border border-background-200 bg-background-50 p-2 text-xs">
              <p class="mb-1 flex items-center gap-1 text-[11px] font-semibold text-foreground-700"><i class="ri-price-tag-3-line text-primary-600"></i> Bảng giá theo khung giờ:</p>
              <div class="space-y-0.5">
                ${c.priceBands.map((b) => `<div class="flex items-center justify-between text-[11px]"><span class="text-foreground-600">${esc(b.shortLabel || b.label)} (${b.start} - ${b.end})${b.peak ? ' <span class="rounded bg-accent-100 px-1 text-accent-800 font-semibold">Giờ vàng</span>' : ''}</span><b class="text-foreground-900">${money(b.price)}</b></div>`).join('')}
              </div>
            </div>` : ''}
          <div class="mt-4 flex flex-wrap gap-1.5">
            <button type="button" data-edit="${c.id}" class="${BTN_SM_PRI}"><i class="ri-edit-line"></i>Sửa</button>
            <select data-status="${c.id}" class="rounded-md border border-background-300 bg-white px-2 py-1.5 text-xs font-semibold text-foreground-900">${[['active', 'Đang hoạt động'], ['maintenance', 'Bảo trì'], ['paused', 'Tạm dừng']].map(([v, l]) => `<option value="${v}" ${c.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <a href="${esc((window.APP.base || '') + '/san/' + c.slug)}" target="_blank" class="${BTN_SM}"><i class="ri-external-link-line"></i>Xem</a>
            <button type="button" data-trash="${c.id}" class="${BTN_SM_DANGER}"><i class="ri-delete-bin-line"></i>Xóa</button>
          </div>
        </div>
      </article>`).join('')}</div>`;
  };

  renderCourtItems();

  const updateToolbarActive = () => {
    root.querySelectorAll('[data-c-status]').forEach((btn) => {
      btn.className = chip(courtViewState.status === btn.dataset.cStatus);
    });
    root.querySelectorAll('[data-c-mode]').forEach((btn) => {
      const active = courtViewState.mode === btn.dataset.cMode;
      btn.className = `inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${active ? 'bg-white text-primary-700 shadow-sm' : 'text-foreground-600 hover:text-foreground-950'}`;
    });
  };

  const searchEl = root.querySelector('#ow-court-search');
  if (searchEl) {
    searchEl.oninput = (e) => {
      courtViewState.q = e.target.value;
      renderCourtItems();
    };
  }
  const sportEl = root.querySelector('#ow-court-sport');
  if (sportEl) {
    sportEl.onchange = (e) => {
      courtViewState.sport = e.target.value;
      renderCourtItems();
    };
  }

  const act = async (action, id, msg) => {
    try { await api('owner', action, { id }); await loadData(); toast(msg); rerender(); } catch (e) { toast(e.message, 'error'); }
  };
  on(root, 'click', '[data-c-status]', (e, el) => {
    courtViewState.status = el.dataset.cStatus;
    updateToolbarActive();
    renderCourtItems();
  });
  on(root, 'click', '[data-c-mode]', (e, el) => {
    courtViewState.mode = el.dataset.cMode;
    updateToolbarActive();
    renderCourtItems();
  });
  on(root, 'click', '[data-c-reset]', () => {
    courtViewState.status = 'all';
    courtViewState.sport = 'all';
    courtViewState.q = '';
    if (searchEl) searchEl.value = '';
    if (sportEl) sportEl.value = 'all';
    updateToolbarActive();
    renderCourtItems();
  });
  on(root, 'click', '[data-add]', () => openCourtForm());
  on(root, 'click', '[data-edit]', (e, el) => openCourtForm(courtById(el.dataset.edit)));
  on(root, 'click', '[data-restore]', (e, el) => act('court_restore', el.dataset.restore, 'Đã khôi phục sân (đang ở trạng thái tạm dừng).'));
  root.addEventListener('change', (e) => {
    const el = e.target.closest('[data-status]');
    if (!el) return;
    api('owner', 'court_status', { id: el.dataset.status, status: el.value }).then(() => { courtById(el.dataset.status).status = el.value; toast('Đã cập nhật trạng thái sân.'); rerender(); }).catch((err) => toast(err.message, 'error'));
  });
  on(root, 'click', '[data-trash]', async (e, el) => {
    const c = courtById(el.dataset.trash);
    const upcoming = S.bookings.filter((b) => b.courtId === c.id && b.date >= TODAY && ['pending', 'confirmed'].includes(b.status)).length;
    if (await confirmBox({ title: `Chuyển "${c.name}" vào thùng rác?`, message: `Sân sẽ ẩn khỏi trang tìm sân và các khung giờ đang khóa sẽ được xóa.${upcoming ? ` Lưu ý: còn ${upcoming} đơn sắp tới của sân này.` : ''} Bạn có thể khôi phục lại sau.`, confirmText: 'Chuyển vào thùng rác', danger: true }))
      act('court_trash', c.id, 'Đã chuyển sân vào thùng rác.');
  });
  on(root, 'click', '[data-purge]', async (e, el) => {
    const c = courtById(el.dataset.purge);
    if (await confirmBox({ title: 'Xóa vĩnh viễn sân?', message: `"${esc(c.name)}" cùng toàn bộ đơn, đánh giá liên quan sẽ bị xóa và không thể khôi phục.`, confirmText: 'Xóa vĩnh viễn', danger: true }))
      act('court_purge', c.id, 'Đã xóa vĩnh viễn sân.');
  });
}

// =====================================================================
// LỊCH & KHUNG GIỜ
// =====================================================================

const sf = { court: '', date: TODAY, picked: new Set() };

export function openQuickBlockModal(preset = {}) {
  const defaultDate = preset.date || TODAY;
  const cOptions = `<option value="all">Tất cả các sân (${S.courts.length} sân)</option>` +
    S.courts.map((c) => `<option value="${c.id}" ${c.id === preset.courtId ? 'selected' : ''}>${esc(c.name)}</option>`).join('');

  const m = modal(
    '<i class="ri-tools-line text-accent-600"></i> Khóa sân bảo trì',
    `<form id="quick-block-form" class="space-y-4 text-xs">
      <div>
        <label class="${LABEL}">Chọn sân cần khóa *</label>
        <select name="courtId" class="${INPUT}">${cOptions}</select>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label class="${LABEL}">Từ ngày *</label>
          <input type="date" name="fromDate" min="${TODAY}" value="${defaultDate}" class="${INPUT}">
        </div>
        <div>
          <label class="${LABEL}">Đến ngày *</label>
          <input type="date" name="toDate" min="${TODAY}" value="${defaultDate}" class="${INPUT}">
        </div>
      </div>
      <div>
        <label class="${LABEL}">Hình thức khóa *</label>
        <select name="mode" class="${INPUT}">
          <option value="allday">Khóa cả ngày (tất cả các khung giờ hoạt động)</option>
          <option value="range">Khóa một khoảng giờ cụ thể (VD: 07:00 - 11:00)</option>
        </select>
      </div>
      <div data-hours-wrap class="hidden grid grid-cols-2 gap-3 rounded-md border border-background-200 bg-background-50 p-3">
        <div>
          <label class="${LABEL}">Từ giờ</label>
          ${timeSelect('fromTime', '07:00')}
        </div>
        <div>
          <label class="${LABEL}">Đến giờ</label>
          ${timeSelect('toTime', '11:00')}
        </div>
      </div>
      <div>
        <label class="${LABEL}">Lý do bảo trì / ghi chú</label>
        <input name="reason" class="${INPUT}" placeholder="VD: Bảo dưỡng cỏ nhân tạo, thay bóng đèn LED, mưa ngập sân...">
        <div class="mt-2 flex flex-wrap gap-1.5" data-reason-tags>
          <button type="button" class="${BTN_SM} !py-0.5 !text-[11px]">Bảo dưỡng cỏ</button>
          <button type="button" class="${BTN_SM} !py-0.5 !text-[11px]">Sửa đèn LED</button>
          <button type="button" class="${BTN_SM} !py-0.5 !text-[11px]">Sửa lưới &amp; khung thành</button>
          <button type="button" class="${BTN_SM} !py-0.5 !text-[11px]">Mưa ngập sân</button>
          <button type="button" class="${BTN_SM} !py-0.5 !text-[11px]">Giải đấu nội bộ</button>
        </div>
      </div>
      <div class="rounded-md border border-accent-300 bg-accent-50 p-2.5 text-[11px] text-accent-900">
        <i class="ri-alert-line font-bold"></i> Khách hàng sẽ không thể đặt các khung giờ đã khóa trên website. Bạn có thể mở khóa lại bất kỳ lúc nào.
      </div>
    </form>`,
    `<button type="button" data-close class="${BTN_OUT}">Hủy</button>
     <button type="button" data-ok class="${BTN_DANGER}"><i class="ri-lock-line"></i> Xác nhận khóa bảo trì</button>`,
    'max-w-lg',
  );

  const form = m.el.querySelector('#quick-block-form');
  const modeSelect = form.querySelector('select[name="mode"]');
  const hoursWrap = form.querySelector('[data-hours-wrap]');
  modeSelect.addEventListener('change', () => {
    hoursWrap.classList.toggle('hidden', modeSelect.value !== 'range');
  });

  on(form, 'click', '[data-reason-tags] button', (e, btn) => {
    form.reason.value = btn.textContent.trim();
  });

  m.el.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const f = formData(form);
    if (!f.fromDate || !f.toDate) return toast('Vui lòng chọn ngày bắt đầu và kết thúc.', 'error');
    if (f.fromDate > f.toDate) return toast('Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'error');

    let slots = ['all'];
    if (f.mode === 'range') {
      const startMin = toMinutes(f.fromTime);
      const endMin = toMinutes(f.toTime);
      if (startMin >= endMin) return toast('Giờ bắt đầu phải trước giờ kết thúc.', 'error');
      slots = [];
      for (let t = startMin; t + 60 <= endMin; t += 60) {
        slots.push(minutesToTime(t));
      }
      if (!slots.length) return toast('Khoảng giờ phải tối thiểu 1 tiếng.', 'error');
    }

    setBusy(e.currentTarget, true, 'Đang khóa...');
    try {
      const res = await api('owner', 'block_slots', {
        courtId: f.courtId,
        fromDate: f.fromDate,
        toDate: f.toDate,
        slots,
        blocked: true,
        reason: f.reason || 'Bảo trì',
      });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      m.close();
      toast('Đã khóa bảo trì thành công.');
      rerender();
    } catch (err) {
      setBusy(e.currentTarget, false);
      toast(err.message, 'error');
    }
  });
}

export function renderSchedule() {
  if (!S.courts.length) { main().innerHTML = emptyState('ri-time-line', 'Chưa có sân', 'Thêm sân để thiết lập lịch.'); return; }
  if (!courtById(sf.court) || !S.courts.find((c) => c.id === sf.court)) sf.court = S.courts[0].id;
  const c = courtById(sf.court);
  const h = hoursForDate(c, sf.date);
  const blocked = new Set(S.blocked[`${c.id}:${sf.date}`] || []);
  const bookedBy = {};
  S.bookings.filter((b) => b.courtId === c.id && b.date === sf.date && ['pending', 'confirmed', 'completed'].includes(b.status)).forEach((b) => b.slots.forEach((s) => (bookedBy[s] = b)));
  const slots = [];
  if (!h.closed) for (let t = toMinutes(h.open); t + 60 <= toMinutes(h.close); t += 60) slots.push(minutesToTime(t));
  const priceAt = (s) => (c.priceBands || []).find((b) => s >= b.start && s < b.end)?.price || c.pricePerHour;
  const days = Array.from({ length: 14 }, (_, i) => addDays(TODAY, i));
  const wd = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const free = slots.filter((s) => !bookedBy[s] && !blocked.has(s)).length;

  actions().innerHTML = `
    <button type="button" id="sc-quick-block" class="${BTN_OUT}"><i class="ri-tools-line text-accent-600"></i>Khóa bảo trì</button>
    <button type="button" id="sc-counter" class="${BTN}"><i class="ri-add-line"></i>Tạo đơn tại quầy</button>
  `;
  actions().querySelector('#sc-quick-block').onclick = () => openQuickBlockModal({ courtId: c.id, date: sf.date });
  actions().querySelector('#sc-counter').onclick = () => openCounterBooking({ courtId: c.id, date: sf.date });

  main().innerHTML = `
  <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px]">
    <div class="${CARD} min-w-0 p-4">
      <div class="flex flex-wrap items-center gap-2"><select id="sc-court" class="${INPUT} sm:max-w-xs">${courtOptions(sf.court, '')}</select><input id="sc-date" type="date" value="${sf.date}" class="${INPUT} sm:max-w-[170px]"></div>
      <div class="mt-3 flex gap-1.5 overflow-x-auto pb-1">${days.map((d) => { const x = new Date(`${d}T00:00:00`); return `<button type="button" data-day="${d}" class="flex w-14 shrink-0 flex-col items-center rounded-md border py-1.5 text-xs ${d === sf.date ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-400'}"><span>${wd[x.getDay()]}</span><span class="font-bold">${x.getDate()}/${x.getMonth() + 1}</span></button>`; }).join('')}</div>
      <div class="mt-4 flex flex-wrap gap-3 text-[11px] text-foreground-600"><span class="flex items-center gap-1"><span class="h-3 w-3 rounded border border-background-300 bg-white"></span>Trống</span><span class="flex items-center gap-1"><span class="h-3 w-3 rounded bg-primary-100"></span>Đã đặt</span><span class="flex items-center gap-1"><span class="h-3 w-3 rounded border border-accent-300 bg-accent-100"></span>Đang khóa</span><span class="flex items-center gap-1"><span class="h-3 w-3 rounded bg-accent-400"></span>Đang chọn</span></div>
      ${h.closed ? `<div class="mt-4">${emptyState('ri-moon-line', 'Sân nghỉ ngày này', 'Đổi giờ mở cửa trong phần sửa sân nếu cần.')}</div>` : `<div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">${slots.map((s) => {
    const b = bookedBy[s];
    const isB = blocked.has(s);
    const sel = sf.picked.has(s);
    const cls = b ? 'border-primary-200 bg-primary-50 cursor-pointer' : sel ? 'border-accent-500 bg-accent-50 ring-2 ring-accent-300 cursor-pointer' : isB ? 'border-accent-300 bg-accent-50 text-accent-800 cursor-pointer' : 'border-background-300 bg-white hover:border-primary-400 cursor-pointer';
    return `<button type="button" ${b ? `data-detail="${b.id}"` : `data-slot="${s}"`} class="rounded-md border p-2.5 text-left ${cls}"><p class="text-sm font-bold text-foreground-950">${s}</p><p class="truncate text-[11px] ${b ? 'text-primary-700' : isB ? 'font-semibold text-accent-700' : 'text-foreground-500'}">${b ? esc(b.customerName) : isB ? '<i class="ri-lock-line"></i> Đang khóa' : money(priceAt(s))}</p></button>`;
  }).join('')}</div>`}
      <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-background-200 pt-4">
        <span class="text-xs text-foreground-500">Đã chọn ${sf.picked.size} khung giờ</span>
        <button type="button" data-pick-all class="${BTN_SM}"><i class="ri-checkbox-multiple-line"></i>Chọn tất cả giờ trống</button>
        ${sf.picked.size ? `<button type="button" data-clear-pick class="${BTN_SM}"><i class="ri-close-circle-line"></i>Bỏ chọn</button>` : ''}
        <button type="button" data-block="1" class="${BTN_SM_DANGER}" ${sf.picked.size ? '' : 'disabled'}><i class="ri-lock-line"></i>Khóa giờ đã chọn</button>
        <button type="button" data-block="0" class="${BTN_SM}" ${sf.picked.size ? '' : 'disabled'}><i class="ri-lock-unlock-line"></i>Mở khóa</button>
        <button type="button" data-counter class="${BTN_SM_PRI}" ${sf.picked.size ? '' : 'disabled'}><i class="ri-add-line"></i>Tạo đơn cho giờ đã chọn</button>
        <span class="mx-1 text-background-300">|</span>
        <button type="button" data-block-allday="1" class="${BTN_SM}"><i class="ri-shut-down-line text-accent-600"></i>Khóa cả ngày</button>
        <button type="button" data-block-allday="0" class="${BTN_SM}"><i class="ri-restart-line text-primary-600"></i>Mở khóa cả ngày</button>
      </div>

      ${blocked.size ? `
        <div class="mt-4 rounded-md border border-accent-200 bg-accent-50 p-3 text-xs">
          <div class="mb-2 flex items-center justify-between">
            <span class="flex items-center gap-1.5 font-bold text-accent-900"><i class="ri-lock-line"></i> ${blocked.size} khung giờ đang khóa bảo trì ngày ${dateText(sf.date)}:</span>
            <button type="button" data-block-allday="0" class="text-xs font-bold text-accent-700 underline hover:text-accent-900">Mở khóa tất cả</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${[...blocked].sort().map((s) => `
              <span class="inline-flex items-center gap-1 rounded border border-accent-300 bg-white px-2 py-0.5 font-bold text-accent-800">
                ${s}
                <button type="button" data-unblock-single="${s}" class="ml-0.5 font-bold text-accent-700 hover:text-accent-950" title="Mở khóa khung này">×</button>
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
    <aside class="space-y-4">
      <div class="${CARD} p-4"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Tình trạng ngày ${dateText(sf.date)}</p>
        <div class="mt-3 grid grid-cols-3 gap-2 text-center text-xs"><div class="rounded-md bg-background-100 py-2"><p class="text-lg font-bold">${free}</p>Trống</div><div class="rounded-md bg-primary-50 py-2 text-primary-800"><p class="text-lg font-bold">${Object.keys(bookedBy).length}</p>Đã đặt</div><div class="rounded-md bg-accent-50 py-2 text-accent-800"><p class="text-lg font-bold">${blocked.size}</p>Khóa</div></div></div>
      <div class="${CARD} p-4"><p class="text-xs font-bold uppercase tracking-wide text-foreground-500">Giờ mở cửa</p>
        <p class="mt-2 text-sm font-semibold">${h.closed ? 'Nghỉ cả ngày' : `${h.open} - ${h.close}`}</p>
        <p class="mt-1 text-xs text-foreground-500">${esc(isWeeklyCustomized(c) ? weekdaySummary(c.weeklyHours) : `Mỗi ngày ${c.openTime} - ${c.closeTime}`)}</p>
        <p class="mt-3 text-xs font-bold uppercase tracking-wide text-foreground-500">Bảng giá theo khung giờ</p>
        <ul class="mt-2 space-y-1 text-sm">${(c.priceBands || []).map((b) => `<li class="flex items-center justify-between text-xs"><span>${esc(b.shortLabel || b.label)} <span class="font-normal text-foreground-500">(${b.start}-${b.end})</span>${b.peak ? ' <span class="rounded bg-accent-100 px-1 text-[10px] font-semibold text-accent-800">Vàng</span>' : ''}</span><b>${money(b.price)}</b></li>`).join('') || `<li class="flex justify-between"><span>Cả ngày</span><b>${money(c.pricePerHour)}</b></li>`}</ul>
        <button type="button" data-edit-court class="${BTN_SM} mt-3 w-full"><i class="ri-settings-3-line"></i>Chỉnh giờ &amp; giá</button></div>
    </aside>
  </div>`;

  const root = main();
  bindBookingActions(root);
  root.querySelector('#sc-court').addEventListener('change', (e) => { sf.court = e.target.value; sf.picked.clear(); rerender(); });
  root.querySelector('#sc-date').addEventListener('change', (e) => { sf.date = e.target.value || TODAY; sf.picked.clear(); rerender(); });
  on(root, 'click', '[data-day]', (e, el) => { sf.date = el.dataset.day; sf.picked.clear(); rerender(); });
  on(root, 'click', '[data-slot]', (e, el) => { const s = el.dataset.slot; sf.picked.has(s) ? sf.picked.delete(s) : sf.picked.add(s); rerender(); });
  on(root, 'click', '[data-pick-all]', () => {
    slots.filter((s) => !bookedBy[s] && !blocked.has(s)).forEach((s) => sf.picked.add(s));
    rerender();
  });
  on(root, 'click', '[data-clear-pick]', () => {
    sf.picked.clear();
    rerender();
  });
  on(root, 'click', '[data-edit-court]', () => openCourtForm(c));
  on(root, 'click', '[data-counter]', () => {
    const pickedSlots = [...sf.picked].filter((s) => !blocked.has(s));
    sf.picked.clear();
    openCounterBooking({ courtId: c.id, date: sf.date, slots: pickedSlots });
  });
  on(root, 'click', '[data-block]', async (e, el) => {
    const block = el.dataset.block === '1';
    try {
      const res = await api('owner', 'block_slots', { courtId: c.id, date: sf.date, slots: [...sf.picked], blocked: block });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      if (res.courtBlocked) S.blocked[`${c.id}:${sf.date}`] = res.courtBlocked;
      sf.picked.clear();
      toast(block ? 'Đã khóa khung giờ — khách sẽ không đặt được.' : 'Đã mở khóa khung giờ.');
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
  on(root, 'click', '[data-unblock-single]', async (e, el) => {
    const s = el.dataset.unblockSingle;
    try {
      const res = await api('owner', 'block_slots', { courtId: c.id, date: sf.date, slots: [s], blocked: false });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      if (res.courtBlocked) S.blocked[`${c.id}:${sf.date}`] = res.courtBlocked;
      toast(`Đã mở khóa khung ${s}.`);
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
  on(root, 'click', '[data-block-allday]', async (e, el) => {
    const isLock = el.dataset.blockAllday === '1';
    const actionText = isLock ? 'Khóa toàn bộ khung giờ' : 'Mở khóa toàn bộ khung giờ';
    if (!await confirmBox({
      title: `${actionText} ngày ${dateText(sf.date)}?`,
      message: `${actionText} của sân "${esc(c.name)}" vào ngày ${dateText(sf.date)}.${isLock ? ' Khách sẽ không thể đặt sân vào ngày này.' : ' Khách sẽ có thể đặt sân bình thường.'}`,
      confirmText: actionText,
      danger: isLock,
    })) return;

    try {
      const res = await api('owner', 'block_slots', { courtId: c.id, date: sf.date, slots: ['all'], blocked: isLock });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      if (res.courtBlocked) S.blocked[`${c.id}:${sf.date}`] = res.courtBlocked;
      sf.picked.clear();
      toast(isLock ? 'Đã khóa toàn bộ khung giờ ngày này.' : 'Đã mở khóa toàn bộ khung giờ ngày này.');
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
}

export function renderBlockedSlotsManager() {
  const list = S.blockedList || [];
  const futureList = list.filter((b) => b.date >= TODAY);
  const courtsAffected = new Set(futureList.map((b) => b.courtId)).size;
  const todayBlocked = futureList.filter((b) => b.date === TODAY).length;

  actions().innerHTML = `
    <button type="button" id="bm-quick-block" class="${BTN_DANGER}"><i class="ri-tools-line"></i>Khóa sân bảo trì mới</button>
  `;
  actions().querySelector('#bm-quick-block').onclick = () => openQuickBlockModal();

  let filterCourt = '';
  let filterDate = '';
  const selectedKeys = new Set();

  const draw = () => {
    const filtered = futureList
      .filter((b) => !filterCourt || b.courtId === filterCourt)
      .filter((b) => !filterDate || b.date === filterDate);

    const host = document.getElementById('bm-table-container');
    if (!host) return;

    if (!filtered.length) {
      host.innerHTML = `<div class="p-8">${emptyState('ri-lock-unlock-line', 'Không có khung giờ nào bị khóa', 'Tất cả các sân đang mở cửa đón khách bình thường.', `<button type="button" id="bm-empty-block" class="${BTN_DANGER}"><i class="ri-tools-line"></i>Khóa bảo trì mới</button>`)}</div>`;
      const btn = host.querySelector('#bm-empty-block');
      if (btn) btn.onclick = () => openQuickBlockModal();
      return;
    }

    host.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="border-b border-background-200 bg-background-100 font-semibold text-foreground-600">
            <tr>
              <th class="w-10 p-3 text-center"><input type="checkbox" id="bm-check-all" class="accent-primary-500"></th>
              <th class="p-3">Sân</th>
              <th class="p-3">Ngày khóa</th>
              <th class="p-3">Khung giờ</th>
              <th class="p-3">Thời gian tạo</th>
              <th class="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-background-200">
            ${filtered.map((item) => {
      const key = `${item.courtId}:${item.date}:${item.slot}`;
      const isChecked = selectedKeys.has(key);
      const isToday = item.date === TODAY;
      return `
                <tr class="transition-colors hover:bg-background-50">
                  <td class="p-3 text-center"><input type="checkbox" data-bm-check="${key}" ${isChecked ? 'checked' : ''} class="accent-primary-500"></td>
                  <td class="p-3 font-bold text-foreground-900">${esc(item.courtName)}</td>
                  <td class="p-3"><span class="font-semibold ${isToday ? 'text-primary-700' : 'text-foreground-800'}">${dateText(item.date)}</span>${isToday ? ' <span class="rounded bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">Hôm nay</span>' : ''}</td>
                  <td class="p-3"><span class="inline-flex items-center gap-1 rounded border border-accent-200 bg-accent-50 px-2 py-0.5 text-xs font-bold text-accent-800"><i class="ri-lock-line"></i> ${esc(item.slot)} - ${minutesToTime(toMinutes(item.slot) + 60)}</span></td>
                  <td class="p-3 text-foreground-500">${formatDateTime(item.createdAt)}</td>
                  <td class="p-3 text-right">
                    <button type="button" data-bm-unblock="${key}" class="${BTN_SM}"><i class="ri-lock-unlock-line text-primary-600"></i> Mở khóa</button>
                  </td>
                </tr>
              `;
    }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const unblockSelBtn = document.getElementById('bm-unblock-selected');
    const selCountSpan = document.getElementById('bm-sel-count');
    if (unblockSelBtn && selCountSpan) {
      selCountSpan.textContent = selectedKeys.size;
      unblockSelBtn.disabled = selectedKeys.size === 0;
    }
  };

  main().innerHTML = `
    <div class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      ${statCard('ri-lock-2-line', 'Khung giờ đang khóa', futureList.length, 'Tính từ hôm nay trở đi', 'accent')}
      ${statCard('ri-calendar-event-line', 'Khóa hôm nay', todayBlocked, 'Khung giờ tạm dừng đón khách', 'secondary')}
      ${statCard('ri-football-line', 'Sân bị ảnh hưởng', `${courtsAffected}/${S.courts.length}`, 'Sân có lịch bảo trì', 'neutral')}
    </div>

    <section class="${CARD} overflow-hidden">
      ${sectionTitle(`Khung giờ bị khóa bảo trì (${futureList.length})`, `
        <div class="flex flex-wrap items-center gap-2">
          <select id="bm-filter-court" class="${INPUT} !w-auto !py-1 !text-xs">
            <option value="">Tất cả sân</option>
            ${S.courts.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
          <input type="date" id="bm-filter-date" class="${INPUT} !w-auto !py-1 !text-xs" placeholder="Lọc theo ngày">
          <button type="button" id="bm-unblock-selected" class="${BTN_SM}" disabled><i class="ri-lock-unlock-line"></i>Mở khóa đã chọn (<span id="bm-sel-count">0</span>)</button>
        </div>
      `)}
      <div id="bm-table-container"></div>
    </section>
  `;

  draw();

  const root = main();
  const cSel = root.querySelector('#bm-filter-court');
  const dInp = root.querySelector('#bm-filter-date');
  if (cSel) cSel.onchange = (e) => { filterCourt = e.target.value; selectedKeys.clear(); draw(); };
  if (dInp) dInp.onchange = (e) => { filterDate = e.target.value; selectedKeys.clear(); draw(); };

  on(root, 'change', '#bm-check-all', (e) => {
    const checked = e.target.checked;
    const filtered = futureList
      .filter((b) => !filterCourt || b.courtId === filterCourt)
      .filter((b) => !filterDate || b.date === filterDate);
    if (checked) {
      filtered.forEach((item) => selectedKeys.add(`${item.courtId}:${item.date}:${item.slot}`));
    } else {
      selectedKeys.clear();
    }
    draw();
  });

  on(root, 'change', '[data-bm-check]', (e, el) => {
    const key = el.dataset.bmCheck;
    if (el.checked) selectedKeys.add(key);
    else selectedKeys.delete(key);
    const unblockSelBtn = document.getElementById('bm-unblock-selected');
    const selCountSpan = document.getElementById('bm-sel-count');
    if (unblockSelBtn && selCountSpan) {
      selCountSpan.textContent = selectedKeys.size;
      unblockSelBtn.disabled = selectedKeys.size === 0;
    }
  });

  on(root, 'click', '[data-bm-unblock]', async (e, el) => {
    const [courtId, date, slot] = el.dataset.bmUnblock.split(':');
    const c = courtById(courtId);
    if (!await confirmBox({
      title: 'Mở khóa khung giờ?',
      message: `Mở khóa sân "${c ? esc(c.name) : courtId}" lúc ${slot} ngày ${dateText(date)}? Khách hàng sẽ có thể đặt sân lại.`,
      confirmText: 'Mở khóa',
    })) return;

    try {
      const res = await api('owner', 'block_slots', { courtId, date, slots: [slot], blocked: false });
      if (res.blocked) S.blocked = res.blocked;
      if (res.list) S.blockedList = res.list;
      selectedKeys.delete(`${courtId}:${date}:${slot}`);
      toast(`Đã mở khóa khung ${slot} ngày ${dateText(date)}.`);
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });

  on(root, 'click', '#bm-unblock-selected', async () => {
    if (!selectedKeys.size) return;
    if (!await confirmBox({
      title: `Mở khóa ${selectedKeys.size} khung giờ?`,
      message: `Bạn có chắc chắn muốn mở khóa cho ${selectedKeys.size} khung giờ đã chọn?`,
      confirmText: 'Mở khóa tất cả',
    })) return;

    try {
      const items = [...selectedKeys].map((k) => {
        const [courtId, date, slot] = k.split(':');
        return { courtId, date, slot };
      });
      const grouped = {};
      items.forEach((it) => {
        const gKey = `${it.courtId}:${it.date}`;
        if (!grouped[gKey]) grouped[gKey] = [];
        grouped[gKey].push(it.slot);
      });
      for (const [gKey, slots] of Object.entries(grouped)) {
        const [courtId, date] = gKey.split(':');
        const res = await api('owner', 'block_slots', { courtId, date, slots, blocked: false });
        if (res.blocked) S.blocked = res.blocked;
        if (res.list) S.blockedList = res.list;
      }
      selectedKeys.clear();
      toast('Đã mở khóa các khung giờ đã chọn thành công.');
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
}

// =====================================================================
// ĐÁNH GIÁ
// =====================================================================

const rf = { court: '', rating: 0, unreplied: false, list: null };

export async function renderReviews() {
  if (!rf.list) {
    main().innerHTML = loadingBlock('Đang tải đánh giá...');
    try { rf.list = await api('owner', 'reviews'); } catch (e) { main().innerHTML = errorBlock(e.message); return; }
  }
  const all = rf.list;
  const list = all.filter((r) => !rf.court || r.courtId === rf.court).filter((r) => !rf.rating || r.rating === rf.rating).filter((r) => !rf.unreplied || !r.ownerReply);
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  const unreplied = all.filter((r) => !r.ownerReply).length;
  S.unreplied = unreplied;
  refreshBadges();
  const dist = [5, 4, 3, 2, 1].map((n) => [n, all.filter((r) => r.rating === n).length]);

  main().innerHTML = `
  <div class="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
    <aside class="space-y-4">
      <div class="${CARD} p-4 text-center"><p class="font-heading text-4xl font-extrabold text-foreground-950">${avg.toFixed(1)}</p><p class="mt-1 text-accent-500">${'<i class="ri-star-fill"></i>'.repeat(Math.round(avg))}</p><p class="mt-1 text-xs text-foreground-500">${all.length} đánh giá · ${unreplied} chưa phản hồi</p>
        <div class="mt-3 space-y-1.5">${dist.map(([n, k]) => `<button type="button" data-rating="${n}" class="flex w-full items-center gap-2 text-xs ${rf.rating === n ? 'font-bold text-primary-700' : ''}"><span class="w-6">${n}★</span><span class="h-2 flex-1 rounded-full bg-background-200"><span class="block h-2 rounded-full bg-accent-500" style="width:${all.length ? (k / all.length) * 100 : 0}%"></span></span><span class="w-6 text-right">${k}</span></button>`).join('')}</div></div>
      <div class="${CARD} space-y-2 p-4"><select id="rv-court" class="${INPUT}">${courtOptions(rf.court)}</select>
        <label class="flex cursor-pointer items-center gap-2 text-sm"><input id="rv-unreplied" type="checkbox" ${rf.unreplied ? 'checked' : ''} class="accent-primary-500">Chỉ đánh giá chưa phản hồi</label>
        ${rf.rating ? `<button type="button" data-rating="0" class="text-xs font-semibold text-primary-700">Bỏ lọc số sao</button>` : ''}</div>
    </aside>
    <div class="space-y-3">${list.length ? list.map((r) => `
      <article class="${CARD} p-4">
        <div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3"><span class="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-100 text-sm font-bold text-secondary-800">${esc(r.initials)}</span><div><p class="text-sm font-semibold text-foreground-950">${esc(r.name)} ${r.verified ? '<span class="ml-1 rounded-full bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700">Đã chơi</span>' : ''}</p><p class="text-xs text-foreground-500">${esc(r.courtName)} · ${esc(r.dateLabel)}</p></div></div><span class="whitespace-nowrap text-sm text-accent-500">${'<i class="ri-star-fill"></i>'.repeat(r.rating)}</span></div>
        <p class="mt-3 text-sm leading-relaxed text-foreground-800">${esc(r.comment)}</p>
        ${(r.tags || []).length ? `<div class="mt-2 flex flex-wrap gap-1.5">${r.tags.map((t) => `<span class="rounded-full bg-background-100 px-2 py-0.5 text-[11px] text-foreground-600">${esc(t)}</span>`).join('')}</div>` : ''}
        ${r.ownerReply ? `<div class="mt-3 rounded-md border-l-4 border-primary-400 bg-primary-50 px-3 py-2"><p class="text-[11px] font-bold text-primary-800">Phản hồi của bạn · ${formatDateTime(r.ownerRepliedAt)}</p><p class="mt-1 text-sm text-foreground-800">${esc(r.ownerReply)}</p><button type="button" data-reply="${r.id}" class="mt-1 text-xs font-semibold text-primary-700">Sửa phản hồi</button></div>`
      : `<form data-reply-form="${r.id}" class="mt-3 flex flex-col gap-2 sm:flex-row"><input name="reply" class="${INPUT}" placeholder="Viết phản hồi công khai cho khách..."><button class="${BTN}">Gửi phản hồi</button></form>`}
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-background-100 pt-2 text-xs">
          ${r.report
      ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-accent-50 border border-accent-200 px-2.5 py-1 text-[11px] font-semibold text-accent-800"><i class="ri-flag-fill text-accent-600"></i>Đã khiếu nại (${r.report.status === 'resolved' ? 'Admin đã xử lý' : (r.report.status === 'rejected' ? 'Bị bác bỏ' : 'Đang chờ Admin duyệt')})</span>`
      : `<button type="button" data-report="${r.id}" class="inline-flex cursor-pointer items-center gap-1 text-foreground-500 hover:text-accent-700 transition-colors"><i class="ri-flag-line"></i>Khiếu nại đánh giá vi phạm</button>`}
        </div>
      </article>`).join('') : emptyState('ri-star-smile-line', 'Chưa có đánh giá phù hợp', 'Đánh giá của khách sau khi chơi sẽ hiển thị tại đây.')}</div>
  </div>`;

  const root = main();
  on(root, 'click', '[data-rating]', (e, el) => { rf.rating = Number(el.dataset.rating) === rf.rating ? 0 : Number(el.dataset.rating); renderReviews(); });
  root.querySelector('#rv-court').addEventListener('change', (e) => { rf.court = e.target.value; renderReviews(); });
  root.querySelector('#rv-unreplied').addEventListener('change', (e) => { rf.unreplied = e.target.checked; renderReviews(); });
  const save = async (id, reply, btn) => {
    setBusy(btn, true, 'Đang gửi...');
    try {
      const r = await api('owner', 'review_reply', { id, reply });
      rf.list = rf.list.map((x) => (x.id === id ? r : x));
      toast(reply ? 'Đã đăng phản hồi.' : 'Đã gỡ phản hồi.');
      renderReviews();
    } catch (err) { setBusy(btn, false); toast(err.message, 'error'); }
  };
  root.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-reply-form]');
    if (!f) return;
    e.preventDefault();
    save(f.dataset.replyForm, f.reply.value.trim(), f.querySelector('button'));
  });
  on(root, 'click', '[data-reply]', (e, el) => {
    const r = rf.list.find((x) => x.id === el.dataset.reply);
    const m = modal('Sửa phản hồi', `<textarea rows="4" class="${INPUT}">${esc(r.ownerReply)}</textarea><p class="mt-2 text-xs text-foreground-500">Để trống rồi lưu để gỡ phản hồi.</p>`, `<button type="button" data-close class="${BTN_OUT}">Hủy</button><button type="button" data-ok class="${BTN}">Lưu</button>`);
    m.el.querySelector('[data-ok]').addEventListener('click', (ev) => { save(r.id, m.el.querySelector('textarea').value.trim(), ev.currentTarget).then(() => m.close()); });
  });
  on(root, 'click', '[data-report]', (e, el) => {
    const r = rf.list.find((x) => x.id === el.dataset.report);
    if (!r) return;
    openReportModal({
      targetType: 'review',
      targetId: r.id,
      targetLabel: `Đánh giá của ${r.name} tại ${r.courtName}`,
      onSubmitted: () => {
        r.report = { status: 'open', reason: 'Chủ sân khiếu nại' };
        renderReviews();
      },
    });
  });
}
