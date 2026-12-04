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
