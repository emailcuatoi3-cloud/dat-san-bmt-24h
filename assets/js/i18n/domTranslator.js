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
 *
 * Bản tiếng Anh không còn dấu tiếng Việt: tên riêng sót lại được bỏ dấu tự động.
 * Ngoài DOM của trang, các kênh sau cũng được dịch tự động (không cần gọi tay):
 * alert/confirm/prompt, thông báo trình duyệt, chữ vẽ trên canvas, cửa sổ in mở bằng window.open('').
 * Muốn giữ nguyên một vùng: thêm thuộc tính data-no-i18n.
 *
 * Giá trị ĐIỀN SẴN trong ô nhập (do lập trình viên đặt, không phải dữ liệu người dùng):
 * thêm data-i18n-value (hoặc data-i18n-value="romanize" nếu là tên người). Ô hiển thị tiếng Anh
 * nhưng formData() / I18N.source() vẫn trả về tiếng Việt gốc để lưu. Người dùng sửa ô thì
 * giữ nguyên chữ họ gõ. KHÔNG gắn cho ô đang hiện dữ liệu lấy từ CSDL.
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
  whenSettled,
} from "./autoTranslate.js?v=20261205_02";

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
const VIETNAMESE_PATTERN = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
const hasVietnamese = (value) => VIETNAMESE_PATTERN.test(String(value).normalize("NFC"));
const romanizeVietnamese = (value) => {
  const text = String(value || "");
  if (!hasVietnamese(text)) return text;
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
};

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

/** Tra cache dịch tự động cho cả chuỗi; chưa có thì xin server dịch. */
const lookupAuto = (key) => {
  if (shouldSkip(key)) return null;
  const { masked, tokens } = maskNumbers(key);
  const auto = lookupRuntime(masked);
  if (auto) return unmaskNumbers(auto, tokens);
  enqueueMissing(masked);
  return null;
};

const translateValue = (source) => {
  const key = normalize(source);
  if (!key) return source;
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  const finish = (text) => `${leading}${romanizeVietnamese(localizeDynamicText(text))}${trailing}`;

  // 1. Từ điển tĩnh
  const hit = mergedDictionary[key];
  if (hit) return finish(hit);

  // 2. Mẫu regex. Nếu mẫu chỉ dịch được một phần (còn tiếng Việt) thì ưu tiên
  //    bản dịch cả câu của tầng tự động, trong lúc chờ vẫn hiện kết quả của mẫu.
  for (let index = 0; index < mergedPatterns.length; index += 1) {
    const rule = mergedPatterns[index];
    if (rule.pattern.test(key)) {
      const replaced = key.replace(rule.pattern, rule.replace);
      return finish((hasVietnamese(replaced) && lookupAuto(key)) || replaced);
    }
  }

  // 3. Mã code / email / URL / thương hiệu: không cần dịch, chỉ bỏ dấu
  if (shouldSkip(key)) return finish(key);

  // 4. Cache dịch tự động; chưa có thì tạm giữ nguyên tiếng Việt chờ server
  const auto = lookupAuto(key);
  return auto ? finish(auto) : localizeDynamicText(source);
};

/** Dịch một chuỗi nằm ngoài DOM theo ngôn ngữ đang chọn. */
const translateText = (text) => {
  const value = String(text ?? "");
  return currentLanguage === "en" ? translateValue(value) : value;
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
const fieldEntries = /* @__PURE__ */ new WeakMap();
const fieldOutput = (field, source) => {
  if (currentLanguage !== "en") return source;
  return field.getAttribute("data-i18n-value") === "romanize" ? romanizeVietnamese(source) : translateValue(source);
};
/** Dịch giá trị điền sẵn của ô nhập, chỉ khi người dùng chưa sửa. */
const applyFieldValue = (field) => {
  let entry = fieldEntries.get(field);
  if (!entry) {
    if (field.value !== field.defaultValue) return;
    entry = { source: field.value, output: field.value };
    fieldEntries.set(field, entry);
  }
  if (field.value !== entry.output) return;
  entry.output = fieldOutput(field, entry.source);
  if (field.value !== entry.output) field.value = entry.output;
};
/** Gán giá trị mẫu (tiếng Việt) vào ô nhập bằng code, ví dụ khi bấm nút "chọn mẫu". */
const setFieldValue = (field, source) => {
  if (!field) return;
  if (!field.hasAttribute("data-i18n-value")) field.setAttribute("data-i18n-value", "");
  const output = fieldOutput(field, String(source));
  fieldEntries.set(field, { source: String(source), output });
  field.value = output;
};
/** Giá trị dùng để lưu: bản gốc nếu người dùng chưa sửa bản dịch. */
const fieldSource = (field) => {
  if (!field) return "";
  const entry = fieldEntries.get(field);
  return entry && field.value === entry.output ? entry.source : field.value;
};
const titleEntries = /* @__PURE__ */ new WeakMap();
const applyDocumentTitle = (doc, language) => {
  const current = doc.title;
  let entry = titleEntries.get(doc);
  if (!entry || current !== entry.source && current !== entry.output) {
    entry = { source: current, output: current };
    titleEntries.set(doc, entry);
  }
  entry.output = language === "en" && entry.source ? translateValue(entry.source) : entry.source;
  if (doc.title !== entry.output) {
    doc.title = entry.output;
  }
};
const translateTree = (doc) => {
  if (!doc || !doc.body) return;
  hasOptOut = doc.body.querySelector("[data-no-i18n]") !== null;
  hasForced = doc.body.querySelector("[data-i18n-en]") !== null;
  hasRomanize = doc.body.querySelector("[data-i18n-romanize]") !== null;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    applyTextNode(node, currentLanguage);
    node = walker.nextNode();
  }
  const elements = doc.body.querySelectorAll("*");
  elements.forEach((element) => {
    if (element.hasAttribute("data-i18n-value")) applyFieldValue(element);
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
  applyDocumentTitle(doc, currentLanguage);
};
const popups = /* @__PURE__ */ new Set();
const runPass = () => {
  if (typeof document === "undefined" || !document.body) return;
  applying = true;
  try {
    translateTree(document);
    popups.forEach((win) => {
      if (win.closed) popups.delete(win);
      else translateTree(win.document);
    });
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
/**
 * Móc vào các kênh hiển thị chữ nằm ngoài DOM, để code tính năng mới
 * không phải tự gọi hàm dịch.
 */
const installGlobalHooks = () => {
  ["alert", "confirm", "prompt"].forEach((name) => {
    const native = window[name].bind(window);
    window[name] = (message = "", ...rest) => native(translateText(message), ...rest);
  });

  // Cửa sổ in (window.open('') rồi document.write)
  const nativeOpen = window.open.bind(window);
  window.open = (...args) => {
    const win = nativeOpen(...args);
    if (win && (!args[0] || args[0] === "about:blank")) {
      const doc = win.document;
      const nativeClose = doc.close.bind(doc);
      doc.close = () => {
        nativeClose();
        popups.add(win);
        runPass();
      };
    }
    return win;
  };

  if (typeof window.Notification === "function") {
    window.Notification = class extends window.Notification {
      constructor(title, options = {}) {
        super(translateText(title), options.body ? { ...options, body: translateText(options.body) } : options);
      }
    };
  }

  const canvas = window.CanvasRenderingContext2D?.prototype;
  if (canvas) {
    ["fillText", "strokeText"].forEach((name) => {
      const native = canvas[name];
      canvas[name] = function (text, ...rest) {
        const value = String(text);
        return native.call(this, hasVietnamese(value) ? translateText(value) : value, ...rest);
      };
    });
  }

  // Dành cho code cần dịch chủ động (ví dụ phải đo chữ trước khi vẽ)
  window.I18N = {
    t: translateText,
    setValue: setFieldValue,
    source: fieldSource,
    settled: whenSettled,
    revision: runtimeRevision,
  };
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
    attributeFilter: [...TRANSLATED_ATTRIBUTES, "value", "data-i18n-value"],
  });
  // Tiêu đề tab đổi bằng JS (document.title = ...) nằm ngoài body
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
};

// Khi server trả về bản dịch mới -> quét lại DOM để thay chữ
onRuntimeUpdate(() => {
  if (currentLanguage === "en") schedulePass();
});

const initDomLanguage = () => {
  if (!window.I18N) installGlobalHooks();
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