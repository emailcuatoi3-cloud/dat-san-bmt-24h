/**
 * Dịch giao diện ngay trên DOM (VI <-> EN).
 *
 * Thứ tự ưu tiên khi dịch một chuỗi:
 *   1. Từ điển tĩnh (dictionary.js + contentDictionary.js) — bản dịch tinh chỉnh tay.
 *   2. Mẫu regex (patterns) — câu có số / tên động.
 *   3. Cache dịch tự động (autoTranslate.js -> api/i18n.php -> AI + CSDL).
 *   4. Chưa có bản dịch: giữ nguyên tiếng Việt, đồng thời đẩy chuỗi vào hàng đợi
 *      để server dịch; khi bản dịch về, quét lại và thay chữ.
 *
 * => Thêm text / tính năng mới KHÔNG cần sửa file từ điển nữa.
 */
import { enDictionary, enPatterns } from "./dictionary.js";
import { enContentDictionary, enContentPatterns } from "./contentDictionary.js";
import {
  enqueueMissing,
  lookupRuntime,
  maskNumbers,
  onRuntimeUpdate,
  runtimeRevision,
  setRuntimeLanguage,
  shouldSkip,
  unmaskNumbers,
} from "./autoTranslate.js?v=20261204_03";

const mergedDictionary = { ...enDictionary, ...enContentDictionary };
const mergedPatterns = [...enContentPatterns, ...enPatterns];
const STORAGE_KEY = "datsanbmt:language";
const TRANSLATED_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt", "label"];
const VALUE_INPUT_TYPES = new Set(["button", "submit", "reset"]);
const textEntries = /* @__PURE__ */ new WeakMap();
const attributeEntries = /* @__PURE__ */ new WeakMap();
let currentLanguage = "vi";
let observer = null;
let frameId = 0;
let applying = false;
let titleSource = null;
let titleApplied = "";
const normalize = (value) => value.replace(/\s+/g, " ").trim();
// "đ" chỉ là đơn vị tiền khi KHÔNG có chữ cái theo sau,
// tránh biến "chia đều 2 đội bóng" thành "2 VNDội bóng".
const MONEY_PATTERN = /(\d{1,3}(?:\.\d{3})+|\d+)\s*đ(?!\p{L})/gu;
const localizeDynamicText = (value) => {
  const withMoney = value.replace(MONEY_PATTERN, (match, digits) => {
    const amount = Number(digits.replace(/\./g, ""));
    if (!Number.isFinite(amount)) return match;
    return `${amount.toLocaleString("en-US")} VND`;
  });
  return withMoney.replace(/\/giờ/g, "/hour");
};

/**
 * Phần tử (và con của nó) có data-no-i18n sẽ không bị dịch.
 * hasOptOut được kiểm tra 1 lần mỗi lượt quét: trang không dùng data-no-i18n
 * thì bỏ qua hoàn toàn closest() để không làm chậm vòng lặp DOM.
 */
let hasOptOut = false;
let hasForced = false;
let hasRomanize = false;
const isOptedOut = (node) => {
  if (!hasOptOut) return false;
  const element = node && node.nodeType === 1 ? node : node?.parentElement;
  return Boolean(element && element.closest?.("[data-no-i18n]"));
};
const isRomanized = (node) => {
  if (!hasRomanize) return false;
  const element = node && node.nodeType === 1 ? node : node?.parentElement;
  return Boolean(element && element.closest?.("[data-i18n-romanize]"));
};
const romanizeVietnamese = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

/**
 * Nhãn tiếng Anh chỉ định sẵn: data-i18n-en="Football".
 * Dùng cho chỗ chật như thanh menu, nơi bản dịch đầy đủ quá dài làm vỡ bố cục.
 * Chỉ áp dụng khi phần tử chứa đúng một đoạn chữ, để không ghi đè nhầm.
 */
const forcedTextFor = (node) => {
  if (!hasForced) return null;
  const element = node.parentElement?.closest?.("[data-i18n-en]");
  if (!element) return null;
  const forced = element.getAttribute("data-i18n-en");
  if (forced === null || forced === "") return null;
  if (normalize(element.textContent || "") !== normalize(node.nodeValue || "")) return null;
  return forced;
};

/** Nhãn chỉ định cho thuộc tính: data-i18n-en-placeholder="Search..." */
const forcedAttributeFor = (element, attribute) => {
  if (!hasForced) return null;
  const forced = element.getAttribute(`data-i18n-en-${attribute}`);
  return forced === null || forced === "" ? null : forced;
};

const translateValue = (source) => {
  const key = normalize(source);
  if (!key) return source;
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";

  // 1. Từ điển tĩnh
  const hit = mergedDictionary[key];
  if (hit) return `${leading}${localizeDynamicText(hit)}${trailing}`;

  // 2. Mẫu regex
  for (let index = 0; index < mergedPatterns.length; index += 1) {
    const rule = mergedPatterns[index];
    if (rule.pattern.test(key)) {
      return `${leading}${localizeDynamicText(key.replace(rule.pattern, rule.replace))}${trailing}`;
    }
  }

  // 3. Cache dịch tự động — bỏ qua mã code/email/URL trước khi che số
  if (shouldSkip(key)) return localizeDynamicText(source);
  const { masked, tokens } = maskNumbers(key);
  const auto = lookupRuntime(masked);
  if (auto) return `${leading}${localizeDynamicText(unmaskNumbers(auto, tokens))}${trailing}`;

  // 4. Chưa có -> xin server dịch, tạm giữ nguyên tiếng Việt
  enqueueMissing(masked);
  return localizeDynamicText(source);
};

const SKIP_TAGS = ["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"];
const applyTextNode = (node, language) => {
  const value = node.nodeValue;
  if (value === null || !value.trim()) return;
  const parent = node.parentElement;
  if (parent && SKIP_TAGS.includes(parent.tagName)) return;
  if (isOptedOut(node)) return;
  let entry = textEntries.get(node);
  if (language === "vi") {
    if (entry && value === entry.output && value !== entry.source) {
      node.nodeValue = entry.source;
    }
    return;
  }
  const rev = runtimeRevision();
  const stale = !entry || entry.rev !== rev || (value !== entry.source && value !== entry.output);
  if (stale) {
    const source = value === entry?.output ? entry.source : value;
    const forced = forcedTextFor(node);
    let output;
    if (forced !== null) {
      const leading = source.match(/^\s*/)?.[0] ?? "";
      const trailing = source.match(/\s*$/)?.[0] ?? "";
      output = `${leading}${forced}${trailing}`;
    } else if (isRomanized(node)) {
      output = romanizeVietnamese(source);
    } else {
      output = translateValue(source);
    }
    entry = { source, output, rev };
    textEntries.set(node, entry);
  }
  if (node.nodeValue !== entry.output) {
    node.nodeValue = entry.output;
  }
};
const applyAttribute = (element, attribute, language) => {
  const value = element.getAttribute(attribute);
  if (value === null || !value.trim()) return;
  if (isOptedOut(element)) return;
  let entries = attributeEntries.get(element);
  if (!entries) {
    entries = {};
    attributeEntries.set(element, entries);
  }
  let entry = entries[attribute];
  if (language === "vi") {
    if (entry && value === entry.output && value !== entry.source) {
      element.setAttribute(attribute, entry.source);
    }
    return;
  }
  const rev = runtimeRevision();
  const stale = !entry || entry.rev !== rev || (value !== entry.source && value !== entry.output);
  if (stale) {
    const source = value === entry?.output ? entry.source : value;
    const forced = forcedAttributeFor(element, attribute);
    const output = forced !== null
      ? forced
      : (isRomanized(element) ? romanizeVietnamese(source) : translateValue(source));
    entry = { source, output, rev };
    entries[attribute] = entry;
  }
  if (value !== entry.output) {
    element.setAttribute(attribute, entry.output);
  }
};
const applyDocumentTitle = (language) => {
  const current = document.title;
  if (titleSource === null || current !== titleSource && current !== titleApplied) {
    titleSource = current;
  }
  const output = translateValue(titleSource);
  const target = language === "en" ? output : titleSource;
  titleApplied = target;
  if (document.title !== target) {
    document.title = target;
  }
};
const runPass = () => {
  if (typeof document === "undefined" || !document.body) return;
  applying = true;
  try {
    hasOptOut = document.body.querySelector("[data-no-i18n]") !== null;
    hasForced = document.body.querySelector("[data-i18n-en]") !== null;
    hasRomanize = document.body.querySelector("[data-i18n-romanize]") !== null;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      applyTextNode(node, currentLanguage);
      node = walker.nextNode();
    }
    const elements = document.body.querySelectorAll("*");
    elements.forEach((element) => {
      TRANSLATED_ATTRIBUTES.forEach((attribute) => {
        if (element.hasAttribute(attribute)) {
          applyAttribute(element, attribute, currentLanguage);
        }
      });
      if (
        element.tagName === "INPUT" &&
        VALUE_INPUT_TYPES.has((element.type || "").toLowerCase()) &&
        element.hasAttribute("value")
      ) {
        applyAttribute(element, "value", currentLanguage);
      }
    });
    applyDocumentTitle(currentLanguage);
  } finally {
    applying = false;
  }
};
const schedulePass = () => {
  if (frameId) return;
  frameId = window.requestAnimationFrame(() => {
    frameId = 0;
    runPass();
  });
};
const getStoredLanguage = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "vi") return saved;
  } catch {
  }
  return "vi";
};
const persistLanguage = (language) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
  }
};
const applyLanguage = (language) => {
  currentLanguage = language;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("lang", language === "vi" ? "vi" : "en");
  }
  setRuntimeLanguage(language === "vi" ? "vi" : "en");
  runPass();
};
const watchDomChanges = () => {
  if (observer || typeof document === "undefined" || !document.body) return;
  observer = new MutationObserver(() => {
    if (!applying) schedulePass();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...TRANSLATED_ATTRIBUTES, "value"],
  });
};

// Khi server trả về bản dịch mới -> quét lại DOM để thay chữ
onRuntimeUpdate(() => {
  if (currentLanguage === "en") schedulePass();
});

const initDomLanguage = () => {
  const language = getStoredLanguage();
  applyLanguage(language);
  watchDomChanges();
  return language;
};
export {
  applyLanguage,
  getStoredLanguage,
  initDomLanguage,
  persistLanguage,
  watchDomChanges
};