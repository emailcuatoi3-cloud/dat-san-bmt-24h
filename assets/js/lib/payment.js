// Thông tin nhận cọc — đọc từ config.php (window.APP) để chỉ phải sửa một nơi.
const APP = window.APP || {};
const bank = APP.bank || {};

export const bankAccount = {
  bankBin: bank.bin || '970422',
  bankName: bank.name || 'MB Bank',
  accountNumber: bank.account || '0388888888',
  accountName: bank.accountName || 'DAT SAN BMT 24H',
};

/** Tỷ lệ cọc mặc định khi khách chọn "cọc 30%" */
export const DEPOSIT_RATE = APP.depositRate || 0.3;
/** Số phút giữ sân trong lúc khách quét mã chuyển khoản */
export const HOLD_MINUTES = APP.holdMinutes || 15;
/** Số giây hệ thống chờ để đối soát giao dịch rồi tự động xác nhận tiền cọc */
export const AUTO_CONFIRM_SECONDS = APP.autoConfirmSeconds || 5;
export const HOTLINE = APP.hotline || '0262 399 8888';

export const buildVietQrUrl = (amount, content) =>
  `https://img.vietqr.io/image/${bankAccount.bankBin}-${bankAccount.accountNumber}-compact2.png?amount=${Math.round(
    amount,
  )}&addInfo=${encodeURIComponent(content)}&accountName=${encodeURIComponent(bankAccount.accountName)}`;

export const buildTicketQrUrl = (payload) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=${encodeURIComponent(payload)}`;

export const VIETQR_BANKS = [
  { code: 'VCB', bin: '970436', name: 'Vietcombank' },
  { code: 'MB', bin: '970422', name: 'MB Bank' },
  { code: 'TCB', bin: '970407', name: 'Techcombank' },
  { code: 'BIDV', bin: '970418', name: 'BIDV' },
  { code: 'ICB', bin: '970415', name: 'VietinBank' },
  { code: 'ACB', bin: '970416', name: 'ACB' },
  { code: 'VPB', bin: '970432', name: 'VPBank' },
  { code: 'TPB', bin: '970423', name: 'TPBank' },
  { code: 'STB', bin: '970403', name: 'Sacombank' },
  { code: 'VBA', bin: '970405', name: 'Agribank' },
  { code: 'HDB', bin: '970437', name: 'HDBank' },
  { code: 'VIB', bin: '970441', name: 'VIB' },
  { code: 'SHB', bin: '970443', name: 'SHB' },
  { code: 'OCB', bin: '970448', name: 'OCB' },
  { code: 'MSB', bin: '970426', name: 'MSB' },
  { code: 'SEAB', bin: '970440', name: 'SeABank' },
  { code: 'EIB', bin: '970431', name: 'Eximbank' },
  { code: 'LPB', bin: '970449', name: 'LPBank' },
  { code: 'CAKE', bin: '546034', name: 'Cake by VPBank' },
  { code: 'TIMO', bin: '963388', name: 'Timo by BVBank' },
  { code: 'NAB', bin: '970428', name: 'Nam A Bank' },
  { code: 'BVB', bin: '970454', name: 'BVBank' },
];

export const buildRefundVietQrUrl = (bin, accountNumber, amount, code, accountName = '') => {
  if (!bin || !accountNumber) return '';
  const info = `HOAN COC ${code || ''}`.trim();
  return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(accountNumber)}-compact2.png?amount=${Math.max(0, Math.round(Number(amount) || 0))}&addInfo=${encodeURIComponent(info)}${accountName ? `&accountName=${encodeURIComponent(accountName)}` : ''}`;
};

/** Giải mã chuỗi TLV chuẩn EMVCo / VietQR để tự nhận diện Ngân hàng & Số tài khoản */
const parseEmvTlv = (str) => {
  const map = {};
  let i = 0;
  while (i + 4 <= str.length) {
    const tag = str.slice(i, i + 2);
    const len = Number(str.slice(i + 2, i + 4));
    if (!Number.isFinite(len) || len < 0 || i + 4 + len > str.length) break;
    map[tag] = str.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return map;
};

export const parseVietQrPayload = (raw) => {
  const text = String(raw || '').trim();
  if (!text || !text.startsWith('0002')) return null;
  const root = parseEmvTlv(text);
  const merchant = root['38'] ? parseEmvTlv(root['38']) : null;
  if (!merchant || !merchant['01']) return null;
  const bene = parseEmvTlv(merchant['01']);
  const bankBin = String(bene['00'] || '').replace(/\D/g, '');
  const bankAccount = String(bene['01'] || '').trim();
  if (!bankBin || !bankAccount) return null;
  const bankMatch = VIETQR_BANKS.find((bk) => bk.bin === bankBin);
  const rawName = String(root['59'] || '').trim();
  const bankHolder = rawName && !/^QR/i.test(rawName) ? rawName.toUpperCase() : '';
  return {
    bankBin,
    bankName: bankMatch ? bankMatch.name : '',
    bankAccount,
    bankHolder,
  };
};

/** Đọc file ảnh QR người dùng tải lên (tối đa 5MB), nén gọn và thử tự giải mã VietQR nếu trình duyệt hỗ trợ */
export const readQrImageFile = async (file) => {
  if (!file) throw new Error('Vui lòng chọn tệp ảnh mã QR.');
  if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type || '')) {
    throw new Error('Chỉ hỗ trợ ảnh định dạng PNG, JPG, WEBP hoặc GIF.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ảnh mã QR vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.');
  }

  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Tệp ảnh không hợp lệ hoặc bị hỏng.'));
    el.src = rawDataUrl;
  });

  let decoded = null;
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const codes = await detector.detect(img);
      for (const c of codes || []) {
        const parsed = parseVietQrPayload(c.rawValue);
        if (parsed) {
          decoded = parsed;
          break;
        }
      }
    } catch { /* bỏ qua nếu trình duyệt không giải mã được */ }
  }

  let dataUrl = rawDataUrl;
  const maxDim = 900;
  if (img.naturalWidth > maxDim || img.naturalHeight > maxDim || file.size > 900 * 1024) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    }
  }

  return { dataUrl, decoded };
};

export const resolveRefundQrSrc = (src, base = APP.base || '') => {
  const s = String(src || '').trim();
  if (!s) return '';
  if (s.startsWith('data:') || s.startsWith('http://') || s.startsWith('https://')) return s;
  return `${base}${s.startsWith('/') ? s : `/${s}`}`;
};
