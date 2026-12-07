/**
 * Runtime dịch tự động phía client.
 *
 * Mục tiêu: thêm tính năng / text mới KHÔNG CẦN SỬA CODE DỊCH.
 * Cơ chế:
 *   1. Khi đổi sang EN, nạp sẵn toàn bộ cache bản dịch từ /api/i18n.php?action=dump
 *      (lưu localStorage nên lần sau mở web là có ngay, không chờ mạng).
 *   2. domTranslator quét DOM, chuỗi nào không có trong từ điển tĩnh thì đẩy vào hàng đợi.
 *   3. Hàng đợi gom lô, gọi /api/i18n.php?action=translate, server dịch (AI) + cache lại,
 *      client nhận bản dịch -> tăng revision -> domTranslator quét lại và thay chữ.
 *
 * Không import ui.js để tránh phụ thuộc vòng; dùng trực tiếp window.APP.base.
 */

const CACHE_PREFIX = 'datsanbmt:i18n:';
const FLUSH_DELAY_MS = 80;              // gom chuỗi mới trong 80ms rồi gửi ngay
const MAX_PER_REQUEST = 60;             // tối đa 60 chuỗi mỗi lượt gọi
const MAX_CHARS_PER_REQUEST = 8000;     // và tối đa chừng này ký tự (đoạn văn dài)
export const MAX_TEXT_LENGTH = 4000;    // khớp I18N_MAX_TEXT_LENGTH phía server
const MAX_LOCAL_ENTRIES = 6000;         // chặn localStorage phình to
const RETRY_DELAY_MS = 2500;            // bị hạn mức thì chờ rồi xin tiếp, mỗi lần chờ gấp đôi
const MAX_RETRY_DELAY_MS = 30000;
const MAX_RETRIES = 6;                  // đủ để vượt qua cửa sổ hạn mức 1 phút của server

const base = () => (window.APP && window.APP.base) || '';

let lang = 'vi';
let store = Object.create(null); // chuỗi gốc -> bản dịch
let revision = 0;                // tăng mỗi khi có bản dịch mới -> trigger quét lại
let serverRev = '';              // phiên bản đồng bộ từ server cho cache cục bộ
let pending = new Set();         // chuỗi đang chờ gửi
let requested = new Set();       // chuỗi đã gửi (không gửi lại trong phiên này)
let unresolved = new Set();      // chuỗi server không dịch được -> bỏ qua vĩnh viễn
let retryCounts = new Map();     // đếm số lần thử lại theo chuỗi khi gặp hạn mức
let flushTimer = 0;
let retryTimer = 0;
let retryQueue = new Set();      // chuỗi đang chờ tới lượt thử lại
let retryDelay = RETRY_DELAY_MS;
let inflight = false;
let warmedUp = false;
let refreshPromise = null;
let disabled = false;            // server tắt dịch tự động
const listeners = new Set();

/* ----------------------- Bộ lọc chuỗi không cần dịch ----------------------- */

const SKIP_PATTERNS = [
    /^[\d\s.,:/+\-%đ]+$/u,                   // chỉ số / tiền / phần trăm
    /^\d{1,2}:\d{2}(\s*[-–]\s*\d{1,2}:\d{2})?$/u, // khung giờ
    /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/u,       // ngày tháng
    /^[\w.+-]+@[\w.-]+\.\w+$/u,              // email
    /^(https?:\/\/|\/|\.\/|\.\.\/|www\.)/u,  // URL / đường dẫn
    /^#?[A-Z0-9][A-Z0-9_-]{1,23}$/,          // mã ưu đãi, mã đơn (QUAY50K, #BMT20261204-9222)
    /^\p{Lu}{2}$/u,                          // ký hiệu viết tắt 2 chữ in hoa (ĐL, TH)
];

const BRAND = new Set(['Đặt Sân BMT 24H', 'BMT 24H', 'VietQR', 'MB Bank', 'Google', 'Facebook', 'Zalo']);

export const shouldSkip = (text) => {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return true;
    if (t.length < 2 || t.length > MAX_TEXT_LENGTH) return true;
    if (!/\p{L}/u.test(t)) return true;         // không có chữ cái nào
    if (BRAND.has(t)) return true;
    return SKIP_PATTERNS.some((re) => re.test(t));
};

/* ------------------------- Che số để dùng chung bản dịch ------------------------- */

/**
 * Chuỗi có số thay đổi liên tục (đếm ngược, số lượt, giá tiền) nếu lưu nguyên văn
 * thì mỗi giây lại là một chuỗi mới -> dịch không bao giờ kịp.
 * Che số thành {{0}}, {{1}} rồi mới tra/lưu: "24 ngày 08:28:59" và "6 ngày 23:32:16"
 * dùng CHUNG một bản dịch "{{0}} days {{1}}", dịch 1 lần là xong mãi mãi.
 */
// Riêng số trong "Thứ 3" là tên ngày trong tuần, phải để nguyên thì mới dịch đúng thành "Tuesday".
const NUMBER_PATTERN = /(?<![\p{L}\d@#_-])(?<![Tt]hứ )\d(?:[\d.,:/]*\d)?(?:\s*(?:đ|VNĐ|VND|%)(?!\p{L}))?(?![\p{L}\d@_-])/gu;

export const maskNumbers = (text) => {
    const tokens = [];
    const masked = String(text).replace(NUMBER_PATTERN, (match) => {
        const key = `{{${tokens.length}}}`;
        tokens.push(match);
        return key;
    });
    return { masked, tokens };
};

export const unmaskNumbers = (text, tokens) => {
    if (!tokens || tokens.length === 0) return text;
    return String(text).replace(/\{\{(\d+)\}\}/g, (match, index) => {
        const value = tokens[Number(index)];
        return value === undefined ? match : value;
    });
};

/* --------------------------- Cache trên localStorage --------------------------- */

const cacheKey = (code) => `${CACHE_PREFIX}${code}`;

const readLocal = (code) => {
    try {
        const raw = window.localStorage.getItem(cacheKey(code));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.map !== 'object') return null;
        return parsed;
    } catch {
        return null;
    }
};

const writeLocal = (code) => {
    try {
        let map = store;
        const keys = Object.keys(map);
        if (keys.length > MAX_LOCAL_ENTRIES) {
            map = Object.create(null);
            keys.slice(-MAX_LOCAL_ENTRIES).forEach((k) => { map[k] = store[k]; });
            store = map;
        }
        window.localStorage.setItem(cacheKey(code), JSON.stringify({ rev: serverRev, at: Date.now(), map }));
    } catch {
        /* hết dung lượng hoặc bị chặn -> bỏ qua, chỉ mất cache */
    }
};

/* --------------------------------- Gọi API --------------------------------- */

async function callApi(action, body) {
    const method = body === undefined ? 'GET' : 'POST';
    let target = `${base()}/api/i18n.php?action=${encodeURIComponent(action)}`;
    const opts = { method, credentials: 'same-origin', headers: {} };
    if (method === 'POST') {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
    } else if (body === undefined && action === 'dump') {
        target += `&lang=${encodeURIComponent(lang)}`;
        if (serverRev) {
            target += `&rev=${encodeURIComponent(serverRev)}`;
        }
    }
    const res = await fetch(target, opts);
    const json = await res.json();
    if (!json || json.ok === false) throw new Error((json && json.error) || 'i18n request failed');
    return json.data || {};
}

const notify = () => {
    revision += 1;
    listeners.forEach((cb) => {
        try { cb(revision); } catch { /* listener lỗi không được làm chết vòng lặp */ }
    });
};

const mergeMap = (map) => {
    let added = 0;
    Object.keys(map || {}).forEach((src) => {
        const dst = map[src];
        if (typeof dst !== 'string' || !dst) return;
        if (store[src] === dst) return;
        store[src] = dst;
        added += 1;
    });
    return added;
};

/**
 * Làm mới cache từ server. Cache cục bộ đã được nạp ĐỒNG BỘ ở setRuntimeLanguage
 * nên lượt quét DOM đầu tiên đã có bản dịch -> đổi trang là hiện tiếng Anh ngay,
 * hàm này chỉ chạy nền để lấy các bản dịch mới phát sinh.
 */
async function refresh() {
    if (warmedUp || disabled || lang === 'vi') return refreshPromise;
    warmedUp = true;

    refreshPromise = (async () => {
        try {
            const data = await callApi('dump');
            if (data.enabled === false) { disabled = true; return; }
            if (data.unchanged) return;
            const added = mergeMap(data.map);
            if (typeof data.rev === 'string' && data.rev) {
                serverRev = data.rev;
            }
            writeLocal(lang);
            if (added) notify();
        } catch {
            /* mất mạng -> vẫn dùng cache cũ, giao diện giữ tiếng Việt cho chuỗi thiếu */
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

/** Gửi lô chuỗi mới cho server dịch. */
async function flush() {
    flushTimer = 0;
    if (inflight || disabled || lang === 'vi' || pending.size === 0) return;

    if (refreshPromise) {
        await refreshPromise;
        if (disabled || lang === 'vi') return;
    }

    // Bỏ chuỗi vừa có bản dịch (do bản dump về sau khi đã xếp hàng)
    Array.from(pending).forEach((t) => { if (store[t]) pending.delete(t); });
    if (pending.size === 0) return;

    const texts = [];
    let chars = 0;
    for (const t of pending) {
        if (texts.length >= MAX_PER_REQUEST || (texts.length && chars + t.length > MAX_CHARS_PER_REQUEST)) break;
        texts.push(t);
        chars += t.length;
    }
    texts.forEach((t) => {
        pending.delete(t);
        requested.add(t);
    });

    inflight = true;
    try {
        const data = await callApi('translate', { lang, texts });
        const added = mergeMap(data.map);
        if (typeof data.rev === 'string' && data.rev) {
            serverRev = data.rev;
        }
        if (data.limited) {
            // Server đang bị hạn mức hoặc lỗi tạm thời -> thử lại sau
            (data.missing || []).forEach(retryLater);
        } else {
            retryDelay = RETRY_DELAY_MS;
            (data.missing || []).forEach((t) => unresolved.add(t));
        }
        if (added) {
            writeLocal(lang);
            notify();
        }
    } catch {
        texts.forEach(retryLater);   // thất bại mạng: thử lại có giới hạn
    } finally {
        inflight = false;
        if (pending.size > 0) schedule();
    }
}

const schedule = () => {
    if (flushTimer || disabled) return;
    flushTimer = window.setTimeout(flush, FLUSH_DELAY_MS);
};

/** Xếp chuỗi vào hàng chờ thử lại (giãn dần), quá số lần thì bỏ qua trong phiên này. */
const retryLater = (text) => {
    const count = (retryCounts.get(text) || 0) + 1;
    retryCounts.set(text, count);
    if (count > MAX_RETRIES) {
        unresolved.add(text);
        return;
    }
    retryQueue.add(text);
    if (retryTimer || disabled) return;
    retryTimer = window.setTimeout(() => {
        retryTimer = 0;
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
        retryQueue.forEach((t) => {
            requested.delete(t);
            pending.add(t);
        });
        retryQueue.clear();
        schedule();
    }, retryDelay);
};

/* ------------------------------- API công khai ------------------------------- */

/** Bản dịch đã có trong cache runtime (hoặc undefined). */
export const lookupRuntime = (text) => store[text];

/** Ghi nhận chuỗi chưa dịch được để gửi cho server. */
export const enqueueMissing = (text) => {
    if (disabled || lang === 'vi') return;
    const t = String(text || '');
    if (!t || store[t] || requested.has(t) || unresolved.has(t) || pending.has(t)) return;
    if (shouldSkip(t)) return;
    pending.add(t);
    schedule();
};

/** Chờ các bản dịch đang xin về xong (dùng cho ảnh vé, bản in). Hết giờ thì thôi. */
export const whenSettled = (timeoutMs = 8000) => new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
        const busy = inflight || pending.size > 0 || refreshPromise;
        if (!busy || disabled || lang === 'vi' || Date.now() - started >= timeoutMs) resolve();
        else window.setTimeout(check, 100);
    };
    check();
});

/** Revision hiện tại — domTranslator dùng để biết khi nào phải dịch lại. */
export const runtimeRevision = () => revision;

/** Đăng ký callback khi có bản dịch mới. */
export const onRuntimeUpdate = (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
};

/** Đổi ngôn ngữ hiện tại (gọi từ domTranslator). */
export const setRuntimeLanguage = (code) => {
    const next = code === 'vi' ? 'vi' : code;
    if (next === lang) return;
    lang = next;
    if (lang === 'vi') return;

    store = Object.create(null);
    serverRev = '';
    requested = new Set();
    unresolved = new Set();
    pending = new Set();
    retryCounts = new Map();
    retryQueue = new Set();
    retryDelay = RETRY_DELAY_MS;
    window.clearTimeout(retryTimer);
    retryTimer = 0;
    warmedUp = false;
    refreshPromise = null;

    // Nạp cache cục bộ NGAY (đồng bộ) để lượt quét DOM đầu tiên đã có bản dịch
    const local = readLocal(lang);
    if (local) {
        mergeMap(local.map);
        serverRev = typeof local.rev === 'string' ? local.rev : '';
    }

    refresh();
};