/*
 * Module: Controller luồng Đặt sân 3 bước (Mã Minh Hoan - PK04409)
 * - Quản lý state đặt sân, tải slot bận theo ngày và vẽ lưới giờ kèm giá động
 * - Validate form thông tin, kiểm tra điều kiện voucher và tính tổng tiền real-time
 * - Điều khiển luồng duyệt đơn & đồng hồ giữ chỗ 5 phút, đối soát thanh toán VietQR và render vé QR
 */

import { $, $$, PAGE, APP, api, esc, url, cx, formatVnd, copyText, openModal, toast } from '../core/ui.js';
import { ticketData, ticketQrUrl, downloadTicket, downloadQrImage, copyTicketCode, openShareSheet, openQrZoomModal, openPayShareModal } from '../core/ticket.js';
import { buildDaySlots, buildDynamicDaySlots, calcCourtPriceForRange, calcRawCourtPriceForRange, getPriceBands, getPriceBandsInRange, lowestPrice, priceBandAt, fieldPriceStep } from '../lib/courtPricing.js';
import { DURATION_OPTIONS, calcDeposit, endTimeOf, extraServices, formatCountdown, formatTimeRange, minutesToTime, remainingHoldSeconds, slotsInRange, timeToMinutes } from '../lib/booking.js';
import { formatLongDate, formatShortDate, getUpcomingDates, isPastSlot, isTodayIso, parseIsoDate, toIsoDate } from '../lib/format.js';
import { describeDiscount, describeConditions, computeDiscount, checkPromotion, normalizePromoCode } from '../lib/promotions.js';
import { rememberBookingCode } from '../lib/myBookings.js';
import { bankAccount, buildVietQrUrl, AUTO_CONFIRM_SECONDS, HOTLINE, HOLD_MINUTES } from '../lib/payment.js';
import { formatCancelDeadline, isBeforeCancelCutoff, CANCEL_CUTOFF_HOURS } from '../lib/cancelPolicy.js';
import { subscribeSlots, createLivePulseBadge, updateLivePulseBadge } from '../core/realtime.js';

const courts = PAGE.courts || [];
const preset = PAGE.preset || {};
const todayIso = toIsoDate(new Date());
const quickDates = getUpcomingDates(14);
const dateOptions = getUpcomingDates(180);
const presetDate = preset.date && preset.date >= todayIso ? preset.date : todayIso;

const initCourt = courts.find((c) => c.slug === preset.slug);
const S = {
  step: 1,
  courtSlug: initCourt ? preset.slug : '',
  date: presetDate,
  duration: 60,
  startSlot: preset.slot && !isPastSlot(presetDate, preset.slot) ? preset.slot : '',
  subCourt: preset.subCourt || '',
  sessionTab: '',
  fieldType: '', // Đa thuộc tính: 'Sân 5 người' | 'Sân 7 người' hoặc 'Sân tiêu chuẩn' | 'Sân VIP'
  spaceType: (initCourt && initCourt.sport === 'badminton') ? 'indoor' : 'outdoor', // Đa thuộc tính: 'outdoor' (Ngoài trời) | 'indoor' (Có mái che/Trong nhà)
  bookingType: 'single', // Đa thuộc tính: 'single' (Đặt theo buổi) | 'recurring' (Lịch cố định)
  recurringWeekdays: [1, 3, 5], // Đa thuộc tính: Mặc định Thứ 2, 4, 6 (1=T2..7=CN)
  recurringWeeks: 4, // Đa thuộc tính: Thời hạn gói 1 tháng = 4 tuần
  filters: { keyword: '', sport: 'all', area: '', priceId: 'all', sort: 'popular' },
  availability: { occupied: {}, occupiedDetails: {}, blocked: {}, recurringOccupiedDetails: {}, recurringBlockedDetails: {}, loading: true },
  form: { name: '', phone: '', email: '', note: '', ...(PAGE.contact || {}) },
  extras: [],
  agree: false,
  fieldErrors: {},
  error: '',
  promoCode: normalizePromoCode(preset.promo || ''),
  promoError: '',
  appliedPromos: [], // [{ promotion, discount }, ...]
  depositMode: 'deposit',
  rebookSourceCode: '',
  booking: null,
  busy: false,
};
let holdTimer = 0;
let waitingApprovalPoll = 0;
let sepayPollingInterval = null;

function stopBookingTimers() {
  clearInterval(holdTimer);
  clearInterval(waitingApprovalPoll);
  clearInterval(sepayPollingInterval);
  holdTimer = 0;
  waitingApprovalPoll = 0;
  sepayPollingInterval = null;
}

function addDaysIso(isoDate, days) {
  const base = parseIsoDate(isoDate) || new Date();
  base.setDate(base.getDate() + days);
  return toIsoDate(base);
}

function applyRebookAttributes(source, c) {
  if (!source || !c) return;
  const subList = (c.subCourts && c.subCourts.length > 0) ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3'];
  if (source.subCourt && subList.includes(source.subCourt)) {
    S.subCourt = source.subCourt;
  }
  const cname = String(source.courtName || '');
  const attrMatch = cname.match(/\(([^)]+)\)\s*$/);
  if (attrMatch) {
    const parts = attrMatch[1].split(' - ').map((s) => s.trim());
    let offset = 0;
    if (parts[0] && subList.includes(parts[0])) {
      S.subCourt = S.subCourt || parts[0];
      offset = 1;
    }
    const typesList = (c.fieldTypes && c.fieldTypes.length > 0)
      ? c.fieldTypes
      : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
    if (parts[offset] && typesList.includes(parts[offset])) S.fieldType = parts[offset];
    if (parts[offset + 1]) {
      S.spaceType = (c.sport === 'badminton' || /mái che|trong nhà/i.test(parts[offset + 1])) ? 'indoor' : 'outdoor';
    }
    if (parts[offset + 2] && /cố định/i.test(parts[offset + 2])) {
      S.bookingType = 'recurring';
    } else if (parts[offset + 2]) {
      S.bookingType = 'single';
    }
  }
  const dur = Number(source.durationMinutes);
  if ([60, 90, 120].includes(dur)) S.duration = dur;
  if (source.paymentMethod === 'vietqr-full') S.depositMode = 'full';
  else if (source.paymentMethod === 'vietqr') S.depositMode = 'deposit';
  if (Array.isArray(source.extras) && source.extras.length > 0) {
    const valid = currentServices();
    const mappedExtras = [];
    source.extras.forEach((ex) => {
      if (!ex || typeof ex !== 'object') return;
      const sv = valid.find((s) => s.id === ex.id);
      if (!sv) return;
      if (ex.variantId && Array.isArray(sv.variants)) {
        const vr = sv.variants.find((v) => v.id === ex.variantId);
        if (!vr) return;
        mappedExtras.push({
          id: sv.id,
          variantId: vr.id,
          sku: vr.sku,
          label: sv.name,
          variantName: vr.name,
          price: vr.price,
          quantity: Math.max(1, Number(ex.quantity) || 1),
        });
      } else {
        mappedExtras.push({
          id: sv.id,
          variantId: '',
          label: sv.name,
          variantName: '',
          price: sv.price,
          quantity: Math.max(1, Number(ex.quantity) || 1),
        });
      }
    });
    if (mappedExtras.length > 0) S.extras = mappedExtras;
  }
}

async function startRebook(sourceBooking, { offsetDays = 0, keepSlot = true, preferStep2 = true } = {}) {
  stopBookingTimers();
  const prevBooking = sourceBooking || S.booking;
  const fallbackSlug = prevBooking?.courtSlug || S.courtSlug || (courts[0]?.slug || '');
  if (fallbackSlug && courts.some((x) => x.slug === fallbackSlug)) {
    S.courtSlug = fallbackSlug;
  }
  const c = court();
  if (prevBooking && c) {
    applyRebookAttributes(prevBooking, c);
  }
  if (!S.form.name && prevBooking?.customerName) S.form.name = prevBooking.customerName;
  if (!S.form.phone && prevBooking?.customerPhone) S.form.phone = prevBooking.customerPhone;
  if (!S.form.email && prevBooking?.customerEmail) S.form.email = prevBooking.customerEmail;

  const baseDate = prevBooking?.date && prevBooking.date >= todayIso ? prevBooking.date : todayIso;
  S.date = offsetDays > 0 ? addDaysIso(baseDate, offsetDays) : baseDate;
  S.startSlot = keepSlot ? (prevBooking?.startSlot || S.startSlot || '') : '';
  if (keepSlot && prevBooking?.subCourt) S.subCourt = prevBooking.subCourt;
  S.sessionTab = '';
  S.rebookSourceCode = prevBooking?.code || '';
  S.booking = null;
  S.error = '';
  S.busy = true;
  clearDraft();

  // Trở về view đặt sân nếu đang mở vé điện tử
  $('#ticket-view')?.classList.add('hidden');
  $('#booking-header')?.classList.remove('hidden');
  $('#booking-app')?.classList.remove('hidden');

  S.step = 1;
  renderAll();
  await loadAvailability();
  S.busy = false;

  if (keepSlot && S.startSlot && slotState(S.startSlot) === 'free') {
    if (preferStep2) {
      S.step = 2;
      renderAll();
      saveDraft();
      toast(
        offsetDays > 0
          ? `Đã giữ khung giờ ${S.startSlot} cho ngày ${formatShortDate(S.date)} — kiểm tra và đặt lại ngay!`
          : 'Khung giờ vẫn còn trống! Kiểm tra thông tin và bấm Gửi yêu cầu đặt sân.'
      );
      if (S.promoCode && !hasAppliedPromo(S.promoCode)) applyPromo(S.promoCode, true);
    } else {
      S.error = '';
      renderAll();
      saveDraft();
      toast(`Đã điền sẵn cấu hình từ đơn #${S.rebookSourceCode} — kiểm tra khung giờ rồi bấm Tiếp tục.`);
    }
  } else {
    S.startSlot = '';
    if (keepSlot) {
      S.error = offsetDays > 0
        ? `Khung giờ cũ ở ngày ${formatShortDate(S.date)} đã có người đặt. Mời bạn chọn khung giờ khác.`
        : 'Khung giờ cũ đã có người đặt hoặc vừa trôi qua. Mời bạn chọn khung giờ khác bên dưới.';
    }
    renderAll();
    saveDraft();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const DRAFT_KEY = 'datsan_booking_draft';

function saveDraft() {
  try {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        step: S.step,
        courtSlug: S.courtSlug,
        date: S.date,
        duration: S.duration,
        startSlot: S.startSlot,
        subCourt: S.subCourt,
        fieldType: S.fieldType,
        spaceType: S.spaceType,
        bookingType: S.bookingType,
        recurringWeekdays: S.recurringWeekdays,
        recurringWeeks: S.recurringWeeks,
        form: S.form,
        extras: S.extras,
        agree: S.agree,
        promoCode: S.promoCode,
        appliedPromos: S.appliedPromos,
        depositMode: S.depositMode,
        booking: S.booking,
        savedAt: Date.now(),
      })
    );
  } catch (e) { }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (e) { }
}

function restoreDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    const draft = JSON.parse(raw);
    if (!draft || typeof draft !== 'object') return false;
    // Hết hạn sau 30 phút
    if (Date.now() - (draft.savedAt || 0) > 30 * 60 * 1000) {
      clearDraft();
      return false;
    }
    // Nếu URL preset slug khác court đã lưu thì không phục hồi
    if (preset.slug && draft.courtSlug && preset.slug !== draft.courtSlug) {
      return false;
    }
    if (draft.courtSlug && courts.some((c) => c.slug === draft.courtSlug)) {
      S.courtSlug = draft.courtSlug;
    }
    if (draft.date && draft.date >= todayIso) S.date = draft.date;
    if (draft.duration && [60, 90, 120].includes(draft.duration)) S.duration = draft.duration;
    if (draft.startSlot) S.startSlot = draft.startSlot;
    if (draft.subCourt) S.subCourt = draft.subCourt;
    if (draft.fieldType) S.fieldType = draft.fieldType;
    if (draft.spaceType) {
      const c = court();
      S.spaceType = (c && c.sport === 'badminton') ? 'indoor' : draft.spaceType;
    }
    if (draft.bookingType) S.bookingType = draft.bookingType;
    if (Array.isArray(draft.recurringWeekdays) && draft.recurringWeekdays.length > 0) S.recurringWeekdays = draft.recurringWeekdays;
    if (draft.recurringWeeks && [4, 8, 12].includes(draft.recurringWeeks)) S.recurringWeeks = draft.recurringWeeks;
    if (Array.isArray(draft.extras)) S.extras = draft.extras;
    if (draft.agree !== undefined) S.agree = draft.agree;
    if (draft.promoCode) S.promoCode = draft.promoCode;
    if (Array.isArray(draft.appliedPromos)) {
      S.appliedPromos = draft.appliedPromos.filter((x) => x && x.promotion && x.promotion.code);
    } else if (draft.applied && draft.applied.promotion && draft.applied.promotion.code) {
      S.appliedPromos = [draft.applied];
    }
    if (draft.depositMode) S.depositMode = draft.depositMode;

    // Ưu tiên thông tin của tài khoản nếu vừa mới đăng nhập thành công
    S.form = { ...(draft.form || {}), ...(PAGE.contact || {}) };

    // Bước 3: Chỉ khôi phục nếu đơn vẫn còn hiệu lực (đang chờ duyệt hoặc còn thời gian chuyển cọc)
    if (draft.step === 3 && draft.booking) {
      const bk = draft.booking;
      if (bk.status === 'cancelled' || bk.status === 'completed' || ['paid', 'deposit_paid'].includes(bk.paymentStatus)) {
        clearDraft();
        return false;
      }
      if (!bk.approvedAt) {
        S.booking = bk;
        S.step = 3;
        return true;
      }
      const remaining = remainingHoldSeconds(bk.holdExpiresAt);
      if (remaining > 0) {
        S.booking = bk;
        S.step = 3;
        return true;
      }
      clearDraft();
      return false;
    }

    if (draft.step === 2 && S.courtSlug && S.startSlot) {
      S.step = 2;
      return true;
    }
  } catch (e) { }
  return false;
}

const court = () => courts.find((c) => c.slug === S.courtSlug);
const currentOwnerServiceConfig = () => {
  const c = court();
  const oid = c && c.ownerId ? String(c.ownerId) : '';
  const map = PAGE.ownerServiceSettings || {};
  const raw = oid && map[oid] ? map[oid] : {};
  return {
    showServicesOnBooking: raw.showServicesOnBooking !== false,
    allowServiceVariants: raw.allowServiceVariants !== false,
    useSharedServices: raw.useSharedServices !== false,
    hiddenSharedServices: Array.isArray(raw.hiddenSharedServices) ? raw.hiddenSharedServices : [],
  };
};
const allowVariantsForCurrentCourt = () => Boolean(currentOwnerServiceConfig().allowServiceVariants);

const currentServices = () => {
  const c = court();
  const all = Array.isArray(PAGE.services) && PAGE.services.length > 0
    ? PAGE.services
    : extraServices.map((x) => ({ id: x.id, name: x.label, price: x.price, unit: 'lượt', hasVariants: false, variants: [], sport: 'all', isShared: true, showOnBooking: true, courtIds: [] }));
  if (!c) return all;

  const cfg = currentOwnerServiceConfig();
  if (!cfg.showServicesOnBooking) return [];

  const hiddenSet = new Set(cfg.hiddenSharedServices || []);
  const sport = c.sport;
  return all.filter((s) => {
    if (s.showOnBooking === false) return false;
    if (s.sport && s.sport !== 'all' && s.sport !== sport) return false;
    if (s.id === 'sv-ball' || s.name?.toLowerCase().includes('bóng thi đấu')) return false;
    if (s.isShared && hiddenSet.has(s.id)) return false;
    if (c.ownerId) {
      const isMine = s.ownerId === c.ownerId;
      const sharedOk = Boolean(s.isShared && cfg.useSharedServices);
      if (!isMine && !sharedOk) return false;
    }
    if (Array.isArray(s.courtIds) && s.courtIds.length > 0 && !s.courtIds.includes(c.id)) {
      return false;
    }
    return true;
  });
};

/** Lấy số lượng đã chọn của 1 biến thể cụ thể */
const getVarQty = (vid) => {
  const it = S.extras.find((x) => typeof x === 'object' && x?.variantId === vid);
  return it ? Math.max(0, Number(it.quantity) || 0) : 0;
};

/** Lấy số lượng đã chọn của 1 dịch vụ đơn giản (không có biến thể) */
const getSimpleQty = (sid) => {
  const it = S.extras.find((x) => typeof x === 'string' ? x === sid : (x.id === sid && !x.variantId));
  return it ? (typeof it === 'string' ? 1 : Math.max(1, Number(it.quantity) || 1)) : 0;
};

/** Lấy tổng số lượng tất cả biến thể của 1 dịch vụ */
const getServiceTotalQty = (sid) => {
  return S.extras.reduce((sum, x) => {
    if (typeof x === 'string') return x === sid ? sum + 1 : sum;
    if (x && x.id === sid) return sum + Math.max(1, Number(x.quantity) || 1);
    return sum;
  }, 0);
};

/** Lấy tổng tiền đã chọn của 1 dịch vụ */
const getServiceTotalPrice = (sid) => {
  return S.extras.reduce((sum, x) => {
    if (typeof x === 'string') {
      if (x === sid) {
        const s = currentServices().find((s0) => s0.id === sid);
        return sum + Number(s?.price || 0);
      }
      return sum;
    }
    if (x && x.id === sid) {
      return sum + Number(x.price || 0) * Math.max(1, Number(x.quantity) || 1);
    }
    return sum;
  }, 0);
};

/** Kiểm tra xem dịch vụ này có ít nhất 1 biến thể / lượt chọn hay không */
const isServiceSelected = (sid) => getServiceTotalQty(sid) > 0;

/** Danh sách các biến thể đang được chọn của 1 dịch vụ */
const getServiceSelectedVariants = (sid) => {
  return S.extras.filter((x) => typeof x === 'object' && x?.id === sid && x?.variantId && (Number(x.quantity) || 0) > 0);
};
const findExtra = (id) => S.extras.find((x) => (typeof x === 'string' ? x === id : x.id === id));
const extrasTotal = () => {
  return S.extras.reduce((sum, item) => {
    if (typeof item === 'string') {
      const s = currentServices().find((x) => x.id === item) || extraServices.find((x) => x.id === item);
      return sum + (s ? Number(s.price || 0) : 0);
    }
    const price = Number(item.price || 0);
    const qty = Math.max(1, Number(item.quantity) || 1);
    return sum + price * qty;
  }, 0);
};
/** Chuyển ISO date sang thứ trong tuần theo chuẩn hệ thống: 1=T2, 2=T3, ..., 7=CN */
const getIsoWeekday = (iso) => {
  if (!iso) return 1;
  const d = new Date(iso + 'T00:00:00').getDay();
  return d === 0 ? 7 : d;
};

const WEEKDAY_NAMES = {
  1: 'Thứ 2', 2: 'Thứ 3', 3: 'Thứ 4', 4: 'Thứ 5', 5: 'Thứ 6', 6: 'Thứ 7', 7: 'Chủ Nhật'
};

const WEEKDAY_SHORT = {
  1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7', 7: 'CN'
};

const safeFormatShortDate = (iso) => {
  if (typeof formatShortDate === 'function') return formatShortDate(iso);
  if (!iso) return '';
  const parts = iso.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
};

/** Tính ngày kết thúc của chu kỳ lịch cố định */
const calcEndDate = (startDateIso, weeks) => {
  try {
    const d = new Date((startDateIso || todayIso) + 'T00:00:00');
    d.setDate(d.getDate() + (weeks || 4) * 7);
    return d.toISOString().slice(0, 10);
  } catch (e) {
    return startDateIso;
  }
};

/** Tính tổng số buổi chơi của gói lịch cố định */
const recurringSessionCount = () => {
  if (S.bookingType !== 'recurring') return 1;
  const daysCount = Array.isArray(S.recurringWeekdays) && S.recurringWeekdays.length > 0 ? S.recurringWeekdays.length : 1;
  const weeks = S.recurringWeeks || 4;
  return daysCount * weeks;
};

/** Lấy phân loại kích thước sân hiện tại (Sân 5 người / Sân 7 người hoặc Sân tiêu chuẩn / Sân VIP) */
const currentFieldType = () => {
  const c = court();
  if (!c) return 'Sân tiêu chuẩn';
  const types = (c.fieldTypes && c.fieldTypes.length > 0) ? c.fieldTypes : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  if (!S.fieldType || !types.includes(S.fieldType)) {
    S.fieldType = types[0];
  }
  if (c.sport === 'badminton' && S.spaceType !== 'indoor') {
    S.spaceType = 'indoor';
  }
  return S.fieldType;
};

/** Tính giá thô 1 buổi (chưa giảm 10% cố định, chưa làm tròn) — đồng bộ tuyệt đối với Backend court_price */
const slotRawBasePrice = (c, slot) => {
  if (!c || !slot) return 0;
  let raw = calcRawCourtPriceForRange(c, slot, S.duration);
  // 1. Kích thước sân (Sân 5 / Sân 7 / Sân 11 / Sân VIP)
  const types = (c.fieldTypes && c.fieldTypes.length > 0) ? c.fieldTypes : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  const fType = currentFieldType();
  const fIdx = types.indexOf(fType);
  if (fIdx > 0) {
    const step = typeof fieldPriceStep === 'function' ? fieldPriceStep(c) : (c.sport === 'football' ? 140000 : 30000);
    raw += (step * (S.duration / 60)) * fIdx;
  }
  // 2. Không gian sân (Có mái che: +30k/h tránh mưa dông Đắk Lắk - CHỈ ÁP DỤNG CHO BÓNG ĐÁ)
  if (S.spaceType === 'indoor' && c.sport === 'football') {
    raw += 30000 * (S.duration / 60);
  }
  return raw;
};

/** Tính giá theo slot có áp dụng ma trận đa thuộc tính Đắk Lắk (Kích thước, Mái che, Cố định) */
const slotPrice = (c, slot) => {
  if (!c || !slot) return 0;
  let base = slotRawBasePrice(c, slot);
  // 3. Hình thức đặt (Lịch cố định: giảm 10% tiền sân mỗi buổi)
  if (S.bookingType === 'recurring') {
    base = Math.round((base * 0.9) / 1000) * 1000;
  }
  return Math.round(base / 1000) * 1000;
};

const courtPrice = () => {
  if (!court() || !S.startSlot) return 0;
  const perSession = slotPrice(court(), S.startSlot);
  return perSession * recurringSessionCount();
};
const subtotal = () => courtPrice() + extrasTotal();
const appliedCodes = () => S.appliedPromos.map((x) => x.promotion.code);
const getAppliedPromo = (code) => {
  const norm = normalizePromoCode(code);
  return S.appliedPromos.find((x) => normalizePromoCode(x.promotion.code) === norm) || null;
};
const hasAppliedPromo = (code) => Boolean(getAppliedPromo(code));
const discount = () => Math.min(subtotal(), S.appliedPromos.reduce((sum, x) => sum + (Number(x.discount) || 0), 0));
function recalcAppliedDiscounts() {
  const sub = subtotal();
  let remaining = Math.max(0, sub);
  S.appliedPromos = S.appliedPromos.map((entry) => {
    const raw = computeDiscount(entry.promotion, sub);
    const actual = Math.min(raw, remaining);
    remaining = Math.max(0, remaining - actual);
    return { ...entry, discount: actual };
  });
}
const total = () => Math.max(0, subtotal() - discount());
const unavailable = () => {
  const c = court();
  if (!c) return [];
  const blocked = S.availability.blocked[`${c.id}:${S.date}`] || [];

  // Lấy thuộc tính sân đang được khách chọn (kích thước & không gian)
  const currentField = S.fieldType || (c.fieldTypes && c.fieldTypes[0]) || '';
  const currentSpace = c.sport === 'badminton' ? 'indoor' : (S.spaceType || 'outdoor');

  const details = (S.availability.occupiedDetails && S.availability.occupiedDetails[c.id]) || [];
  let occSlots = [];
  if (Array.isArray(details) && details.length > 0) {
    occSlots = details
      .filter((item) => {
        const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
        const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
        return matchField && matchSpace;
      })
      .map((item) => item.slot);
  } else {
    occSlots = S.availability.occupied[c.id] || [];
  }

  let recSlots = [];
  if (S.bookingType === 'recurring') {
    const recOcc = (S.availability.recurringOccupiedDetails && S.availability.recurringOccupiedDetails[c.id]) || [];
    const recBlk = (S.availability.recurringBlockedDetails && S.availability.recurringBlockedDetails[c.id]) || [];
    recSlots = [
      ...recOcc
        .filter((item) => {
          const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
          const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
          return matchField && matchSpace;
        })
        .map((item) => item.slot),
      ...recBlk.map((item) => item.slot),
    ];
  }

  return Array.from(new Set([...occSlots, ...blocked, ...recSlots]));
};

const subCourtsOf = (c) => (c && Array.isArray(c.subCourts) && c.subCourts.length ? c.subCourts : ['Sân 1', 'Sân 2', 'Sân 3']);
const currentSubCourt = (c) => {
  const subs = subCourtsOf(c);
  return S.subCourt && subs.includes(S.subCourt) ? S.subCourt : subs[0];
};

/** Kiểm tra 1 ô 30 phút [slot, slot+30) trên 1 sân con có đang bị đặt/khóa không. */
function isHalfBlockBusy(slot, subCourtName) {
  const c = court();
  if (!c) return false;
  const candStart = timeToMinutes(slot);
  const candEnd = candStart + 30;
  const currentField = S.fieldType || (c.fieldTypes && c.fieldTypes[0]) || '';
  const currentSpace = c.sport === 'badminton' ? 'indoor' : (S.spaceType || 'outdoor');
  const subs = subCourtsOf(c);
  const defaultSub = subs[0];
  const targetSub = subCourtName || currentSubCourt(c);

  const overlapsHalf = (item) => {
    if (typeof item === 'string') {
      const iStart = timeToMinutes(item);
      return candStart < iStart + 60 && candEnd > iStart;
    }
    const iStart = typeof item.startMin === 'number' ? item.startMin : timeToMinutes(item.slot);
    const iEnd = typeof item.endMin === 'number' ? item.endMin : iStart + 60;
    return candStart < iEnd && candEnd > iStart;
  };

  const singleDetails = (S.availability.occupiedDetails && S.availability.occupiedDetails[c.id]) || [];
  if (Array.isArray(singleDetails) && singleDetails.length > 0) {
    if (singleDetails.some((item) => {
      const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
      const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
      const itemSub = item.subCourt || defaultSub;
      return matchField && matchSpace && itemSub === targetSub && overlapsHalf(item);
    })) return true;
  } else {
    const occ = (S.availability.occupied && S.availability.occupied[c.id]) || [];
    if (targetSub === defaultSub && occ.some((s) => overlapsHalf(s))) return true;
  }

  const singleBlocked = S.availability.blocked[`${c.id}:${S.date}`] || [];
  if (singleBlocked.some((s) => overlapsHalf(s))) return true;

  if (S.bookingType === 'recurring') {
    const recOcc = (S.availability.recurringOccupiedDetails && S.availability.recurringOccupiedDetails[c.id]) || [];
    if (recOcc.some((item) => {
      const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
      const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
      const itemSub = item.subCourt || defaultSub;
      return matchField && matchSpace && itemSub === targetSub && overlapsHalf(item);
    })) return true;

    const recBlk = (S.availability.recurringBlockedDetails && S.availability.recurringBlockedDetails[c.id]) || [];
    if (recBlk.some((item) => overlapsHalf(item))) return true;
  }

  return false;
}

/** Kiểm tra va chạm theo từng phút chính xác [start, start + duration) cho 60p/90p/120p theo sân con */
function slotConflictInfo(slot, subCourtOverride = null) {
  const c = court();
  if (!c) return { busy: false, reason: '' };
  const candStart = timeToMinutes(slot);
  const candEnd = candStart + S.duration;
  const closeMin = timeToMinutes(c.closeTime);
  if (candEnd > closeMin) {
    return { busy: true, closeExceeded: true, reason: `Không đủ ${S.duration} phút vì sân đóng cửa lúc ${c.closeTime}` };
  }

  const currentField = S.fieldType || (c.fieldTypes && c.fieldTypes[0]) || '';
  const currentSpace = c.sport === 'badminton' ? 'indoor' : (S.spaceType || 'outdoor');
  const subs = subCourtsOf(c);
  const defaultSub = subs[0];
  const targetSub = subCourtOverride || currentSubCourt(c);

  const overlapsEntry = (item, rangeStart = candStart, rangeEnd = candEnd) => {
    if (typeof item === 'string') {
      const iStart = timeToMinutes(item);
      return rangeStart < iStart + 60 && rangeEnd > iStart;
    }
    const iStart = typeof item.startMin === 'number' ? item.startMin : timeToMinutes(item.slot);
    const iEnd = typeof item.endMin === 'number' ? item.endMin : iStart + 60;
    return rangeStart < iEnd && rangeEnd > iStart;
  };

  const firstHourEnd = candStart + 60;
  const isInsufficient = (hitCheckFn) => S.duration > 60 && !hitCheckFn(candStart, firstHourEnd);

  const singleDetails = (S.availability.occupiedDetails && S.availability.occupiedDetails[c.id]) || [];
  if (Array.isArray(singleDetails) && singleDetails.length > 0) {
    const checkSingle = (rs, re) => singleDetails.find((item) => {
      const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
      const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
      const itemSub = item.subCourt || defaultSub;
      return matchField && matchSpace && itemSub === targetSub && overlapsEntry(item, rs, re);
    });
    const hit = checkSingle(candStart, candEnd);
    if (hit) {
      const insufficientDuration = isInsufficient(checkSingle);
      return {
        busy: true,
        insufficientDuration,
        reason: insufficientDuration
          ? `${targetSub} từ ${slot} không đủ ${S.duration === 120 ? '2 giờ' : '90 phút'}`
          : 'Khung giờ đã có người đặt',
      };
    }
  } else {
    const occ = (S.availability.occupied && S.availability.occupied[c.id]) || [];
    const checkOcc = (rs, re) => targetSub === defaultSub && occ.some((s) => overlapsEntry(s, rs, re));
    if (checkOcc(candStart, candEnd)) {
      const insufficientDuration = isInsufficient(checkOcc);
      return {
        busy: true,
        insufficientDuration,
        reason: insufficientDuration
          ? `${targetSub} từ ${slot} không đủ ${S.duration === 120 ? '2 giờ' : '90 phút'}`
          : 'Khung giờ đã có người đặt',
      };
    }
  }

  const singleBlocked = S.availability.blocked[`${c.id}:${S.date}`] || [];
  const checkBlk = (rs, re) => singleBlocked.some((s) => overlapsEntry(s, rs, re));
  if (checkBlk(candStart, candEnd)) {
    const insufficientDuration = isInsufficient(checkBlk);
    return {
      busy: true,
      insufficientDuration,
      reason: insufficientDuration
        ? `${targetSub} từ ${slot} không đủ ${S.duration === 120 ? '2 giờ' : '90 phút'}`
        : 'Khung giờ đang được chủ sân khóa',
    };
  }

  if (S.bookingType === 'recurring') {
    const recOcc = (S.availability.recurringOccupiedDetails && S.availability.recurringOccupiedDetails[c.id]) || [];
    const checkRecOcc = (rs, re) => recOcc.find((item) => {
      const matchField = !item.fieldType || !currentField || item.fieldType === currentField;
      const matchSpace = !item.spaceType || !currentSpace || item.spaceType === currentSpace;
      const itemSub = item.subCourt || defaultSub;
      return matchField && matchSpace && itemSub === targetSub && overlapsEntry(item, rs, re);
    });
    const recHit = checkRecOcc(candStart, candEnd);
    if (recHit) {
      const insufficientDuration = isInsufficient(checkRecOcc);
      return {
        busy: true,
        insufficientDuration,
        reason: insufficientDuration
          ? `${targetSub} từ ${slot} không đủ ${S.duration === 120 ? '2 giờ' : '90 phút'}`
          : recHit.conflictDate
            ? `Trùng lịch cố định ngày ${safeFormatShortDate(recHit.conflictDate)}`
            : 'Trùng lịch trong chu kỳ cố định',
      };
    }

    const recBlk = (S.availability.recurringBlockedDetails && S.availability.recurringBlockedDetails[c.id]) || [];
    const checkRecBlk = (rs, re) => recBlk.find((item) => overlapsEntry(item, rs, re));
    const recBlkHit = checkRecBlk(candStart, candEnd);
    if (recBlkHit) {
      const insufficientDuration = isInsufficient(checkRecBlk);
      return {
        busy: true,
        insufficientDuration,
        reason: insufficientDuration
          ? `${targetSub} từ ${slot} không đủ ${S.duration === 120 ? '2 giờ' : '90 phút'}`
          : recBlkHit.conflictDate
            ? `Sân khóa ngày ${safeFormatShortDate(recBlkHit.conflictDate)}`
            : 'Khung giờ bị khóa trong chu kỳ cố định',
      };
    }
  }

  return { busy: false, reason: '' };
}

// ======================= LỊCH TRỐNG & ĐỒNG BỘ REALTIME =======================
let realtimeSub = null;
let realtimeBadge = null;
let realtimeStatus = 'reconnecting';
let realtimeMode = 'ws';
const recentTakenSlots = new Set();
const recentFreedSlots = new Set();

async function syncBookingStep3FromRealtime() {
  if (S.step !== 3 || !S.booking?.code) return;
  try {
    const latest = await api('booking', 'get', { code: S.booking.code }, 'GET');
    if (S.step !== 3 || !S.booking || S.booking.id !== latest?.id) return;
    const changed = latest.status !== S.booking.status || latest.paymentStatus !== S.booking.paymentStatus || latest.approvedAt !== S.booking.approvedAt;
    if (!changed) return;
    S.booking = latest;
    saveDraft();
    if (latest.status === 'cancelled') {
      stopBookingTimers();
      toast('Đơn đặt sân đã bị hủy: ' + (latest.rejectReason || latest.cancelReason || 'Vui lòng kiểm tra lại.'), 'error');
      renderAll();
    } else if (['paid', 'deposit_paid'].includes(latest.paymentStatus)) {
      stopBookingTimers();
      toast('Đã xác nhận thanh toán thành công! Đang mở vé QR...');
      showTicket(latest);
    } else if (latest.approvedAt && latest.paymentStatus === 'unpaid') {
      clearInterval(waitingApprovalPoll);
      toast('🎉 Chủ sân đã duyệt đơn đặt sân! Mời bạn chuyển cọc giữ chỗ.', 'success');
      renderAll();
      startHoldTimer();
    }
  } catch { }
}

function setupBookingRealtime() {
  const c = court();
  if (realtimeSub) {
    realtimeSub.setDate(S.date);
    realtimeSub.setCourt(c ? c.id : '');
    realtimeSub.setBookingCode(S.booking?.code || '');
    return;
  }

  realtimeSub = subscribeSlots({
    date: S.date,
    courtId: c ? c.id : '',
    bookingCode: S.booking?.code || '',
    onStatusChange: (status, mode) => {
      realtimeStatus = status;
      realtimeMode = mode;
      const host = $('#ws-live-host');
      if (host && realtimeBadge) updateLivePulseBadge(realtimeBadge, status, mode);
    },
    onBookingUpdate: (ev) => {
      if (S.step === 3 && S.booking && ev?.bookingCode === String(S.booking.code || '').toUpperCase()) {
        syncBookingStep3FromRealtime();
      }
    },
    onUpdate: ({ occupied, occupiedDetails, blocked, allTaken, justTaken, justFreed }) => {
      S.availability = {
        occupied: occupied || S.availability.occupied || {},
        occupiedDetails: occupiedDetails || S.availability.occupiedDetails || {},
        blocked: blocked || S.availability.blocked || {},
        loading: false,
      };

      // Khung giờ đang chọn bị người khác đặt hoặc khóa (bỏ qua nếu chính tab này đang gửi đơn hoặc đã sang Bước 3)
      if (!S.busy && S.startSlot && slotState(S.startSlot) !== 'free') {
        const stolen = S.startSlot;
        if (S.step === 1) {
          S.startSlot = '';
          S.error = `Khung giờ ${stolen} vừa được khách khác đặt giữ chỗ trước! Vui lòng chọn khung giờ khác.`;
          toast(`⚠️ Khung giờ ${stolen} vừa có người đặt giữ chỗ trước!`, 'error');
          saveDraft();
          renderError();
          renderSummary();
          renderNav();
        } else if (S.step === 2) {
          const msg = `Rất tiếc, khung giờ ${stolen} vừa có khách khác đặt trước. Vui lòng bấm "Quay lại" để chọn khung giờ khác.`;
          if (S.error !== msg) {
            S.error = msg;
            toast(`⚠️ Khung giờ ${stolen} vừa có người đặt trước!`, 'error');
            renderError();
          }
        }
      }

      if (justTaken && justTaken.length > 0) {
        justTaken.forEach((s) => recentTakenSlots.add(s));
        setTimeout(() => {
          justTaken.forEach((s) => recentTakenSlots.delete(s));
          if (S.step === 1) renderSlots();
        }, 4000);
      }

      if (justFreed && justFreed.length > 0) {
        justFreed.forEach((s) => recentFreedSlots.add(s));
        setTimeout(() => {
          justFreed.forEach((s) => recentFreedSlots.delete(s));
          if (S.step === 1) renderSlots();
        }, 4000);
        toast(`Khung giờ ${justFreed.join(', ')} vừa được mở lại còn trống!`, 'success');
      }

      if (S.step === 1) {
        if (S.bookingType === 'recurring') {
          loadAvailability(true);
        } else {
          renderSlots();
          renderSummary();
        }
      }
    },
  });
}

async function loadAvailability(silent = false) {
  if (!silent) {
    S.availability.loading = true;
    renderSlots();
  }
  setupBookingRealtime();
  try {
    const params = { date: S.date };
    if (S.bookingType === 'recurring') {
      params.bookingType = 'recurring';
      params.weekdays = (S.recurringWeekdays || []).join(',');
      params.weeks = S.recurringWeeks || 4;
    }
    const data = await api('booking', 'availability', params, 'GET');
    S.availability = {
      occupied: data.occupied || {},
      occupiedDetails: data.occupiedDetails || {},
      blocked: data.blocked || {},
      recurringOccupiedDetails: data.recurringOccupiedDetails || {},
      recurringBlockedDetails: data.recurringBlockedDetails || {},
      loading: false,
    };
  } catch {
    S.availability = {
      occupied: {},
      occupiedDetails: {},
      blocked: {},
      recurringOccupiedDetails: {},
      recurringBlockedDetails: {},
      loading: false,
    };
  }
  // Khung đã chọn không còn hợp lệ → chỉ tự bỏ chọn khi đang ở Bước 1
  if (S.step === 1 && S.startSlot && slotState(S.startSlot) !== 'free') {
    S.startSlot = '';
    S.error = 'Khung giờ vừa chọn không còn trống. Vui lòng chọn khung giờ khác.';
    renderError();
  }
  renderSlots();
  renderSummary();
}

function slotState(slot, subCourtOverride = null) {
  const c = court();
  if (isPastSlot(S.date, slot)) return 'past';
  if (!c) return 'free';
  return slotConflictInfo(slot, subCourtOverride).busy ? 'booked' : 'free';
}

// ======================= KHUNG CHUNG =======================
function renderSteps() {
  const steps = ['Chọn sân & giờ', 'Thông tin', 'Duyệt & Chuyển cọc'];
  $('#steps').innerHTML = `<div class="rounded-lg border border-background-200 bg-white p-4 md:p-5">
    <div class="flex items-center gap-2.5 md:hidden">
      <span class="whitespace-nowrap text-xs font-semibold text-primary-600">Bước ${S.step}/3</span>
      <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-background-200"><div class="h-full rounded-full bg-primary-500 transition-all" style="width:${(S.step / 3) * 100}%"></div></div>
      <span class="whitespace-nowrap text-xs font-medium text-foreground-600">${steps[S.step - 1]}</span>
    </div>
    <ol class="hidden items-center gap-2 md:flex">${steps
      .map((label, i) => {
        const n = i + 1;
        const done = n < S.step;
        const active = n === S.step;
        const canBack = done && S.step === 2 && n === 1;
        const inner = `<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${active ? 'bg-accent-500 text-background-950' : done ? 'bg-primary-100 text-primary-700' : 'bg-background-100 text-foreground-400'}">${done ? '<i class="ri-check-line text-base" aria-hidden="true"></i>' : n}</span>
          <span class="whitespace-nowrap text-sm font-medium ${active ? 'text-foreground-950' : done ? 'text-primary-700' : 'text-foreground-400'}">${label}</span>`;
        return `<li class="flex items-center gap-2 ${i < 2 ? 'flex-1' : ''}">${
          canBack
            ? `<button type="button" data-goto-step="1" title="Quay lại chọn sân & giờ" class="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1 -mx-1.5 transition-colors hover:bg-primary-50">${inner}</button>`
            : `<div class="flex items-center gap-2.5">${inner}</div>`
        }
          ${i < 2 ? `<span class="mx-1 h-px flex-1 ${done ? 'bg-primary-300' : 'bg-background-300'}"></span>` : ''}</li>`;
      })
      .join('')}</ol></div>`;
}

function renderError() {
  const topErr = $('#step-error');
  if (topErr) topErr.innerHTML = '';
  const navErr = $('#nav-error');
  if (navErr) {
    navErr.innerHTML =
      S.error && S.step !== 3
        ? `<div class="mt-4 flex items-start gap-2.5 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-2.5"><i class="ri-error-warning-line mt-0.5 text-accent-700" aria-hidden="true"></i><p class="text-sm font-medium text-accent-900">${esc(S.error)}</p></div>`
        : '';
  }
}

function renderNav() {
  if (S.step === 3 && S.booking?.status === 'cancelled') {
    $('#step-nav').innerHTML = `<div id="nav-error"></div><div class="mt-4 flex flex-col-reverse gap-2.5 border-t border-background-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <a href="${url('/tim-san')}" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-arrow-left-line" aria-hidden="true"></i>Xem danh sách sân</a>
      <button type="button" data-rebook-now ${S.busy ? 'disabled' : ''} class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-accent-500 px-5 py-3 text-sm font-bold text-background-950 transition-colors hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-60">
        ${S.busy ? '<i class="ri-loader-4-line animate-spin text-base" aria-hidden="true"></i>' : '<i class="ri-refresh-line" aria-hidden="true"></i>'}Đặt lại sân</button></div>`;
    return renderError();
  }
  if (S.step === 3) return ($('#step-nav').innerHTML = '');
  $('#step-nav').innerHTML = `<div id="nav-error"></div><div class="mt-4 flex flex-col-reverse gap-2.5 border-t border-background-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
    ${S.step > 1
      ? `<button type="button" data-back-step class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-arrow-left-line" aria-hidden="true"></i>Quay lại</button>`
      : `<a href="${url('/tim-san')}" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-arrow-left-line" aria-hidden="true"></i>Xem danh sách sân</a>`
    }
    <button type="button" data-next ${S.busy ? 'disabled' : ''} class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-accent-500 px-5 py-3 text-sm font-bold text-background-950 transition-colors hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-60">
      ${S.busy ? '<i class="ri-loader-4-line animate-spin text-base" aria-hidden="true"></i>' : ''}${S.step === 2 ? 'Gửi yêu cầu đặt sân' : 'Tiếp tục'}<i class="ri-arrow-right-line" aria-hidden="true"></i></button></div>`;
  renderError();
}

function renderSummary() {
  const c = court();
  $('[data-policy-date]').textContent = formatLongDate(S.date);
  if (!c) {
    $('#summary').innerHTML = `<div class="rounded-lg border border-background-200 bg-white p-5"><h2 class="font-heading text-base font-bold text-foreground-950">Chi tiết đơn</h2><div class="mt-4 rounded-md border border-dashed border-background-300 bg-background-50 px-4 py-8 text-center"><i class="ri-calendar-2-line text-2xl text-foreground-300" aria-hidden="true"></i><p class="mt-2 text-xs text-foreground-500">Chọn sân để xem chi tiết đơn của bạn.</p></div></div>`;
    return;
  }
  const bands = S.startSlot ? getPriceBandsInRange(c, S.startSlot, S.duration) : [];
  const band = bands[0] || null;
  const bandHtml = bands.length > 1
    ? `${bands.map((b) => esc(b.shortLabel)).join(' + ')}<span class="block text-[11px] font-normal text-foreground-500">${bands.map((b) => `${esc(b.shortLabel)}: ${formatVnd(b.price)}/giờ`).join(' · ')}</span>`
    : band
      ? `${esc(band.shortLabel)}<span class="block text-[11px] font-normal text-foreground-500">${band.start} - ${band.end} · ${formatVnd(band.price)}/giờ</span>`
      : '';
  const row = (dt, dd, cls = '') => `<div class="flex items-start justify-between gap-3 ${cls}"><dt class="text-foreground-500">${dt}</dt><dd class="text-right font-medium text-foreground-950">${dd}</dd></div>`;
  const tPrice = total();
  const depPrice = calcDeposit(tPrice);
  const remPrice = Math.max(0, tPrice - depPrice);
  const typesList = (c.fieldTypes && c.fieldTypes.length > 0)
    ? c.fieldTypes
    : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  const fType = currentFieldType();
  const fIdx = typesList.indexOf(fType);
  const stepPrice = typeof fieldPriceStep === 'function' ? fieldPriceStep(c) : (c.sport === 'football' ? 140000 : 30000);
  const durFactor = S.duration / 60;
  const baseRangeFee = S.startSlot ? Math.round(calcRawCourtPriceForRange(c, S.startSlot, S.duration) / 1000) * 1000 : 0;
  const fieldExtraFee = (S.startSlot && fIdx > 0) ? Math.round((stepPrice * durFactor * fIdx) / 1000) * 1000 : 0;
  const roofExtraFee = (S.startSlot && S.spaceType === 'indoor' && c.sport === 'football') ? Math.round((30000 * durFactor) / 1000) * 1000 : 0;
  const singlePreRecFee = S.startSlot ? Math.round(slotRawBasePrice(c, S.startSlot) / 1000) * 1000 : 0;
  const perSessionFinalFee = S.startSlot ? slotPrice(c, S.startSlot) : 0;
  const recDiscountFee = (S.startSlot && S.bookingType === 'recurring') ? Math.max(0, (singlePreRecFee - perSessionFinalFee) * recurringSessionCount()) : 0;
  const exTotal = extrasTotal();
  const disTotal = discount();
  const bk = S.booking;
  const bkStatusText = !bk
    ? ''
    : bk.status === 'cancelled'
      ? 'Đã hủy'
      : bk.approvedAt && bk.paymentStatus === 'unpaid'
        ? 'Đã duyệt · Chờ cọc 15p'
        : !bk.approvedAt
          ? 'Chờ chủ sân duyệt'
          : 'Đã xác nhận';
  const bkStatusCls = !bk
    ? ''
    : bk.status === 'cancelled'
      ? 'st-cancelled'
      : bk.approvedAt && bk.paymentStatus === 'unpaid'
        ? 'st-hold'
        : !bk.approvedAt
          ? 'st-pending'
          : 'st-confirmed';
  const contactName = (bk?.customerName || S.form?.name || '').trim();
  const contactPhone = (bk?.customerPhone || S.form?.phone || '').trim();
  const contactEmail = (bk?.customerEmail || S.form?.email || '').trim();
  const contactNote = (bk?.note || S.form?.note || '').trim();
  const hasContactInfo = Boolean(contactName || contactPhone || contactEmail || contactNote) && S.step >= 2;
  const payModeLabel = (S.depositMode === 'full' || S.booking?.paymentMethod === 'vietqr-full')
    ? 'VietQR – Thanh toán 100%'
    : `VietQR – Cọc ${Math.round((APP.depositRate || 0.3) * 100)}%`;
  const durHoursLabel = durFactor === 1.5 ? '1,5 giờ' : `${durFactor} giờ`;
  const depositPct = Math.round((APP.depositRate || 0.3) * 100);
  const isFullPay = S.depositMode === 'full' || bk?.paymentMethod === 'vietqr-full';
  const summaryTotal = bk ? Number(bk.totalPrice || 0) : tPrice;
  const summaryPayNow = bk
    ? (isFullPay ? summaryTotal : Number(bk.depositAmount || calcDeposit(summaryTotal)))
    : (isFullPay ? summaryTotal : depPrice);
  const summaryRem = Math.max(0, summaryTotal - summaryPayNow);
  const hasPriceAdjustments = fieldExtraFee > 0 || roofExtraFee > 0 || recDiscountFee > 0 || exTotal > 0 || disTotal > 0;
  const paySubText = !bk
    ? 'Chuyển sau khi chủ sân duyệt'
    : bk.status === 'cancelled'
      ? 'Đơn đã hủy — không phát sinh thanh toán'
      : bk.approvedAt && bk.paymentStatus === 'unpaid'
        ? 'Chủ sân đã duyệt · chuyển ngay qua VietQR'
        : !bk.approvedAt
          ? 'Chuyển sau khi chủ sân duyệt'
          : 'Đã xác nhận thanh toán';
  const summaryTipText = !S.startSlot && !bk
    ? 'Chọn khung giờ để xem chi tiết tiền sân và tiền cọc.'
    : !bk
      ? `Sau khi gửi yêu cầu, chủ sân sẽ duyệt lịch. Khi chủ sân duyệt, bạn có <b>${HOLD_MINUTES} phút</b> để chuyển cọc giữ chỗ. Quá ${HOLD_MINUTES} phút chưa cọc, sân sẽ tự động hủy.`
      : bk.status === 'cancelled'
        ? 'Đơn đặt sân này đã bị hủy. Bấm <b>Đặt lại sân</b> để chọn lại khung giờ nhanh.'
        : bk.approvedAt && bk.paymentStatus === 'unpaid'
          ? `Chủ sân đã duyệt lịch! Vui lòng quét mã VietQR bên cạnh trong <b>${HOLD_MINUTES} phút</b> để hoàn tất giữ sân.`
          : !bk.approvedAt
            ? `Đơn đang chờ chủ sân xác nhận. Mã VietQR sẽ mở tự động ngay khi chủ sân duyệt (giữ chỗ ${HOLD_MINUTES} phút).`
            : 'Đơn đặt sân đã được xác nhận thành công.';

  $('#summary').innerHTML = `<div class="rounded-lg border border-background-200 bg-white p-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-heading text-base font-bold text-foreground-950">Chi tiết đơn</h2>
      ${bk ? `<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${bkStatusCls}">${esc(bkStatusText)}</span>` : ''}
    </div>
    ${bk ? `<div class="mt-2 flex items-center justify-between rounded-md bg-background-50 px-3 py-1.5 text-xs"><span class="text-foreground-500">Mã đơn</span><span class="font-mono font-bold text-primary-700">${esc(bk.code)}</span></div>` : ''}
    <div class="mt-3.5 flex gap-3">
      <div class="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-background-100"><img src="${esc(c.images[0])}" alt="${esc(c.name)}" class="h-full w-full object-cover object-top"></div>
      <div class="min-w-0"><p class="font-heading text-sm font-bold leading-snug text-foreground-950">${esc(c.name)}</p><p class="mt-0.5 flex items-start gap-1 text-xs text-foreground-500"><i class="ri-map-pin-line mt-0.5" aria-hidden="true"></i><span class="line-clamp-2">${esc(c.address)}</span></p></div>
    </div>
    <dl class="mt-4 space-y-2.5 border-t border-background-200 pt-4 text-sm">
      ${row('Ngày chơi', formatLongDate(S.date))}
      ${row('Sân con', esc(bk?.subCourt || currentSubCourt(c)))}
      ${row('Khung giờ', S.startSlot ? formatTimeRange(S.startSlot, S.duration) : 'Chưa chọn')}
      ${row('Thời lượng', `${S.duration} phút (${durHoursLabel})`)}
      ${row(c.sport === 'badminton' ? 'Hạng sân' : 'Kích thước sân', esc(currentFieldType()))}
      ${row('Không gian', c.sport === 'badminton' ? 'Trong nhà (Có mái che)' : (S.spaceType === 'indoor' ? 'Có mái che (+30k/h)' : 'Ngoài trời (Tiêu chuẩn)'))}
      ${row('Hình thức đặt', S.bookingType === 'recurring' ? 'Lịch cố định (Giảm 10%)' : 'Theo buổi')}
      ${S.bookingType === 'recurring' ? `
        ${row(c.sport === 'badminton' ? 'Lịch chơi cố định' : 'Lịch đá cố định', (S.recurringWeekdays || []).map((d) => WEEKDAY_NAMES[d] || `T${d}`).join(', '))}
        ${row('Thời hạn gói', `${(S.recurringWeeks || 4) / 4} tháng (${recurringSessionCount()} buổi)`)}
        ${row('Chu kỳ', `${safeFormatShortDate(S.date)} – ${safeFormatShortDate(calcEndDate(S.date, S.recurringWeeks))}`)}
        ${S.startSlot ? row('Giá mỗi buổi', `${formatVnd(slotPrice(c, S.startSlot))}/buổi`, 'text-primary-700 font-semibold') : ''}
      ` : ''}
      ${band ? row('Khung giá', bandHtml) : row('Khung giá', 'Chưa chọn giờ')}
      ${row('Thanh toán', payModeLabel)}
      ${hasContactInfo ? `
        <div class="space-y-1.5 border-t border-dashed border-background-200 pt-2.5 text-xs">
          <p class="font-bold text-foreground-800">Thông tin người đặt</p>
          ${contactName ? row('Họ tên', esc(contactName)) : ''}
          ${contactPhone ? row('Số điện thoại', esc(contactPhone)) : ''}
          ${contactEmail ? row('Email', `<span class="break-all">${esc(contactEmail)}</span>`) : ''}
          ${contactNote ? row('Ghi chú', `<span class="line-clamp-2">${esc(contactNote)}</span>`) : ''}
        </div>
      ` : ''}
      ${extrasTotal() > 0 ? `
        <div class="space-y-1.5 border-t border-dashed border-background-200 pt-2 text-xs">
          <div class="flex items-center justify-between font-bold text-foreground-800">
            <span>Dịch vụ thêm:</span>
            <span class="text-primary-700">${formatVnd(extrasTotal())}</span>
          </div>
          ${S.extras.map((x) => {
    if (typeof x === 'string') {
      const s = currentServices().find((s0) => s0.id === x) || extraServices.find((s0) => s0.id === x);
      return `<div class="flex justify-between text-foreground-600 pl-2"><span>• ${esc(s?.name || s?.label || x)}</span><span>${formatVnd(s?.price || 0)}</span></div>`;
    }
    const q = Math.max(1, x.quantity || 1);
    return `<div class="flex justify-between text-foreground-600 pl-2">
              <span class="truncate max-w-[210px]">• ${esc(x.label || x.name)}${x.variantName ? ` <i class="text-[11px] text-primary-700 font-normal">(${esc(x.variantName)})</i>` : ''}${q > 1 ? ` x${q}` : ''}</span>
              <span class="shrink-0 font-medium">${formatVnd((x.price || 0) * q)}</span>
            </div>`;
  }).join('')}
        </div>
      ` : ''}
      ${S.appliedPromos.filter((x) => x.discount > 0).map((x) => `<div class="flex items-center justify-between gap-3"><dt class="flex items-center gap-1 text-foreground-500"><i class="ri-coupon-3-line text-primary-600" aria-hidden="true"></i>Mã ${esc(x.promotion.code)}</dt><dd class="font-semibold text-accent-700">-${formatVnd(x.discount)}</dd></div>`).join('')}
    </dl>
    <div class="mt-4 rounded-lg border border-background-200 bg-background-50 p-4">
      ${S.startSlot && !bk && hasPriceAdjustments ? `
        <div class="mb-3 space-y-1.5 border-b border-dashed border-background-200 pb-3 text-xs">
          <div class="flex items-center justify-between text-foreground-600">
            <span>Tiền sân gốc (${durHoursLabel}${S.bookingType === 'recurring' ? ` × ${recurringSessionCount()} buổi` : ''}):</span>
            <span class="font-medium text-foreground-900">${formatVnd(baseRangeFee * recurringSessionCount())}</span>
          </div>
          ${fieldExtraFee > 0 ? `
            <div class="flex items-center justify-between text-foreground-600">
              <span>Phụ phí ${esc(fType)}:</span>
              <span class="font-medium text-foreground-900">+${formatVnd(fieldExtraFee * recurringSessionCount())}</span>
            </div>
          ` : ''}
          ${roofExtraFee > 0 ? `
            <div class="flex items-center justify-between text-foreground-600">
              <span>Phụ phí có mái che (+30k/h):</span>
              <span class="font-medium text-foreground-900">+${formatVnd(roofExtraFee * recurringSessionCount())}</span>
            </div>
          ` : ''}
          ${recDiscountFee > 0 ? `
            <div class="flex items-center justify-between text-primary-700">
              <span>Ưu đãi lịch cố định (-10%):</span>
              <span class="font-semibold">-${formatVnd(recDiscountFee)}</span>
            </div>
          ` : ''}
          ${exTotal > 0 ? `
            <div class="flex items-center justify-between text-foreground-600">
              <span>Dịch vụ &amp; đồ thuê thêm:</span>
              <span class="font-medium text-foreground-900">+${formatVnd(exTotal)}</span>
            </div>
          ` : ''}
          ${S.appliedPromos.filter((x) => x.discount > 0).map((x) => `
            <div class="flex items-center justify-between text-accent-700">
              <span>Mã giảm giá (${esc(x.promotion.code)}):</span>
              <span class="font-semibold">-${formatVnd(x.discount)}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
      <div class="flex items-center justify-between text-sm">
        <span class="font-medium text-foreground-600">${exTotal > 0 ? 'Tổng cộng thanh toán:' : (S.bookingType === 'recurring' ? `Tổng tiền gói (${recurringSessionCount()} buổi):` : `Tổng tiền sân (${durHoursLabel}):`)}</span>
        <span class="font-heading text-base font-bold text-foreground-950">${S.startSlot || bk ? formatVnd(summaryTotal) : '—'}</span>
      </div>
      <div class="mt-2.5 flex items-center justify-between border-t border-background-200 pt-2.5 text-sm">
        <div>
          <span class="font-semibold text-primary-700">${isFullPay ? 'Thanh toán toàn bộ (100%):' : `Tiền cọc (${depositPct}%):`}</span>
          <span class="block text-[10px] text-foreground-500">${esc(paySubText)}</span>
        </div>
        <span class="font-heading text-lg font-bold text-primary-600">${S.startSlot || bk ? formatVnd(summaryPayNow) : '—'}</span>
      </div>
      ${(S.startSlot || bk) && !isFullPay && summaryRem > 0 ? `
        <div class="mt-2 flex items-center justify-between border-t border-dashed border-background-200 pt-2 text-xs text-foreground-600">
          <span>Còn lại thanh toán tại sân:</span>
          <span class="font-medium text-foreground-800">${formatVnd(summaryRem)}</span>
        </div>
      ` : ''}
    </div>
    <div class="mt-3 rounded-md border border-primary-200 bg-primary-50 p-2.5 text-[11px] leading-relaxed text-foreground-700">
      <i class="ri-information-line mr-1 text-primary-600" aria-hidden="true"></i>
      ${summaryTipText}
    </div>
  </div>`;
}

function renderPaymentModeCards(totalAmount, isFullMode) {
  const depositPct = Math.round((APP.depositRate || 0.3) * 100);
  const dep = calcDeposit(totalAmount);
  const rem = Math.max(0, totalAmount - dep);
  return `
    <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <button type="button" data-mode="deposit" class="cursor-pointer rounded-lg border-2 p-3 text-left transition-all ${!isFullMode ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500/20' : 'border-background-300 bg-white hover:border-primary-300'}">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-primary-800">Cọc ${depositPct}%</span>
          <span class="font-heading text-base font-extrabold text-primary-600">${formatVnd(dep)}</span>
        </div>
        <p class="mt-1 text-xs text-foreground-700">Còn lại <b class="text-foreground-900">${formatVnd(rem)}</b> trả tại sân</p>
      </button>
      <button type="button" data-mode="full" class="cursor-pointer rounded-lg border-2 p-3 text-left transition-all ${isFullMode ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500/20' : 'border-background-300 bg-white hover:border-primary-300'}">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-primary-800">Trả đủ 100%</span>
          <span class="font-heading text-base font-extrabold text-primary-600">${formatVnd(totalAmount)}</span>
        </div>
        <p class="mt-1 text-xs text-foreground-700">Thanh toán đủ, không cần trả thêm khi ra sân</p>
      </button>
    </div>
  `;
}

// ======================= BƯỚC 1 =======================
function rebookBannerHtml() {
  if (!S.rebookSourceCode) return '';
  return `<div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-200 bg-primary-50/70 px-3.5 py-2.5 text-xs text-primary-900">
    <span class="flex items-center gap-2"><i class="ri-refresh-line text-sm text-primary-600" aria-hidden="true"></i><span>Đang đặt lại từ đơn <b class="font-mono">#${esc(S.rebookSourceCode)}</b> — đã giữ lại sân, cấu hình &amp; dịch vụ trước đó.</span></span>
    <button type="button" data-clear-rebook class="cursor-pointer font-semibold text-primary-700 underline hover:text-primary-900">Đặt mới hoàn toàn</button>
  </div>`;
}

function renderStep1() {
  const f = S.filters;
  const selectCls = 'w-full cursor-pointer appearance-none rounded-md border border-background-300 bg-white py-2.5 pl-8 pr-7 text-sm text-foreground-800 focus:border-primary-400 focus:outline-none';
  $('#step-body').innerHTML = `
    ${rebookBannerHtml()}
    <h2 class="font-heading text-lg font-bold text-foreground-950">Chọn sân và khung giờ</h2>
    <p class="mt-1 text-sm text-foreground-600">Chọn ngày, thời lượng rồi bấm vào ô giờ còn trống. Giá hiển thị ngay trên từng ô.</p>
    <div class="mt-4 rounded-lg border border-background-200 bg-background-50 p-3.5">
      <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div class="relative min-w-0 flex-1">
          <i class="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-foreground-400" aria-hidden="true"></i>
          <input type="search" id="f-keyword" value="${esc(f.keyword)}" placeholder="Tìm theo tên sân, khu vực, địa chỉ..." aria-label="Tìm sân theo tên, khu vực hoặc địa chỉ" class="w-full cursor-text rounded-md border border-background-300 bg-white py-2.5 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-500 focus:border-primary-400 focus:outline-none focus:ring-1 focus:ring-primary-400">
        </div>
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-[430px] lg:shrink-0">
          <div class="relative min-w-0"><i class="ri-map-pin-line pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-foreground-400" aria-hidden="true"></i>
            <select id="f-area" class="${selectCls}"><option value="">Mọi khu vực</option>${(PAGE.areas || []).map((a) => `<option value="${esc(a)}" ${a === f.area ? 'selected' : ''}>P. ${esc(a)}</option>`).join('')}</select></div>
          <div class="relative min-w-0"><i class="ri-price-tag-3-line pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-foreground-400" aria-hidden="true"></i>
            <select id="f-price" class="${selectCls}">${(PAGE.priceRanges || []).map((r) => `<option value="${r.id}" ${r.id === f.priceId ? 'selected' : ''}>${r.id === 'all' ? 'Mọi mức giá' : esc(r.label)}</option>`).join('')}</select></div>
          <div class="relative min-w-0"><i class="ri-sort-desc pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-foreground-400" aria-hidden="true"></i>
            <select id="f-sort" class="${selectCls}">${[['popular', 'Phổ biến nhất'], ['price-asc', 'Giá thấp đến cao'], ['price-desc', 'Giá cao đến thấp'], ['rating', 'Đánh giá cao nhất']].map(([v, l]) => `<option value="${v}" ${v === f.sort ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        </div>
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2.5">
        <div class="inline-flex items-center gap-1 rounded-full bg-background-100 p-1" id="f-sport"></div>
        <div class="flex items-center gap-3" id="f-count"></div>
      </div>
    </div>
    <div id="court-list"></div>
    <div id="court-attributes"></div>
    <div class="mt-6">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-sm font-semibold text-foreground-900">Ngày chơi</p>
          <p class="mt-0.5 text-xs text-foreground-500">Chọn nhanh 14 ngày gần nhất hoặc mở lịch tháng bên cạnh để đặt tháng sau.</p>
        </div>
        <div id="date-cal-wrap" class="relative">
          <button type="button" id="date-cal-btn" aria-haspopup="dialog" aria-expanded="false" class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-background-300 bg-white px-3 py-2 text-xs font-semibold text-foreground-900 transition-colors hover:border-primary-400 focus:border-primary-400 focus:outline-none">
            <i class="ri-calendar-event-line text-sm text-primary-600" aria-hidden="true"></i>
            <span id="date-cal-label"></span>
            <i class="ri-arrow-down-s-line text-sm text-foreground-500" aria-hidden="true"></i>
          </button>
          <div id="date-cal-popover" class="hidden absolute right-0 top-full z-50 mt-2 rounded-xl border border-background-300 bg-background-100 p-3.5 shadow-xl" style="width:304px;max-width:calc(100vw - 2rem)"></div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7" id="dates"></div>
      <div id="date-custom-note"></div>
    </div>
    <div class="mt-6 rounded-xl border border-background-200 bg-background-50/70 p-4 md:p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-heading text-base font-bold text-foreground-950">Khung giờ</h3>
            <span id="ws-live-host"></span>
          </div>
          <p id="khung-gio-meta" class="mt-0.5 text-xs text-foreground-500">Chọn thời lượng, buổi chơi và bấm vào ô trống 30 phút để bắt đầu.</p>
        </div>
        <div class="inline-flex shrink-0 items-center gap-1 rounded-full border border-background-200 bg-white p-1" id="durations"></div>
      </div>
      <div id="today-note"></div>
      <div class="mt-4" id="slots"></div>
      <div id="selection"></div>
    </div>`;
  renderCourtList();
  renderDates();
  renderSlots();
  renderCourtAttributes();
  const wsHost = $('#ws-live-host');
  if (wsHost) {
    if (!realtimeBadge) realtimeBadge = createLivePulseBadge();
    wsHost.replaceChildren(realtimeBadge);
    updateLivePulseBadge(realtimeBadge, realtimeStatus, realtimeMode);
  }
}

function filteredCourts() {
  const f = S.filters;
  const q = f.keyword.trim().toLowerCase();
  const range = (PAGE.priceRanges || []).find((r) => r.id === f.priceId) || { min: 0, max: 1e9 };
  const list = courts.filter((c) => {
    if (f.sport !== 'all' && c.sport !== f.sport) return false;
    if (f.area && c.area !== f.area) return false;
    if (c.pricePerHour < range.min || c.pricePerHour > range.max) return false;
    return !q || [c.name, c.area, c.address, c.sportLabel, ...c.fieldTypes].join(' ').toLowerCase().includes(q);
  });
  if (f.sort === 'price-asc') list.sort((a, b) => a.pricePerHour - b.pricePerHour);
  else if (f.sort === 'price-desc') list.sort((a, b) => b.pricePerHour - a.pricePerHour);
  else if (f.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
  return list;
}

function renderCourtList() {
  const f = S.filters;
  const list = filteredCourts();
  const hasFilters = f.sport !== 'all' || f.area || f.priceId !== 'all' || f.keyword.trim();
  $('#f-sport').innerHTML = [['all', 'Tất cả'], ['football', 'Bóng đá'], ['badminton', 'Cầu lông']]
    .map(([v, l]) => `<button type="button" data-sport="${v}" class="cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${f.sport === v ? 'bg-primary-500 text-white' : 'text-foreground-500 hover:bg-background-200 hover:text-foreground-900'}">${l}</button>`)
    .join('');
  $('#f-count').innerHTML = `<p class="text-xs text-foreground-500">Tìm thấy <span class="font-bold text-foreground-950">${list.length}</span> / ${courts.length} sân</p>${hasFilters ? `<button type="button" data-reset-filters class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-700"><i class="ri-refresh-line text-sm" aria-hidden="true"></i>Xóa bộ lọc</button>` : ''
    }`;
  $('#court-list').innerHTML = list.length
    ? `<div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">${list
      .map((c) => {
        const on = c.slug === S.courtSlug;
        return `<button type="button" data-court="${c.slug}" class="flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${on ? 'border-primary-400 bg-primary-50' : 'border-background-200 bg-white hover:border-primary-300'}">
          <div class="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-background-100"><img src="${esc(c.images[0])}" alt="${esc(c.name)}" loading="lazy" class="h-full w-full object-cover object-top"></div>
          <div class="min-w-0 flex-1">
            <p class="truncate font-heading text-sm font-bold text-foreground-950">${esc(c.name)}</p>
            <p class="mt-0.5 flex items-center gap-1 truncate text-[11px] text-foreground-500"><i class="ri-star-fill text-[10px] text-accent-500" aria-hidden="true"></i><span class="font-semibold text-foreground-800">${c.rating}</span><span>(${c.reviewCount})</span><span class="text-foreground-400">•</span><span class="truncate">P. ${esc(c.area)}</span></p>
            <p class="mt-1 truncate text-xs font-bold text-primary-600">từ ${formatVnd(lowestPrice(c))}/giờ</p>
          </div>
          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-400 bg-white'}">${on ? '<i class="ri-check-line text-xs" aria-hidden="true"></i>' : ''}</span></button>`;
      })
      .join('')}</div>`
    : `<div class="mt-3 rounded-lg border border-dashed border-background-300 bg-background-50 px-4 py-10 text-center"><div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-background-100 text-foreground-400"><i class="ri-search-eye-line text-xl" aria-hidden="true"></i></div><p class="mt-3 text-sm font-semibold text-foreground-900">Không tìm thấy sân phù hợp</p><p class="mt-1 text-xs text-foreground-500">Thử từ khóa khác, hoặc bỏ bớt điều kiện lọc để xem toàn bộ sân.</p><button type="button" data-reset-filters class="mt-4 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100"><i class="ri-refresh-line text-sm" aria-hidden="true"></i>Xóa bộ lọc</button></div>`;
}

function renderCourtAttributes() {
  const el = $('#court-attributes');
  if (!el) return;
  const c = court();
  if (!c) {
    el.innerHTML = '';
    return;
  }
  const isBadminton = c.sport === 'badminton';
  const types = (c.fieldTypes && c.fieldTypes.length > 0) ? c.fieldTypes : (isBadminton ? ['Sân tiêu chuẩn', 'Sân VIP'] : ['Sân 5 người', 'Sân 7 người']);
  const curType = currentFieldType();
  const step = typeof fieldPriceStep === 'function' ? fieldPriceStep(c) : (isBadminton ? 30000 : 140000);

  // So sánh mảng các thứ
  const eqArr = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const sortedWd = [...(S.recurringWeekdays || [])].sort((x, y) => x - y);
  const is246 = eqArr(sortedWd, [1, 3, 5]);
  const is357 = eqArr(sortedWd, [2, 4, 6]);
  const isWeekend = eqArr(sortedWd, [6, 7]);
  const curIsoWd = getIsoWeekday(S.date);
  const isCurrent = eqArr(sortedWd, [curIsoWd]);

  const totalSessions = recurringSessionCount();
  const testSlot = S.startSlot || '18:00';
  const perSessionPrice = slotPrice(c, testSlot);
  // Giá buổi lẻ gốc trước khi giảm 10% (đồng bộ 100% với Backend)
  const singleBaseFee = Math.round(slotRawBasePrice(c, testSlot) / 1000) * 1000;
  const fieldPairLabel = isBadminton
    ? (types.length > 1 ? 'Tiêu chuẩn / VIP' : 'Thảm chuẩn BWF')
    : types.map((t) => t.replace(' người', '')).join(' vs ');

  el.innerHTML = `
    <div class="mt-5 rounded-lg border border-primary-200 bg-primary-50/40 p-4 transition-all">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-primary-200/60 pb-3 mb-4">
        <p class="text-xs font-bold uppercase tracking-wider text-primary-950 flex items-center gap-1.5">
          <i class="ri-equalizer-line text-primary-600 text-sm"></i>Tùy chọn loại sân &amp; Gói đặt
        </p>
        <span class="inline-flex items-center gap-1 rounded bg-primary-100 text-primary-800 px-2 py-0.5 text-[10px] font-bold">
          <i class="ri-sparkling-fill text-amber-500"></i>Tùy biến đa thuộc tính
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <!-- 1. Kích thước / Hạng sân -->
        <div class="rounded-md bg-white p-3.5 border border-background-200 shadow-sm">
          <div class="flex items-center justify-between gap-1 mb-2.5">
            <span class="text-xs font-bold text-foreground-900 flex items-center gap-1">
              <i class="${isBadminton ? 'ri-medal-line' : 'ri-ruler-line'} text-primary-600"></i>${isBadminton ? 'Hạng sân:' : 'Kích thước:'}
            </span>
            <span class="text-[10px] text-foreground-500">${esc(fieldPairLabel)}</span>
          </div>
          <div class="flex flex-wrap gap-2">
            ${types.map((t, idx) => {
              const on = curType === t;
              const extraLabel = idx > 0 ? ` (+${formatVnd(step)}/h)` : '';
              return `<button type="button" data-opt-field-type="${esc(t)}" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${on ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                ${esc(t)}${extraLabel}
              </button>`;
            }).join('')}
          </div>
        </div>

        <!-- 2. Không gian sân -->
        <div class="rounded-md bg-white p-3.5 border border-background-200 shadow-sm">
          <div class="flex items-center justify-between gap-1 mb-2.5">
            <span class="text-xs font-bold text-foreground-900 flex items-center gap-1">
              <i class="ri-sun-cloudy-line text-primary-600"></i>Không gian sân:
            </span>
            <span class="text-[10px] text-foreground-500">${isBadminton ? '100% Trong nhà' : 'Tránh mưa dông'}</span>
          </div>
          <div class="flex flex-wrap gap-2 items-center">
            ${isBadminton ? `
              <div class="inline-flex items-center gap-1.5 rounded-md bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-800 border border-primary-200">
                <i class="ri-home-wifi-line text-primary-600"></i>Trong nhà (Có mái che)
              </div>
            ` : `
              <button type="button" data-opt-space-type="outdoor" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${S.spaceType !== 'indoor' ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                Ngoài trời (Tiêu chuẩn)
              </button>
              <button type="button" data-opt-space-type="indoor" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${S.spaceType === 'indoor' ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                <i class="ri-home-wifi-line mr-0.5"></i>Có mái che (+30k/h)
              </button>
            `}
          </div>
        </div>

        <!-- 3. Hình thức đặt sân -->
        <div class="rounded-md bg-white p-3.5 border border-background-200 shadow-sm">
          <div class="flex items-center justify-between gap-1 mb-2.5">
            <span class="text-xs font-bold text-foreground-900 flex items-center gap-1">
              <i class="ri-calendar-check-line text-primary-600"></i>Hình thức đặt:
            </span>
            <span class="text-[10px] text-foreground-500">Ưu đãi cố định</span>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-opt-booking-type="single" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${S.bookingType !== 'recurring' ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
              Theo buổi
            </button>
            <button type="button" data-opt-booking-type="recurring" class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${S.bookingType === 'recurring' ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
              <i class="ri-repeat-line mr-0.5"></i>Lịch cố định (Giảm 10%)
            </button>
          </div>
        </div>
      </div>

      ${S.bookingType === 'recurring' ? `
        <!-- KHỐI THIẾT LẬP LỊCH CỐ ĐỊNH THỰC TẾ (2-4-6, 3-5-7, CHỌN THỨ, GÓI THÁNG) -->
        <div class="mt-4 rounded-lg border border-primary-200 bg-white p-4 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-background-200 pb-3">
            <div class="flex items-center gap-2">
              <span class="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                <i class="ri-repeat-2-line"></i>
              </span>
              <h4 class="font-heading text-xs font-bold text-foreground-950 uppercase tracking-wide">
                Thiết lập lịch ${isBadminton ? 'chơi' : 'đá'} cố định hằng tuần (Ưu đãi giảm 10% tiền sân)
              </h4>
            </div>
            <span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-primary-700 border border-primary-200">
              <i class="ri-discount-percent-fill text-amber-500"></i>Giảm 10% mỗi buổi
            </span>
          </div>

          <!-- Mẫu lịch phổ biến -->
          <div>
            <label class="block text-xs font-bold text-foreground-900 mb-2">
              1. Chọn nhanh mẫu lịch cố định theo tuần:
            </label>
            <div class="flex flex-wrap gap-2">
              <button type="button" data-rec-preset="2-4-6" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${is246 ? 'bg-primary-50 text-primary-800 border-2 border-primary-600 font-bold' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                <i class="ri-calendar-check-line mr-1 text-primary-600"></i>Thứ 2 - 4 - 6
              </button>
              <button type="button" data-rec-preset="3-5-7" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${is357 ? 'bg-primary-50 text-primary-800 border-2 border-primary-600 font-bold' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                <i class="ri-calendar-check-line mr-1 text-primary-600"></i>Thứ 3 - 5 - 7
              </button>
              <button type="button" data-rec-preset="weekend" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${isWeekend ? 'bg-primary-50 text-primary-800 border-2 border-primary-600 font-bold' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                <i class="ri-cup-line mr-1 text-primary-600"></i>Cuối tuần (T7 - CN)
              </button>
              <button type="button" data-rec-preset="current" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${isCurrent ? 'bg-primary-50 text-primary-800 border-2 border-primary-600 font-bold' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                <i class="ri-time-line mr-1 text-primary-600"></i>Cố định ${WEEKDAY_NAMES[curIsoWd]} hằng tuần
              </button>
            </div>
          </div>

          <!-- Bấm chọn từng ngày -->
          <div>
            <label class="block text-xs font-bold text-foreground-900 mb-2">
              2. Hoặc tùy chỉnh các ngày trong tuần:
            </label>
            <div class="flex flex-wrap gap-2">
              ${[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const on = S.recurringWeekdays.includes(d);
                return `<button type="button" data-rec-toggle-day="${d}" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-all ${on ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                  ${on ? '<i class="ri-check-line mr-1"></i>' : ''}${WEEKDAY_NAMES[d]}
                </button>`;
              }).join('')}
            </div>
          </div>

          <!-- Thời hạn gói cố định -->
          <div>
            <label class="block text-xs font-bold text-foreground-900 mb-2">
              3. Thời hạn gói cố định:
            </label>
            <div class="flex flex-wrap gap-2">
              ${[
                [4, '1 tháng (4 tuần)'],
                [8, '2 tháng (8 tuần)'],
                [12, '3 tháng (12 tuần)'],
              ].map(([w, lbl]) => {
                const on = S.recurringWeeks === w;
                return `<button type="button" data-rec-weeks="${w}" class="cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${on ? 'bg-primary-600 text-white shadow-sm' : 'bg-background-100 text-foreground-700 hover:bg-background-200 border border-background-200'}">
                  ${lbl}
                </button>`;
              }).join('')}
            </div>
          </div>

          <!-- Bảng tóm tắt gói cố định -->
          <div class="mt-2 rounded-lg border border-primary-200 bg-primary-50/60 p-4 text-xs">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-primary-200/60 pb-3">
              <div>
                <span class="font-bold text-foreground-950 text-sm">
                  Lịch cố định: ${S.recurringWeekdays.map((d) => WEEKDAY_NAMES[d]).join(', ')} (${S.recurringWeekdays.length} buổi/tuần)
                </span>
                <p class="text-[11px] text-foreground-600 mt-1">
                  Chu kỳ (${S.duration} phút/buổi): Từ <b>${safeFormatShortDate(S.date)}</b> đến <b>${safeFormatShortDate(calcEndDate(S.date, S.recurringWeeks))}</b> (${totalSessions} buổi)
                </p>
              </div>
              <div class="text-left sm:text-right shrink-0">
                <span class="text-[11px] text-foreground-500">Đơn giá mỗi buổi (${S.duration}p):</span>
                <div>
                  <span class="text-xs text-foreground-400 line-through mr-1">${formatVnd(singleBaseFee)}</span>
                  <span class="font-heading font-bold text-primary-700 text-sm">${formatVnd(perSessionPrice)}/buổi</span>
                </div>
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-foreground-700">
              <span>Được giảm 10% trọn gói: <b class="text-primary-700">-${formatVnd((singleBaseFee - perSessionPrice) * totalSessions)}</b></span>
              <span class="font-bold text-foreground-950">Tổng tiền sân: <span class="font-heading text-base font-bold text-primary-600">${formatVnd(perSessionPrice * totalSessions)}</span> (Cọc 30%: ${formatVnd(Math.round((perSessionPrice * totalSessions) * 0.3 / 1000) * 1000)})</span>
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

let calViewYm = '';

function shiftYm(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function renderCalendarPopover() {
  const pop = $('#date-cal-popover');
  if (!pop) return;
  const minYm = todayIso.slice(0, 7);
  const maxYm = shiftYm(minYm, 11);
  if (!calViewYm || calViewYm < minYm || calViewYm > maxYm) {
    calViewYm = (S.date || todayIso).slice(0, 7);
    if (calViewYm < minYm) calViewYm = minYm;
    if (calViewYm > maxYm) calViewYm = maxYm;
  }
  const [yr, mo] = calViewYm.split('-').map(Number);
  const firstDate = new Date(yr, mo - 1, 1);
  const leadBlanks = (firstDate.getDay() + 6) % 7;
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const canPrev = calViewYm > minYm;
  const canNext = calViewYm < maxYm;

  const cells = [];
  for (let i = 0; i < leadBlanks; i++) cells.push('<span></span>');
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${calViewYm}-${String(d).padStart(2, '0')}`;
    const disabled = iso < todayIso;
    const isSel = iso === S.date;
    const isToday = iso === todayIso;
    const cls = disabled
      ? 'cursor-not-allowed text-foreground-300 opacity-50'
      : isSel
        ? 'cursor-pointer bg-primary-500 text-white font-bold shadow-sm'
        : isToday
          ? 'cursor-pointer border border-primary-500 text-primary-700 font-bold hover:bg-primary-50'
          : 'cursor-pointer text-foreground-900 hover:bg-primary-50 hover:text-primary-700';
    cells.push(`<button type="button" ${disabled ? 'disabled' : `data-cal-pick="${iso}"`} class="flex h-8 w-full items-center justify-center rounded-md text-xs transition-colors ${cls}">${d}</button>`);
  }

  const nextMonthYm = shiftYm(minYm, 1);
  const nextMonthFirst = `${nextMonthYm}-01`;

  pop.innerHTML = `
    <div class="mb-2.5 flex items-center justify-between gap-2">
      <button type="button" data-cal-prev ${canPrev ? '' : 'disabled'} class="flex h-7 w-7 items-center justify-center rounded-md border border-background-200 text-foreground-700 transition-colors ${canPrev ? 'cursor-pointer hover:border-primary-400 hover:text-primary-700' : 'cursor-not-allowed opacity-35'}" aria-label="Tháng trước">
        <i class="ri-arrow-left-s-line text-base" aria-hidden="true"></i>
      </button>
      <p class="font-heading text-xs font-bold text-foreground-950">Tháng ${String(mo).padStart(2, '0')} / ${yr}</p>
      <button type="button" data-cal-next ${canNext ? '' : 'disabled'} class="flex h-7 w-7 items-center justify-center rounded-md border border-background-200 text-foreground-700 transition-colors ${canNext ? 'cursor-pointer hover:border-primary-400 hover:text-primary-700' : 'cursor-not-allowed opacity-35'}" aria-label="Tháng sau">
        <i class="ri-arrow-right-s-line text-base" aria-hidden="true"></i>
      </button>
    </div>
    <div class="mb-1 text-center text-[11px] font-semibold text-foreground-500" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">
      <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span class="text-accent-600">CN</span>
    </div>
    <div class="text-center" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">${cells.join('')}</div>
    <div class="mt-2.5 flex items-center justify-between gap-2 border-t border-background-200 pt-2 text-[11px]">
      <button type="button" data-cal-pick="${todayIso}" class="cursor-pointer font-semibold text-primary-700 hover:underline">Hôm nay</button>
    </div>`;
}

function renderDates() {
  const isBeyondQuick = !quickDates.some((o) => o.iso === S.date);
  const calBtn = $('#date-cal-btn');
  const calLabel = $('#date-cal-label');
  if (calLabel) {
    calLabel.textContent = formatLongDate(S.date);
  }
  if (calBtn) {
    calBtn.className = `inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors focus:outline-none ${isBeyondQuick ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-300 bg-white text-foreground-900 hover:border-primary-400'}`;
  }
  renderCalendarPopover();

  const displayDates = isBeyondQuick
    ? Array.from({ length: 14 }, (_, i) => {
        const base = new Date(`${S.date}T00:00:00`);
        base.setDate(base.getDate() + i);
        const y = base.getFullYear();
        const m = String(base.getMonth() + 1).padStart(2, '0');
        const d = String(base.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${d}`;
        const wd = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][base.getDay()];
        return { iso, weekday: wd, day: d, month: m };
      })
    : quickDates;

  $('#dates').innerHTML = displayDates
    .map((o) => {
      const on = o.iso === S.date;
      return `<button type="button" data-date="${o.iso}" class="cursor-pointer rounded-md border px-2 py-2.5 text-center transition-colors ${on ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-300 bg-white text-foreground-700 hover:border-primary-300'}">
        <span class="block text-[11px] ${on ? 'text-white/85' : 'text-foreground-500'}">${o.weekday}</span><span class="mt-0.5 block font-heading text-base font-bold">${o.day}</span><span class="block text-[11px] ${on ? 'text-white/85' : 'text-foreground-500'}">Th ${o.month}</span></button>`;
    })
    .join('');

  const customNote = $('#date-custom-note');
  if (customNote) {
    const isBeyondQuick = !quickDates.some((o) => o.iso === S.date);
    customNote.innerHTML = isBeyondQuick
      ? `<div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2.5 text-xs text-primary-900">
          <span class="flex items-center gap-2 font-medium"><i class="ri-calendar-check-line text-primary-600" aria-hidden="true"></i>Đang xem lịch cho ngày: <b>${esc(formatLongDate(S.date))}</b></span>
          <button type="button" data-date="${todayIso}" class="cursor-pointer font-bold text-primary-700 underline hover:text-primary-800">Về hôm nay</button>
        </div>`
      : '';
  }

  $('#durations').innerHTML = DURATION_OPTIONS.map(
    (o) => `<button type="button" data-duration="${o.value}" class="cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${S.duration === o.value ? 'bg-primary-600 text-white shadow-sm' : 'text-foreground-600 hover:text-foreground-950'}">${o.label}</button>`,
  ).join('');
  $('#today-note').innerHTML = isTodayIso(S.date)
    ? `<p class="mt-3 flex items-start gap-2 rounded-md border border-background-300 bg-background-100 px-3 py-2 text-xs leading-relaxed text-foreground-700"><i class="ri-information-line mt-0.5 text-primary-500" aria-hidden="true"></i>Hôm nay chỉ đặt được từ khung giờ sắp tới. Các ô đã qua được đánh dấu xám.</p>`
    : '';
}

function buildCourtSessions(c, subCourts) {
  const openMin = timeToMinutes(c.openTime || '05:00');
  const closeMin = timeToMinutes(c.closeTime || '23:00');
  const baseDefs = [
    { id: 'morning', label: 'Sáng', start: Math.min(300, openMin), end: 660 },
    { id: 'afternoon', label: 'Chiều', start: 660, end: 1020 },
    { id: 'evening', label: 'Tối', start: 1020, end: Math.max(1380, closeMin) },
  ];
  const types = (c.fieldTypes && c.fieldTypes.length > 0) ? c.fieldTypes : (c.sport === 'football' ? ['Sân 5 người', 'Sân 7 người'] : ['Sân tiêu chuẩn', 'Sân VIP']);
  const curType = currentFieldType();
  const fIdx = types.indexOf(curType);
  const fStep = typeof fieldPriceStep === 'function' ? fieldPriceStep(c) : (c.sport === 'football' ? 140000 : 30000);
  const bands = getPriceBands(c);
  const minBandPrice = bands.length ? Math.min(...bands.map((b) => Number(b.price) || 0)) : Number(c.pricePerHour || 0);

  return baseDefs
    .map((def) => {
      const sStart = Math.max(openMin, def.start);
      const sEnd = Math.min(closeMin, def.end);
      if (sEnd - sStart < 30) return null;

      const repMin = sStart + Math.floor((sEnd - sStart) / 60) * 30;
      const repSlot = minutesToTime(repMin % 1440);
      let hourPrice = calcCourtPriceForRange(c, repSlot, 60);
      if (fIdx > 0) hourPrice += fStep * fIdx;
      if (S.spaceType === 'indoor' && c.sport === 'football') hourPrice += 30000;
      if (S.bookingType === 'recurring') hourPrice = Math.round((hourPrice * 0.9) / 1000) * 1000;
      else hourPrice = Math.round(hourPrice / 1000) * 1000;

      const band = priceBandAt(c, repSlot);
      const isPeak = Boolean(band?.peak || (band && Number(band.price) > minBandPrice));

      let freeHalfCount = 0;
      const halfSlots = [];
      for (let m = sStart; m + 30 <= sEnd; m += 30) {
        const tStr = minutesToTime(m % 1440);
        halfSlots.push({ min: m, slot: tStr });
        for (const sub of subCourts) {
          if (!isPastSlot(S.date, tStr) && !isHalfBlockBusy(tStr, sub)) {
            freeHalfCount += 1;
          }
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
}

function renderSlots() {
  if (S.step !== 1 || !$('#slots')) return;
  const c = court();
  const metaEl = $('#khung-gio-meta');
  let html = '';
  if (!c) {
    if (metaEl) metaEl.textContent = 'Chọn một sân ở trên để xem lịch trống từng sân con.';
    html = `<div class="rounded-md border border-dashed border-background-300 bg-white px-4 py-10 text-center text-sm text-foreground-500">Chọn một sân ở trên để xem khung giờ trống.</div>`;
  } else if (S.availability.loading) {
    if (metaEl) metaEl.textContent = `${c.name} · Đang tải lịch sân...`;
    html = `<div class="rounded-md border border-background-200 bg-white px-4 py-10 text-center text-sm text-foreground-500">Đang tải lịch sân...</div>`;
  } else {
    const curType = currentFieldType();
    const spaceLabel = c.sport === 'badminton' ? 'Trong nhà' : (S.spaceType === 'indoor' ? 'Có mái che' : 'Ngoài trời');
    if (metaEl) {
      metaEl.textContent = `${c.name} · ${curType} · ${spaceLabel} · ${formatLongDate(S.date)}`;
    }

    const subCourts = subCourtsOf(c);
    const activeSub = currentSubCourt(c);
    const sessions = buildCourtSessions(c, subCourts);

    const selectedSessId = S.startSlot
      ? (sessions.find((ss) => {
          const selM = timeToMinutes(S.startSlot);
          return selM >= ss.start && selM < ss.end;
        })?.id || '')
      : '';
    if (!sessions.some((ss) => ss.id === S.sessionTab)) {
      if (selectedSessId) {
        S.sessionTab = selectedSessId;
      } else {
        const firstAvail = sessions.find((ss) => ss.freeHalfCount > 0);
        S.sessionTab = (firstAvail || sessions[0])?.id || 'morning';
      }
    }
    const activeSess = sessions.find((ss) => ss.id === S.sessionTab) || sessions[0];
    const halfSlots = activeSess ? activeSess.halfSlots : [];
    const selStartMin = S.startSlot ? timeToMinutes(S.startSlot) : null;
    const selEndMin = selStartMin !== null ? selStartMin + S.duration : null;

    const tabsHtml = `<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">${sessions.map((ss) => {
      const onTab = ss.id === S.sessionTab;
      const hasPickedHere = selectedSessId === ss.id;
      return `<button type="button" data-session-tab="${ss.id}" class="cursor-pointer rounded-xl border p-3 text-left transition-all ${onTab ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500/20 shadow-sm' : 'border-background-200 bg-white hover:border-primary-300'}">
        <div class="flex items-center justify-between gap-1.5">
          <div class="flex items-baseline gap-1.5">
            <span class="font-heading text-sm font-bold text-foreground-950">${ss.label}</span>
            <span class="text-xs font-medium text-foreground-500">${ss.startStr}–${ss.endStr}</span>
          </div>
          ${hasPickedHere && !onTab ? `<span class="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800">Đã chọn ${esc(S.startSlot)}</span>` : ''}
        </div>
        <p class="mt-1 text-xs font-bold ${ss.isPeak ? 'text-accent-600' : 'text-primary-600'}">${formatVnd(ss.hourPrice)}/giờ${ss.isPeak ? ' · cao điểm' : ''}</p>
        <p class="mt-0.5 text-[11px] text-foreground-500">${ss.freeLabel}</p>
      </button>`;
    }).join('')}</div>`;

    const gridColsStyle = `display:grid;grid-template-columns:82px repeat(${halfSlots.length},minmax(36px,1fr));gap:6px;align-items:center`;
    const rulerCells = ['<span></span>'];
    for (let i = 0; i < halfSlots.length; ) {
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
        const past = isPastSlot(S.date, slot);
        const occupied = !past && isHalfBlockBusy(slot, subName);
        const isSelected = Boolean(S.startSlot) && activeSub === subName && selStartMin !== null && min >= selStartMin && min < selEndMin;
        const conflict = slotConflictInfo(slot, subName);
        const canStart = !past && !occupied && !conflict.busy;
        const isJustTaken = recentTakenSlots.has(slot);
        const isJustFreed = recentFreedSlots.has(slot);

        if (isSelected) {
          const isStartTile = min === selStartMin;
          return `<button type="button" ${canStart ? `data-slot="${slot}" data-sub-court="${esc(subName)}"` : 'disabled'} title="${esc(`${subName} · ${S.startSlot} - ${endTimeOf(S.startSlot, S.duration)} (${formatVnd(slotPrice(c, S.startSlot))})`)}" class="flex h-10 items-center justify-center rounded-lg border border-primary-600 bg-primary-600 text-white shadow-sm ${canStart ? 'cursor-pointer' : 'cursor-default'}">
            ${isStartTile ? `<span class="text-[11px] font-bold tracking-tight">${slot}</span>` : `<span class="text-[10px] font-medium text-white/60">${slot}</span>`}
          </button>`;
        }
        if (past) {
          return `<span title="${esc(`${subName} · ${slot} đã qua`)}" class="h-10 rounded-lg border border-transparent bg-background-200/70 opacity-60 cursor-not-allowed"></span>`;
        }
        if (occupied) {
          const pulse = isJustTaken ? 'ring-2 ring-accent-500 animate-pulse' : '';
          return `<span title="${esc(`${subName} · ${slot} đã có người đặt`)}" class="h-10 rounded-lg border border-background-300 cursor-not-allowed ${pulse}" style="background-color:rgba(148,163,184,0.12);background-image:repeating-linear-gradient(-45deg,rgba(148,163,184,0.32) 0 4px,transparent 4px 8px)"></span>`;
        }
        if (!canStart) {
          return `<span title="${esc(conflict.reason || `${subName} · ${slot} không đủ ${S.duration} phút`)}" class="h-10 rounded-lg border border-dashed border-background-300 bg-background-50/70 cursor-not-allowed"></span>`;
        }
        const freedCls = isJustFreed ? 'ring-2 ring-emerald-500 bg-emerald-50 animate-bounce' : 'border-background-300 bg-background-50 hover:border-primary-500 hover:bg-primary-50/70';
        return `<button type="button" data-slot="${slot}" data-sub-court="${esc(subName)}" title="${esc(`${subName} · ${slot} - ${endTimeOf(slot, S.duration)} (${formatVnd(slotPrice(c, slot))})`)}" class="group flex h-10 cursor-pointer items-center justify-center rounded-lg border transition-all ${freedCls}">
          <span class="text-[11px] font-semibold text-foreground-700 transition-colors group-hover:text-primary-600">${slot}</span>
        </button>`;
      }).join('');

      return `<div style="${gridColsStyle}">
        <span class="truncate pr-2 text-xs font-bold text-foreground-900">${esc(subName)}</span>
        ${cells}
      </div>`;
    }).join('');

    const legendHtml = `<div class="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-background-200 pt-3 text-[11px] text-foreground-600">
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-4 w-4 shrink-0 rounded border border-background-300 bg-background-50"></span> Trống</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-4 w-4 shrink-0 rounded border border-dashed border-background-300 bg-background-50"></span> Không đủ thời lượng</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-4 w-4 shrink-0 rounded border border-background-300" style="background-color:rgba(148,163,184,0.12);background-image:repeating-linear-gradient(-45deg,rgba(148,163,184,0.32) 0 3px,transparent 3px 6px)"></span> Đã có người đặt</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-4 w-4 shrink-0 rounded border border-transparent bg-background-200/70 opacity-60"></span> Đã qua</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-4 w-4 shrink-0 rounded bg-primary-600"></span> Bạn đang chọn</span>
    </div>`;

    html = `${tabsHtml}
      <div class="mt-3 rounded-xl border border-background-200 bg-white p-3.5 sm:p-4">
        <div class="overflow-x-auto pb-1">
          <div class="space-y-2.5" style="min-width:540px">
            <div style="${gridColsStyle}">${rulerCells.join('')}</div>
            ${rowsHtml}
          </div>
        </div>
        ${legendHtml}
      </div>`;
  }
  $('#slots').innerHTML = html;
  $('#selection').innerHTML =
    c && S.startSlot
      ? `<div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary-200 bg-white px-3.5 py-2.5"><p class="text-sm text-foreground-700">Đã chọn <span class="font-semibold text-primary-700">${esc(currentSubCourt(c))}</span> · <span class="font-semibold text-foreground-950">${formatTimeRange(S.startSlot, S.duration)} (${S.duration} phút)</span></p><p class="font-heading text-base font-bold text-primary-600">${formatVnd(courtPrice())}</p></div>`
      : '';
}

// ======================= BƯỚC 2 =======================
function fieldError(key) {
  return S.fieldErrors[key] ? `<p class="mt-1 flex items-center gap-1 text-xs text-accent-700"><i class="ri-error-warning-line" aria-hidden="true"></i>${esc(S.fieldErrors[key])}</p>` : '';
}
function inputCls(key) {
  return `w-full rounded-md border bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:outline-none ${S.fieldErrors[key] ? 'border-accent-400' : 'border-background-300 focus:border-primary-400'}`;
}

const VAR_SWATCH_MAP = [
  ['xanh neon', '#22c55e'],
  ['xanh dương', '#3b82f6'],
  ['xanh lá', '#16a34a'],
  ['xanh', '#10b981'],
  ['cam', '#f97316'],
  ['đỏ', '#ef4444'],
  ['vàng', '#eab308'],
  ['tím', '#8b5cf6'],
  ['hồng', '#ec4899'],
  ['đen', '#1e293b'],
  ['trắng', '#f8fafc'],
  ['xám', '#64748b'],
];
function swatchColorFor(val) {
  const lower = String(val || '').toLowerCase();
  const hit = VAR_SWATCH_MAP.find(([k]) => lower.includes(k));
  return hit ? hit[1] : '';
}

/** Hộp thoại Pop-up chọn phân loại biến thể đa thuộc tính (Ma trận 2 trục + Swatch + Quick Pack) */
function openVariantModal(serviceId) {
  const s = currentServices().find((x) => x.id === serviceId);
  if (!s || !s.variants || s.variants.length === 0 || !allowVariantsForCurrentCourt()) return;

  const tempQty = {};
  s.variants.forEach((v) => {
    tempQty[v.id] = getVarQty(v.id);
  });

  const schema = Array.isArray(s.attributesSchema) ? s.attributesSchema : [];
  const firstAttr = schema[0] || null;
  const secondAttr = schema[1] || null;
  let activeFilter1 = 'all';
  let activeFilter2 = 'all';

  const matchesOpt = (v, opt) => {
    if (!v.attributes || typeof v.attributes !== 'object') return false;
    return Object.values(v.attributes).some((val) => val === opt || String(val).includes(opt));
  };
  const countForAttr = (opt, otherVal = 'all') => s.variants.filter((v) => matchesOpt(v, opt) && (otherVal === 'all' || matchesOpt(v, otherVal))).length;

  const validOpts1 = firstAttr && Array.isArray(firstAttr.options)
    ? firstAttr.options.filter((opt) => countForAttr(opt) > 0)
    : [];
  const validOpts2 = secondAttr && Array.isArray(secondAttr.options)
    ? secondAttr.options.filter((opt) => countForAttr(opt) > 0)
    : [];

  const packStep = s.category === 'rental' ? 5 : 6;
  const packLabel = s.category === 'rental' ? '+5 bộ' : '+6 (1 lốc)';

  const modalInstance = openModal({
    size: 'max-w-lg',
    html: `<div id="modal-var-body"></div>`,
    dismissible: true,
  });

  const renderModalContent = () => {
    const totalSelectedQty = Object.values(tempQty).reduce((a, b) => a + b, 0);
    const totalSelectedMoney = s.variants.reduce((sum, v) => sum + (tempQty[v.id] || 0) * v.price, 0);

    const filteredVariants = s.variants.filter((v) => {
      if (activeFilter1 !== 'all' && !matchesOpt(v, activeFilter1)) return false;
      if (activeFilter2 !== 'all' && !matchesOpt(v, activeFilter2)) return false;
      return true;
    });

    const body = modalInstance.el.querySelector('#modal-var-body');
    if (!body) return;

    const chosenSummary = s.variants
      .filter((v) => (tempQty[v.id] || 0) > 0)
      .map((v) => `<span class="inline-flex items-center gap-1 rounded bg-primary-100 px-2 py-0.5 text-[11px] font-bold text-primary-900">${esc(v.name)} <span class="font-mono">×${tempQty[v.id]}</span></span>`)
      .join(' ');

    body.innerHTML = `
      <div class="p-5 md:p-6">
        <div class="flex items-start justify-between gap-3 border-b border-background-200 pb-3.5">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="inline-flex items-center justify-center h-7 w-7 rounded-md bg-primary-100 text-primary-700 text-sm"><i class="ri-apps-2-line"></i></span>
              <h3 class="font-heading text-lg font-bold text-foreground-950">${esc(s.name)}</h3>
              <span class="rounded bg-background-100 px-2 py-0.5 text-[10px] font-bold text-foreground-600">${s.variants.length} phân loại</span>
            </div>
            <p class="mt-1 text-xs text-foreground-500">
              Chọn tổ hợp thuộc tính và số lượng phù hợp. Có thể phối hợp nhiều phân loại trong cùng một đơn.
            </p>
          </div>
          <button type="button" data-modal-close class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-background-200 bg-white text-foreground-500 hover:bg-background-100 hover:text-foreground-900 transition-colors cursor-pointer" aria-label="Đóng">
            <i class="ri-close-line text-lg"></i>
          </button>
        </div>

        ${validOpts1.length > 1 ? `
          <div class="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" style="scrollbar-width:none">
            <span class="text-foreground-500 font-semibold shrink-0 mr-1">${esc(firstAttr.name)}:</span>
            <button type="button" data-filter-attr="1:all" class="cursor-pointer whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${activeFilter1 === 'all' ? 'bg-primary-600 text-white' : 'bg-background-100 text-foreground-700 hover:bg-background-200'}">Tất cả (${s.variants.length})</button>
            ${validOpts1.map((opt) => {
              const sw = swatchColorFor(opt);
              return `<button type="button" data-filter-attr="1:${esc(opt)}" class="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${activeFilter1 === opt ? 'bg-primary-600 text-white' : 'bg-background-100 text-foreground-700 hover:bg-background-200'}">${sw ? `<span class="h-2.5 w-2.5 rounded-full border border-black/15" style="background:${sw}"></span>` : ''}${esc(opt)}</button>`;
            }).join('')}
          </div>
        ` : ''}

        ${validOpts2.length > 1 ? `
          <div class="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" style="scrollbar-width:none">
            <span class="text-foreground-500 font-semibold shrink-0 mr-1">${esc(secondAttr.name)}:</span>
            <button type="button" data-filter-attr="2:all" class="cursor-pointer whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${activeFilter2 === 'all' ? 'bg-primary-600 text-white' : 'bg-background-100 text-foreground-700 hover:bg-background-200'}">Tất cả</button>
            ${validOpts2.map((opt) => `
              <button type="button" data-filter-attr="2:${esc(opt)}" class="cursor-pointer whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${activeFilter2 === opt ? 'bg-primary-600 text-white' : 'bg-background-100 text-foreground-700 hover:bg-background-200'}">${esc(opt)}</button>
            `).join('')}
          </div>
        ` : ''}

        <div class="mt-3.5 space-y-2 min-h-[160px] max-h-[46vh] overflow-y-auto pr-1">
          ${filteredVariants.length === 0 ? `
            <div class="py-10 text-center text-xs text-foreground-400 flex flex-col items-center justify-center">
              <i class="ri-inbox-line text-3xl text-foreground-300 mb-2"></i>
              <span>Không có phân loại nào khớp bộ lọc đã chọn.</span>
            </div>
          ` : filteredVariants.map((v) => {
      const qty = tempQty[v.id] || 0;
      const on = qty > 0;
      const stockNum = Number(v.stock) || 0;
      const outOfStock = stockNum <= 0;
      const attrLabels = v.attributes && typeof v.attributes === 'object'
        ? Object.entries(v.attributes).map(([k, val]) => {
          const sw = swatchColorFor(val);
          return `<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] font-medium text-foreground-700">${sw ? `<span class="h-2 w-2 rounded-full border border-black/15" style="background:${sw}"></span>` : ''}${esc(k)}: <b class="text-foreground-900">${esc(val)}</b></span>`;
        }).join(' ')
        : '';

      return `
              <div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${outOfStock ? 'border-background-200 bg-background-100/60 opacity-60' : on ? 'border-primary-400 bg-primary-50/60' : 'border-background-200 bg-white hover:border-background-300'}">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <p class="font-bold text-sm text-foreground-950">${esc(v.name)}</p>
                    ${v.sku ? `<span class="text-[10px] font-mono text-foreground-400 bg-background-100 px-1 rounded">${esc(v.sku)}</span>` : ''}
                  </div>
                  ${attrLabels ? `<div class="flex flex-wrap items-center gap-1.5 mt-1">${attrLabels}</div>` : ''}
                  <div class="flex items-center gap-2 mt-1.5 text-xs">
                    <span class="font-extrabold text-primary-700 text-sm">${formatVnd(v.price)}</span>
                    <span class="text-foreground-300">•</span>
                    <span class="${outOfStock ? 'text-accent-700 font-bold' : stockNum <= 5 ? 'text-accent-600 font-bold' : 'text-foreground-500'}">${outOfStock ? 'Tạm hết hàng' : `Còn ${stockNum} ${esc(s.unit || 'món')}`}</span>
                  </div>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  ${!outOfStock && stockNum >= packStep ? `<button type="button" data-m-var="${esc(v.id)}" data-m-delta="${packStep}" class="cursor-pointer rounded border border-primary-200 bg-primary-50 px-2 py-1 text-[11px] font-bold text-primary-700 hover:bg-primary-100 transition-colors" title="Thêm nhanh ${packStep}">${packLabel}</button>` : ''}
                  <div class="flex items-center gap-1 bg-background-100 p-1 rounded-md border border-background-200">
                    <button type="button" data-m-var="${esc(v.id)}" data-m-delta="-1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300 bg-white text-xs font-bold text-foreground-800 hover:bg-background-50 transition-colors ${qty <= 0 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}" ${qty <= 0 ? 'disabled' : ''}>-</button>
                    <input type="number" min="0" max="${stockNum}" data-m-input="${esc(v.id)}" value="${qty}" aria-label="Số lượng ${esc(v.name)}" class="w-11 rounded border border-background-300 bg-white px-1 py-1 text-center font-bold text-sm ${on ? 'text-primary-800' : 'text-foreground-700'} focus:border-primary-400 focus:outline-none">
                    <button type="button" data-m-var="${esc(v.id)}" data-m-delta="1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300 bg-white text-xs font-bold text-foreground-800 hover:bg-background-50 transition-colors ${outOfStock || qty >= stockNum ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}" ${outOfStock || qty >= stockNum ? 'disabled' : ''}>+</button>
                  </div>
                </div>
              </div>
            `;
    }).join('')}
        </div>

        ${chosenSummary ? `<div class="mt-3 flex flex-wrap items-center gap-1.5 rounded-md border border-primary-200/70 bg-primary-50/40 px-2.5 py-2"><span class="text-[11px] font-semibold text-foreground-600">Đang chọn:</span>${chosenSummary}</div>` : ''}

        <div class="mt-4 pt-3.5 border-t border-background-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xs text-foreground-500 block">Tổng cộng:</span>
              ${totalSelectedQty > 0 ? `<button type="button" data-m-reset class="cursor-pointer text-[11px] font-semibold text-accent-600 hover:underline">Bỏ chọn hết</button>` : ''}
            </div>
            <div class="flex items-baseline gap-1.5 mt-0.5">
              <span class="font-heading text-lg font-extrabold text-primary-700">${formatVnd(totalSelectedMoney)}</span>
              <span class="text-xs font-semibold text-foreground-700">(${totalSelectedQty} ${esc(s.unit || 'món')})</span>
            </div>
          </div>
          <div class="flex items-center gap-2 ml-auto">
            <button type="button" data-modal-cancel class="cursor-pointer rounded-md border border-background-300 bg-white px-3.5 py-2 text-xs font-semibold text-foreground-700 hover:bg-background-100 transition-colors">Hủy</button>
            <button type="button" data-modal-apply class="cursor-pointer inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700 transition-colors shadow-xs">
              <i class="ri-check-line text-sm"></i>Áp dụng vào đơn
            </button>
          </div>
        </div>
      </div>
    `;
  };

  renderModalContent();

  modalInstance.el.addEventListener('click', (ev) => {
    const t = ev.target;
    if (t.closest('[data-modal-close]') || t.closest('[data-modal-cancel]')) {
      return modalInstance.close();
    }
    const filterBtn = t.closest('[data-filter-attr]');
    if (filterBtn) {
      const val = filterBtn.dataset.filterAttr || '';
      if (val.startsWith('2:')) activeFilter2 = val.slice(2);
      else if (val.startsWith('1:')) activeFilter1 = val.slice(2);
      else activeFilter1 = val;
      return renderModalContent();
    }
    if (t.closest('[data-m-reset]')) {
      s.variants.forEach((v) => {
        tempQty[v.id] = 0;
      });
      return renderModalContent();
    }
    const qtyBtn = t.closest('[data-m-var]');
    if (qtyBtn) {
      const vid = qtyBtn.dataset.mVar;
      const delta = Number(qtyBtn.dataset.mDelta) || 0;
      const v = s.variants.find((v0) => v0.id === vid);
      const cur = tempQty[vid] || 0;
      const maxStock = v ? Math.max(0, Number(v.stock) || 0) : 99;
      const next = Math.max(0, Math.min(maxStock, cur + delta));
      tempQty[vid] = next;
      return renderModalContent();
    }
    if (t.closest('[data-modal-apply]')) {
      S.extras = S.extras.filter((x) => (typeof x === 'string' ? x !== s.id : x.id !== s.id));
      s.variants.forEach((v) => {
        const qty = tempQty[v.id] || 0;
        if (qty > 0) {
          S.extras.push({
            id: s.id,
            variantId: v.id,
            sku: v.sku,
            label: s.name,
            variantName: v.name,
            price: v.price,
            quantity: qty,
          });
        }
      });
      saveDraft();
      modalInstance.close();
      renderStep2();
      renderSummary();
      revalidatePromo();
    }
  });

  modalInstance.el.addEventListener('change', (ev) => {
    const inp = ev.target.closest('[data-m-input]');
    if (!inp) return;
    const vid = inp.dataset.mInput;
    const v = s.variants.find((v0) => v0.id === vid);
    const maxStock = v && v.stock > 0 ? Number(v.stock) : 0;
    let val = parseInt(inp.value, 10);
    if (isNaN(val)) {
      val = 0;
    } else if (val < 0) {
      val = 0;
      toast('Số lượng không được âm, đã tự động đặt về 0.', 'error');
    } else if (val > maxStock) {
      val = maxStock;
      toast(`Số lượng tối đa còn ${maxStock} ${s.unit || 'món'} trong kho.`, 'info');
    }
    tempQty[vid] = val;
    renderModalContent();
  });
}

function renderStep2() {
  const f = S.form;
  const loggedIn = !!PAGE.contact;
  $('#step-body').innerHTML = `
    ${rebookBannerHtml()}
    <h2 class="font-heading text-lg font-bold text-foreground-950">Thông tin người đặt</h2>
    <p class="mt-1 text-sm text-foreground-600">Chỉ cần họ tên và số điện thoại. Không cần tạo tài khoản vẫn đặt được sân.</p>
    ${!loggedIn ? `
      <div class="mt-3 flex items-center justify-between gap-3 rounded-md border border-primary-200 bg-primary-50 px-3.5 py-2.5 text-xs text-primary-900">
        <span class="flex items-center gap-2"><i class="ri-user-line text-sm text-primary-600" aria-hidden="true"></i>Đã có tài khoản? Đăng nhập để tự động điền thông tin và lưu lịch sử đặt sân.</span>
        <a href="${url('/dang-nhap?redirect=' + encodeURIComponent(window.location.pathname + window.location.search))}" data-login-now class="font-bold text-primary-700 underline hover:text-primary-800">Đăng nhập</a>
      </div>
    ` : ''}
    <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="min-w-0"><label for="b-name" class="mb-1.5 block text-sm font-medium text-foreground-800">Họ và tên <span class="text-accent-600">*</span></label><input id="b-name" data-form="name" type="text" maxlength="50" value="${esc(f.name)}" placeholder="Nguyễn Minh Quân" class="${inputCls('name')}">${fieldError('name')}</div>
      <div class="min-w-0"><label for="b-phone" class="mb-1.5 block text-sm font-medium text-foreground-800">Số điện thoại <span class="text-accent-600">*</span></label><input id="b-phone" data-form="phone" type="tel" inputmode="numeric" maxlength="12" value="${esc(f.phone)}" placeholder="0912345678" class="${inputCls('phone')}">${fieldError('phone') || '<p class="mt-1 text-xs text-foreground-400">10 số, bắt đầu bằng 0. Chủ sân gọi xác nhận theo số này.</p>'}</div>
      <div class="min-w-0 sm:col-span-2"><label for="b-email" class="mb-1.5 block text-sm font-medium text-foreground-800">Email nhận thông tin đặt sân <span class="text-accent-600">*</span></label><input id="b-email" data-form="email" type="email" required value="${esc(f.email)}" placeholder="minhquan@gmail.com" class="${inputCls('email')}">${fieldError('email') || '<p class="mt-1 text-xs text-foreground-400">Bắt buộc. Thông tin đơn đặt sân và vé điện tử QR sẽ được gửi về email này.</p>'}</div>
    </div>
    ${(() => {
      const svcList = currentServices();
      const allowVars = allowVariantsForCurrentCourt();
      if (!svcList.length) return '';
      return `<div class="mt-5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <p class="text-sm font-bold text-foreground-900 flex items-center gap-1.5"><i class="ri-shopping-basket-line text-primary-600"></i>Dịch vụ &amp; Đồ thuê tại sân</p>
          <p class="mt-0.5 text-xs text-foreground-500">Chọn nhanh trực tiếp hoặc bấm phân loại để phối hợp nhiều tùy chọn.</p>
        </div>
        ${extrasTotal() > 0 ? `<span class="rounded bg-primary-100 text-primary-800 px-2.5 py-0.5 text-xs font-bold">+${formatVnd(extrasTotal())}</span>` : ''}
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        ${svcList.map((s) => {
    const hasVars = allowVars && s.hasVariants && Array.isArray(s.variants) && s.variants.length > 0;
    const totalQty = getServiceTotalQty(s.id);
    const totalPrice = getServiceTotalPrice(s.id);
    const isSelected = totalQty > 0;
    const prices = hasVars ? s.variants.map((v) => v.price) : [s.price];
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceLabel = hasVars && maxPrice > minPrice ? `${formatVnd(minPrice)} – ${formatVnd(maxPrice)}` : formatVnd(minPrice);
    const selVars = hasVars ? getServiceSelectedVariants(s.id) : [];
    const inlineChipsMode = hasVars && s.variants.length <= 3;

    let footerControlHtml = '';
    if (hasVars && inlineChipsMode) {
      footerControlHtml = `
        <div class="mt-2.5 pt-2.5 border-t border-background-200/80 space-y-2">
          <div class="flex flex-wrap gap-1.5">
            ${s.variants.map((v) => {
              const vq = getVarQty(v.id);
              const out = (Number(v.stock) || 0) <= 0;
              if (vq > 0) {
                return `<div class="inline-flex items-center gap-1 rounded-md border border-primary-500 bg-primary-50 px-2 py-1 text-[11px] font-bold text-primary-900">
                  <span class="truncate max-w-[115px]" title="${esc(v.name)}">${esc(v.name)}</span>
                  <button type="button" data-var-qty="${esc(v.id)}" data-sid="${esc(s.id)}" data-delta="-1" class="ml-1 flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white text-foreground-800 border border-primary-300 hover:bg-background-100">-</button>
                  <span class="min-w-[14px] text-center font-mono">${vq}</span>
                  <button type="button" data-var-qty="${esc(v.id)}" data-sid="${esc(s.id)}" data-delta="1" class="flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white text-foreground-800 border border-primary-300 hover:bg-background-100">+</button>
                </div>`;
              }
              return `<button type="button" ${out ? 'disabled' : ''} data-var-qty="${esc(v.id)}" data-sid="${esc(s.id)}" data-delta="1" class="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${out ? 'cursor-not-allowed border-background-200 bg-background-100 text-foreground-400 line-through' : 'cursor-pointer border-background-300 bg-background-50 text-foreground-800 hover:border-primary-400 hover:text-primary-700'}">
                <span>${esc(v.name)}</span>${v.price !== minPrice ? `<span class="font-bold text-primary-700">${Math.round(v.price / 1000)}K</span>` : ''}
              </button>`;
            }).join('')}
          </div>
          <div class="flex items-center justify-between text-[11px]">
            <button type="button" data-open-variants="${esc(s.id)}" class="cursor-pointer font-semibold text-primary-700 hover:underline"><i class="ri-sliders-horizontal mr-1"></i>Xem chi tiết &amp; chọn nhiều</button>
            ${isSelected ? `<button type="button" data-clear-service="${esc(s.id)}" class="cursor-pointer text-foreground-400 hover:text-accent-600 font-medium">Bỏ chọn</button>` : ''}
          </div>
        </div>`;
    } else if (hasVars) {
      const schemaHint = Array.isArray(s.attributesSchema) && s.attributesSchema.length > 0
        ? s.attributesSchema.map((a) => `${a.name}`).join(' · ')
        : `${s.variants.length} phân loại`;
      footerControlHtml = `
        <div class="mt-2.5 pt-2.5 border-t border-background-200/80 text-xs">
          ${isSelected ? `
            <div class="flex flex-wrap gap-1.5 mb-2">
              ${selVars.map((sv) => `
                <div class="inline-flex items-center gap-1 rounded-md border border-primary-400 bg-primary-50 px-2 py-1 text-[11px] font-bold text-primary-900">
                  <span class="truncate max-w-[130px]">${esc(sv.variantName)}</span>
                  <button type="button" data-var-qty="${esc(sv.variantId)}" data-sid="${esc(s.id)}" data-delta="-1" class="ml-1 flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white border border-primary-300">-</button>
                  <span class="min-w-[14px] text-center font-mono">${sv.quantity}</span>
                  <button type="button" data-var-qty="${esc(sv.variantId)}" data-sid="${esc(s.id)}" data-delta="1" class="flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-white border border-primary-300">+</button>
                </div>`).join('')}
            </div>
            <div class="flex items-center justify-between text-[11px]">
              <button type="button" data-open-variants="${esc(s.id)}" class="cursor-pointer font-bold text-primary-700 hover:underline inline-flex items-center gap-1"><i class="ri-edit-line"></i>Thêm / Đổi phân loại</button>
              <button type="button" data-clear-service="${esc(s.id)}" class="cursor-pointer text-foreground-400 hover:text-accent-600">Bỏ chọn</button>
            </div>
          ` : `
            <div class="flex items-center justify-between gap-2">
              <span class="text-foreground-500 text-[11px] truncate">${esc(schemaHint)}</span>
              <button type="button" data-open-variants="${esc(s.id)}" class="cursor-pointer inline-flex shrink-0 items-center gap-1 rounded-md border border-primary-500 bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700 hover:bg-primary-100 transition-colors">
                <i class="ri-apps-2-add-line"></i>Chọn phân loại
              </button>
            </div>
          `}
        </div>`;
    } else {
      footerControlHtml = `
        <div class="mt-2.5 pt-2.5 border-t border-background-200/80 flex items-center justify-between text-xs">
          <span class="text-[11px] ${s.stock <= 0 ? 'text-accent-700 font-bold' : 'text-foreground-500'}">${s.stock <= 0 ? 'Tạm hết hàng' : `Sẵn có ${s.stock} ${esc(s.unit || 'món')}`}</span>
          ${isSelected ? `
            <div class="flex items-center gap-1.5">
              <button type="button" data-extra-simple-qty="${esc(s.id)}" data-delta="-1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300 bg-white font-bold hover:bg-background-100 transition-colors cursor-pointer">-</button>
              <input type="number" min="1" max="${s.stock > 0 ? s.stock : 999}" data-simple-qty-input="${esc(s.id)}" value="${getSimpleQty(s.id)}" aria-label="Số lượng ${esc(s.name)}" class="w-11 rounded border border-background-300 bg-white px-1 py-0.5 text-center font-bold text-xs text-foreground-950 focus:border-primary-400 focus:outline-none">
              <button type="button" data-extra-simple-qty="${esc(s.id)}" data-delta="1" class="flex h-7 w-7 items-center justify-center rounded border border-background-300 bg-white font-bold hover:bg-background-100 transition-colors cursor-pointer">+</button>
            </div>
          ` : `
            <button type="button" ${s.stock <= 0 ? 'disabled' : ''} data-simple-add="${esc(s.id)}" class="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${s.stock <= 0 ? 'cursor-not-allowed border-background-200 bg-background-100 text-foreground-400' : 'cursor-pointer border-primary-500 bg-primary-50 text-primary-700 hover:bg-primary-100'}">
              <i class="ri-add-line"></i>Thêm
            </button>
          `}
        </div>`;
    }

    return `
            <div class="flex flex-col justify-between rounded-lg border p-3.5 transition-all ${isSelected ? 'border-primary-400 bg-primary-50/40 shadow-xs' : 'border-background-300 bg-white hover:border-primary-300'}">
              <div class="flex items-start justify-between gap-2.5 ${hasVars ? 'cursor-pointer' : ''}" ${hasVars ? `data-open-variants="${esc(s.id)}"` : ''}>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <p class="font-bold text-sm text-foreground-950">${esc(s.name)}</p>
                    ${hasVars ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-100 text-primary-800">${s.variants.length} loại</span>` : ''}
                  </div>
                </div>
                <div class="text-right shrink-0">
                  ${isSelected ? `
                    <span class="block text-xs font-extrabold text-primary-700">${formatVnd(totalPrice)}</span>
                    <span class="block text-[10px] font-semibold text-primary-800">${totalQty} ${esc(s.unit || 'món')}</span>
                  ` : `
                    <span class="block text-xs font-bold text-foreground-800">${priceLabel}</span>
                    <span class="block text-[10px] text-foreground-400">/${esc(s.unit || 'món')}</span>
                  `}
                </div>
              </div>
              ${footerControlHtml}
            </div>
          `;
  }).join('')}
      </div>
    </div>`;
    })()}
    <div class="mt-5" id="promo-box"></div>
    <div class="mt-5">
      <p class="mb-2 text-sm font-medium text-foreground-800">Hình thức thanh toán sau khi chủ sân duyệt</p>
      <div id="step2-paymode">${renderPaymentModeCards(total(), S.depositMode === 'full')}</div>
    </div>
    <div class="mt-5"><label for="b-note" class="mb-1.5 block text-sm font-medium text-foreground-800">Ghi chú cho chủ sân</label><textarea id="b-note" data-form="note" rows="3" maxlength="500" placeholder="Ví dụ: đội mình 7 người, cần thêm 10 áo bib..." class="w-full rounded-md border border-background-300 bg-white px-3 py-2.5 text-sm text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">${esc(f.note)}</textarea><p class="mt-1 text-right text-xs text-foreground-400" data-note-count>${f.note.length}/500</p></div>
    <div id="b-agree-wrap" class="mt-2">
      <label class="flex cursor-pointer items-start gap-2.5 rounded-md border ${S.fieldErrors.agree ? 'border-accent-400 bg-accent-50' : 'border-background-200 bg-background-50'} px-3.5 py-3"><input type="checkbox" data-agree ${S.agree ? 'checked' : ''} class="mt-0.5 h-4 w-4 cursor-pointer accent-primary-500"><span class="text-xs leading-relaxed text-foreground-600">Tôi đồng ý với chính sách hủy sân: chỉ hủy và hoàn 100% tiền cọc khi còn cách giờ chơi từ ${CANCEL_CUTOFF_HOURS} giờ trở lên. Trong ${CANCEL_CUTOFF_HOURS} giờ cuối, nút hủy sẽ khóa và tôi liên hệ hotline để chủ sân hỗ trợ. Lỗi từ phía sân hoàn 100%.</span></label>
      ${fieldError('agree')}
    </div>`;
  renderPromo();
}

function renderPromo() {
  const box = $('#promo-box');
  if (!box) return;
  const count = S.appliedPromos.length;
  const totalDisc = discount();
  box.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-sm font-medium text-foreground-800">Mã giảm giá</p>
        ${count > 0 ? `<span class="rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-bold text-primary-800">Đã áp ${count} mã${totalDisc > 0 ? ` &bull; -${formatVnd(totalDisc)}` : ''}</span>` : ''}
      </div>
      <button type="button" data-open-voucher-modal class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-primary-700 transition-colors hover:text-primary-800 hover:underline"><i class="ri-coupon-3-line text-sm" aria-hidden="true"></i>Xem tất cả mã đang chạy</button>
    </div>
    <p class="mt-0.5 text-xs text-foreground-500">Nhập mã ưu đãi hoặc chọn từ danh sách voucher — có thể áp dụng nhiều mã cùng lúc.</p>
    ${count > 0 ? `
      <div class="mt-2.5 space-y-2">
        ${S.appliedPromos.map((entry) => `
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5">
            <div class="min-w-0 flex-1">
              <p class="flex flex-wrap items-center gap-1.5 text-sm font-bold text-primary-900">
                <i class="ri-coupon-3-fill" aria-hidden="true"></i>${esc(entry.promotion.code)}
                <span class="rounded bg-primary-200 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">Đang áp dụng</span>
              </p>
              <p class="mt-0.5 text-[11px] text-primary-800 break-words">${esc(describeDiscount(entry.promotion))}</p>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="whitespace-nowrap text-sm font-extrabold text-accent-700">-${formatVnd(entry.discount)}</span>
              <button type="button" data-remove-promo="${esc(entry.promotion.code)}" class="cursor-pointer whitespace-nowrap text-[11px] font-semibold text-foreground-600 underline transition-colors hover:text-accent-700">Bỏ mã</button>
            </div>
          </div>
        `).join('')}
        ${count > 1 ? `
          <div class="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <span class="font-medium text-primary-800">Tổng tiết kiệm từ ${count} mã: <b class="text-accent-700">-${formatVnd(totalDisc)}</b></span>
            <button type="button" data-clear-promos class="cursor-pointer text-[11px] font-semibold text-foreground-500 underline transition-colors hover:text-accent-700">Bỏ tất cả mã</button>
          </div>
        ` : ''}
      </div>
    ` : ''}
    <div class="mt-2.5 flex flex-col gap-2 sm:flex-row">
      <div class="relative flex-1">
        <input type="text" id="promo-input" value="${esc(S.promoCode)}" maxlength="16" placeholder="${count > 0 ? 'Nhập thêm mã khác (vd: BMT20)' : 'Nhập mã, ví dụ BMT20'}" aria-label="Mã giảm giá" class="w-full min-w-0 rounded-md border border-background-300 bg-white px-3 py-2.5 font-mono text-sm font-semibold uppercase tracking-wider text-foreground-950 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none">
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-apply-promo class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-background-300 disabled:text-foreground-500"><i class="ri-price-tag-3-line" aria-hidden="true"></i>Áp dụng</button>
        <button type="button" data-open-voucher-modal class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100 hover:border-primary-400"><i class="ri-coupon-3-line" aria-hidden="true"></i>${count > 0 ? 'Chọn thêm mã' : 'Chọn voucher'}</button>
      </div>
    </div>
    ${S.promoError ? `<p class="mt-1.5 flex items-start gap-1 text-xs text-accent-700"><i class="ri-error-warning-line mt-0.5" aria-hidden="true"></i>${esc(S.promoError)}</p>` : ''}`;
  const payModeWrap = $('#step2-paymode');
  if (payModeWrap) payModeWrap.innerHTML = renderPaymentModeCards(total(), S.depositMode === 'full');
}

function formatVoucherCountdown(expiresAt) {
  if (!expiresAt) return '';
  const exp = new Date(expiresAt).getTime();
  const now = Date.now();
  const diff = exp - now;
  if (isNaN(exp) || diff <= 0) return 'Đã hết hạn';
  const totalSecs = Math.floor(diff / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return `${days} ngày ${remH}h ${mins}m`;
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

let voucherModalTab = 'all';

async function openVoucherModal() {
  let promos = PAGE.promotions;
  if (!promos || !promos.length) {
    try {
      promos = await api('booking', 'promotions');
      PAGE.promotions = promos;
    } catch (e) {
      promos = [];
    }
  }

  const orderTotal = subtotal();
  const c = court();
  const currentSlot = S.startSlot;
  const currentDate = S.date;

  // Đánh giá từng voucher theo điều kiện của đơn hiện tại
  const evaluated = (promos || []).map((p) => {
    let eligible = true;
    let reason = '';
    let discountAmount = 0;

    // 1. Kiểm tra hạn sử dụng cá nhân & giới hạn chủ sân
    const expTs = p.expiresAt ? new Date(p.expiresAt).getTime() : NaN;
    if (!Number.isNaN(expTs) && expTs <= Date.now()) {
      eligible = false;
      reason = 'Mã voucher này đã hết hạn sử dụng.';
    } else if (p.ownerId && c?.ownerId && Number(p.ownerId) !== Number(c.ownerId)) {
      eligible = false;
      reason = `Chỉ áp dụng cho các sân thuộc cơ sở "${p.ownerName || 'Chủ sân khác'}"`;
    } else if (!currentSlot) {
      if (p.minOrder > 0) {
        eligible = false;
        reason = `Đơn tối thiểu ${formatVnd(p.minOrder)} (Vui lòng chọn khung giờ để tính tiền đơn)`;
      } else {
        eligible = true;
        reason = '';
      }
    } else {
      const ctx = {
        date: currentDate,
        startSlot: currentSlot,
        orderTotal,
        usedCount: 0,
      };
      const check = checkPromotion(p, ctx);
      if (!check.ok) {
        eligible = false;
        if (p.minOrder > 0 && orderTotal < p.minOrder) {
          const needed = p.minOrder - orderTotal;
          reason = `Đơn tối thiểu ${formatVnd(p.minOrder)} (Đơn hiện tại: ${formatVnd(orderTotal)} — cần thêm ${formatVnd(needed)} để dùng)`;
        } else {
          reason = check.message;
        }
      } else {
        eligible = true;
        discountAmount = computeDiscount(p, orderTotal);
      }
    }

    if (eligible && !p.isUserVoucher && p.usageLimit && p.remainingCount !== null && p.remainingCount !== undefined && p.remainingCount <= 0) {
      eligible = false;
      reason = 'Mã ưu đãi này đã hết số lượng phát hành.';
    }

    return {
      ...p,
      eligible,
      reason,
      discountAmount,
    };
  });

  const eligibleList = evaluated.filter((x) => x.eligible);
  const ineligibleList = evaluated.filter((x) => !x.eligible);

  function renderModalContent(activeTab = voucherModalTab) {
    voucherModalTab = activeTab;
    const isAll = activeTab === 'all';
    const isEligible = activeTab === 'eligible';
    const isIneligible = activeTab === 'ineligible';

    const displayList = isEligible ? eligibleList : isIneligible ? ineligibleList : evaluated;

    const renderVoucherMetaChips = (item) => {
      const chips = [];
      if (item.discountType === 'percent' && item.maxDiscount > 0) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] font-medium text-foreground-700"><i class="ri-shield-star-line text-primary-600"></i>Tối đa ${formatVnd(item.maxDiscount)}</span>`);
      }
      if (item.startDate && item.endDate) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-calendar-2-line text-primary-600"></i>${safeFormatShortDate(item.startDate)} – ${safeFormatShortDate(item.endDate)}</span>`);
      } else if (item.endDate) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-time-line text-primary-600"></i>Hạn sử dụng: ${safeFormatShortDate(item.endDate)}</span>`);
      }
      if (item.minOrder > 0) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-shopping-bag-3-line text-primary-600"></i>Đơn từ ${formatVnd(item.minOrder)}</span>`);
      } else {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-checkbox-blank-circle-fill text-[6px] text-primary-600"></i>Áp dụng mọi đơn</span>`);
      }
      if (item.startTime && item.endTime) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-time-line text-primary-600"></i>Khung ${esc(item.startTime)} – ${esc(item.endTime)}</span>`);
      }
      if (Array.isArray(item.weekdays) && item.weekdays.length > 0 && item.weekdays.length < 7) {
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700"><i class="ri-calendar-check-line text-primary-600"></i>${item.weekdays.map((d) => WEEKDAY_SHORT[d] || `T${d}`).join(', ')}</span>`);
      }
      if (item.usageLimit) {
        const rem = item.remainingCount !== undefined && item.remainingCount !== null ? item.remainingCount : item.usageLimit;
        chips.push(`<span class="inline-flex items-center gap-1 rounded bg-background-100 px-2 py-0.5 font-mono text-[10px] text-foreground-600"><i class="ri-numbers-line"></i>Còn ${rem}/${item.usageLimit} lượt</span>`);
      }
      return chips.join('');
    };

    const renderVoucherCard = (item) => {
      const appliedEntry = getAppliedPromo(item.code);
      const isSelected = Boolean(appliedEntry);
      const shownDiscount = isSelected ? appliedEntry.discount : item.discountAmount;
      const isPercent = item.discountType === 'percent';
      const badgeVal = isPercent ? `${item.discountValue}%` : (item.discountValue >= 1000 ? `${Math.round(item.discountValue / 1000)}K` : formatVnd(item.discountValue));
      const descText = (item.description || '').trim();
      const redundantDesc = !isPercent && (
        descText === '' ||
        descText.toLowerCase().includes(`${Math.round((item.discountValue || 0) / 1000)}k`) ||
        descText.includes(formatVnd(item.discountValue))
      );

      if (item.eligible) {
        return `
          <div class="relative flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 rounded-xl border-2 ${isSelected ? 'border-primary-500 bg-primary-50/60 shadow-md' : 'border-background-200 bg-white hover:border-primary-400 hover:shadow-xs'} p-3.5 transition-all">
            <div class="flex items-start gap-3 min-w-0 flex-1">
              <div class="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-xs">
                <span class="text-base font-extrabold leading-none">${badgeVal}</span>
                <span class="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-90">GIẢM</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded bg-primary-100 px-2 py-0.5 font-mono text-xs font-bold text-primary-900">${esc(item.code)}</span>
                  ${item.ownerName ? `<span class="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-medium text-foreground-600">${esc(item.ownerName)}</span>` : '<span class="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">Toàn hệ thống</span>'}
                  ${item.isUserVoucher ? '<span class="rounded bg-accent-100 px-1.5 py-0.5 text-[10px] font-bold text-accent-800">Ví cá nhân</span>' : ''}
                </div>
                <h4 class="mt-1.5 font-heading text-sm font-bold leading-snug text-foreground-950">${esc(item.title)}</h4>
                ${!redundantDesc && descText ? `<p class="mt-0.5 text-xs leading-relaxed text-foreground-600">${esc(descText)}</p>` : ''}
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  ${renderVoucherMetaChips(item)}
                </div>
                <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  ${item.isUserVoucher && item.expiresAt ? `
                    <span class="flex items-center gap-1 font-bold text-accent-700 bg-accent-50 px-2 py-0.5 rounded border border-accent-200">
                      <i class="ri-timer-flash-line animate-pulse"></i>
                      <span data-voucher-countdown="${item.expiresAt}">${(() => { const t = formatVoucherCountdown(item.expiresAt); return t === 'Đã hết hạn' ? t : `Còn ${t}`; })()}</span>
                    </span>
                  ` : ''}
                  ${shownDiscount > 0 ? `<span class="font-bold text-emerald-700 flex items-center gap-0.5"><i class="ri-checkbox-circle-fill"></i>${isSelected ? 'Đang giảm' : 'Ước tính giảm'}: -${formatVnd(shownDiscount)}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="shrink-0 flex sm:flex-col justify-end items-center gap-2">
              ${isSelected
            ? `<button type="button" data-modal-select="${esc(item.code)}" class="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-lg border border-primary-500 bg-primary-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer hover:bg-primary-600" title="Bấm để bỏ chọn mã này"><i class="ri-check-line"></i>Đang dùng</button>`
            : `<button type="button" data-modal-select="${esc(item.code)}" class="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-500 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-600 transition-all cursor-pointer"><i class="ri-coupon-3-line"></i>Áp dụng</button>`
          }
            </div>
          </div>
        `;
      } else {
        return `
          <div class="relative flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 rounded-xl border border-background-200 bg-background-50/70 p-3.5 opacity-85 transition-all">
            <div class="flex items-start gap-3 min-w-0 flex-1">
              <div class="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-background-200 text-foreground-400">
                <span class="text-base font-extrabold leading-none">${badgeVal}</span>
                <span class="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-80">GIẢM</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded bg-background-200 px-2 py-0.5 font-mono text-xs font-semibold text-foreground-600">${esc(item.code)}</span>
                  ${item.ownerName ? `<span class="text-[10px] text-foreground-500">${esc(item.ownerName)}</span>` : ''}
                </div>
                <h4 class="mt-1.5 font-heading text-sm font-semibold leading-snug text-foreground-800">${esc(item.title)}</h4>
                ${!redundantDesc && descText ? `<p class="mt-0.5 text-xs leading-relaxed text-foreground-500">${esc(descText)}</p>` : ''}
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  ${renderVoucherMetaChips(item)}
                </div>
                ${item.isUserVoucher && item.expiresAt ? `
                  <div class="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-accent-700">
                    <i class="ri-timer-line"></i>
                    Còn <span data-voucher-countdown="${item.expiresAt}">${formatVoucherCountdown(item.expiresAt)}</span>
                  </div>
                ` : ''}
                <div class="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200/80 bg-amber-50/90 px-2.5 py-1.5 text-xs font-medium text-amber-800">
                  <i class="ri-error-warning-line shrink-0 text-amber-600 mt-0.5"></i>
                  <span>${esc(item.reason)}</span>
                </div>
              </div>
            </div>
            <div class="shrink-0 flex justify-end">
              <button type="button" disabled class="w-full sm:w-auto whitespace-nowrap inline-flex items-center justify-center rounded-lg border border-background-300 bg-background-200 px-3.5 py-2 text-xs font-medium text-foreground-400 cursor-not-allowed">
                Chưa đủ điều kiện
              </button>
            </div>
          </div>
        `;
      }
    };

    let listHtml = '';
    if (!displayList.length) {
      listHtml = `
        <div class="py-10 text-center">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-background-100 text-2xl text-foreground-400">
            <i class="ri-coupon-3-line"></i>
          </div>
          <p class="mt-3 text-sm font-semibold text-foreground-800">Không có mã nào ở mục này</p>
          <p class="mt-1 text-xs text-foreground-500">Hãy chuyển sang tab "Tất cả" để khám phá thêm ưu đãi nhé!</p>
        </div>
      `;
    } else if (isAll) {
      listHtml = `
        ${eligibleList.length ? `
          <div class="mb-4">
            <div class="mb-2.5 flex items-center justify-between">
              <h4 class="text-xs font-bold uppercase tracking-wide text-primary-800 flex items-center gap-1.5">
                <i class="ri-checkbox-circle-fill text-emerald-600"></i> Mã khả dụng cho đơn này (${eligibleList.length})
              </h4>
            </div>
            <div class="space-y-2.5">
              ${eligibleList.map(renderVoucherCard).join('')}
            </div>
          </div>
        ` : ''}
        ${ineligibleList.length ? `
          <div class="mt-5">
            <div class="mb-2.5 flex items-center justify-between">
              <h4 class="text-xs font-bold uppercase tracking-wide text-foreground-500 flex items-center gap-1.5">
                <i class="ri-error-warning-line text-amber-600"></i> Mã chưa đủ điều kiện (${ineligibleList.length})
              </h4>
              <span class="text-[11px] text-foreground-400">Xem lý do chi tiết dưới mỗi mã</span>
            </div>
            <div class="space-y-2.5">
              ${ineligibleList.map(renderVoucherCard).join('')}
            </div>
          </div>
        ` : ''}
      `;
    } else {
      listHtml = `<div class="space-y-2.5">${displayList.map(renderVoucherCard).join('')}</div>`;
    }

    return `
      <div class="flex items-center justify-between border-b border-background-200 bg-background-50 px-5 py-4">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 text-xl">
            <i class="ri-coupon-3-fill"></i>
          </div>
          <div class="min-w-0">
            <h3 class="font-heading text-base font-bold text-foreground-950">Mã giảm giá &amp; Voucher</h3>
            <p class="text-xs text-foreground-500">Đơn hiện tại: <b class="text-foreground-900">${formatVnd(orderTotal)}</b> &bull; ${c ? esc(c.name) : 'Chưa chọn sân'}${S.appliedPromos.length ? ` &bull; <b class="text-emerald-700">Đã chọn ${S.appliedPromos.length} mã (-${formatVnd(discount())})</b>` : ''}</p>
          </div>
        </div>
        <button type="button" data-close class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground-400 transition-colors hover:bg-background-200 hover:text-foreground-700" aria-label="Đóng popup">
          <i class="ri-close-line text-xl"></i>
        </button>
      </div>

      <div class="border-b border-background-200 bg-white p-4">
        <form id="modal-promo-form" class="flex gap-2">
          <div class="relative flex-1">
            <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-foreground-400">
              <i class="ri-price-tag-3-line text-sm"></i>
            </span>
            <input type="text" name="code" placeholder="Nhập mã ưu đãi để áp thêm (vd: BMT20)..." maxlength="16" value="" class="w-full rounded-lg border border-background-300 bg-background-50 pl-9 pr-3 py-2 text-sm font-mono font-semibold uppercase text-foreground-950 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-foreground-400 focus:border-primary-500 focus:bg-white focus:outline-none">
          </div>
          <button type="submit" class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-600">
            Áp dụng
          </button>
        </form>
        <p id="modal-promo-msg" class="mt-2 hidden text-xs flex items-center gap-1"></p>
        ${S.appliedPromos.length ? `
          <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-medium text-foreground-500">Đang chọn:</span>
            ${S.appliedPromos.map((entry) => `
              <span class="inline-flex items-center gap-1 rounded-full border border-primary-300 bg-primary-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-primary-900">
                ${esc(entry.promotion.code)}
                <span class="font-sans font-semibold text-emerald-700">-${formatVnd(entry.discount)}</span>
                <button type="button" data-modal-select="${esc(entry.promotion.code)}" class="ml-0.5 cursor-pointer text-foreground-500 hover:text-accent-700" aria-label="Bỏ mã ${esc(entry.promotion.code)}"><i class="ri-close-line"></i></button>
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="border-b border-background-200 bg-background-100/60 px-4 py-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-vtab="all" class="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${isAll ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">
            Tất cả (${evaluated.length})
          </button>
          <button type="button" data-vtab="eligible" class="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${isEligible ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">
            Khả dụng (${eligibleList.length})
          </button>
          <button type="button" data-vtab="ineligible" class="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${isIneligible ? 'bg-primary-500 text-white shadow-xs' : 'bg-background-200 text-foreground-700 hover:bg-background-300'}">
            Chưa đủ điều kiện (${ineligibleList.length})
          </button>
        </div>
      </div>

      <div id="voucher-list-body" class="max-h-[50vh] overflow-y-auto p-4 md:p-5 space-y-3">
        ${listHtml}
      </div>

      <div class="flex items-center justify-between border-t border-background-200 bg-background-50 px-5 py-3">
        <a href="${url('/uu-dai')}" target="_blank" class="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">
          <i class="ri-gift-line"></i> Vòng quay &amp; ưu đãi khác <i class="ri-external-link-line text-[10px]"></i>
        </a>
        ${S.appliedPromos.length ? `
          <button type="button" data-close class="cursor-pointer rounded-lg bg-primary-500 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-primary-600">
            Xong (${S.appliedPromos.length} mã &bull; -${formatVnd(discount())})
          </button>
        ` : `
          <button type="button" data-close class="cursor-pointer rounded-lg border border-background-300 bg-white px-4 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100">
            Đóng
          </button>
        `}
      </div>
    `;
  }

  const modalInstance = openModal({
    size: 'max-w-2xl',
    html: renderModalContent('all'),
  });

  const modalEl = modalInstance.el;

  const cdTimer = setInterval(() => {
    if (!modalEl || !document.body.contains(modalEl)) {
      clearInterval(cdTimer);
      return;
    }
    modalEl.querySelectorAll('[data-voucher-countdown]').forEach((el) => {
      const exp = el.getAttribute('data-voucher-countdown');
      if (exp) el.textContent = formatVoucherCountdown(exp);
    });
  }, 1000);

  const rerenderModal = (tab = voucherModalTab, msg = null) => {
    const listBody = modalEl.querySelector('#voucher-list-body');
    const prevScroll = listBody ? listBody.scrollTop : 0;
    modalEl.innerHTML = renderModalContent(tab);
    const nextListBody = modalEl.querySelector('#voucher-list-body');
    if (nextListBody) nextListBody.scrollTop = prevScroll;
    if (msg && msg.text) {
      const msgEl = modalEl.querySelector('#modal-promo-msg');
      if (msgEl) {
        msgEl.className = `mt-2 text-xs flex items-center gap-1 ${msg.ok ? 'text-emerald-700 font-medium' : 'text-accent-700'}`;
        msgEl.innerHTML = `<i class="${msg.ok ? 'ri-checkbox-circle-fill' : 'ri-error-warning-line'}"></i> ${esc(msg.text)}`;
        msgEl.classList.remove('hidden');
      }
    }
  };

  modalEl.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-vtab]');
    if (tabBtn) {
      rerenderModal(tabBtn.dataset.vtab);
      return;
    }

    const selectBtn = e.target.closest('[data-modal-select]');
    if (selectBtn) {
      const code = selectBtn.dataset.modalSelect;
      if (hasAppliedPromo(code)) {
        removePromo(code);
        rerenderModal(voucherModalTab, { ok: true, text: `Đã bỏ chọn mã ${code}.` });
        return;
      }
      selectBtn.disabled = true;
      selectBtn.innerHTML = '<i class="ri-loader-4-line animate-spin"></i>';
      const res = await applyPromo(code);
      if (res.ok) {
        rerenderModal(voucherModalTab, { ok: true, text: `Đã áp dụng thêm mã ${res.data.promotion.code} (-${formatVnd(res.data.discount)}). Bạn có thể chọn thêm mã khác hoặc bấm Xong.` });
      } else {
        rerenderModal(voucherModalTab, { ok: false, text: res.error || 'Không thể áp dụng mã này.' });
      }
      return;
    }
  });

  modalEl.addEventListener('submit', async (e) => {
    const form = e.target.closest('#modal-promo-form');
    if (!form) return;
    e.preventDefault();
    const val = form.code.value.trim();
    if (!val) return;
    const submitBtn = form.querySelector('button[type=submit]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="ri-loader-4-line animate-spin"></i>';
    }
    const res = await applyPromo(val);
    if (res.ok) {
      rerenderModal(voucherModalTab, { ok: true, text: `Đã áp dụng mã ${res.data.promotion.code} (-${formatVnd(res.data.discount)}).` });
    } else {
      rerenderModal(voucherModalTab, { ok: false, text: res.error || 'Mã không hợp lệ.' });
    }
  });
}

function removePromo(code) {
  const norm = normalizePromoCode(code);
  S.appliedPromos = S.appliedPromos.filter((x) => normalizePromoCode(x.promotion.code) !== norm);
  recalcAppliedDiscounts();
  S.promoError = '';
  saveDraft();
  renderPromo();
  renderSummary();
}

function clearAllPromos() {
  S.appliedPromos = [];
  S.promoError = '';
  saveDraft();
  renderPromo();
  renderSummary();
}

async function applyPromo(rawCode = S.promoCode, silent = false) {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    S.promoError = 'Vui lòng nhập mã giảm giá.';
    renderPromo();
    return { ok: false, error: S.promoError };
  }
  if (hasAppliedPromo(code)) {
    S.promoError = `Mã ${code} đã được áp dụng cho đơn này.`;
    renderPromo();
    return { ok: false, error: S.promoError };
  }
  const btn = $('[data-apply-promo]');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="ri-loader-4-line animate-spin" aria-hidden="true"></i>Đang kiểm tra...';
  }
  let ok = false;
  try {
    const data = await api('booking', 'check_promo', {
      code,
      existingCodes: appliedCodes(),
      courtSlug: S.courtSlug,
      date: S.date,
      startSlot: S.startSlot,
      subCourt: currentSubCourt(court()),
      duration: S.duration,
      fieldType: S.fieldType,
      spaceType: S.spaceType,
      bookingType: S.bookingType,
      recurringWeekdays: S.recurringWeekdays,
      recurringWeeks: S.recurringWeeks,
      recurringSessions: recurringSessionCount(),
      extras: S.extras,
    });
    S.appliedPromos = Array.isArray(data.applied)
      ? data.applied
      : [...S.appliedPromos, { promotion: data.promotion, discount: data.discount }];
    S.promoCode = '';
    S.promoError = '';
    saveDraft();
    renderPromo();
    renderSummary();
    return { ok: true, data };
  } catch (error) {
    S.promoError = silent ? '' : error.message;
    renderPromo();
    renderSummary();
    return { ok: false, error: error.message };
  }
}

/** Khi đổi sân / khung giờ / dịch vụ thêm, kiểm tra lại toàn bộ các mã đã áp dụng */
async function revalidatePromo() {
  if (!S.appliedPromos.length) return renderSummary();
  try {
    const data = await api('booking', 'check_promos', {
      codes: appliedCodes(),
      courtSlug: S.courtSlug,
      date: S.date,
      startSlot: S.startSlot,
      subCourt: currentSubCourt(court()),
      duration: S.duration,
      fieldType: S.fieldType,
      spaceType: S.spaceType,
      bookingType: S.bookingType,
      recurringWeekdays: S.recurringWeekdays,
      recurringWeeks: S.recurringWeeks,
      recurringSessions: recurringSessionCount(),
      extras: S.extras,
    });
    S.appliedPromos = Array.isArray(data.applied) ? data.applied : [];
    const droppedEntries = data.dropped && typeof data.dropped === 'object' ? Object.entries(data.dropped) : [];
    if (droppedEntries.length) {
      S.promoError = droppedEntries.map(([c, reason]) => `Đã gỡ mã ${c}: ${reason}`).join(' ');
    } else {
      S.promoError = '';
    }
  } catch (error) {
    recalcAppliedDiscounts();
  }
  saveDraft();
  renderPromo();
  renderSummary();
}

// ======================= BƯỚC 3 =======================
function startWaitingApprovalPoll() {
  clearInterval(waitingApprovalPoll);
  const pollBookingId = S.booking?.id;
  const pollBookingCode = S.booking?.code;
  if (!pollBookingId || !pollBookingCode) return;
  waitingApprovalPoll = setInterval(async () => {
    if (S.step !== 3 || !S.booking || S.booking.id !== pollBookingId) return clearInterval(waitingApprovalPoll);
    try {
      const latest = await api('booking', 'get', { code: pollBookingCode }, 'GET');
      if (S.step !== 3 || !S.booking || S.booking.id !== pollBookingId) return clearInterval(waitingApprovalPoll);
      if (latest && (latest.approvedAt || latest.status !== 'pending')) {
        clearInterval(waitingApprovalPoll);
        S.booking = latest;
        saveDraft();
        if (latest.status === 'cancelled') {
          toast('Đơn đặt sân đã bị hủy: ' + (latest.rejectReason || latest.cancelReason || 'Chủ sân đã từ chối yêu cầu.'), 'error');
          renderAll();
        } else if (latest.paymentStatus === 'unpaid') {
          // Chủ sân đã duyệt, mở cổng nhận cọc và đếm ngược 15 phút
          toast('🎉 Chủ sân đã duyệt đơn đặt sân! Mời bạn chuyển cọc giữ chỗ.', 'success');
          renderAll();
          startHoldTimer();
        } else {
          showTicket(latest);
        }
      }
    } catch (e) { }
  }, 2000);
}

function renderStep3() {
  const c = court();
  const b = S.booking;
  if (!b) return;

  if ((b.status === 'confirmed' || b.status === 'completed') && ['paid', 'deposit_paid'].includes(b.paymentStatus)) {
    return showTicket(b);
  }

  // Đơn bị hủy (quá 15 phút chưa cọc, khách tự hủy hoặc chủ sân từ chối)
  if (b.status === 'cancelled') {
    stopBookingTimers();
    clearDraft();
    const slotText = formatTimeRange(b.startSlot || S.startSlot, b.durationMinutes || S.duration);
    const dateText = formatLongDate(b.date || S.date);
    $('#step-body').innerHTML = `
      <div class="rounded-lg border border-accent-200 bg-white p-6 text-center">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-100 text-accent-700">
          <i class="ri-close-circle-line text-3xl" aria-hidden="true"></i>
        </div>
        <h2 class="mt-4 font-heading text-xl font-extrabold text-foreground-950">${b.approvedAt ? 'Thanh toán thất bại — Đơn đã bị hủy' : 'Đơn đặt sân đã bị hủy'}</h2>
        <p class="mt-2 mx-auto text-sm leading-relaxed text-foreground-600">
          ${esc(b.cancelReason || b.rejectReason || 'Đã hết thời gian 15 phút chuyển cọc hoặc chủ sân đã từ chối yêu cầu.')}
        </p>
        <div class="mt-4 mx-auto max-w-md rounded-lg border border-background-200 bg-background-50 px-4 py-3 text-left text-xs space-y-1.5">
          <div class="flex items-center justify-between gap-2"><span class="text-foreground-500">Mã đơn cũ</span><span class="font-mono font-bold text-foreground-800">${esc(b.code)}</span></div>
          <div class="flex items-center justify-between gap-2"><span class="text-foreground-500">Sân</span><span class="font-semibold text-foreground-900 text-right">${esc(c?.name || b.courtName || '')}</span></div>
          <div class="flex items-center justify-between gap-2"><span class="text-foreground-500">Khung giờ cũ</span><span class="font-semibold text-foreground-900 text-right">${esc(slotText)} · ${esc(dateText)}</span></div>
        </div>
        <div class="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button type="button" data-rebook-now class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-refresh-line" aria-hidden="true"></i>Đặt lại đúng khung giờ này</button>
          <button type="button" data-rebook class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-calendar-event-line" aria-hidden="true"></i>Chọn khung giờ khác</button>
        </div>
        <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button type="button" data-rebook-offset="1" class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-background-300 bg-white px-3 py-2 text-xs font-semibold text-foreground-700 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-sun-line" aria-hidden="true"></i>Đặt giờ này ngày mai</button>
          <button type="button" data-rebook-offset="7" class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-background-300 bg-white px-3 py-2 text-xs font-semibold text-foreground-700 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-calendar-check-line" aria-hidden="true"></i>Đặt giờ này tuần sau</button>
          <a href="${url('/tim-san')}" class="inline-flex items-center gap-1.5 rounded-md border border-background-300 bg-white px-3 py-2 text-xs font-semibold text-foreground-700 transition-colors hover:border-primary-400 hover:text-primary-700"><i class="ri-search-line" aria-hidden="true"></i>Đổi sân khác</a>
        </div>
      </div>
    `;
    renderNav();
    renderSummary();
    return;
  }

  // GIAI ĐOẠN 3A: Chờ chủ sân duyệt đơn trước (chưa nhận cọc)
  if (!b.approvedAt) {
    clearInterval(holdTimer);
    $('#step-body').innerHTML = `
      <div class="rounded-lg border border-background-200 bg-white p-6 text-center">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-50 text-accent-600">
          <i class="ri-time-line text-3xl animate-pulse" aria-hidden="true"></i>
        </div>
        <h2 class="mt-4 font-heading text-xl font-extrabold text-foreground-950">Yêu cầu đặt sân đã gửi — Đang chờ chủ sân duyệt</h2>
        <p class="mt-2 mx-auto text-sm leading-relaxed text-foreground-600">
          Chủ sân đang kiểm tra và duyệt lịch đặt sân. Ngay khi chủ sân duyệt, hệ thống sẽ mở mã VietQR để bạn chuyển cọc trong vòng <b>15 phút</b>.
        </p>

        <div class="mt-5 rounded-lg border border-accent-200 bg-accent-50/70 p-3.5 text-xs text-accent-900 flex items-center justify-center gap-2">
          <i class="ri-loader-4-line animate-spin text-base text-accent-700" aria-hidden="true"></i>
          <span>Hệ thống đang kết nối với chủ sân... Màn hình sẽ tự động mở mã chuyển cọc ngay khi được duyệt.</span>
        </div>

        <div class="mt-5 max-w-md mx-auto rounded-lg border border-background-200 bg-background-50 p-4 text-left text-sm space-y-2.5">
          <div class="flex items-center justify-between"><span class="text-xs text-foreground-500">Mã đơn</span><span class="font-mono font-bold text-primary-700">${esc(b.code)}</span></div>
          <div class="flex items-center justify-between"><span class="text-xs text-foreground-500">Sân</span><span class="font-semibold text-foreground-950">${esc(c.name)}</span></div>
          <div class="flex items-center justify-between"><span class="text-xs text-foreground-500">Khung giờ</span><span class="font-semibold text-foreground-950">${formatTimeRange(b.startSlot, b.durationMinutes)} · ${formatLongDate(b.date)}</span></div>
          <div class="flex items-center justify-between border-t border-background-200 pt-2"><span class="text-xs text-foreground-500">Tổng tiền sân</span><span class="font-bold text-foreground-950">${formatVnd(b.totalPrice)}</span></div>
          <div class="flex items-center justify-between"><span class="text-xs font-semibold text-primary-700">Tiền cọc cần chuyển (30%)</span><span class="font-heading text-base font-bold text-primary-600">${formatVnd(calcDeposit(b.totalPrice))}</span></div>
        </div>

        <div class="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button type="button" data-cancel-hold class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-accent-400 hover:text-accent-700"><i class="ri-close-line" aria-hidden="true"></i>Hủy yêu cầu đặt sân</button>
          <a href="tel:${HOTLINE.replace(/\D/g, '')}" class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-phone-line" aria-hidden="true"></i>Hotline chủ sân: ${HOTLINE}</a>
        </div>
      </div>
    `;
    startWaitingApprovalPoll();
    return;
  }

  // GIAI ĐOẠN 3B: Chủ sân đã duyệt -> Mở cổng cọc VietQR (đếm ngược 5 phút)
  clearInterval(waitingApprovalPoll);
  const isFull = S.depositMode === 'full' || b.paymentMethod === 'vietqr-full';
  const payAmount = isFull ? b.totalPrice : calcDeposit(b.totalPrice);
  const remainingAtCourt = Math.max(0, b.totalPrice - payAmount);
  const secondsLeft = remainingHoldSeconds(b.holdExpiresAt);
  const expired = secondsLeft <= 0;
  const extras = extrasTotal();
  const row = (dt, dd) => `<div class="flex items-start justify-between gap-4 px-4 py-3 text-sm"><dt class="text-foreground-500">${dt}</dt><dd class="text-right font-medium text-foreground-950">${dd}</dd></div>`;

  $('#step-body').innerHTML = `
    <div class="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
      <div class="min-w-0 flex-1">
        <h2 class="flex items-center gap-2 font-heading text-lg font-bold text-foreground-950">
          <i class="ri-checkbox-circle-fill text-primary-600 text-xl" aria-hidden="true"></i>Chủ sân đã duyệt — Chuyển khoản cọc
        </h2>
        <p class="mt-1 text-sm text-foreground-600">Vui lòng chuyển cọc trong vòng <b>15 phút</b> để hoàn tất giữ sân. Quá 15 phút chưa cọc, hệ thống sẽ tự động hủy sân.</p>
      </div>
      <span data-countdown class="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${expired ? 'bg-accent-100 text-accent-900 border border-accent-300' : 'bg-accent-50 text-accent-900 border border-accent-300 animate-pulse'}">
        <i class="ri-time-line" aria-hidden="true"></i>${expired ? 'Đã hết giờ chuyển cọc' : `Thời gian cọc còn lại: ${formatCountdown(secondsLeft)}`}
      </span>
    </div>

    ${expired ? `
      <div class="mt-4 flex items-start gap-2.5 rounded-md border border-accent-300 bg-accent-50 p-4 text-xs leading-relaxed text-accent-950">
        <i class="ri-error-warning-line mt-0.5 text-base text-accent-700" aria-hidden="true"></i>
        <div>
          <p class="font-bold text-accent-900">Đã hết thời gian 15 phút chuyển cọc</p>
          <p class="mt-0.5 text-accent-800">Đơn đặt sân đã tự động bị hủy để nhả khung giờ cho khách khác. Bạn vui lòng chọn lại khung giờ nhé.</p>
        </div>
      </div>
    ` : ''}

    ${S.error ? `<div class="mt-4 flex items-start gap-2.5 rounded-md border border-accent-200 bg-accent-50 px-3.5 py-3"><i class="ri-error-warning-line mt-0.5 text-accent-700" aria-hidden="true"></i><p class="text-sm text-accent-900">${esc(S.error)}</p></div>` : ''}

    <!-- Khối mã VietQR kích thước lớn, dễ quét, tải ảnh & gửi thanh toán hộ -->
    <div class="mt-4 rounded-xl border-2 border-primary-300 bg-white p-4 sm:p-5">
      <div class="grid grid-cols-1 gap-5 md:grid-cols-[340px_1fr] md:items-stretch">
        <div class="flex flex-col items-center gap-2.5">
          <button type="button" data-zoom-vietqr aria-label="Phóng to mã VietQR" class="group relative flex h-[380px] w-full max-w-[340px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-background-200 bg-white p-1 shadow-xs transition-all hover:border-primary-400">
            <img src="${buildVietQrUrl(payAmount, b.code)}" alt="Mã VietQR thanh toán ${formatVnd(payAmount)} cho đơn ${esc(b.code)}" class="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02] ${expired ? 'opacity-40' : ''}">
            <span class="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-background-50/90 px-2 py-1 text-[10px] font-semibold text-foreground-700 shadow-xs border border-background-200"><i class="ri-zoom-in-line" aria-hidden="true"></i>Phóng to</span>
          </button>
          <button type="button" data-download-vietqr class="inline-flex w-full max-w-[340px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2.5 text-xs font-bold text-primary-800 transition-colors hover:bg-primary-100 disabled:opacity-70">
            <i class="ri-download-2-line text-sm" aria-hidden="true"></i><span>Tải ảnh mã VietQR</span>
          </button>
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="font-heading text-base font-extrabold text-foreground-950">Quét mã VietQR để thanh toán</p>
            <span class="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-[11px] font-bold text-primary-800"><i class="ri-checkbox-circle-fill" aria-hidden="true"></i>Chủ sân đã duyệt</span>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
            <div>
              <span class="block text-xs font-medium text-foreground-700">${isFull ? 'Số tiền cần chuyển (100%):' : `Số tiền cần chuyển (${Math.round((APP.depositRate || 0.3) * 100)}%):`}</span>
              ${!isFull ? `<span class="block text-[11px] text-foreground-600">Còn lại <b class="text-foreground-900">${formatVnd(remainingAtCourt)}</b> trả tại sân</span>` : '<span class="block text-[11px] text-foreground-600">Thanh toán đủ, không cần trả thêm tại sân</span>'}
            </div>
            <div class="font-heading text-2xl sm:text-3xl font-black text-primary-600">${formatVnd(payAmount)}</div>
          </div>

          <div class="mt-3 divide-y divide-background-200 rounded-lg border border-background-200 bg-background-50 px-3.5 text-xs sm:text-sm">
            <div class="flex items-center justify-between gap-3 py-2.5"><span class="text-foreground-500">Ngân hàng</span><span class="font-semibold text-foreground-900">${esc(bankAccount.bankName)}</span></div>
            <div class="flex items-center justify-between gap-3 py-2.5"><span class="text-foreground-500">Số tài khoản</span><button type="button" data-copy="${esc(bankAccount.accountNumber)}" class="flex cursor-pointer items-center gap-1.5 whitespace-nowrap font-mono font-bold text-foreground-900 hover:text-primary-600">${esc(bankAccount.accountNumber)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
            <div class="flex items-center justify-between gap-3 py-2.5"><span class="text-foreground-500">Chủ tài khoản</span><span class="font-semibold text-foreground-900">${esc(bankAccount.accountName)}</span></div>
            <div class="flex items-center justify-between gap-3 py-2.5"><span class="text-foreground-500">Số tiền</span><button type="button" data-copy="${payAmount}" class="flex cursor-pointer items-center gap-1.5 whitespace-nowrap font-bold text-primary-600 hover:text-primary-700">${formatVnd(payAmount)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
            <div class="flex items-center justify-between gap-3 py-2.5"><span class="text-foreground-500">Nội dung CK</span><button type="button" data-copy="${esc(b.code)}" class="flex cursor-pointer items-center gap-1.5 whitespace-nowrap font-mono font-bold text-primary-600 hover:text-primary-700">${esc(b.code)}<i class="ri-file-copy-line" aria-hidden="true"></i></button></div>
          </div>

          <div class="mt-3 rounded-lg border border-background-200 bg-background-50 p-3">
            <p class="text-xs font-semibold text-foreground-800"><i class="ri-share-forward-line mr-1 text-primary-600" aria-hidden="true"></i>Nhờ bạn bè / người khác thanh toán hộ?</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" data-share-pay class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-share-forward-2-line text-sm" aria-hidden="true"></i>Gửi mã cho người khác</button>
              <button type="button" data-copy-pay-link class="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-white px-3.5 py-2 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-50"><i class="ri-links-line text-sm" aria-hidden="true"></i>Sao chép link thanh toán</button>
            </div>
          </div>

          ${!PAGE.contact ? `
            <div class="mt-3 text-center text-xs text-foreground-600">
              Đã có tài khoản? <a href="${url('/dang-nhap?redirect=' + encodeURIComponent(window.location.pathname + window.location.search))}" data-login-now class="font-bold text-primary-600 underline hover:text-primary-700">Đăng nhập</a> để gắn vé vào tài khoản.
            </div>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="mt-4">
      <p class="mb-2 text-sm font-semibold text-foreground-900">Phương thức thanh toán cọc</p>
      ${renderPaymentModeCards(b.totalPrice, isFull)}
    </div>

    <dl class="mt-4 divide-y divide-background-200 rounded-lg border border-background-200 bg-white">
      ${row('Sân', `<span class="font-semibold text-foreground-950">${esc(c.name)}</span><span class="block text-xs font-normal text-foreground-500">${esc(c.address)}</span>`)}
      ${row('Ngày chơi', `<span class="font-semibold text-foreground-950">${formatLongDate(b.date)}</span>`)}
      ${row('Khung giờ', `<span class="font-semibold text-foreground-950">${formatTimeRange(b.startSlot, b.durationMinutes)} (${b.durationMinutes} phút)</span>`)}
      ${row('Tiền sân', `<span class="font-medium text-foreground-900">${formatVnd(b.baseTotal - extras)}</span>`)}
      ${extras > 0 ? row('Dịch vụ thêm', `<span class="font-medium text-foreground-900">${formatVnd(extras)}</span>`) : ''}
      ${b.discount > 0 ? `<div class="flex items-start justify-between gap-4 px-4 py-3 text-sm"><dt class="flex items-center gap-1 text-foreground-500"><i class="ri-coupon-3-line text-primary-600" aria-hidden="true"></i>Mã giảm giá ${esc(b.promoCode)}</dt><dd class="text-right font-semibold text-accent-700">-${formatVnd(b.discount)}</dd></div>` : ''}
      <div class="flex items-center justify-between gap-4 bg-background-50 px-4 py-3 text-sm">
        <dt class="font-semibold text-foreground-700">Tổng tiền sân</dt>
        <dd class="font-heading text-base font-bold text-foreground-950">${formatVnd(b.totalPrice)}</dd>
      </div>
    </dl>

    ${(window.APP?.paymentTestMode || window.__APP_CONFIG__?.paymentTestMode) ? `
      <div class="mt-4 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-2 shadow-xs">
        <span><i class="ri-flask-line mr-1 text-amber-600 font-bold"></i><b>Đang bật Chế độ Test:</b> Bấm nút bên dưới để mở vé ngay mà không cần chuyển khoản thật!</span>
      </div>
    ` : `
      <div class="mt-4 rounded-md bg-secondary-50 px-3.5 py-3 text-xs leading-relaxed text-secondary-900">Sau khi chuyển khoản, bạn (hoặc người trả hộ) bấm <b>“Tôi đã chuyển khoản”</b> để hệ thống xác nhận và mở vé QR check-in ngay.</div>
    `}
    <div class="mt-5 flex flex-col gap-2.5 border-t border-background-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <button type="button" data-cancel-hold class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-2.5 text-sm font-semibold text-foreground-800 transition-colors hover:border-accent-400 hover:text-accent-700"><i class="ri-close-line" aria-hidden="true"></i>Hủy giữ sân</button>
      <button type="button" data-confirm ${expired || S.busy ? 'disabled' : ''} class="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-accent-500 px-5 py-3 text-sm font-bold text-background-950 transition-colors hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50"><i class="${S.busy ? 'ri-loader-4-line animate-spin' : 'ri-check-double-line'} text-base" aria-hidden="true"></i>${expired ? 'Đã hết thời gian chuyển cọc' : S.busy ? 'Đang xác nhận tiền cọc…' : ((window.APP?.paymentTestMode || window.__APP_CONFIG__?.paymentTestMode) ? '⚡ Tôi đã chuyển khoản (Mở vé test ngay)' : 'Tôi đã chuyển khoản')}</button>
    </div>
    <p class="mt-3 text-center text-xs text-foreground-500">Cần hỗ trợ? Gọi <a href="tel:${HOTLINE.replace(/\D/g, '')}" class="font-semibold text-primary-600 hover:text-primary-700">${HOTLINE}</a></p>`;

  startHoldTimer();
  startSepayRealtimeCheck(b.id);
}

function startSepayRealtimeCheck(bookingId) {
  if (sepayPollingInterval) clearInterval(sepayPollingInterval);
  sepayPollingInterval = setInterval(async () => {
    if (S.step !== 3 || !S.booking || S.booking.id !== bookingId) {
      clearInterval(sepayPollingInterval);
      return;
    }
    // Chỉ dừng khi ĐÃ CỌC hoặc ĐÃ THANH TOÁN XONG (không dùng status vì chủ sân duyệt đã là confirmed)
    if (['paid', 'deposit_paid'].includes(S.booking.paymentStatus)) {
      clearInterval(sepayPollingInterval);
      return;
    }
    try {
      const res = await api('booking', 'check_sepay', { id: bookingId });
      if (S.step !== 3 || !S.booking || S.booking.id !== bookingId) {
        clearInterval(sepayPollingInterval);
        return;
      }
      if (res && res.cancelled) {
        clearInterval(sepayPollingInterval);
        clearInterval(holdTimer);
        S.booking = res.booking;
        saveDraft();
        toast('Đơn đặt sân đã bị hủy: ' + (res.booking.rejectReason || res.booking.cancelReason || 'Vui lòng kiểm tra lại.'), 'error');
        renderAll();
        return;
      }
      if (res && res.confirmed) {
        clearInterval(sepayPollingInterval);
        clearInterval(holdTimer);
        S.booking = res.booking;
        toast('Đã nhận tiền chuyển khoản SePay thành công! Đang kích hoạt vé QR...');
        showTicket(res.booking);
      }
    } catch { }
  }, 1500);
}

function startHoldTimer() {
  clearInterval(holdTimer);
  if (S.step !== 3 || !S.booking || !S.booking.approvedAt || !S.booking.holdExpiresAt) return;
  holdTimer = setInterval(async () => {
    if (S.step !== 3 || !S.booking || !S.booking.approvedAt || !S.booking.holdExpiresAt) return clearInterval(holdTimer);
    const left = remainingHoldSeconds(S.booking.holdExpiresAt);
    const badge = $('[data-countdown]');
    if (badge) badge.innerHTML = `<i class="ri-time-line" aria-hidden="true"></i>${left <= 0 ? 'Đã hết giờ chuyển cọc' : `Thời gian cọc còn lại: ${formatCountdown(left)}`}`;
    if (left <= 0) {
      clearInterval(holdTimer);
      clearInterval(sepayPollingInterval);
      try {
        const latest = await api('booking', 'get', { code: S.booking.code }, 'GET');
        if (latest) S.booking = latest;
      } catch { }
      if (S.booking && S.booking.approvedAt && ['unpaid', 'deposit_claimed'].includes(S.booking.paymentStatus) && S.booking.status !== 'cancelled') {
        S.booking.status = 'cancelled';
        S.booking.cancelReason = S.booking.cancelReason || 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.';
      }
      if (S.booking?.status === 'cancelled') {
        toast('Đơn đặt sân đã tự động hủy do hết thời gian chuyển cọc.', 'error');
      }
      saveDraft();
      renderStep3();
    }
  }, 1000);
}

function showVerifyOverlay(onCancel) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[95] flex items-center justify-center bg-foreground-950/70 p-4 animate-fade-in backdrop-blur-[2px]';
  overlay.innerHTML = `<div class="w-full max-w-sm rounded-2xl border border-background-200 bg-white p-6 text-center shadow-2xl">
    <div class="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-8 ring-primary-50/60">
      <i class="ri-loader-4-line animate-spin text-3xl" aria-hidden="true"></i>
    </div>
    <h3 class="mt-4 font-heading text-base font-bold text-foreground-950">Đang đối soát giao dịch MBBank</h3>
    <p class="mt-1.5 text-xs text-foreground-600 leading-relaxed">Hệ thống đang kiểm tra biến động số dư qua SePay...</p>
    <div class="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-background-200">
      <div data-bar class="h-full rounded-full bg-primary-500 transition-all duration-1000 ease-linear" style="width:0%"></div>
    </div>
    <div class="mt-2.5 flex items-center justify-between text-[11px] text-foreground-500 font-medium">
      <span>Đang kết nối ngân hàng</span>
      <span data-left>Còn 6 giây</span>
    </div>
    <button type="button" data-close-overlay class="mt-4 text-xs font-semibold text-foreground-500 hover:text-foreground-800 transition-colors cursor-pointer">
      Đóng và chờ tự động mở vé
    </button>
  </div>`;
  document.body.appendChild(overlay);

  overlay.querySelector('[data-close-overlay]')?.addEventListener('click', () => {
    overlay.remove();
    if (typeof onCancel === 'function') onCancel();
  });

  return {
    set(sec, total = 6) {
      const pct = Math.min(100, Math.max(0, ((total - sec + 1) / total) * 100));
      const bar = overlay.querySelector('[data-bar]');
      const left = overlay.querySelector('[data-left]');
      if (bar) bar.style.width = `${pct}%`;
      if (left) left.textContent = `Còn khoảng ${Math.max(1, sec)}s`;
    },
    close: () => overlay.remove(),
  };
}

function showPaymentPendingModal(b) {
  const isFull = b.paymentMethod === 'vietqr-full';
  const payAmount = isFull ? b.totalPrice : (b.depositAmount || calcDeposit(b.totalPrice));

  const modal = openModal({
    size: 'max-w-md',
    dismissible: true,
    html: `
      <div class="p-5 sm:p-6 text-center">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500 ring-8 ring-amber-50/60">
          <i class="ri-time-line text-3xl" aria-hidden="true"></i>
        </div>
        <h3 class="mt-4 font-heading text-lg font-bold text-foreground-950">Chưa nhận được tiền chuyển khoản</h3>
        <p class="mt-1.5 text-xs text-foreground-600 leading-relaxed">
          Tài khoản ngân hàng chưa ghi nhận biến động số dư cho mã đơn <span class="font-mono font-bold text-primary-700">${esc(b.code)}</span>.
        </p>

        <div class="mt-4 rounded-xl border border-background-200 bg-background-50/90 p-3.5 text-left text-xs space-y-2">
          <div class="flex items-center justify-between text-foreground-600">
            <span>Ngân hàng thụ hưởng:</span>
            <span class="font-bold text-foreground-900">${esc(bankAccount.bankName)}</span>
          </div>
          <div class="flex items-center justify-between text-foreground-600">
            <span>Số tài khoản:</span>
            <span class="font-mono font-bold text-foreground-900">${esc(bankAccount.accountNumber)}</span>
          </div>
          <div class="flex items-center justify-between text-foreground-600">
            <span>Chủ tài khoản:</span>
            <span class="font-bold text-foreground-900">${esc(bankAccount.accountName)}</span>
          </div>
          <div class="flex items-center justify-between text-foreground-600">
            <span>Số tiền cần chuyển:</span>
            <span class="font-bold text-primary-600">${formatVnd(payAmount)}</span>
          </div>
          <div class="flex items-center justify-between text-foreground-600 border-t border-background-200 pt-2">
            <span>Nội dung chuyển khoản:</span>
            <span class="font-mono font-bold text-primary-700">${esc(b.code)}</span>
          </div>
        </div>

        <div class="mt-3.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-left text-xs leading-relaxed text-amber-900">
          <div class="flex items-start gap-2">
            <i class="ri-lightbulb-line mt-0.5 text-base text-amber-600 shrink-0"></i>
            <div>
              <p class="font-bold text-amber-950">Lưu ý đối soát:</p>
              <ul class="mt-1 list-disc pl-3.5 space-y-1 text-[11px] text-amber-900/90">
                <li><b>Nếu bạn vừa chuyển tiền:</b> Ngân hàng có thể mất 10 - 30 giây để gửi thông báo. Bạn chỉ cần chờ tại màn hình, hệ thống sẽ <b>tự động mở vé QR</b> ngay khi nhận được tiền.</li>
                <li><b>Nếu bạn chưa chuyển:</b> Quét lại mã VietQR trên màn hình để chuyển khoản chính xác số tiền và nội dung.</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mt-5 flex flex-col-reverse sm:flex-row items-center gap-2.5">
          <button type="button" data-close data-modal-close class="w-full sm:flex-1 cursor-pointer rounded-lg border border-background-300 bg-white py-2.5 text-xs font-semibold text-foreground-700 hover:bg-background-50 transition-colors">
            Đóng, tôi sẽ chờ
          </button>
          <button type="button" data-recheck class="w-full sm:flex-1 cursor-pointer rounded-lg bg-accent-500 py-2.5 text-xs font-bold text-background-950 hover:bg-accent-600 transition-colors">
            <i class="ri-refresh-line mr-1" aria-hidden="true"></i>Kiểm tra lại
          </button>
        </div>
      </div>
    `,
  });

  modal.el.querySelector('[data-modal-close], [data-close]')?.addEventListener('click', () => {
    modal.close();
  });
  modal.el.querySelector('[data-recheck]')?.addEventListener('click', () => {
    modal.close();
    confirmDeposit();
  });
}

async function confirmDeposit() {
  S.error = '';
  S.busy = true;
  renderStep3();
  let overlay = null;
  try {
    // 0. Nếu đang ở Chế độ Test và khách bấm nút: Kích hoạt duyệt test ngay lập tức
    if (window.APP?.paymentTestMode || window.__APP_CONFIG__?.paymentTestMode) {
      const resTest = await api('booking', 'confirm_test', { id: S.booking.id });
      if (resTest && resTest.confirmed) {
        clearInterval(sepayPollingInterval);
        clearInterval(holdTimer);
        S.busy = false;
        toast('⚡ [Chế độ Test] Đã kích hoạt vé điện tử thành công!');
        return showTicket(resTest.booking);
      }
    }

    // 1. Kiểm tra ngay xem SePay Webhook đã ghi nhận chưa (Chế độ thật)
    const check1 = await api('booking', 'check_sepay', { id: S.booking.id });
    if (check1 && check1.confirmed) {
      clearInterval(sepayPollingInterval);
      clearInterval(holdTimer);
      S.busy = false;
      toast('Đã ghi nhận tiền chuyển khoản qua MBBank thành công!');
      return showTicket(check1.booking);
    }

    // 2. Hiển thị popup đối soát SePay trong 6 giây, kiểm tra mỗi 1 giây
    let cancelled = false;
    overlay = showVerifyOverlay(() => {
      cancelled = true;
    });

    const waitSeconds = 6;
    for (let sec = waitSeconds; sec > 0; sec -= 1) {
      if (cancelled) break;
      overlay.set(sec, waitSeconds);
      await new Promise((r) => setTimeout(r, 1000));
      if (cancelled) break;

      const midCheck = await api('booking', 'check_sepay', { id: S.booking.id });
      if (midCheck && midCheck.confirmed) {
        clearInterval(sepayPollingInterval);
        overlay.close();
        S.busy = false;
        toast('Đã ghi nhận tiền chuyển khoản qua MBBank thành công!');
        return showTicket(midCheck.booking);
      }
    }

    if (overlay) overlay.close();
    S.busy = false;
    renderStep3();

    if (!cancelled) {
      toast('Chưa nhận được tiền chuyển khoản cho mã đơn ' + S.booking.code, 'warning');
      showPaymentPendingModal(S.booking);
    }
  } catch (error) {
    if (overlay) overlay.close();
    S.busy = false;
    S.error = error.message || 'Lỗi kiểm tra thanh toán';
    renderStep3();
  }
}

// ======================= VÉ ĐIỆN TỬ =======================
let ticketPollInterval = 0;

function showTicket(b) {
  clearDraft();
  clearInterval(holdTimer);
  clearInterval(sepayPollingInterval);
  clearInterval(ticketPollInterval);
  document.querySelectorAll('.modal-wrapper').forEach((m) => {
    if (typeof m._closeModal === 'function') m._closeModal();
    else m.remove();
  });
  document.body.style.overflow = '';
  const confirmed = b.status === 'confirmed' || b.status === 'completed';
  const isPending = b.status === 'pending';
  const deposit = b.paymentStatus === 'paid' ? b.totalPrice : b.depositAmount;
  const deadline = formatCancelDeadline(b.date, b.startSlot) || `Trước giờ chơi ${CANCEL_CUTOFF_HOURS} giờ`;
  const canCancel = isBeforeCancelCutoff(b.date, [b.startSlot]);
  $('#booking-header').classList.add('hidden');
  $('#booking-app').classList.add('hidden');
  const view = $('#ticket-view');
  view.classList.remove('hidden');
  view.innerHTML = `<div class="w-full px-4 py-10 md:px-8 md:py-14"><div class="mx-auto w-full max-w-2xl">
    <div class="rounded-lg border border-background-200 bg-white p-6 md:p-8">
      <div class="flex flex-col items-center text-center">
        <span class="flex h-16 w-16 items-center justify-center rounded-full ${confirmed ? 'bg-primary-50 text-primary-600' : 'bg-accent-50 text-accent-600'}">
          <i class="${confirmed ? 'ri-checkbox-circle-fill' : 'ri-time-line animate-pulse'} text-4xl" aria-hidden="true"></i>
        </span>
        <h1 class="mt-4 font-heading text-2xl font-extrabold text-foreground-950">
          ${confirmed ? 'Đã giữ sân thành công cho bạn!' : 'Đã nhận cọc — Đang chờ chủ sân duyệt'}
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-foreground-600">
          ${confirmed
      ? 'Chủ sân đã xác nhận và duyệt đơn đặt sân của bạn. Vé điện tử bên dưới là căn cứ check-in tại sân — bạn chỉ cần trả phần còn lại khi ra sân.'
      : 'Hệ thống đã ghi nhận khoản cọc của bạn và gửi yêu cầu tới chủ sân. Khi chủ sân duyệt đơn, thông báo giữ sân chính thức và vé QR check-in sẽ được kích hoạt tại đây.'}
        </p>
      </div>

      ${isPending ? `
        <div class="mt-5 flex items-start gap-3 rounded-lg border border-accent-300 bg-accent-50/70 p-4 text-xs leading-relaxed text-accent-950">
          <i class="ri-loader-4-line mt-0.5 animate-spin text-base text-accent-700" aria-hidden="true"></i>
          <div class="min-w-0">
            <p class="font-bold text-accent-900">Yêu cầu giữ sân đang chờ chủ sân duyệt</p>
            <p class="mt-0.5 text-accent-800/90">Trang này sẽ tự động chuyển sang thông báo <b>"Đã giữ sân thành công"</b> ngay khi chủ sân bấm duyệt. Bạn có thể giữ trang này hoặc lưu lại mã đơn để kiểm tra.</p>
          </div>
        </div>
      ` : ''}

      <div class="mt-5 rounded-xl border border-dashed border-primary-300 bg-primary-50/60 p-5">
        <div class="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          ${confirmed
      ? `<div class="flex shrink-0 flex-col items-center gap-2">
                <div class="h-[180px] w-[180px] overflow-hidden rounded-md border border-background-200 bg-white p-2"><img src="${ticketQrUrl(b)}" alt="Mã QR vé đặt sân ${esc(b.code)}" class="h-full w-full object-contain"></div>
                <button type="button" data-download-qr class="inline-flex w-[180px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-white px-3 py-2 text-xs font-semibold text-primary-800 shadow-sm transition-colors hover:bg-primary-50 disabled:opacity-70"><i class="ri-download-2-line text-sm" aria-hidden="true"></i><span>Tải ảnh mã QR</span></button>
              </div>`
      : `<div class="flex h-[180px] w-[180px] shrink-0 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-accent-300 bg-white p-4 text-center">
                <i class="ri-time-line text-3xl text-accent-600 animate-pulse" aria-hidden="true"></i>
                <p class="text-xs font-bold text-accent-900">Chờ chủ sân duyệt</p>
                <p class="text-[10px] leading-relaxed text-foreground-500">Mã QR check-in mở ngay khi chủ sân duyệt đơn</p>
               </div>`
    }
          <div class="min-w-0 flex-1">
            <p class="text-xs font-medium text-foreground-500">Mã vé điện tử</p>
            <div class="mt-1 flex flex-wrap items-center gap-2">
              <p class="font-mono text-xl font-extrabold tracking-wide text-primary-900 select-all">${esc(b.code)}</p>
              <button type="button" data-copy-code class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-primary-300 bg-white px-2.5 py-1 text-xs font-semibold text-primary-800 shadow-sm transition-colors hover:bg-primary-50"><i class="ri-file-copy-line text-sm" aria-hidden="true"></i><span>Sao chép mã</span></button>
            </div>
            <span class="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${confirmed ? 'bg-primary-100 text-primary-800' : 'bg-accent-100 text-accent-900 border border-accent-300'}">
              <i class="${confirmed ? 'ri-checkbox-circle-fill' : 'ri-time-fill'}" aria-hidden="true"></i>
              ${confirmed ? 'Chủ sân đã duyệt – Sân đã giữ' : 'Chờ chủ sân duyệt đơn'}
            </span>
            <dl class="mt-3 space-y-2 text-sm">
              <div><dt class="text-xs text-foreground-500">Sân</dt><dd class="font-semibold text-foreground-950">${esc(b.courtName)}</dd></div>
              <div><dt class="text-xs text-foreground-500">Thời gian</dt><dd class="font-semibold text-foreground-950">${formatTimeRange(b.startSlot, b.durationMinutes)} · ${formatLongDate(b.date)}</dd></div>
            </dl>
          </div>
        </div>
      </div>

      <!-- Bảng giá rõ ràng, tối ưu chi tiết -->
      <div class="mt-4 rounded-lg border border-background-200 bg-background-50 p-4">
        <dl class="space-y-3 text-sm">
          <div class="flex items-start justify-between gap-4"><dt class="shrink-0 whitespace-nowrap text-foreground-500">Địa chỉ sân</dt><dd class="min-w-0 flex-1 text-right text-foreground-800">${esc(b.address)}</dd></div>
          <div class="flex items-start justify-between gap-4"><dt class="text-foreground-500">Người đặt</dt><dd class="text-right text-foreground-950">${esc(b.customerName)}<span class="block text-xs text-foreground-500">${esc(b.customerPhone)}</span></dd></div>
          <div class="flex items-start justify-between gap-4"><dt class="text-foreground-500">Tổng tiền sân</dt><dd class="text-right font-bold text-foreground-950">${formatVnd(b.totalPrice)}</dd></div>
          <div class="flex items-start justify-between gap-4">
            <dt class="text-foreground-500">Tiền cọc đã chuyển</dt>
            <dd class="text-right font-bold text-accent-600">
              ${formatVnd(deposit)} <span class="rounded bg-accent-100 px-1.5 py-0.5 text-[10px] font-semibold text-accent-800">Đã nhận cọc</span>
            </dd>
          </div>
          <div class="flex items-start justify-between gap-4 border-t border-background-200 pt-3">
            <dt class="font-semibold text-foreground-700">Còn lại thanh toán tại sân</dt>
            <dd class="text-right font-heading text-lg font-black text-primary-600">
              ${formatVnd(Math.max(0, b.totalPrice - deposit))}
            </dd>
          </div>
        </dl>
      </div>

      <div class="mt-4 rounded-lg border ${canCancel ? 'border-primary-200 bg-primary-50/60' : 'border-background-200 bg-background-50'} p-4"><div class="flex items-start gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-primary-600"><i class="${canCancel ? 'ri-time-line' : 'ri-customer-service-2-line'} text-xl" aria-hidden="true"></i></span>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold uppercase tracking-wide ${canCancel ? 'text-primary-700' : 'text-foreground-500'}">${canCancel ? 'Hạn hủy vé' : 'Hỗ trợ đổi & hủy vé'}</p>
          ${canCancel
            ? `<p class="mt-1 font-heading text-base font-extrabold text-foreground-950">${esc(deadline)}</p>
               <p class="mt-1 text-xs leading-relaxed text-foreground-600">Hủy trước mốc này (<span class="rounded bg-primary-100 px-1.5 py-0.5 font-bold text-primary-800">trước 4 giờ</span>) được hoàn 100% tiền cọc. Sau mốc, nút hủy sẽ khóa — bạn gọi ${HOTLINE} để chủ sân hỗ trợ.</p>`
            : `<p class="mt-1 font-heading text-base font-extrabold text-foreground-950">Đặt sát giờ</p>
               <p class="mt-1.5 text-xs leading-relaxed text-foreground-600">Quy định chỉ hỗ trợ tự hủy online khi đặt <span class="rounded bg-primary-100 px-1.5 py-0.5 font-bold text-primary-800">trước giờ chơi từ 4 giờ trở lên</span>. Nếu cần đổi giờ hoặc hỗ trợ hủy vé, vui lòng gọi trực tiếp <a href="tel:${HOTLINE.replace(/\D/g, '')}" class="font-bold text-primary-700 hover:underline">${HOTLINE}</a> để chủ sân xử lý nhanh nhất.</p>`}
          <p class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-background-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-foreground-700"><i class="${canCancel ? 'ri-checkbox-circle-fill text-primary-600' : 'ri-phone-line text-primary-600'}" aria-hidden="true"></i>${canCancel ? 'Hiện vẫn còn trong thời gian được hủy' : `Hỗ trợ trực tiếp qua hotline ${HOTLINE}`}</p>
        </div>
      </div></div>
      <div class="mt-4 rounded-md bg-accent-50 px-4 py-3 text-xs leading-relaxed text-accent-900"><span class="font-semibold">Lưu ý:</span> Có mặt trước giờ chơi 10 phút và đưa mã vé cho nhân viên. Cần đổi giờ, hãy gọi ${HOTLINE}; cần hủy, hãy làm trước hạn ghi trên vé để được hoàn 100% cọc.</div>
      ${confirmed
      ? `<div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button type="button" data-download class="flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:opacity-70"><i class="ri-download-2-line text-base" aria-hidden="true"></i>Tải vé về máy</button>
        <button type="button" data-share class="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-4 py-3 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100 sm:flex-none sm:px-5"><i class="ri-share-forward-2-line text-base" aria-hidden="true"></i>Chia sẻ vé</button>
        <button type="button" onclick="window.print()" class="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-300 px-4 py-3 text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700 sm:flex-none sm:px-5"><i class="ri-printer-line" aria-hidden="true"></i>In vé</button></div>
        <p class="mt-2 text-center text-[11px] leading-relaxed text-foreground-500">Ảnh vé có đầy đủ mã QR, giờ chơi và hạn hủy — không cần in giấy. Chia sẻ nhanh cho người cùng đội qua Zalo hoặc Messenger.</p>
        <p data-save-note class="mt-3 hidden"></p>`
      : ''
    }
      <div class="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button type="button" data-rebook-ticket-nextweek class="inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-4 py-3 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100"><i class="ri-refresh-line" aria-hidden="true"></i>Đặt lại sân này tuần sau</button>
        <a href="${url('/dat-san')}" class="block w-full cursor-pointer whitespace-nowrap rounded-md border border-background-300 px-4 py-3 text-center text-sm font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700">Đặt sân mới</a>
      </div>
      <a href="${url(`/don-dat-san/${encodeURIComponent(b.code)}`)}" class="mt-3 flex items-center justify-between gap-2 rounded-md bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"><span class="flex items-center gap-2"><i class="ri-qr-code-line" aria-hidden="true"></i>Mở trang đơn: vé QR, chia sẻ link, nhắc lịch</span><i class="ri-arrow-right-line" aria-hidden="true"></i></a>
      <a href="${url('/tai-khoan?tab=upcoming')}" class="mt-2.5 flex items-center justify-between gap-2 rounded-md bg-primary-50 px-4 py-3 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100"><span class="flex items-center gap-2"><i class="ri-calendar-event-line" aria-hidden="true"></i>Theo dõi đơn trong tài khoản của tôi</span><i class="ri-arrow-right-line" aria-hidden="true"></i></a>
    </div>
    <p class="mt-5 text-center text-xs text-foreground-500">Cần hỗ trợ? Gọi <a href="tel:${HOTLINE.replace(/\D/g, '')}" class="font-semibold text-primary-600 hover:text-primary-700">${HOTLINE}</a> hoặc gửi yêu cầu tại trang <a href="${url('/lien-he')}" class="font-semibold text-primary-600 hover:text-primary-700">Liên hệ</a>.</p>
  </div></div>`;

  if (isPending) {
    ticketPollInterval = setInterval(async () => {
      try {
        const latest = await api('booking', 'get', { code: b.code });
        if (latest && latest.status !== 'pending') {
          clearInterval(ticketPollInterval);
          showTicket(latest);
        }
      } catch (e) { }
    }, 4000);
  }
  const data = ticketData(b);
  view.querySelector('[data-copy-code]')?.addEventListener('click', (event) => {
    copyTicketCode(b.code, event.currentTarget);
  });
  view.querySelector('[data-download-qr]')?.addEventListener('click', (event) => {
    downloadQrImage(data.qrUrl, b.code, event.currentTarget);
  });
  view.querySelector('[data-download]')?.addEventListener('click', async (event) => {
    const btn = event.currentTarget;
    btn.disabled = true;
    const note = view.querySelector('[data-save-note]');
    try {
      const msg = await downloadTicket(data);
      note.className = 'mt-3 flex items-start gap-2 rounded-md border border-primary-300 bg-primary-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-foreground-800';
      note.innerHTML = `<i class="ri-checkbox-circle-line mt-0.5 text-primary-600" aria-hidden="true"></i><span>${esc(msg)}</span>`;
    } catch (error) {
      note.className = 'mt-3 flex items-start gap-2 rounded-md border border-accent-300 bg-accent-50 px-3.5 py-2.5 text-xs leading-relaxed text-accent-900';
      note.innerHTML = `<i class="ri-error-warning-line mt-0.5 text-accent-700" aria-hidden="true"></i><span>${esc(error.message || 'Chưa tải được ảnh vé.')}</span>`;
    }
    btn.disabled = false;
  });
  view.querySelector('[data-share]')?.addEventListener('click', () => openShareSheet(data));
  view.querySelector('[data-rebook-ticket-nextweek]')?.addEventListener('click', () => {
    clearInterval(ticketPollInterval);
    startRebook(b, { offsetDays: 7, keepSlot: true, preferStep2: true });
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ======================= ĐIỀU HƯỚNG BƯỚC =======================
function renderAll() {
  renderSteps();
  renderError();
  if (S.step === 1) renderStep1();
  else if (S.step === 2) renderStep2();
  else renderStep3();
  renderNav();
  renderSummary();
}

async function goNext() {
  S.error = '';
  if (S.step === 1) {
    if (!court()) S.error = 'Vui lòng chọn sân bạn muốn đặt.';
    else if (!S.startSlot) S.error = 'Vui lòng chọn khung giờ còn trống trên lưới giờ.';
    if (S.error) return renderError();
    S.step = 2;
    renderAll();
    saveDraft();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (S.appliedPromos.length) revalidatePromo();
    else if (S.promoCode && !hasAppliedPromo(S.promoCode)) applyPromo(S.promoCode, true);
    return;
  }
  // Bước 2: kiểm tra thông tin rồi tạo đơn giữ sân
  const f = S.form;
  const errors = {};
  const name = f.name.trim();
  const phone = f.phone.replace(/\s/g, '');
  const emailVal = f.email.trim();
  if (name.length < 2 || name.length > 50) errors.name = 'Họ tên cần từ 2 đến 50 ký tự.';
  if (!/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại phải gồm 10 số và bắt đầu bằng 0.';
  if (!emailVal) errors.email = 'Vui lòng nhập email để nhận thông tin đặt sân và vé.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) errors.email = 'Email chưa đúng định dạng. Ví dụ: minhquan@gmail.com.';
  if (!S.agree) errors.agree = 'Vui lòng tích đồng ý chính sách hủy sân để tiếp tục.';
  S.fieldErrors = errors;
  if (Object.keys(errors).length) {
    renderStep2();
    const targetId = errors.name
      ? '#b-name'
      : errors.phone
        ? '#b-phone'
        : errors.email
          ? '#b-email'
          : '#b-agree-wrap';
    const targetEl = $(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof targetEl.focus === 'function' && targetId !== '#b-agree-wrap') {
        targetEl.focus({ preventScroll: true });
      }
    }
    return;
  }
  if (!S.startSlot || slotState(S.startSlot) !== 'free') {
    const taken = S.startSlot;
    S.error = taken
      ? `Rất tiếc, khung giờ ${taken} vừa có khách khác đặt trước. Vui lòng bấm "Quay lại" để chọn khung giờ khác.`
      : 'Bạn chưa chọn khung giờ. Vui lòng bấm "Quay lại" để chọn khung giờ trống.';
    renderError();
    return;
  }
  S.busy = true;
  renderNav();
  try {
    S.booking = await api('booking', 'create', {
      courtSlug: S.courtSlug,
      date: S.date,
      startSlot: S.startSlot,
      subCourt: currentSubCourt(court()),
      duration: S.duration,
      fieldType: S.fieldType,
      spaceType: S.spaceType,
      bookingType: S.bookingType,
      recurringWeekdays: S.recurringWeekdays,
      recurringWeeks: S.recurringWeeks,
      recurringSessions: recurringSessionCount(),
      name,
      phone,
      email: f.email.trim(),
      note: f.note.trim(),
      extras: S.extras,
      promoCodes: appliedCodes(),
      promoCode: appliedCodes().join(', '),
      depositMode: S.depositMode,
    });
    rememberBookingCode(S.booking.code);
    realtimeSub?.setBookingCode(S.booking.code);
    S.rebookSourceCode = '';
    S.step = 3;
    S.busy = false;
    renderAll();
    if (S.booking?.approvedAt && S.booking?.holdExpiresAt && S.booking?.paymentStatus === 'unpaid') {
      startHoldTimer();
    }
    saveDraft();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    S.busy = false;
    const isSlotRace = /vừa có người đặt|vừa được khách|trùng khung giờ|còn trống trên lưới giờ|đã qua/i.test(error.message || '');
    S.error = isSlotRace
      ? (S.startSlot
        ? `Rất tiếc, khung giờ ${S.startSlot} vừa có khách khác đặt trước. Vui lòng bấm "Quay lại" để chọn khung giờ khác.`
        : error.message)
      : `Chưa giữ được sân: ${error.message}`;
    renderError();
    renderNav();
    loadAvailability(true);
  }
}

function goBack() {
  S.error = '';
  if (S.step === 3 && S.booking) {
    stopBookingTimers();
    if (S.booking.status !== 'cancelled') {
      api('booking', 'cancel_hold', { id: S.booking.id }).catch(() => { });
    }
    S.booking = null;
  }
  S.step = Math.max(1, S.step - 1);
  renderAll();
  saveDraft();
  if (S.step === 1) loadAvailability();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ======================= SỰ KIỆN =======================
const app = $('#booking-app');
app.addEventListener('click', async (event) => {
  const t = event.target;
  const el = (sel) => t.closest(sel);
  if (el('[data-goto-step]')) {
    const targetStep = Number(el('[data-goto-step]').dataset.gotoStep);
    if (S.step === 2 && targetStep === 1) return goBack();
  }
  if (el('[data-next]')) return goNext();
  if (el('[data-back-step]')) return goBack();
  if (el('[data-court]')) {
    const nextSlug = el('[data-court]').dataset.court;
    if (nextSlug !== S.courtSlug) {
      S.courtSlug = nextSlug;
      S.startSlot = '';
      S.subCourt = '';
      S.sessionTab = '';
      S.fieldType = '';
      S.error = '';
      const c = court();
      if (c && c.sport === 'badminton') {
        S.spaceType = 'indoor';
      } else if (c && c.sport === 'football') {
        S.spaceType = 'outdoor';
      }
      setupBookingRealtime();
      // Lọc bỏ các dịch vụ đã chọn nếu không thuộc môn thể thao của sân mới:
      const allowVars = allowVariantsForCurrentCourt();
      const validSids = new Set(currentServices().map((s) => s.id));
      S.extras = S.extras.filter((x) => {
        const sid = typeof x === 'string' ? x : x?.id;
        if (!validSids.has(sid)) return false;
        if (!allowVars && typeof x === 'object' && x?.variantId) return false;
        return true;
      });
      renderError();
      renderCourtList();
      renderCourtAttributes();
      renderSlots();
      return revalidatePromo();
    }
    return;
  }
  if (el('[data-opt-field-type]')) {
    S.fieldType = el('[data-opt-field-type]').dataset.optFieldType;
    if (S.startSlot && slotState(S.startSlot) !== 'free') {
      S.startSlot = '';
    }
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    renderNav();
    return revalidatePromo();
  }
  if (el('[data-opt-space-type]')) {
    const c = court();
    if (c && c.sport === 'badminton') {
      S.spaceType = 'indoor';
    } else {
      S.spaceType = el('[data-opt-space-type]').dataset.optSpaceType;
    }
    if (S.startSlot && slotState(S.startSlot) !== 'free') {
      S.startSlot = '';
    }
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    renderNav();
    return revalidatePromo();
  }
  if (el('[data-opt-booking-type]')) {
    S.bookingType = el('[data-opt-booking-type]').dataset.optBookingType;
    if (S.bookingType === 'recurring' && (!Array.isArray(S.recurringWeekdays) || S.recurringWeekdays.length === 0)) {
      S.recurringWeekdays = [1, 3, 5];
    }
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    loadAvailability(true);
    return revalidatePromo();
  }
  if (el('[data-rec-preset]')) {
    const p = el('[data-rec-preset]').dataset.recPreset;
    if (p === '2-4-6') S.recurringWeekdays = [1, 3, 5];
    else if (p === '3-5-7') S.recurringWeekdays = [2, 4, 6];
    else if (p === 'weekend') S.recurringWeekdays = [6, 7];
    else if (p === 'current') S.recurringWeekdays = [getIsoWeekday(S.date)];
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    loadAvailability(true);
    return revalidatePromo();
  }
  if (el('[data-rec-toggle-day]')) {
    const day = Number(el('[data-rec-toggle-day]').dataset.recToggleDay);
    if (!Array.isArray(S.recurringWeekdays)) S.recurringWeekdays = [];
    if (S.recurringWeekdays.includes(day)) {
      if (S.recurringWeekdays.length > 1) {
        S.recurringWeekdays = S.recurringWeekdays.filter((d) => d !== day);
      } else {
        toast('Cần giữ lại ít nhất 1 ngày chơi trong tuần.', 'info');
      }
    } else {
      S.recurringWeekdays = [...S.recurringWeekdays, day].sort((a, b) => a - b);
    }
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    loadAvailability(true);
    return revalidatePromo();
  }
  if (el('[data-rec-weeks]')) {
    S.recurringWeeks = Number(el('[data-rec-weeks]').dataset.recWeeks);
    saveDraft();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    loadAvailability(true);
    return revalidatePromo();
  }
  if (el('[data-sport]')) {
    S.filters.sport = el('[data-sport]').dataset.sport;
    return renderCourtList();
  }
  if (el('[data-reset-filters]')) {
    S.filters = { keyword: '', sport: 'all', area: '', priceId: 'all', sort: 'popular' };
    return renderStep1();
  }
  if (el('#date-cal-btn')) {
    event.stopPropagation();
    const pop = $('#date-cal-popover');
    const btn = $('#date-cal-btn');
    if (pop && btn) {
      const opening = pop.classList.contains('hidden');
      if (opening) {
        calViewYm = (S.date || todayIso).slice(0, 7);
        renderCalendarPopover();
      }
      pop.classList.toggle('hidden', !opening);
      btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
    }
    return;
  }
  if (el('[data-cal-prev]')) {
    event.stopPropagation();
    calViewYm = shiftYm(calViewYm || todayIso.slice(0, 7), -1);
    return renderCalendarPopover();
  }
  if (el('[data-cal-next]')) {
    event.stopPropagation();
    calViewYm = shiftYm(calViewYm || todayIso.slice(0, 7), 1);
    return renderCalendarPopover();
  }
  if (el('[data-cal-jump]')) {
    event.stopPropagation();
    calViewYm = el('[data-cal-jump]').dataset.calJump;
    return renderCalendarPopover();
  }
  if (el('[data-cal-pick]')) {
    const val = el('[data-cal-pick]').dataset.calPick;
    const pop = $('#date-cal-popover');
    const btn = $('#date-cal-btn');
    if (pop) pop.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val) || val < todayIso) return;
    S.date = val;
    calViewYm = val.slice(0, 7);
    S.startSlot = '';
    S.sessionTab = '';
    S.error = '';
    saveDraft();
    renderError();
    renderDates();
    renderCourtAttributes();
    renderSummary();
    return loadAvailability();
  }
  if (el('[data-date]')) {
    S.date = el('[data-date]').dataset.date;
    calViewYm = S.date.slice(0, 7);
    S.startSlot = '';
    S.sessionTab = '';
    S.error = '';
    saveDraft();
    renderError();
    renderDates();
    renderCourtAttributes();
    renderSummary();
    return loadAvailability();
  }
  if (el('[data-duration]')) {
    S.duration = Number(el('[data-duration]').dataset.duration);
    if (S.startSlot && slotState(S.startSlot) !== 'free') {
      S.startSlot = '';
      S.error = 'Khung giờ vừa chọn không còn trống cho thời lượng mới. Vui lòng chọn khung giờ khác.';
      renderError();
    }
    saveDraft();
    renderDates();
    renderCourtAttributes();
    renderSlots();
    renderSummary();
    return revalidatePromo();
  }
  if (el('[data-session-tab]')) {
    S.sessionTab = el('[data-session-tab]').dataset.sessionTab;
    return renderSlots();
  }
  if (el('[data-slot]')) {
    const slotBtn = el('[data-slot]');
    S.startSlot = slotBtn.dataset.slot;
    if (slotBtn.dataset.subCourt) S.subCourt = slotBtn.dataset.subCourt;
    S.error = '';
    saveDraft();
    renderError();
    renderCourtAttributes();
    renderSlots();
    return revalidatePromo();
  }
  if (el('[data-open-voucher-modal]')) return openVoucherModal();
  if (el('[data-apply-promo]')) return applyPromo(S.promoCode);
  if (el('[data-remove-promo]')) {
    return removePromo(el('[data-remove-promo]').dataset.removePromo);
  }
  if (el('[data-clear-promos]')) {
    return clearAllPromos();
  }
  if (el('[data-mode]')) {
    S.depositMode = el('[data-mode]').dataset.mode;
    if (S.step < 3 || !S.booking) {
      saveDraft();
      const payModeWrap = $('#step2-paymode');
      if (payModeWrap) payModeWrap.innerHTML = renderPaymentModeCards(total(), S.depositMode === 'full');
      return renderSummary();
    }
    try {
      S.booking = await api('booking', 'set_mode', { id: S.booking.id, mode: S.depositMode });
    } catch (error) {
      S.error = error.message;
    }
    renderStep3();
    return renderSummary();
  }
  if (el('[data-copy]')) {
    const ok = await copyText(el('[data-copy]').dataset.copy);
    const icon = el('[data-copy]').querySelector('i');
    if (ok && icon) {
      icon.className = 'ri-check-line text-primary-600';
      setTimeout(() => (icon.className = 'ri-file-copy-line'), 1600);
    }
    if (ok) toast('Đã sao chép vào bộ nhớ tạm.');
    return;
  }
  if (el('[data-download-vietqr]') && S.booking) {
    const isFull = S.depositMode === 'full' || S.booking.paymentMethod === 'vietqr-full';
    const payAmt = isFull ? S.booking.totalPrice : calcDeposit(S.booking.totalPrice);
    return downloadQrImage(buildVietQrUrl(payAmt, S.booking.code), S.booking.code, el('[data-download-vietqr]'), 'vietqr');
  }
  if (el('[data-zoom-vietqr]') && S.booking) {
    const isFull = S.depositMode === 'full' || S.booking.paymentMethod === 'vietqr-full';
    const payAmt = isFull ? S.booking.totalPrice : calcDeposit(S.booking.totalPrice);
    return openQrZoomModal(
      buildVietQrUrl(payAmt, S.booking.code),
      `Mã VietQR thanh toán #${S.booking.code}`,
      `${bankAccount.bankName} · STK ${bankAccount.accountNumber} · ${formatVnd(payAmt)}`,
      S.booking.code,
      'vietqr'
    );
  }
  if (el('[data-copy-pay-link]') && S.booking) {
    const payUrl = `${window.location.origin}${url(`/don-dat-san/${encodeURIComponent(S.booking.code)}`)}`;
    const ok = await copyText(payUrl);
    return toast(ok ? 'Đã sao chép link thanh toán. Gửi cho bạn bè để quét VietQR ngay!' : 'Chưa sao chép được link.', ok ? 'success' : 'error');
  }
  if (el('[data-share-pay]') && S.booking) {
    const b = S.booking;
    const isFull = S.depositMode === 'full' || b.paymentMethod === 'vietqr-full';
    const payAmt = isFull ? b.totalPrice : calcDeposit(b.totalPrice);
    return openPayShareModal({
      code: b.code,
      courtName: court()?.name || b.courtName,
      timeText: `${formatTimeRange(b.startSlot, b.durationMinutes)} · ${formatLongDate(b.date)}`,
      amount: payAmt,
      bankName: bankAccount.bankName,
      accountNumber: bankAccount.accountNumber,
      accountName: bankAccount.accountName,
      qrUrl: buildVietQrUrl(payAmt, b.code),
    });
  }
  if (el('[data-confirm]')) return confirmDeposit();
  if (el('[data-clear-rebook]')) {
    S.rebookSourceCode = '';
    S.startSlot = '';
    S.extras = [];
    S.error = '';
    S.step = 1;
    clearDraft();
    renderAll();
    loadAvailability();
    return;
  }
  if (el('[data-rebook-now]')) {
    return startRebook(S.booking, { offsetDays: 0, keepSlot: true, preferStep2: true });
  }
  const offsetBtn = el('[data-rebook-offset]');
  if (offsetBtn) {
    const offsetDays = Number(offsetBtn.dataset.rebookOffset) || 1;
    return startRebook(S.booking, { offsetDays, keepSlot: true, preferStep2: true });
  }
  if (el('[data-rebook]')) {
    return startRebook(S.booking, { offsetDays: 0, keepSlot: false, preferStep2: false });
  }
  if (el('[data-cancel-hold]')) {
    stopBookingTimers();
    const cancelBtn = el('[data-cancel-hold]');
    cancelBtn.disabled = true;
    const prevBooking = S.booking;
    if (prevBooking) await api('booking', 'cancel_hold', { id: prevBooking.id }).catch(() => { });
    S.error = '';
    clearDraft();
    if (prevBooking) {
      S.booking = {
        ...prevBooking,
        status: 'cancelled',
        cancelReason: 'Khách hàng tự hủy giữ sân',
      };
      S.step = 3;
      renderAll();
      toast('Đã hủy yêu cầu giữ sân. Bạn có thể bấm Đặt lại sân bất kỳ lúc nào.', 'info');
    } else {
      S.booking = null;
      S.step = 2;
      renderAll();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const varQtyBtn = el('[data-var-qty]');
  if (varQtyBtn) {
    const vid = varQtyBtn.dataset.varQty;
    const sid = varQtyBtn.dataset.sid;
    const delta = Number(varQtyBtn.dataset.delta) || 0;
    const s = currentServices().find((x) => x.id === sid);
    const v = s?.variants?.find((v0) => v0.id === vid);
    if (s && v) {
      const idx = S.extras.findIndex((x) => typeof x === 'object' && x?.variantId === vid);
      if (idx === -1) {
        if (delta > 0) {
          S.extras.push({
            id: s.id,
            variantId: v.id,
            sku: v.sku,
            label: s.name,
            variantName: v.name,
            price: v.price,
            quantity: 1,
          });
        }
      } else {
        const cur = Number(S.extras[idx].quantity) || 1;
        const next = cur + delta;
        if (next <= 0) {
          S.extras.splice(idx, 1);
        } else if (v.stock > 0 && next > v.stock) {
          S.extras[idx].quantity = v.stock;
        } else {
          S.extras[idx].quantity = next;
        }
      }
      saveDraft();
      renderStep2();
      renderSummary();
      revalidatePromo();
    }
    return;
  }

  const clearSvcBtn = el('[data-clear-service]');
  if (clearSvcBtn) {
    const sid = clearSvcBtn.dataset.clearService;
    S.extras = S.extras.filter((x) => (typeof x === 'string' ? x !== sid : x.id !== sid));
    saveDraft();
    renderStep2();
    renderSummary();
    revalidatePromo();
    return;
  }
  const openVarBtn = el('[data-open-variants]');
  if (openVarBtn) {
    openVariantModal(openVarBtn.dataset.openVariants);
    return;
  }

  const simpleAddBtn = el('[data-simple-add]');
  if (simpleAddBtn) {
    const sid = simpleAddBtn.dataset.simpleAdd;
    const s = currentServices().find((x) => x.id === sid);
    if (s && !isServiceSelected(sid) && (Number(s.stock) || 0) > 0) {
      S.extras.push({
        id: s.id,
        variantId: '',
        label: s.name,
        variantName: '',
        price: s.price,
        quantity: 1,
      });
      saveDraft();
      renderStep2();
      renderSummary();
      revalidatePromo();
    }
    return;
  }

  const simpleQtyBtn = el('[data-extra-simple-qty]');
  if (simpleQtyBtn) {
    const sid = simpleQtyBtn.dataset.extraSimpleQty;
    const delta = Number(simpleQtyBtn.dataset.delta) || 0;
    const s = currentServices().find((x) => x.id === sid);
    const idx = S.extras.findIndex((x) => typeof x === 'string' ? x === sid : (x.id === sid && !x.variantId));
    if (idx !== -1 && s) {
      const cur = typeof S.extras[idx] === 'string' ? 1 : Math.max(1, Number(S.extras[idx].quantity) || 1);
      const next = cur + delta;
      if (next <= 0) {
        S.extras.splice(idx, 1);
      } else if (s.stock > 0 && next > s.stock) {
        S.extras[idx].quantity = s.stock;
      } else {
        if (typeof S.extras[idx] === 'string') {
          S.extras[idx] = { id: s.id, variantId: '', label: s.name, variantName: '', price: s.price, quantity: next };
        } else {
          S.extras[idx].quantity = next;
        }
      }
      saveDraft();
      renderStep2();
      renderSummary();
      revalidatePromo();
    }
    return;
  }
});

app.addEventListener('input', (event) => {
  const t = event.target;
  if (t.id === 'f-keyword') {
    S.filters.keyword = t.value;
    return renderCourtList();
  }
  if (t.dataset.form) {
    S.form[t.dataset.form] = t.value;
    if (t.dataset.form === 'note') $('[data-note-count]').textContent = `${t.value.length}/500`;
    saveDraft();
    return;
  }
  if (t.id === 'promo-input') {
    t.value = t.value.toUpperCase();
    S.promoCode = t.value;
    S.promoError = '';
    saveDraft();
  }
});

app.addEventListener('change', (event) => {
  const t = event.target;
  if (t.id === 'f-area') S.filters.area = t.value;
  if (t.id === 'f-price') S.filters.priceId = t.value;
  if (t.id === 'f-sort') S.filters.sort = t.value;
  if (['f-area', 'f-price', 'f-sort'].includes(t.id)) return renderCourtList();
  if (t.dataset.simpleToggle) {
    const sid = t.dataset.simpleToggle;
    const s = currentServices().find((x) => x.id === sid);
    if (t.checked) {
      if (s && !isServiceSelected(sid)) {
        S.extras.push({
          id: s.id,
          variantId: '',
          label: s.name,
          variantName: '',
          price: s.price,
          quantity: 1,
        });
      }
    } else {
      S.extras = S.extras.filter((x) => (typeof x === 'string' ? x !== sid : x.id !== sid));
    }
    saveDraft();
    renderStep2();
    renderSummary();
    return revalidatePromo();
  }
  if (t.dataset.serviceToggle) {
    const sid = t.dataset.serviceToggle;
    const s = currentServices().find((x) => x.id === sid);
    const hasVars = s && s.hasVariants && Array.isArray(s.variants) && s.variants.length > 0;
    if (t.checked) {
      if (s && !isServiceSelected(sid)) {
        if (hasVars) {
          const v = s.variants[0];
          S.extras.push({
            id: s.id,
            variantId: v.id,
            sku: v.sku,
            label: s.name,
            variantName: v.name,
            price: v.price,
            quantity: 1,
          });
        } else {
          S.extras.push({
            id: s.id,
            variantId: '',
            label: s.name,
            variantName: '',
            price: s.price,
            quantity: 1,
          });
        }
      }
    } else {
      S.extras = S.extras.filter((x) => (typeof x === 'string' ? x !== sid : x.id !== sid));
    }
    saveDraft();
    renderStep2();
    renderSummary();
    return revalidatePromo();
  }
  if (t.dataset.simpleQtyInput) {
    const sid = t.dataset.simpleQtyInput;
    const s = currentServices().find((x) => x.id === sid);
    const idx = S.extras.findIndex((x) => (typeof x === 'string' ? x === sid : (x.id === sid && !x.variantId)));
    if (idx !== -1 && s) {
      const maxStock = s.stock > 0 ? Number(s.stock) : 999;
      let next = parseInt(t.value, 10);
      if (isNaN(next)) {
        next = 1;
      } else if (next < 1) {
        toast('Số lượng không được âm hoặc nhỏ hơn 1, đã đặt về 1.', 'error');
        next = 1;
      } else if (next > maxStock) {
        toast(`Số lượng tối đa còn ${maxStock} ${s.unit || 'món'} trong kho.`, 'info');
        next = maxStock;
      }
      if (typeof S.extras[idx] === 'string') {
        S.extras[idx] = { id: s.id, variantId: '', label: s.name, variantName: '', price: s.price, quantity: next };
      } else {
        S.extras[idx].quantity = next;
      }
      saveDraft();
      renderStep2();
      renderSummary();
      return revalidatePromo();
    }
    return;
  }
  if (t.dataset.agree !== undefined) {
    S.agree = t.checked;
    S.error = '';
    if (S.agree && S.fieldErrors.agree) {
      delete S.fieldErrors.agree;
      renderStep2();
    }
    saveDraft();
    renderError();
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#date-cal-wrap')) {
    const pop = $('#date-cal-popover');
    const btn = $('#date-cal-btn');
    if (pop && !pop.classList.contains('hidden')) {
      pop.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }
  if (e.target.closest('[data-login-now]') || e.target.closest('header a[href*="dang-nhap"]')) {
    saveDraft();
  }
});

// Cứ 30 giây vẽ lại lưới giờ để khóa các khung vừa trôi qua
setInterval(() => S.step === 1 && renderSlots(), 30000);

// Cảnh báo rời trang (BeforeUnload Confirmation) chỉ áp dụng riêng cho Bước 2 (Nhập thông tin đặt sân)
const handleBeforeUnload = (event) => {
  if (S.step === 2) {
    event.preventDefault();
    event.returnValue = 'Dữ liệu đặt sân đang nhập có thể không được lưu.';
    return 'Dữ liệu đặt sân đang nhập có thể không được lưu.';
  }
};
window.addEventListener('beforeunload', handleBeforeUnload);
window.onbeforeunload = handleBeforeUnload;

if (PAGE.rebookBooking) {
  startRebook(PAGE.rebookBooking, {
    offsetDays: Number(PAGE.rebookBooking.offsetDays) || 0,
    keepSlot: true,
    preferStep2: true,
  });
} else {
  restoreDraft();
  renderAll();
  if (S.step === 1) {
    loadAvailability();
  } else if (S.step === 3 && S.booking) {
    if (S.booking.approvedAt && S.booking.paymentStatus === 'unpaid') {
      startHoldTimer();
    } else if (!S.booking.approvedAt) {
      startWaitingApprovalPoll();
    }
  }
}
