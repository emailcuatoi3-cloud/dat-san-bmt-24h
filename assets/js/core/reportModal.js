/**
 * Hộp thoại Gửi khiếu nại / Báo cáo vi phạm.
 * Dùng cho cả Khách hàng (báo cáo đánh giá, báo cáo sân, khiếu nại đơn)
 * và Chủ sân (khiếu nại đánh giá vi phạm gửi Quản trị viên).
 */
import { api, esc, openModal, toast } from './ui.js';

const REASONS_BY_TYPE = {
  review: [
    'Nội dung quảng cáo / spam bán hàng',
    'Ngôn từ xúc phạm, thô tục, bôi nhọ',
    'Đánh giá sai sự thật / vu khống',
    'Đối thủ cạnh tranh cố tình hạ uy tín',
    'Khách nhầm lẫn với sân khác',
    'Khác',
  ],
  booking: [
    'Không được hoàn tiền cọc (sau khi hủy đúng quy định)',
    'Sân không đúng lịch / bị chủ sân tự ý đổi/hủy',
    'Thái độ phục vụ của nhân viên / chủ sân chưa chuẩn mực',
    'Cơ sở vật chất khác xa thông tin mô tả trên web',
    'Thu tiền thừa / phụ thu không rõ ràng',
    'Khác',
  ],
  court: [
    'Thông tin bảng giá không đúng thực tế',
    'Số điện thoại hoặc địa chỉ sân bị sai',
    'Sân đã ngừng hoạt động',
    'Tiện ích (đèn, bóng, nước, gửi xe) không có như mô tả',
    'Khác',
  ],
  account: [
    'Hành vi quấy rối / đe dọa',
    'Gian lận / lừa đảo',
    'Khác',
  ],
};

const TITLES = {
  review: 'Báo cáo đánh giá vi phạm',
  booking: 'Gửi khiếu nại đơn đặt sân',
  court: 'Báo cáo thông tin sân',
  account: 'Báo cáo vi phạm tài khoản',
};

export function openReportModal({
  targetType = 'review',
  targetId = '',
  targetLabel = '',
  defaultReason = '',
  onSubmitted,
}) {
  const reasons = REASONS_BY_TYPE[targetType] || REASONS_BY_TYPE.review;
  const title = TITLES[targetType] || 'Gửi báo cáo / khiếu nại';
  const user = window.APP?.user;
  const initialName = user?.fullName || '';
  const initialContact = user?.phone || user?.email || '';

  const modal = openModal({
    size: 'max-w-lg',
    html: `
    <div class="flex items-start justify-between gap-3 border-b border-background-200 px-5 py-4">
      <div class="min-w-0">
        <h2 class="font-heading text-lg font-extrabold text-foreground-950 flex items-center gap-2">
          <i class="ri-alarm-warning-line text-accent-600"></i> ${esc(title)}
        </h2>
        <p class="mt-1 text-xs text-foreground-500 truncate">Đối tượng: <b>${esc(targetLabel || targetId)}</b></p>
      </div>
      <button type="button" data-close aria-label="Đóng" class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-500 transition-colors hover:bg-background-100 hover:text-foreground-900"><i class="ri-close-line text-xl" aria-hidden="true"></i></button>
    </div>
    <div class="px-5 py-4 space-y-4">
      <div class="rounded-md border border-accent-200 bg-accent-50/60 p-3 text-xs leading-relaxed text-accent-900 flex items-start gap-2">
        <i class="ri-shield-check-line text-accent-600 mt-0.5 text-sm"></i>
        <div>
          <p class="font-semibold">Quy trình xử lý minh bạch</p>
          <p class="text-[11px] text-accent-800">Khiếu nại sẽ được chuyển ngay đến Ban Quản trị Đặt Sân BMT 24H để đối soát trong 24 giờ. Vui lòng cung cấp thông tin trung thực để được hỗ trợ tốt nhất.</p>
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-foreground-700 mb-2">Lý do khiếu nại <span class="text-accent-600">*</span></label>
        <div class="space-y-1.5" data-reasons>
          ${reasons.map((r, i) => `
            <label class="flex items-center gap-2.5 p-2 rounded-md border border-background-200 hover:border-primary-400 hover:bg-background-50 cursor-pointer text-xs text-foreground-800 transition-colors">
              <input type="radio" name="report_reason" value="${esc(r)}" class="accent-primary-600" ${i === 0 ? 'checked' : ''}>
              <span>${esc(r)}</span>
            </label>
          `).join('')}
        </div>
      </div>

      <div>
        <label for="report-detail" class="block text-xs font-bold uppercase tracking-wider text-foreground-700 mb-1">Mô tả chi tiết sự việc <span class="text-accent-600">*</span></label>
        <textarea id="report-detail" rows="3" maxlength="1000" placeholder="Vui lòng nêu rõ thời gian, diễn biến sự việc hoặc bằng chứng để quản trị viên xử lý nhanh nhất..." class="w-full resize-none rounded-md border border-background-300 bg-white px-3 py-2 text-xs text-foreground-950 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"></textarea>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="report-name" class="block text-xs font-medium text-foreground-700 mb-1">Họ tên của bạn</label>
          <input id="report-name" type="text" value="${esc(initialName)}" placeholder="Nguyễn Văn A" class="w-full rounded-md border border-background-300 bg-white px-3 py-2 text-xs text-foreground-950 focus:border-primary-400 focus:outline-none">
        </div>
        <div>
          <label for="report-contact" class="block text-xs font-medium text-foreground-700 mb-1">SĐT / Email nhận phản hồi <span class="text-accent-600">*</span></label>
          <input id="report-contact" type="text" value="${esc(initialContact)}" placeholder="0912 345 678 hoặc email" class="w-full rounded-md border border-background-300 bg-white px-3 py-2 text-xs text-foreground-950 focus:border-primary-400 focus:outline-none">
        </div>
      </div>

      <div>
        <label class="block text-xs font-medium text-foreground-700 mb-1">Mức độ ưu tiên</label>
        <div class="flex gap-2">
          <label class="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-md border border-background-300 text-xs text-foreground-700 cursor-pointer has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50 has-[:checked]:text-primary-800 font-medium">
            <input type="radio" name="report_severity" value="medium" checked class="hidden">
            <span>Bình thường</span>
          </label>
          <label class="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-md border border-background-300 text-xs text-foreground-700 cursor-pointer has-[:checked]:border-accent-500 has-[:checked]:bg-accent-50 has-[:checked]:text-accent-800 font-medium">
            <input type="radio" name="report_severity" value="high" class="hidden">
            <span>Khẩn cấp (Cần can thiệp gấp)</span>
          </label>
        </div>
      </div>

      <p data-error class="hidden text-xs text-accent-700 font-medium bg-accent-50 p-2 rounded"></p>
    </div>
    <div class="flex flex-col-reverse gap-2.5 border-t border-background-200 px-5 py-3.5 sm:flex-row sm:justify-end bg-background-50/50">
      <button type="button" data-close class="cursor-pointer rounded-md border border-background-300 px-4 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400 hover:text-primary-700">Đóng</button>
      <button type="button" data-submit class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-700 disabled:opacity-60">
        <i class="ri-send-plane-line" aria-hidden="true"></i> Gửi khiếu nại cho Admin
      </button>
    </div>`,
  });

  const el = modal.el;
  const q = (s) => el.querySelector(s);
  const setError = (msg) => {
    const box = q('[data-error]');
    box.textContent = msg || '';
    box.classList.toggle('hidden', !msg);
  };

  q('[data-submit]').addEventListener('click', async (e) => {
    const reasonInput = el.querySelector('input[name=report_reason]:checked');
    const reason = reasonInput ? reasonInput.value.trim() : '';
    const detail = q('#report-detail').value.trim();
    const name = q('#report-name').value.trim();
    const contact = q('#report-contact').value.trim();
    const severityInput = el.querySelector('input[name=report_severity]:checked');
    const severity = severityInput ? severityInput.value : 'medium';

    if (!reason) return setError('Vui lòng chọn lý do khiếu nại.');
    if (detail.length < 5) return setError('Vui lòng mô tả chi tiết sự việc (ít nhất 5 ký tự).');
    if (!contact) return setError('Vui lòng nhập SĐT hoặc Email để Admin liên hệ đối soát.');

    const btn = e.currentTarget;
    btn.disabled = true;
    btn.innerHTML = '<i class="ri-loader-4-line animate-spin"></i> Đang gửi...';

    try {
      const res = await api('reviews', 'report_submit', {
        targetType,
        targetId,
        targetLabel,
        reason,
        detail,
        severity,
        reporterName: name,
        reporterContact: contact,
      });

      modal.close();
      toast('Đã gửi khiếu nại thành công! Quản trị viên sẽ xử lý trong 24 giờ.');
      if (onSubmitted) onSubmitted(res);
    } catch (err) {
      setError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="ri-send-plane-line"></i> Gửi khiếu nại cho Admin';
    }
  });
}
