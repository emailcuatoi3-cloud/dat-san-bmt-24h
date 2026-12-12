import { minutesToTime, timeToMinutes } from "./booking.js";
const toMinutes = (time) => {
  const [hour, minute] = time.split(":").map((part) => Number(part));
  return hour * 60 + (minute || 0);
};
const buildDaySlots = (court) => {
  const start = toMinutes(court.openTime);
  const end = toMinutes(court.closeTime);
  const slots = [];
  for (let cursor = start; cursor < end; cursor += 60) {
    slots.push(minutesToTime(cursor % 1440));
  }
  return slots;
};
/** Sinh lưới giờ theo từng tiếng và tự động chèn mốc :30 ngay sau các đơn kết thúc lệch 30 phút. */
const buildDynamicDaySlots = (
  court,
  {
    occupiedDetails = [],
    blockedSlots = [],
    recurringOccupiedDetails = [],
    recurringBlockedDetails = [],
    fieldType = "",
    spaceType = "",
    bookingType = "single",
    keepSlots = [],
    openTime = "",
    closeTime = "",
    minDuration = 60,
    includeCloseTail = true
  } = {}
) => {
  if (!court) return [];
  const openMin = toMinutes(openTime || court.openTime || "05:00");
  const closeMin = toMinutes(closeTime || court.closeTime || "23:00");
  const slotSet = new Set();
  for (let cursor = openMin; includeCloseTail ? cursor < closeMin : cursor + minDuration <= closeMin; cursor += 60) {
    slotSet.add(cursor);
  }

  const matchesAttrs = (item) => {
    const matchField = !item.fieldType || !fieldType || item.fieldType === fieldType;
    const matchSpace = !item.spaceType || !spaceType || item.spaceType === spaceType;
    return matchField && matchSpace;
  };
  const toInterval = (item) => {
    if (typeof item === "string") {
      const sM = toMinutes(item);
      return { startMin: sM, endMin: sM + 60 };
    }
    const sM = typeof item.startMin === "number" ? item.startMin : toMinutes(item.slot);
    const eM = typeof item.endMin === "number" ? item.endMin : sM + 60;
    return { startMin: sM, endMin: eM };
  };

  const intervals = [];
  const offGridSources = [];
  if (Array.isArray(occupiedDetails)) {
    for (const item of occupiedDetails) {
      if (!matchesAttrs(item)) continue;
      const iv = toInterval(item);
      intervals.push(iv);
      offGridSources.push(iv);
    }
  }
  if (bookingType === "recurring") {
    if (Array.isArray(recurringOccupiedDetails)) {
      for (const item of recurringOccupiedDetails) {
        if (!matchesAttrs(item)) continue;
        const iv = toInterval(item);
        intervals.push(iv);
        offGridSources.push(iv);
      }
    }
    if (Array.isArray(recurringBlockedDetails)) {
      for (const item of recurringBlockedDetails) {
        intervals.push(toInterval(item));
      }
    }
  }
  if (Array.isArray(blockedSlots)) {
    for (const s of blockedSlots) {
      if (s) intervals.push(toInterval(s));
    }
  }

  const overlapsAny = (startM, endM) => intervals.some((iv) => startM < iv.endMin && endM > iv.startMin);
  const isOffGrid = (m) => m > openMin && m + minDuration <= closeMin && (m - openMin) % 60 !== 0;

  for (const src of offGridSources) {
    if (isOffGrid(src.endMin) && !overlapsAny(src.endMin, src.endMin + minDuration)) {
      slotSet.add(src.endMin);
    }
    if (isOffGrid(src.startMin)) {
      slotSet.add(src.startMin);
    }
  }

  for (const s of keepSlots || []) {
    if (typeof s === "string" && /^\d{2}:\d{2}$/.test(s)) {
      const m = toMinutes(s);
      if (m >= openMin && m < closeMin) slotSet.add(m);
    }
  }

  return Array.from(slotSet)
    .sort((a, b) => a - b)
    .map((m) => minutesToTime(m % 1440));
};
const getPriceBands = (court) => {
  if (court.priceBands && court.priceBands.length > 0) return court.priceBands;
  return [
    {
      id: "all",
      label: "Cả ngày",
      shortLabel: "Cả ngày",
      start: court.openTime,
      end: court.closeTime,
      price: court.pricePerHour
    }
  ];
};
const pricePerHourAt = (court, slot) => {
  const minute = toMinutes(slot);
  const band = getPriceBands(court).find(
    (item) => minute >= toMinutes(item.start) && minute < toMinutes(item.end)
  );
  return band ? band.price : court.pricePerHour;
};
const priceBandAt = (court, slot) => {
  const minute = toMinutes(slot);
  return getPriceBands(court).find((item) => minute >= toMinutes(item.start) && minute < toMinutes(item.end));
};
const calcRawCourtPriceForRange = (court, startSlot, durationMinutes) => {
  if (!startSlot) return 0;
  let total = 0;
  let remaining = durationMinutes;
  let cursor = timeToMinutes(startSlot);
  while (remaining > 0) {
    const chunk = Math.min(30, remaining);
    total += pricePerHourAt(court, minutesToTime(cursor)) * chunk / 60;
    remaining -= chunk;
    cursor += chunk;
  }
  return total;
};
const calcCourtPriceForRange = (court, startSlot, durationMinutes) => {
  return Math.round(calcRawCourtPriceForRange(court, startSlot, durationMinutes) / 1e3) * 1e3;
};
const getPriceBandsInRange = (court, startSlot, durationMinutes) => {
  if (!court || !startSlot) return [];
  const bands = [];
  let remaining = durationMinutes;
  let cursor = timeToMinutes(startSlot);
  while (remaining > 0) {
    const chunk = Math.min(60, remaining);
    const band = priceBandAt(court, minutesToTime(cursor));
    if (band && !bands.some((b) => b.id === band.id)) bands.push(band);
    remaining -= chunk;
    cursor += chunk;
  }
  return bands;
};
const lowestPrice = (court) => Math.min(...getPriceBands(court).map((band) => band.price));
const highestPrice = (court) => Math.max(court.pricePerHour, ...getPriceBands(court).map((band) => band.price));
const peakBand = (court) => getPriceBands(court).find((band) => band.peak);
const fieldPriceStep = (court) => {
  if (typeof court.fieldPriceStep === "number") return court.fieldPriceStep;
  return court.sport === "football" ? 14e4 : 3e4;
};
const formatBandName = (band) => `${band.shortLabel} ${band.start} - ${band.end}`;
const describeBandGap = (court) => {
  const bands = getPriceBands(court);
  if (bands.length < 2) return "";
  const cheapest = [...bands].sort((first, second) => first.price - second.price)[0];
  const priciest = [...bands].sort((first, second) => second.price - first.price)[0];
  if (cheapest.price === priciest.price) return "";
  return `${formatBandName(cheapest)}: ${new Intl.NumberFormat("vi-VN").format(cheapest.price)}đ · ${formatBandName(
    priciest
  )}: ${new Intl.NumberFormat("vi-VN").format(priciest.price)}đ`;
};
export {
  buildDaySlots,
  buildDynamicDaySlots,
  calcCourtPriceForRange,
  calcRawCourtPriceForRange,
  describeBandGap,
  fieldPriceStep,
  getPriceBands,
  getPriceBandsInRange,
  highestPrice,
  lowestPrice,
  peakBand,
  priceBandAt,
  pricePerHourAt
};
