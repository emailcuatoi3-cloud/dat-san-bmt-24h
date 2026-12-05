-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 04, 2026 at 01:39 PM
-- Server version: 8.4.3
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `datsan_bmt24h`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin_roles`
--

CREATE TABLE `admin_roles` (
  `key` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `permissions` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: các module được phép',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admin_roles`
--

INSERT INTO `admin_roles` (`key`, `name`, `description`, `permissions`, `updated_at`) VALUES
('content_editor', 'Biên tập nội dung', 'Quản lý banner, tin tức, FAQ, danh mục và khuyến mãi.', '[\"overview\", \"categories\", \"content\", \"promotions\"]', '2026-11-10 15:54:00'),
('moderator', 'Kiểm duyệt viên', 'Kiểm duyệt đánh giá, xử lý báo cáo và đơn đặt sân.', '[\"overview\", \"bookings\", \"moderation\", \"audit\"]', '2026-11-10 15:54:00'),
('super_admin', 'Quản trị cấp cao', 'Toàn quyền trên mọi module.', '[\"overview\", \"accounts\", \"courts\", \"bookings\", \"invoices\", \"categories\", \"content\", \"moderation\", \"promotions\", \"audit\"]', '2026-11-10 15:54:00'),
('support', 'Hỗ trợ khách hàng', 'Tra cứu tài khoản, đơn đặt sân và hóa đơn.', '[\"overview\", \"accounts\", \"bookings\", \"invoices\"]', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `admin_role_assignments`
--

CREATE TABLE `admin_role_assignments` (
  `user_id` int NOT NULL,
  `role_key` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `assigned_by` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admin_role_assignments`
--

INSERT INTO `admin_role_assignments` (`user_id`, `role_key`, `assigned_by`, `updated_at`) VALUES
(1, 'super_admin', 'Hệ thống', '2026-11-10 15:54:00'),
(4, 'moderator', 'Quản trị viên BMT', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` int NOT NULL,
  `actor_id` int DEFAULT NULL,
  `actor_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `actor_role` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `module` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_label` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `detail` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `level` enum('info','success','warning','danger') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'info',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `module`, `action`, `target_label`, `detail`, `level`, `created_at`) VALUES
(1, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Cấp quyền chủ sân', 'chusan2@bmt24h.vn', 'Đổi vai trò từ Khách hàng sang Chủ sân', 'success', '2026-11-04 15:54:01'),
(2, 4, 'Lê Thu Hà', 'moderator', 'moderation', 'Ẩn đánh giá', 'Đánh giá của Phan Gia Bảo', 'Nội dung quảng cáo, vi phạm quy định', 'warning', '2026-11-08 15:54:01'),
(3, 1, 'Quản trị viên BMT', 'super_admin', 'content', 'Xuất bản nội dung', 'Giờ vàng giảm 20% buổi sáng', 'Banner trang chủ', 'info', '2026-11-09 15:54:01'),
(4, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-13 09:58:56'),
(5, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'khach@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 3', 'warning', '2026-11-13 09:59:04'),
(6, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 2', 'warning', '2026-11-13 09:59:12'),
(7, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Tạo tài khoản mới', 'coder_pro@bmt24h.vn', 'Tạo tài khoản Coder Chuyên Nghiệp ()', 'success', '2026-11-13 10:07:10'),
(8, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Cập nhật tài khoản', 'coder_pro@bmt24h.vn', 'Chỉnh sửa thông tin Coder Chuyên Nghiệp (Đã Sửa) (#6)', 'info', '2026-11-13 10:07:27'),
(9, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xóa tài khoản', 'coder_pro@bmt24h.vn', 'Đã xóa vĩnh viễn tài khoản Coder Chuyên Nghiệp (Đã Sửa) (#6)', 'danger', '2026-11-13 10:07:34'),
(10, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-20 14:33:12'),
(11, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'kiemduyet@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 4', 'warning', '2026-11-20 14:33:13');

-- --------------------------------------------------------

--
-- Table structure for table `blocked_slots`
--

CREATE TABLE `blocked_slots` (
  `id` int NOT NULL,
  `court_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `block_date` date NOT NULL,
  `slot` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `blocked_slots`
--

INSERT INTO `blocked_slots` (`id`, `court_id`, `block_date`, `slot`, `created_at`) VALUES
(1, 'c01', '2026-11-11', '06:00', '2026-11-10 15:54:00'),
(2, 'c01', '2026-11-11', '07:00', '2026-11-10 15:54:00'),
(3, 'c10', '2026-11-12', '12:00', '2026-11-10 15:54:00'),
(4, 'c06', '2026-11-10', '22:00', '2026-11-10 15:54:00'),
(5, 'c01', '2026-11-21', '11:00', '2026-11-20 15:29:17'),
(6, 'c01', '2026-11-21', '12:00', '2026-11-20 15:29:17'),
(7, 'c10', '2026-11-22', '12:00', '2026-11-20 15:29:17');

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source` enum('online','owner') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'online' COMMENT 'online = khách đặt trên web; owner = chủ sân nhập',
  `court_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sport` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'football',
  `area` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `image` varchar(600) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `customer_id` int DEFAULT NULL,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `customer_email` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `booking_date` date NOT NULL,
  `start_slot` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL,
  `duration_minutes` int NOT NULL DEFAULT '60',
  `slots` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'JSON: các khung giờ',
  `unit_price` int NOT NULL DEFAULT '0',
  `base_total` int NOT NULL DEFAULT '0' COMMENT 'Tổng trước giảm giá',
  `discount_amount` int NOT NULL DEFAULT '0',
  `promo_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_price` int NOT NULL DEFAULT '0',
  `deposit_amount` int NOT NULL DEFAULT '0',
  `extras` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: dịch vụ thêm',
  `payment_method` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'vietqr',
  `payment_status` enum('unpaid','deposit_claimed','deposit_paid','paid','refund_pending','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unpaid',
  `payment_label` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Ghi chú thanh toán của đơn chủ sân nhập',
  `refund_info` text COLLATE utf8mb4_unicode_ci,
  `status` enum('pending','confirmed','cancelled','completed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `approved_at` datetime DEFAULT NULL,
  `reject_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancel_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancelled_by` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hold_expires_at` datetime DEFAULT NULL,
  `checked_in_at` datetime DEFAULT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `action_log` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `code`, `source`, `court_id`, `court_name`, `sport`, `area`, `image`, `customer_id`, `customer_name`, `customer_phone`, `customer_email`, `booking_date`, `start_slot`, `duration_minutes`, `slots`, `unit_price`, `base_total`, `discount_amount`, `promo_code`, `total_price`, `deposit_amount`, `extras`, `payment_method`, `payment_status`, `payment_label`, `refund_info`, `status`, `approved_at`, `reject_reason`, `cancel_reason`, `cancelled_by`, `hold_expires_at`, `checked_in_at`, `note`, `action_log`, `created_at`, `updated_at`) VALUES
('cb-261123124622-9d7d34', 'BMT20261123-4593', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 2, 'Trần Quốc Hưng', '0935771246', 'chusan@bmt24h.vn', '2026-11-24', '06:00', 60, '[\"06:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Muốn đổi sang khung giờ khác', NULL, NULL, NULL, NULL, NULL, '2026-11-23 12:46:22', '2026-11-23 12:48:11'),
('cb-261123130551-6cfb40', 'BMT20261123-7647', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-11-24', '05:00', 60, '[\"05:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-11-23 13:27:29', NULL, 'Hết thời gian giữ chỗ (5 phút) do chưa thanh toán tiền cọc.', NULL, '2026-11-23 13:32:29', NULL, NULL, NULL, '2026-11-23 13:05:51', '2026-11-23 13:36:54'),
('cb-261202171326-1fca9d', 'BMT20261202-7614', 'online', 'c01', 'Sân bóng BMT Arena (Sân 7 người - Có mái che - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 1, 'Quản trị viên BMT', '0123456789', 'admin@bmt24h.vn', '2026-12-02', '18:00', 90, '[\"18:00\",\"19:00\"]', 180000, 767000, 30000, 'BMT30K', 737000, 221000, '[{\"id\":\"sv-water\",\"variantId\":\"sv-water-v1\",\"sku\":\"AQ-500-COLD\",\"label\":\"Nước suối Aquafina 500ml\",\"variantName\":\"Chai 500ml · Ướp lạnh\",\"price\":10000,\"quantity\":3,\"total\":30000},{\"id\":\"sv-water\",\"variantId\":\"sv-water-v2\",\"sku\":\"AQ-500-ROOM\",\"label\":\"Nước suối Aquafina 500ml\",\"variantName\":\"Chai 500ml · Nhiệt độ phòng\",\"price\":10000,\"quantity\":2,\"total\":20000},{\"id\":\"sv-revive\",\"variantId\":\"\",\"label\":\"Revive chanh muối\",\"variantName\":\"\",\"price\":15000,\"quantity\":4,\"total\":60000},{\"id\":\"sv-sting\",\"variantId\":\"\",\"label\":\"Sting dâu\",\"variantName\":\"\",\"price\":12000,\"quantity\":1,\"total\":12000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v1\",\"sku\":\"BIB-CAM-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size L\",\"price\":30000,\"quantity\":1,\"total\":30000}]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Khách hủy giữ sân', NULL, NULL, NULL, '6776ii', NULL, '2026-12-02 17:13:26', '2026-12-02 17:18:01'),
('cb-261202171839-3f9d00', 'BMT20261202-9569', 'online', 'c01', 'Sân bóng BMT Arena (Sân 7 người - Có mái che - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 1, 'Quản trị viên BMT', '0123456789', 'admin@bmt24h.vn', '2026-12-02', '18:00', 90, '[\"18:00\",\"19:00\"]', 180000, 767000, 30000, 'BMT30K', 737000, 221000, '[{\"id\":\"sv-water\",\"variantId\":\"sv-water-v1\",\"sku\":\"AQ-500-COLD\",\"label\":\"Nước suối Aquafina 500ml\",\"variantName\":\"Chai 500ml · Ướp lạnh\",\"price\":10000,\"quantity\":3,\"total\":30000},{\"id\":\"sv-water\",\"variantId\":\"sv-water-v2\",\"sku\":\"AQ-500-ROOM\",\"label\":\"Nước suối Aquafina 500ml\",\"variantName\":\"Chai 500ml · Nhiệt độ phòng\",\"price\":10000,\"quantity\":2,\"total\":20000},{\"id\":\"sv-revive\",\"variantId\":\"\",\"label\":\"Revive chanh muối\",\"variantName\":\"\",\"price\":15000,\"quantity\":4,\"total\":60000},{\"id\":\"sv-sting\",\"variantId\":\"\",\"label\":\"Sting dâu\",\"variantName\":\"\",\"price\":12000,\"quantity\":1,\"total\":12000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v1\",\"sku\":\"BIB-CAM-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size L\",\"price\":30000,\"quantity\":1,\"total\":30000}]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, '6776ii', NULL, '2026-12-02 17:18:39', '2026-12-02 17:18:39'),
('cb-261203220530-453aa3', 'BMT20261203-3084', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-12-04', '06:00', 60, '[\"06:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Khách hủy giữ sân', 'customer', NULL, NULL, NULL, '[{\"at\":\"2026-12-03T22:05:30+07:00\",\"actor\":\"Quản trị viên BMT\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-03T22:13:51+07:00\",\"actor\":\"Quản trị viên BMT\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-03 22:05:30', '2026-12-03 22:13:51'),
('cb-261203221359-90d311', 'BMT20261203-2458', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-12-04', '06:00', 60, '[\"06:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Khách hủy giữ sân', 'customer', NULL, NULL, NULL, '[{\"at\":\"2026-12-03T22:13:59+07:00\",\"actor\":\"Quản trị viên BMT\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-03T22:14:27+07:00\",\"actor\":\"Quản trị viên BMT\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-03 22:13:59', '2026-12-03 22:14:27'),
('cb-261203221521-d33cd0', 'BMT20261203-3028', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-12-04', '06:00', 60, '[\"06:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-03T22:15:21+07:00\",\"actor\":\"Quản trị viên BMT\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"}]', '2026-12-03 22:15:21', '2026-12-03 22:15:21'),
('cb-261203222805-25f42a', 'BMT20261203-6991', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-04', '07:00', 60, '[\"07:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-03T22:28:05+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"}]', '2026-12-03 22:28:05', '2026-12-03 22:28:05'),
('cb-261204164810-e8895a', 'BMT20261204-2340', 'online', 'c02', 'Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi)', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-04', '17:00', 60, '[\"17:00\"]', 350000, 400000, 0, NULL, 400000, 120000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-04T16:48:10+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 7 người · Ngoài trời · Theo buổi\"}]', '2026-12-04 16:48:10', '2026-12-04 16:48:10'),
('cb-261204173922-5df35e', 'BMT20261204-1542', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-04', '18:00', 60, '[\"18:00\"]', 200000, 250000, 0, NULL, 250000, 75000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Khách hủy giữ sân', 'customer', NULL, NULL, NULL, '[{\"at\":\"2026-12-04T17:39:22+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-04T17:39:46+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-04 17:39:22', '2026-12-04 17:39:46'),
('cb-261204174256-8241a1', 'BMT20261204-9538', 'online', 'c06', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-04', '18:00', 60, '[\"18:00\"]', 200000, 250000, 0, NULL, 250000, 75000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', '2026-12-04 17:43:17', NULL, NULL, NULL, NULL, '2026-12-04 17:45:59', '', '[{\"at\":\"2026-12-04T17:42:56+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-04T17:43:17+07:00\",\"actor\":\"Trần Quốc Hưng\",\"action\":\"Duyệt đơn đặt sân\",\"detail\":\"Mở cổng VietQR chờ khách chuyển cọc trong 15 phút\"},{\"at\":\"2026-12-04T17:45:59+07:00\",\"actor\":\"Trần Quốc Hưng\",\"action\":\"Check-in nhận sân\",\"detail\":\"Đã quét mã / nhận sân tại quầy\"}]', '2026-12-04 17:42:56', '2026-12-04 20:08:39'),
('cb-261204174819-4b4e04', 'BMT20261204-2673', 'online', 'c10', 'Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-04', '18:00', 60, '[\"18:00\"]', 100000, 130000, 0, NULL, 130000, 39000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-04 17:48:25', NULL, 'Khách hủy giữ sân', 'customer', '2026-12-04 18:03:25', NULL, NULL, '[{\"at\":\"2026-12-04T17:48:19+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-04T17:48:25+07:00\",\"actor\":\"Trần Quốc Hưng\",\"action\":\"Duyệt đơn đặt sân\",\"detail\":\"Mở cổng VietQR chờ khách chuyển cọc trong 15 phút\"},{\"at\":\"2026-12-04T17:48:55+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-04 17:48:19', '2026-12-04 17:48:55'),
('cb-261204174917-07ae28', 'BMT20261204-7716', 'online', 'c10', 'Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 14, 'Công Thành Đặng', '0948580148', 'emailcuatoi3@gmail.com', '2026-12-05', '12:00', 60, '[\"12:00\"]', 100000, 100000, 0, NULL, 100000, 30000, '[]', 'vietqr-deposit', 'refunded', NULL, NULL, 'cancelled', '2026-12-04 17:49:25', NULL, 'Bận việc gia đình, không thể ra sân', 'customer', NULL, NULL, NULL, '[{\"at\":\"2026-12-04T17:49:17+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-04T17:49:25+07:00\",\"actor\":\"Trần Quốc Hưng\",\"action\":\"Duyệt đơn đặt sân\",\"detail\":\"Mở cổng VietQR chờ khách chuyển cọc trong 15 phút\"},{\"at\":\"2026-12-04T17:53:00+07:00\",\"actor\":\"Công Thành Đặng\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Bận việc gia đình, không thể ra sân\"},{\"at\":\"2026-12-04T18:08:18+07:00\",\"actor\":\"Trần Quốc Hưng\",\"action\":\"Hoàn cọc thủ công cho khách\",\"detail\":\"Đã hoàn cọc 30.000đ (Chuyển khoản)\"}]', '2026-12-04 17:49:17', '2026-12-04 18:08:18'),
('cb-b01', 'BMT20261106-142', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-10', '18:00', 120, '[\"18:00\", \"19:00\"]', 180000, 360000, 0, NULL, 360000, 108000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Đội mình 10 người, cần thuê thêm 2 bộ áo bib.', NULL, '2026-11-06 09:00:00', '2026-11-13 09:33:58'),
('cb-b02', 'BMT20261109-318', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-13', '19:00', 60, '[\"19:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt.', NULL, '2026-11-07 09:00:00', '2026-11-17 22:11:44'),
('cb-b03', 'BMT20261114-075', 'online', 'c04', 'Sân bóng Tân Thành', 'football', 'Tân Thành', 'https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-18', '17:00', 120, '[\"17:00\", \"18:00\"]', 250000, 500000, 0, NULL, 500000, 150000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Trận giao hữu với FC Ea Tam.', NULL, '2026-11-05 09:00:00', '2026-11-19 14:16:21'),
('cb-b04', 'BMT20261030-204', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-03', '20:00', 120, '[\"20:00\", \"21:00\"]', 200000, 400000, 0, NULL, 400000, 120000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Đá xong thanh toán tiền mặt tại quầy.', NULL, '2026-10-31 09:00:00', '2026-11-10 15:54:00'),
('cb-b05', 'BMT20261022-119', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'badminton', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-26', '06:00', 120, '[\"06:00\", \"07:00\"]', 90000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Chơi buổi sáng cùng nhóm Phố Núi.', NULL, '2026-10-24 09:00:00', '2026-11-10 15:54:00'),
('cb-b06', 'BMT20261015-060', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-19', '19:00', 60, '[\"19:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Bận việc gia đình, không thể ra sân.', NULL, NULL, NULL, 'Đặt sân 7 người cho đội công ty.', NULL, '2026-10-16 09:00:00', '2026-11-10 15:54:00'),
('cb-b07', 'BMT20260928-233', 'online', 'c08', 'Cầu lông Tân An Smash', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-02', '18:00', 60, '[\"18:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-09-29 09:00:00', '2026-11-10 15:54:00'),
('cb-b08', 'BMT20260912-087', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', 'Hòa Thắng', 'https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-09-16', '07:00', 120, '[\"07:00\", \"08:00\"]', 150000, 300000, 0, NULL, 300000, 90000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Đá buổi sáng cuối tuần cùng anh em trong xóm.', NULL, '2026-09-13 09:00:00', '2026-11-10 15:54:00'),
('demo-ov-20261101-b1', 'BMT261101B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-01', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-b2', 'BMT261101B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-01', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-b3', 'BMT261101B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-01', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-b4', 'BMT261101B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-01', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-f1', 'BMT261101F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-01', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-f2', 'BMT261101F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-01', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-f3', 'BMT261101F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-01', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-f4', 'BMT261101F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-01', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261101-f5', 'BMT261101F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-01', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 18:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261102-b1', 'BMT261102B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-02', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261102-b2', 'BMT261102B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-02', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261102-f1', 'BMT261102F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-02', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261102-f2', 'BMT261102F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-02', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261102-f3', 'BMT261102F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-02', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-b1', 'BMT261103B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-03', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-b2', 'BMT261103B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-03', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-b3', 'BMT261103B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-03', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-f1', 'BMT261103F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-03', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-f2', 'BMT261103F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-03', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-f3', 'BMT261103F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-03', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261103-f4', 'BMT261103F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-03', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-b1', 'BMT261104B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-04', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-b2', 'BMT261104B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-04', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-b3', 'BMT261104B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-04', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-b4', 'BMT261104B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-04', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-f1', 'BMT261104F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-04', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-f2', 'BMT261104F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-04', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261104-f3', 'BMT261104F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-04', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-04 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-b1', 'BMT261105B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-05', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-b2', 'BMT261105B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-05', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-b3', 'BMT261105B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-05', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-f1', 'BMT261105F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-05', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-f2', 'BMT261105F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-05', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-f3', 'BMT261105F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-05', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-f4', 'BMT261105F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-05', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261105-f5', 'BMT261105F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-05', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-05 18:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-b1', 'BMT261106B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-06', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-b2', 'BMT261106B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-06', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-b3', 'BMT261106B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-06', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-f1', 'BMT261106F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-06', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-f2', 'BMT261106F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-06', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-f3', 'BMT261106F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-06', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261106-f4', 'BMT261106F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-06', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-06 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-b1', 'BMT261107B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-07', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-b2', 'BMT261107B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-07', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-b3', 'BMT261107B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-07', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-b4', 'BMT261107B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-07', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-b5', 'BMT261107B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-07', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 18:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f1', 'BMT261107F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-07', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f2', 'BMT261107F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-07', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f3', 'BMT261107F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-07', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f4', 'BMT261107F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-07', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f5', 'BMT261107F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-07', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 18:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f6', 'BMT261107F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-07', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 19:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261107-f7', 'BMT261107F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-07', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-07 20:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261108-b1', 'BMT261108B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-08', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-b2', 'BMT261108B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-08', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-b3', 'BMT261108B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-08', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-b4', 'BMT261108B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-08', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-b5', 'BMT261108B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-08', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-f1', 'BMT261108F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-08', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 07:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261108-f2', 'BMT261108F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-08', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 08:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261108-f3', 'BMT261108F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-08', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 16:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261108-f4', 'BMT261108F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-08', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 17:00:00', '2026-11-30 17:07:05'),
('demo-ov-20261108-f5', 'BMT261108F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-08', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261108-f6', 'BMT261108F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-08', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-08 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-b1', 'BMT261109B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-09', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-b2', 'BMT261109B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-09', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-f1', 'BMT261109F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-09', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-f2', 'BMT261109F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-09', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-f3', 'BMT261109F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-09', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261109-f4', 'BMT261109F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-09', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-09 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-b1', 'BMT261110B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-10', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 07:00:00', '2026-11-30 17:07:06');
INSERT INTO `bookings` (`id`, `code`, `source`, `court_id`, `court_name`, `sport`, `area`, `image`, `customer_id`, `customer_name`, `customer_phone`, `customer_email`, `booking_date`, `start_slot`, `duration_minutes`, `slots`, `unit_price`, `base_total`, `discount_amount`, `promo_code`, `total_price`, `deposit_amount`, `extras`, `payment_method`, `payment_status`, `payment_label`, `refund_info`, `status`, `approved_at`, `reject_reason`, `cancel_reason`, `cancelled_by`, `hold_expires_at`, `checked_in_at`, `note`, `action_log`, `created_at`, `updated_at`) VALUES
('demo-ov-20261110-b2', 'BMT261110B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-10', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-b3', 'BMT261110B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-10', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-b4', 'BMT261110B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-10', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-f1', 'BMT261110F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-10', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-f2', 'BMT261110F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-10', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261110-f3', 'BMT261110F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-10', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-10 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-b1', 'BMT261111B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-11', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-b2', 'BMT261111B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-11', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-b3', 'BMT261111B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-11', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-f1', 'BMT261111F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-11', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-f2', 'BMT261111F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-11', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-f3', 'BMT261111F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-11', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-f4', 'BMT261111F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-11', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261111-f5', 'BMT261111F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-11', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-11 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-b1', 'BMT261112B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-12', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-b2', 'BMT261112B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-12', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-b3', 'BMT261112B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-12', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-b4', 'BMT261112B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-12', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-f1', 'BMT261112F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-12', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-f2', 'BMT261112F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-12', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-f3', 'BMT261112F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-12', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261112-f4', 'BMT261112F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-12', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-12 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-b1', 'BMT261113B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-13', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-b2', 'BMT261113B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-13', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-b3', 'BMT261113B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-13', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f1', 'BMT261113F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-13', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f2', 'BMT261113F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-13', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f3', 'BMT261113F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-13', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f4', 'BMT261113F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-13', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f5', 'BMT261113F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-13', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261113-f6', 'BMT261113F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-13', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-13 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b1', 'BMT261114B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-14', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b2', 'BMT261114B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-14', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b3', 'BMT261114B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-14', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b4', 'BMT261114B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-14', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b5', 'BMT261114B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-14', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-b6', 'BMT261114B06', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-14', '19:00', 60, '[\"19:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f1', 'BMT261114F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-14', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f2', 'BMT261114F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-14', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f3', 'BMT261114F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-14', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f4', 'BMT261114F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-14', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f5', 'BMT261114F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-14', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f6', 'BMT261114F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-14', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f7', 'BMT261114F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-14', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 20:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261114-f8', 'BMT261114F08', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-14', '21:00', 60, '[\"21:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-14 21:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-b1', 'BMT261115B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-15', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-b2', 'BMT261115B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-15', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-b3', 'BMT261115B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-15', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-b4', 'BMT261115B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-15', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-b5', 'BMT261115B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-15', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f1', 'BMT261115F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-15', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f2', 'BMT261115F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-15', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f3', 'BMT261115F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-15', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f4', 'BMT261115F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-15', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f5', 'BMT261115F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-15', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f6', 'BMT261115F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-15', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261115-f7', 'BMT261115F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-15', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-15 20:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-b1', 'BMT261116B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-16', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-b2', 'BMT261116B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-16', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-b3', 'BMT261116B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-16', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-f1', 'BMT261116F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-16', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-f2', 'BMT261116F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-16', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-f3', 'BMT261116F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-16', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261116-f4', 'BMT261116F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-16', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-16 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-b1', 'BMT261117B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-17', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-b2', 'BMT261117B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-17', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-b3', 'BMT261117B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-17', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-b4', 'BMT261117B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-17', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-f1', 'BMT261117F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-17', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-f2', 'BMT261117F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-17', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261117-f3', 'BMT261117F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-17', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-17 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-b1', 'BMT261118B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-18', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-b2', 'BMT261118B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-18', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-b3', 'BMT261118B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-18', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-b4', 'BMT261118B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-18', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-f1', 'BMT261118F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-18', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-f2', 'BMT261118F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-18', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-f3', 'BMT261118F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-18', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-f4', 'BMT261118F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-18', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261118-f5', 'BMT261118F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-18', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-18 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-b1', 'BMT261119B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-19', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-b2', 'BMT261119B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-19', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-b3', 'BMT261119B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-19', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f1', 'BMT261119F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-19', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f2', 'BMT261119F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-19', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f3', 'BMT261119F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-19', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f4', 'BMT261119F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-19', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f5', 'BMT261119F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-19', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261119-f6', 'BMT261119F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-19', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-19 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-b1', 'BMT261120B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-20', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-b2', 'BMT261120B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-20', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-b3', 'BMT261120B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-20', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-b4', 'BMT261120B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-20', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-f1', 'BMT261120F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-20', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-f2', 'BMT261120F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-20', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-f3', 'BMT261120F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-20', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261120-f4', 'BMT261120F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-20', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-20 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-b1', 'BMT261121B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-21', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-b2', 'BMT261121B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-21', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-b3', 'BMT261121B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-21', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-b4', 'BMT261121B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-21', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-b5', 'BMT261121B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-21', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f1', 'BMT261121F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-21', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f2', 'BMT261121F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-21', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f3', 'BMT261121F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-21', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f4', 'BMT261121F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-21', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f5', 'BMT261121F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-21', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f6', 'BMT261121F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-21', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f7', 'BMT261121F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-21', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 20:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261121-f8', 'BMT261121F08', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-21', '21:00', 60, '[\"21:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-21 21:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b1', 'BMT261122B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-22', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b2', 'BMT261122B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-22', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b3', 'BMT261122B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-22', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b4', 'BMT261122B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-22', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b5', 'BMT261122B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-22', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-b6', 'BMT261122B06', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-22', '19:00', 60, '[\"19:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f1', 'BMT261122F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-22', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f2', 'BMT261122F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-22', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f3', 'BMT261122F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-22', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f4', 'BMT261122F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-22', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f5', 'BMT261122F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-22', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f6', 'BMT261122F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-22', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 19:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261122-f7', 'BMT261122F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-22', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-22 20:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-b1', 'BMT261123B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-23', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-b2', 'BMT261123B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-23', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-b3', 'BMT261123B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-23', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 16:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-f1', 'BMT261123F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-23', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 07:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-f2', 'BMT261123F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-23', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 08:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-f3', 'BMT261123F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-23', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 16:00:00', '2026-11-30 17:07:06');
INSERT INTO `bookings` (`id`, `code`, `source`, `court_id`, `court_name`, `sport`, `area`, `image`, `customer_id`, `customer_name`, `customer_phone`, `customer_email`, `booking_date`, `start_slot`, `duration_minutes`, `slots`, `unit_price`, `base_total`, `discount_amount`, `promo_code`, `total_price`, `deposit_amount`, `extras`, `payment_method`, `payment_status`, `payment_label`, `refund_info`, `status`, `approved_at`, `reject_reason`, `cancel_reason`, `cancelled_by`, `hold_expires_at`, `checked_in_at`, `note`, `action_log`, `created_at`, `updated_at`) VALUES
('demo-ov-20261123-f4', 'BMT261123F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-23', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 17:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261123-f5', 'BMT261123F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-23', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-23 18:00:00', '2026-11-30 17:07:06'),
('demo-ov-20261124-b1', 'BMT261124B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-24', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-24 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261124-b2', 'BMT261124B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-24', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-24 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261124-f1', 'BMT261124F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-24', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-24 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261124-f2', 'BMT261124F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-24', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-24 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261124-f3', 'BMT261124F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-24', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-24 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-b1', 'BMT261125B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-25', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-b2', 'BMT261125B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-25', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-b3', 'BMT261125B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-25', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-f1', 'BMT261125F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-25', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-f2', 'BMT261125F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-25', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-f3', 'BMT261125F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-25', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-f4', 'BMT261125F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-25', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261125-f5', 'BMT261125F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-25', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-25 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-b1', 'BMT261126B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-26', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-b2', 'BMT261126B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-26', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-b3', 'BMT261126B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-26', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-b4', 'BMT261126B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-26', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-b5', 'BMT261126B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-26', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-f1', 'BMT261126F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-26', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-f2', 'BMT261126F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-26', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-f3', 'BMT261126F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-26', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261126-f4', 'BMT261126F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-26', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-26 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-b1', 'BMT261127B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-27', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-b2', 'BMT261127B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-27', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-b3', 'BMT261127B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-27', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-b4', 'BMT261127B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-27', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f1', 'BMT261127F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-27', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f2', 'BMT261127F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-27', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f3', 'BMT261127F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-27', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f4', 'BMT261127F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-27', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f5', 'BMT261127F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-27', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261127-f6', 'BMT261127F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-27', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 19:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b1', 'BMT261128B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-28', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b2', 'BMT261128B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-28', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b3', 'BMT261128B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-28', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b4', 'BMT261128B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-28', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b5', 'BMT261128B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-28', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-b6', 'BMT261128B06', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-28', '19:00', 60, '[\"19:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 19:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f1', 'BMT261128F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-28', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f2', 'BMT261128F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-28', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f3', 'BMT261128F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-28', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f4', 'BMT261128F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-28', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f5', 'BMT261128F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-28', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f6', 'BMT261128F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-28', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 19:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f7', 'BMT261128F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-28', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 20:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261128-f8', 'BMT261128F08', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-28', '21:00', 60, '[\"21:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-28 21:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-b1', 'BMT261129B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-29', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-b2', 'BMT261129B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-29', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-b3', 'BMT261129B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-29', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-b4', 'BMT261129B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-29', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-b5', 'BMT261129B05', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-29', '18:00', 60, '[\"18:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f1', 'BMT261129F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-29', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f2', 'BMT261129F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-29', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 08:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f3', 'BMT261129F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-29', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 16:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f4', 'BMT261129F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-29', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 17:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f5', 'BMT261129F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-29', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 18:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f6', 'BMT261129F06', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-29', '19:00', 60, '[\"19:00\"]', 200000, 200000, 0, NULL, 200000, 60000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 19:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261129-f7', 'BMT261129F07', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-29', '20:00', 60, '[\"20:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-29 20:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261130-b1', 'BMT261130B01', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-30', '07:00', 60, '[\"07:00\"]', 90000, 90000, 0, NULL, 90000, 27000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261130-b2', 'BMT261130B02', 'online', 'c08', 'Cầu lông Tân An Smash', 'football', '', '', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-30', '08:00', 60, '[\"08:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 08:00:00', '2026-11-30 17:05:48'),
('demo-ov-20261130-b3', 'BMT261130B03', 'online', 'c09', 'Cầu lông Khánh Xuân', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-30', '16:00', 60, '[\"16:00\"]', 80000, 80000, 0, NULL, 80000, 24000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 16:00:00', '2026-11-30 17:05:48'),
('demo-ov-20261130-b4', 'BMT261130B04', 'online', 'c10', 'Cầu lông Victory BMT', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-30', '17:00', 60, '[\"17:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 17:00:00', '2026-11-30 18:03:50'),
('demo-ov-20261130-f1', 'BMT261130F01', 'online', 'c01', 'Sân bóng BMT Arena', 'football', '', '', 3, 'Nguyễn Minh Quân', '0912 345 678', 'khach@bmt24h.vn', '2026-11-30', '07:00', 60, '[\"07:00\"]', 180000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 07:00:00', '2026-11-30 17:05:13'),
('demo-ov-20261130-f2', 'BMT261130F02', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', '', '', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-30', '08:00', 60, '[\"08:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 08:00:00', '2026-11-30 17:05:48'),
('demo-ov-20261130-f3', 'BMT261130F03', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', '', '', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-30', '16:00', 60, '[\"16:00\"]', 150000, 150000, 0, NULL, 150000, 45000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 16:00:00', '2026-11-30 17:05:48'),
('demo-ov-20261130-f4', 'BMT261130F04', 'online', 'c04', 'Sân bóng Tân Thành', 'football', '', '', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-30', '17:00', 60, '[\"17:00\"]', 250000, 250000, 0, NULL, 250000, 75000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 17:00:00', '2026-11-30 18:03:50'),
('demo-ov-20261130-f5', 'BMT261130F05', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', '', '', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-30', '18:00', 60, '[\"18:00\"]', 160000, 160000, 0, NULL, 160000, 48000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-30 18:00:00', '2026-12-02 17:07:22'),
('ob-future-01', 'BMT20261121-011', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-21', '17:30', 90, '[\"17:30\",\"18:30\"]', 240000, 360000, 0, NULL, 360000, 120000, NULL, 'vietqr', 'deposit_paid', 'Đã cọc 120.000đ · VietQR', NULL, 'completed', '2026-11-20 10:00:00', NULL, NULL, NULL, NULL, NULL, 'Đã xác nhận cọc, khách chuẩn bị đá chiều Thứ Bảy.', NULL, '2026-11-20 09:45:00', '2026-11-22 11:09:55'),
('ob-future-02', 'BMT20261121-012', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-21', '19:00', 60, '[\"19:00\"]', 130000, 130000, 13000, 'VICTORY10', 117000, 40000, NULL, 'vietqr', 'deposit_paid', 'Đã cọc 40.000đ · VietQR', NULL, 'completed', '2026-11-20 11:00:00', NULL, NULL, NULL, NULL, NULL, 'Giao lưu cầu lông tối Thứ Bảy.', NULL, '2026-11-20 10:30:00', '2026-11-22 11:09:55'),
('ob-future-03', 'BMT20261122-021', 'online', 'c06', 'Sân bóng Tân An', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Lush%20green%20mini%20football%20field%20at%20sunset%20with%20warm%20golden%20light%2C%20neat%20artificial%20turf%2C%20clean%20sidelines%2C%20serene%20sports%20environment%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-22', '16:00', 90, '[\"16:00\",\"17:00\"]', 200000, 300000, 0, NULL, 300000, 100000, NULL, 'vietqr', 'deposit_paid', 'Đã cọc 100.000đ · VietQR', NULL, 'completed', '2026-11-20 12:00:00', NULL, NULL, NULL, NULL, NULL, 'Đá giao lưu Chủ Nhật.', NULL, '2026-11-20 11:20:00', '2026-11-23 12:47:16'),
('ob-future-04', 'BMT20261122-022', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-22', '18:00', 60, '[\"18:00\"]', 200000, 200000, 0, NULL, 200000, 0, NULL, 'vietqr', 'unpaid', 'Chờ duyệt', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Đơn đặt lịch cuối tuần chờ duyệt.', NULL, '2026-11-20 13:40:00', '2026-11-20 15:29:17'),
('ob-ob1', 'BMT20261106-149', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-10', '18:00', 120, '[\"18:00\", \"19:00\"]', 200000, 400000, 0, NULL, 400000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Đội mình 10 người, cần thuê thêm 2 bộ áo bib.', NULL, '2026-11-06 08:00:00', '2026-11-10 15:54:00'),
('ob-ob10', 'BMT20261031-011', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Lý Thanh Tùng', '0932 118 640', 'thanhtung.ly@gmail.com', '2026-11-04', '06:00', 120, '[\"06:00\", \"07:00\"]', 100000, 200000, 0, NULL, 200000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm chơi buổi sáng, đã hoàn tất.', NULL, '2026-11-01 08:00:00', '2026-11-10 15:54:00'),
('ob-ob11', 'BMT20261103-174', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Trịnh Bảo Châu', '0987 220 913', 'baochau.trinh@gmail.com', '2026-11-07', '21:00', 60, '[\"21:00\"]', 220000, 220000, 0, NULL, 220000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'cancelled', NULL, 'Khách chủ động hủy trước 8 giờ, đã mở lại khung giờ.', NULL, NULL, NULL, NULL, 'Khách báo bận đột xuất.', NULL, '2026-11-04 08:00:00', '2026-11-10 15:54:00'),
('ob-ob12', 'BMT20261029-063', 'owner', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', NULL, 'Ngô Quốc Việt', '0918 300 442', 'quocviet.ngo@gmail.com', '2026-11-02', '18:00', 120, '[\"18:00\", \"19:00\"]', 190000, 380000, 0, NULL, 380000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-10-30 08:00:00', '2026-11-10 15:54:00'),
('ob-ob2', 'BMT20261105-206', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Lê Hoàng Nam', '0905 112 334', 'hoangnam.le@gmail.com', '2026-11-09', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt và 1 hộp cầu.', NULL, '2026-11-07 08:00:00', '2026-11-10 15:54:00'),
('ob-ob3', 'BMT20261107-118', 'owner', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', NULL, 'Phạm Anh Tuấn', '0977 664 512', 'anhtuan.pham@gmail.com', '2026-11-11', '20:00', 120, '[\"20:00\", \"21:00\"]', 250000, 500000, 0, NULL, 500000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Trận giao hữu giữa FC Ea Tam và FC Tân Lợi.', NULL, '2026-11-07 08:00:00', '2026-11-10 15:54:00'),
('ob-ob4', 'BMT20261108-091', 'owner', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', NULL, 'Đỗ Thị Mai', '0938 220 774', 'thimai.do@gmail.com', '2026-11-12', '17:00', 60, '[\"17:00\"]', 160000, 160000, 0, NULL, 160000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm công nhân khu Ea Tam, đá sau giờ tan ca.', NULL, '2026-11-08 08:00:00', '2026-11-10 15:54:00'),
('ob-ob5', 'BMT20261106-233', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Trần Thu Hà', '0913 887 265', 'thuha.tran@gmail.com', '2026-11-10', '17:00', 120, '[\"17:00\", \"18:00\"]', 130000, 260000, 0, NULL, 260000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm cầu lông Phố Núi, chơi cố định thứ Sáu.', NULL, '2026-11-05 08:00:00', '2026-11-13 09:33:58'),
('ob-ob6', 'BMT20261109-325', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-13', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt.', NULL, '2026-11-07 08:00:00', '2026-11-16 17:21:50'),
('ob-ob7', 'BMT20261110-147', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Vũ Đức Thành', '0966 431 208', 'ducthanh.vu@gmail.com', '2026-11-14', '18:00', 180, '[\"18:00\", \"19:00\", \"20:00\"]', 220000, 660000, 0, NULL, 660000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Giải nội bộ công ty, cần kẻ sân và bơm 3 quả bóng.', NULL, '2026-11-06 08:00:00', '2026-11-16 17:21:50'),
('ob-ob8', 'BMT20261102-055', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Bùi Văn Khoa', '0912 774 019', 'vankhoa.bui@gmail.com', '2026-11-06', '19:00', 120, '[\"19:00\", \"20:00\"]', 220000, 440000, 0, NULL, 440000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, 'Thanh toán tiền mặt tại quầy, đã thu đủ.', NULL, '2026-11-03 08:00:00', '2026-11-10 15:54:00'),
('ob-ob9', 'BMT20261101-082', 'owner', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', NULL, 'Hoàng Nhật Minh', '0904 552 881', 'nhatminh.hoang@gmail.com', '2026-11-05', '17:00', 60, '[\"17:00\"]', 200000, 200000, 0, NULL, 200000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-02 08:00:00', '2026-11-10 15:54:00'),
('ob-past-15a', 'BMT20261115-051', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-15', '18:00', 120, '[\"18:00\",\"19:00\"]', 240000, 480000, 0, NULL, 480000, 150000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-15 10:00:00', NULL, NULL, NULL, NULL, '2026-11-15 17:55:00', 'Đã hoàn thành lượt chơi ngày 15/11.', NULL, '2026-11-14 16:00:00', '2026-11-20 15:29:17'),
('ob-past-15b', 'BMT20261115-052', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', NULL, 'Nguyễn Minh Tuấn', '0935 444 333', NULL, '2026-11-15', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', '2026-11-15 19:00:00', NULL, NULL, NULL, NULL, '2026-11-15 19:00:00', 'Đã thu đủ tiền mặt tại quầy.', NULL, '2026-11-15 19:00:00', '2026-11-20 15:29:17'),
('ob-past-16a', 'BMT20261116-061', 'online', 'c06', 'Sân bóng Tân An', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Lush%20green%20mini%20football%20field%20at%20sunset%20with%20warm%20golden%20light%2C%20neat%20artificial%20turf%2C%20clean%20sidelines%2C%20serene%20sports%20environment%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-16', '17:30', 90, '[\"17:30\",\"18:30\"]', 200000, 300000, 0, NULL, 300000, 100000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-16 11:00:00', NULL, NULL, NULL, NULL, '2026-11-16 17:25:00', 'Đã hoàn thành trận đấu.', NULL, '2026-11-15 18:00:00', '2026-11-20 15:29:17'),
('ob-past-17a', 'BMT20261117-071', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-17', '18:00', 90, '[\"18:00\",\"19:00\"]', 240000, 360000, 30000, 'BMT30K', 330000, 110000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-17 12:00:00', NULL, NULL, NULL, NULL, '2026-11-17 17:50:00', 'Đã hoàn thành.', NULL, '2026-11-16 19:00:00', '2026-11-20 15:29:17'),
('ob-past-17b', 'BMT20261117-072', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-17', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 40000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-17 14:00:00', NULL, NULL, NULL, NULL, '2026-11-17 18:55:00', 'Đã hoàn thành.', NULL, '2026-11-17 10:00:00', '2026-11-20 15:29:17'),
('ob-past-18a', 'BMT20261118-081', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-18', '17:30', 90, '[\"17:30\",\"18:30\"]', 200000, 300000, 0, NULL, 300000, 90000, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', '2026-11-18 10:00:00', NULL, NULL, NULL, NULL, '2026-11-18 17:25:00', 'Đã hoàn thành.', NULL, '2026-11-17 19:30:00', '2026-11-20 15:29:17'),
('ob-past-19a', 'BMT20261119-091', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-19', '18:30', 90, '[\"18:30\",\"19:30\"]', 240000, 360000, 0, NULL, 360000, 120000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-19 12:00:00', NULL, NULL, NULL, NULL, '2026-11-19 18:25:00', 'Đã hoàn thành.', NULL, '2026-11-18 19:00:00', '2026-11-20 15:29:17'),
('ob-past-19b', 'BMT20261119-092', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-19', '20:00', 60, '[\"20:00\"]', 130000, 130000, 0, NULL, 130000, 40000, NULL, 'vietqr', 'paid', 'Đã thanh toán đủ · VietQR', NULL, 'completed', '2026-11-19 15:00:00', NULL, NULL, NULL, NULL, '2026-11-19 19:55:00', 'Đã hoàn thành.', NULL, '2026-11-19 14:00:00', '2026-11-20 15:29:17'),
('ob-today-01', 'BMT20261120-001', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 10, 'Trần Thanh Tùng', '0913 888 999', 'tung.tt@gmail.com', '2026-11-20', '17:00', 90, '[\"17:00\",\"18:00\"]', 240000, 360000, 0, NULL, 360000, 120000, NULL, 'vietqr', 'deposit_paid', 'Đã cọc 120.000đ · VietQR', NULL, 'completed', '2026-11-20 11:30:00', NULL, NULL, NULL, NULL, NULL, 'Đội bóng FC BMT đá giao hữu chiều tan làm.', NULL, '2026-11-20 11:15:00', '2026-11-22 11:09:55'),
('ob-today-02', 'BMT20261120-002', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', 11, 'Lê Phương Mai', '0932 777 666', 'mai.lp@gmail.com', '2026-11-20', '18:00', 60, '[\"18:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'vietqr', 'unpaid', 'Chờ duyệt & cọc', NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, 'Khách đặt online, đang chờ chủ sân duyệt đơn.', NULL, '2026-11-20 14:10:00', '2026-11-20 15:29:17'),
('ob-today-03', 'BMT20261120-003', 'online', 'c06', 'Sân bóng Tân An', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Lush%20green%20mini%20football%20field%20at%20sunset%20with%20warm%20golden%20light%2C%20neat%20artificial%20turf%2C%20clean%20sidelines%2C%20serene%20sports%20environment%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 12, 'Bùi Văn Khoa', '0912 774 019', 'khoa.bv@gmail.com', '2026-11-20', '19:30', 90, '[\"19:30\",\"20:30\"]', 200000, 300000, 30000, 'BMT30K', 270000, 90000, NULL, 'vietqr', 'deposit_claimed', 'Khách đã báo cọc 90.000đ', NULL, 'pending', '2026-11-20 13:00:00', NULL, NULL, NULL, NULL, NULL, 'Khách đã quét VietQR báo chuyển cọc 90K, chờ chủ sân kiểm tra biến động số dư.', NULL, '2026-11-20 12:45:00', '2026-11-20 15:29:17'),
('ob-today-04', 'BMT20261120-004', 'online', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', 9, 'Hoàng Minh Đức', '0905 123 456', 'duc.hm@gmail.com', '2026-11-20', '06:00', 90, '[\"06:00\",\"07:00\"]', 160000, 240000, 48000, 'GIOVANG', 192000, 100000, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', '2026-11-19 20:00:00', NULL, NULL, NULL, NULL, '2026-11-20 05:55:00', 'Đã đá xong buổi sáng, thanh toán tiền mặt đủ.', NULL, '2026-11-19 19:30:00', '2026-11-20 15:29:17'),
('ob-today-05', 'BMT20261120-005', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Modern%20indoor%20badminton%20court%20with%20green%20mat%20flooring%2C%20crisp%20white%20line%20markings%2C%20taut%20net%2C%20bright%20LED%20ceiling%20lights%2C%20clean%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-bm-02a&orientation=landscape', NULL, 'Phạm Gia Huy', '0935 222 111', NULL, '2026-11-20', '14:00', 90, '[\"14:00\",\"15:00\"]', 90000, 135000, 0, NULL, 135000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', '2026-11-20 14:00:00', NULL, NULL, NULL, NULL, '2026-11-20 14:00:00', '[Tạo bởi Lê Thị Ngọc (Lễ tân & thu ngân) vào 14:00 20/11]\nKhách vãng lai đánh chiều, đã thu đủ tiền mặt tại quầy.', NULL, '2026-11-20 14:00:00', '2026-11-20 15:29:17');
INSERT INTO `bookings` (`id`, `code`, `source`, `court_id`, `court_name`, `sport`, `area`, `image`, `customer_id`, `customer_name`, `customer_phone`, `customer_email`, `booking_date`, `start_slot`, `duration_minutes`, `slots`, `unit_price`, `base_total`, `discount_amount`, `promo_code`, `total_price`, `deposit_amount`, `extras`, `payment_method`, `payment_status`, `payment_label`, `refund_info`, `status`, `approved_at`, `reject_reason`, `cancel_reason`, `cancelled_by`, `hold_expires_at`, `checked_in_at`, `note`, `action_log`, `created_at`, `updated_at`) VALUES
('ob-today-06', 'BMT20261120-006', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 13, 'Phan Hữu Đạt', '0908 444 555', 'dat.ph@gmail.com', '2026-11-20', '20:30', 60, '[\"20:30\"]', 240000, 240000, 0, NULL, 240000, 0, NULL, 'vietqr', 'unpaid', 'Đã hủy', NULL, 'cancelled', NULL, NULL, NULL, NULL, NULL, NULL, 'Khách báo hoãn đá do công ty có lịch họp gấp.', NULL, '2026-11-20 08:30:00', '2026-11-20 15:29:17');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` enum('sport','area','amenity') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'sport',
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `icon` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ri-price-tag-3-line',
  `sort_order` int NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `kind`, `name`, `slug`, `description`, `icon`, `sort_order`, `active`, `created_at`, `updated_at`) VALUES
('cat-am-1', 'amenity', 'Bãi giữ xe miễn phí', 'bai-giu-xe', 'Khu vực để xe máy và ô tô có bảo vệ', 'ri-parking-box-line', 1, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-am-2', 'amenity', 'Đèn LED chiếu sáng', 'den-led', 'Hệ thống chiếu sáng tiêu chuẩn thi đấu buổi tối', 'ri-lightbulb-flash-line', 2, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-am-3', 'amenity', 'Phòng thay đồ & tắm', 'phong-thay-do', 'Khu vệ sinh, thay đồ sạch sẽ riêng biệt', 'ri-t-shirt-line', 3, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-am-4', 'amenity', 'Căng tin nước uống', 'cang-tin', 'Phục vụ nước suối, nước tăng lực, khăn lạnh', 'ri-cup-line', 4, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-am-5', 'amenity', 'Wifi miễn phí', 'wifi-mien-phi', 'Phủ sóng wifi tốc độ cao tại khu chờ', 'ri-wifi-line', 5, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-am-6', 'amenity', 'Cho thuê bóng / vợt', 'cho-thue-dung-cu', 'Hỗ trợ thuê bóng thi đấu, áo bib, vợt cầu lông', 'ri-ping-pong-line', 6, 1, '2026-11-19 14:05:57', '2026-11-19 14:05:57'),
('cat-area-1', 'area', 'Tân Lợi', 'tan-loi', 'Phường Tân Lợi, TP. Buôn Ma Thuột', 'ri-map-pin-line', 1, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-2', 'area', 'Tân An', 'tan-an', 'Phường Tân An, TP. Buôn Ma Thuột', 'ri-map-pin-line', 2, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-3', 'area', 'Thắng Lợi', 'thang-loi', 'Phường Thắng Lợi, TP. Buôn Ma Thuột', 'ri-map-pin-line', 3, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-4', 'area', 'Tân Thành', 'tan-thanh', 'Phường Tân Thành, TP. Buôn Ma Thuột', 'ri-map-pin-line', 4, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-5', 'area', 'Hòa Thắng', 'hoa-thang', 'Phường Hòa Thắng, TP. Buôn Ma Thuột', 'ri-map-pin-line', 5, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-6', 'area', 'Ea Tam', 'ea-tam', 'Phường Ea Tam, TP. Buôn Ma Thuột', 'ri-map-pin-line', 6, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-7', 'area', 'Khánh Xuân', 'khanh-xuan', 'Phường Khánh Xuân, TP. Buôn Ma Thuột', 'ri-map-pin-line', 7, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-8', 'area', 'Thành Công', 'thanh-cong', 'Phường Thành Công, TP. Buôn Ma Thuột', 'ri-map-pin-line', 8, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-area-9', 'area', 'Thống Nhất', 'thong-nhat', 'Phường Thống Nhất, TP. Buôn Ma Thuột', 'ri-map-pin-line', 9, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-badminton', 'sport', 'Cầu lông', 'cau-long', 'Sân thảm tiêu chuẩn và sân VIP', 'ri-ping-pong-line', 2, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('cat-football', 'sport', 'Bóng đá', 'bong-da', 'Sân 5, sân 7 và sân 11 người', 'ri-football-line', 1, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `chatbot_history`
--

CREATE TABLE `chatbot_history` (
  `id` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int DEFAULT NULL,
  `session_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `bot_reply` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'gemini',
  `is_fallback` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chatbot_history`
--

INSERT INTO `chatbot_history` (`id`, `user_id`, `session_id`, `user_message`, `bot_reply`, `provider`, `is_fallback`, `created_at`) VALUES
('ch-261130180529-8654e9', NULL, 'sess_1796036377167_3drn', 'chào', 'Chào bạn! Bạn cần hỗ trợ gì về việc đặt sân thể thao hôm nay?', 'openai', 0, '2026-11-30 18:05:29'),
('ch-261130180537-948fc6', NULL, 'sess_1796036377167_3drn', 'bạn khỏe không', 'Cảm ơn bạn đã hỏi! Mình luôn sẵn sàng hỗ trợ bạn. Bạn cần tìm thông tin gì về việc đặt sân thể thao?', 'openai', 0, '2026-11-30 18:05:37'),
('ch-261130180547-c6bbb8', NULL, 'sess_1796036377167_3drn', 'bạn tên gì', 'Mình là trợ lý AI của Đặt Sân BMT 24H. Mình ở đây để giúp bạn với các thông tin về đặt sân thể thao. Bạn cần hỗ trợ gì hôm nay?', 'openai', 0, '2026-11-30 18:05:47'),
('ch-261130180655-502a8e', NULL, 'sess_1796036377167_3drn', 'bạn biết mình tên gì chứ', 'Mình xin lỗi, nhưng mình không biết tên của bạn. Bạn có thể cho mình biết tên của bạn được không? Hoặc nếu bạn cần thông tin gì về đặt sân, mình sẵn sàng hỗ trợ!', 'openai', 0, '2026-11-30 18:06:55'),
('ch-261204142351-636250', 14, 'sess_1795602680701_9ykm', 'Chính sách hủy', 'Chính sách hủy sân của chúng tôi như sau:\n\n- Hoàn 100% tiền cọc khi hủy trước giờ chơi từ 4 giờ trở lên.\n- Nếu hủy dưới 4 giờ trước giờ chơi, tính năng hủy online sẽ tự động khóa. Bạn cần liên hệ hotline 0262 399 8888 để được hỗ trợ.\n\nLưu ý, sau khi chủ sân duyệt đơn, bạn có 15 phút để chuyển khoản tiền cọc giữ chỗ (30% tổng tiền sân).\n\nNếu bạn cần thêm thông tin hoặc muốn đặt sân, hãy cho mình biết nhé!', 'openai', 0, '2026-12-04 14:23:51');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `topic` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `contents`
--

CREATE TABLE `contents` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` enum('banner','news','faq','policy') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'news',
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `summary` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `body` text COLLATE utf8mb4_unicode_ci,
  `image` varchar(600) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `link_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `status` enum('draft','published','archived') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'published',
  `pinned` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contents`
--

INSERT INTO `contents` (`id`, `kind`, `title`, `slug`, `summary`, `body`, `image`, `link_url`, `status`, `pinned`, `sort_order`, `created_at`, `updated_at`) VALUES
('banner-1', 'banner', 'Giờ vàng giảm 20% buổi sáng', 'gio-vang', 'Nhập mã GIOVANG khi đặt sân từ 05:00 đến 15:00 các ngày trong tuần.', '', 'https://readdy.ai/api/search-image?query=Wide%20shot%20of%20a%20floodlit%20artificial%20turf%20football%20pitch%20at%20night%20in%20a%20tropical%20Vietnamese%20city%2C%20deep%20green%20grass%2C%20white%20line%20markings%2C%20glowing%20stadium%20lights%2C%20dramatic%20dark%20sky%2C%20atmospheric%20haze%2C%20cinematic%20sports%20photography&width=1600&height=900&seq=bmt-hero-pitch-01&orientation=landscape', '/uu-dai', 'published', 1, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-1', 'faq', 'Tôi có cần tạo tài khoản để đặt sân không?', '', 'Không bắt buộc. Bạn chỉ cần họ tên và số điện thoại là có thể gửi yêu cầu đặt sân. Tạo tài khoản sẽ giúp bạn theo dõi lịch sử, xem lại mã đặt sân và hủy đơn nhanh hơn.', 'Không bắt buộc. Bạn chỉ cần họ tên và số điện thoại là có thể gửi yêu cầu đặt sân. Tạo tài khoản sẽ giúp bạn theo dõi lịch sử, xem lại mã đặt sân và hủy đơn nhanh hơn.', '', '', 'published', 1, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-2', 'faq', 'Giá thuê sân tại Buôn Ma Thuột là bao nhiêu?', '', 'Sân bóng đá từ 150.000đ/giờ (sân 5) đến 620.000đ/giờ (sân 11). Sân cầu lông từ 65.000đ/giờ đến 130.000đ/giờ với sân VIP. Giá được niêm yết theo từng sân và từng loại sân, khung 17:00 - 21:00 có thể ph', 'Sân bóng đá từ 150.000đ/giờ (sân 5) đến 620.000đ/giờ (sân 11). Sân cầu lông từ 65.000đ/giờ đến 130.000đ/giờ với sân VIP. Giá được niêm yết theo từng sân và từng loại sân, khung 17:00 - 21:00 có thể phụ thu 10%.', '', '', 'published', 0, 2, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-3', 'faq', 'Sân còn trống thì giữ chỗ trong bao lâu?', '', 'Khung giờ bạn chọn được tạm giữ 10 phút trong lúc hoàn tất thông tin. Quá thời gian này, hệ thống mở lại khung giờ cho người chơi khác để tránh trùng lịch.', 'Khung giờ bạn chọn được tạm giữ 10 phút trong lúc hoàn tất thông tin. Quá thời gian này, hệ thống mở lại khung giờ cho người chơi khác để tránh trùng lịch.', '', '', 'published', 0, 3, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-4', 'faq', 'Chính sách hủy sân và hoàn cọc như thế nào?', '', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử ', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử lý tay. Lỗi từ phía sân thì luôn hoàn 100%. Đơn đã hủy không thể khôi phục, bạn hủy trực tiếp trong mục \"Đơn sắp tới\" ở trang tài khoản.', '', '', 'published', 0, 4, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-5', 'faq', 'Sân có cho thuê bóng, áo bib và vợt không?', '', 'Phần lớn sân tặng kèm bóng và lưới. Áo bib cho thuê 10.000đ/bộ, bơm bóng miễn phí. Sân cầu lông cho thuê vợt 20.000đ/cây và có bán ống cầu tại chỗ.', 'Phần lớn sân tặng kèm bóng và lưới. Áo bib cho thuê 10.000đ/bộ, bơm bóng miễn phí. Sân cầu lông cho thuê vợt 20.000đ/cây và có bán ống cầu tại chỗ.', '', '', 'published', 0, 5, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('faq-6', 'faq', 'Có chỗ gửi xe không? Thanh toán bằng cách nào?', '', 'Tất cả sân trong hệ thống đều có bãi giữ xe, phần lớn miễn phí cho khách đặt sân. Bạn có thể thanh toán tại sân bằng tiền mặt hoặc chuyển khoản theo mã đặt sân.', 'Tất cả sân trong hệ thống đều có bãi giữ xe, phần lớn miễn phí cho khách đặt sân. Bạn có thể thanh toán tại sân bằng tiền mặt hoặc chuyển khoản theo mã đặt sân.', '', '', 'published', 0, 6, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('news-1', 'news', 'Khai trương cụm sân cầu lông Hòa Thắng Arena', 'khai-truong-hoa-thang-arena', '6 sân thảm tiêu chuẩn BWF, có điều hòa, mở cửa từ 05:00 đến 23:00.', 'Cụm sân cầu lông Hòa Thắng Arena chính thức tham gia hệ thống Đặt Sân BMT 24H.', '', '/san/cau-long-hoa-thang-arena', 'published', 0, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('news-2', 'news', 'Giải bóng đá phong trào BMT Cup 2026', 'bmt-cup-2026', 'Bản nháp thông báo giải đấu cuối năm.', '', '', '', 'draft', 0, 2, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('policy-1', 'policy', 'Chính sách hủy sân & hoàn cọc', 'chinh-sach-huy', 'Hủy trước 4 giờ hoàn 100% cọc; lỗi từ sân hoàn 100%.', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử lý tay. Lỗi từ phía sân thì luôn hoàn 100%. Đơn đã hủy không thể khôi phục, bạn hủy trực tiếp trong mục \"Đơn sắp tới\" ở trang tài khoản.', '', '', 'published', 1, 1, '2026-11-10 15:54:00', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `courts`
--

CREATE TABLE `courts` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int DEFAULT NULL,
  `name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sport` enum('football','badminton') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'football',
  `sport_label` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `area` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `price_per_hour` int NOT NULL DEFAULT '0',
  `peak_price` int NOT NULL DEFAULT '0',
  `price_note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `price_bands` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: khung giá theo giờ',
  `field_price_step` int DEFAULT NULL,
  `operating_note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `rating` decimal(3,1) NOT NULL DEFAULT '0.0',
  `review_count` int NOT NULL DEFAULT '0',
  `monthly_bookings` int NOT NULL DEFAULT '0',
  `description` text COLLATE utf8mb4_unicode_ci,
  `highlights` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON',
  `facilities` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON',
  `images` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: danh sách URL ảnh',
  `open_time` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '05:00',
  `close_time` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '23:00',
  `weekly_hours` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: giờ mở cửa riêng từng thứ',
  `field_types` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON',
  `featured` tinyint(1) NOT NULL DEFAULT '0',
  `status` enum('active','pending','maintenance','paused') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `map_query` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `note` text COLLATE utf8mb4_unicode_ci,
  `sort_order` int NOT NULL DEFAULT '0',
  `deleted_at` datetime DEFAULT NULL COMMENT 'Khác NULL = đang ở thùng rác',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courts`
--

INSERT INTO `courts` (`id`, `slug`, `owner_id`, `name`, `sport`, `sport_label`, `area`, `address`, `price_per_hour`, `peak_price`, `price_note`, `price_bands`, `field_price_step`, `operating_note`, `rating`, `review_count`, `monthly_bookings`, `description`, `highlights`, `facilities`, `images`, `open_time`, `close_time`, `weekly_hours`, `field_types`, `featured`, `status`, `map_query`, `note`, `sort_order`, `deleted_at`, `created_at`, `updated_at`) VALUES
('c01', 'san-bong-bmt-arena', 2, 'Sân bóng BMT Arena', 'football', 'Sân bóng đá', 'Tân Lợi', '23 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột', 180000, 240000, 'Sân 5: 180.000đ • Sân 7: 320.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 180000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 240000, \"peak\": true}]', 140000, 'Mở cửa tất cả các ngày trong tuần, kể cả ngày lễ', 4.8, 126, 214, 'Cụm sân cỏ nhân tạo BMT Arena gồm 3 sân 5 người và 1 sân 7 người, mặt cỏ mới thay năm 2025, hệ thống đèn LED 4 trụ cho ánh sáng đều khắp sân. Sân nằm ngay trung tâm thành phố, thuận tiện cho các đội bóng phong trào sau giờ làm.', '[\"Cỏ nhân tạo mới thay 2025\", \"Đèn LED 4 trụ sáng đều\", \"Có sân 5 và sân 7 người\"]', '[\"Bãi giữ xe miễn phí\", \"Phòng thay đồ\", \"Wifi miễn phí\", \"Căng tin nước uống\", \"Ghế khán giả\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Side%20angle%20of%20an%20empty%20artificial%20turf%20football%20field%20at%20dusk%20with%20tall%20light%20poles%2C%20white%20goal%20frame%2C%20tidy%20green%20grass%2C%20calm%20evening%20sky%2C%20architectural%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\", \"Sân 7 người\"]', 1, 'active', '23 Lê Duẩn, Tân Lợi, Buôn Ma Thuột, Đắk Lắk', 'Cỏ nhân tạo mới thay 2025, đèn LED 4 trụ.', 0, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c02', 'san-bong-fc-dak-lak', 5, 'Sân bóng FC Đắk Lắk', 'football', 'Sân bóng đá', 'Tân An', '45 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', 350000, 400000, 'Sân 7: 350.000đ • Sân 11: 620.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"16:00\", \"price\": 350000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"22:30\", \"price\": 400000, \"peak\": true}]', 270000, 'Mở cửa tất cả các ngày trong tuần', 4.7, 98, 93, 'Sân bóng FC Đắk Lắk sở hữu mặt cỏ nhân tạo chuẩn thi đấu cùng khán đài 200 chỗ, thường xuyên tổ chức các giải phong trào cấp thành phố. Phù hợp cho các đội 7 người và 11 người muốn thi đấu trên mặt sân rộng.', '[\"Khán đài 200 chỗ ngồi\", \"Mặt cỏ chuẩn thi đấu\", \"Thường tổ chức giải phong trào\"]', '[\"Bãi giữ xe\", \"Khán đài\", \"Phòng thay đồ\", \"Căng tin\", \"Wifi miễn phí\", \"Trọng tài theo yêu cầu\"]', '[\"https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Goal%20net%20close%20up%20on%20an%20empty%20green%20football%20field%20at%20twilight%2C%20dewy%20turf%20texture%2C%20soft%20blue%20evening%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02b&orientation=landscape\"]', '06:00', '22:30', NULL, '[\"Sân 7 người\", \"Sân 11 người\"]', 1, 'active', '45 Nguyễn Tất Thành, Tân An, Buôn Ma Thuột, Đắk Lắk', '', 1, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c03', 'san-bong-hoa-thang', NULL, 'Sân bóng Hòa Thắng', 'football', 'Sân bóng đá', 'Hòa Thắng', '12 Trường Chinh, P. Hòa Thắng, TP. Buôn Ma Thuột', 150000, 180000, 'Sân 5: 150.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:30\", \"end\": \"16:00\", \"price\": 150000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"22:00\", \"price\": 180000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.5, 74, 106, 'Sân 5 người giá bình dân tại phường Hòa Thắng, mặt sân phẳng và được vệ sinh hằng ngày. Đây là điểm hẹn quen thuộc của sinh viên và các nhóm bạn trẻ trong khu vực.', '[\"Giá thuê bình dân\", \"Gần khu dân cư Hòa Thắng\", \"Nhận sân đến 22 giờ\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Đèn chiếu sáng\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Green%20artificial%20turf%20detail%20texture%20with%20white%20painted%20line%20on%20a%20small%20football%20court%2C%20soft%20evening%20light%2C%20minimal%20close%20up%20sports%20surface%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03b&orientation=landscape\"]', '05:30', '22:00', NULL, '[\"Sân 5 người\"]', 0, 'active', '12 Trường Chinh, Hòa Thắng, Buôn Ma Thuột, Đắk Lắk', '', 2, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c04', 'san-bong-tan-thanh', NULL, 'Sân bóng Tân Thành', 'football', 'Sân bóng đá', 'Tân Thành', '88 Phan Chu Trinh, P. Tân Thành, TP. Buôn Ma Thuột', 250000, 300000, 'Sân 7: 250.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"16:00\", \"price\": 250000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 300000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 63, 119, 'Sân 7 người có mái che lưới cao, hạn chế mất bóng và phù hợp cả khi trời mưa nhẹ. Khu vực để xe rộng, có phòng thay đồ riêng cho từng đội.', '[\"Có lưới chắn bóng cao\", \"Phòng thay đồ riêng\", \"Sân 7 người rộng rãi\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Wifi miễn phí\", \"Căng tin\", \"Ghế khán giả\"]', '[\"https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Corner%20view%20of%20an%20empty%20football%20pitch%20with%20white%20corner%20flag%20and%20green%20turf%2C%20stadium%20lights%20glowing%2C%20calm%20night%20atmosphere%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04b&orientation=landscape\"]', '06:00', '23:00', NULL, '[\"Sân 7 người\"]', 1, 'active', '88 Phan Chu Trinh, Tân Thành, Buôn Ma Thuột, Đắk Lắk', '', 3, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c05', 'san-bong-ea-tam-sport', 2, 'Sân bóng Ea Tam Sport', 'football', 'Sân bóng đá', 'Ea Tam', '102 Nguyễn Văn Cừ, P. Ea Tam, TP. Buôn Ma Thuột', 160000, 200000, 'Sân 5: 160.000đ • Sân 7: 290.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 160000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 200000, \"peak\": true}]', 130000, 'Mở cửa tất cả các ngày trong tuần', 4.4, 51, 96, 'Cụm sân gần khu công nghiệp Ea Tam, phục vụ đông đảo anh em công nhân và các đội bóng sau giờ tan ca. Có dịch vụ cho thuê áo bib và bơm bóng miễn phí.', '[\"Mở cửa đến 23 giờ\", \"Cho thuê áo bib\", \"Gần khu công nghiệp Ea Tam\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Cho thuê áo bib\", \"Đèn chiếu sáng\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Empty%20five%20a%20side%20football%20pitch%20seen%20from%20above%20at%20dusk%2C%20crisp%20white%20markings%2C%20green%20turf%2C%20surrounding%20fence%20and%20trees%2C%20aerial%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\", \"Sân 7 người\"]', 0, 'active', '102 Nguyễn Văn Cừ, Ea Tam, Buôn Ma Thuột, Đắk Lắk', 'Đang thay lưới chắn bóng phía Đông, mở lại từ 10/11.', 4, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c06', 'san-bong-thang-loi-24h', 2, 'Sân bóng Thắng Lợi', 'football', 'Sân bóng đá', 'Thắng Lợi', '15 Mai Hắc Đế, P. Thắng Lợi, TP. Buôn Ma Thuột', 200000, 250000, 'Sân 5: 200.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 200000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 250000, \"peak\": true}]', NULL, 'Mở cửa hằng ngày 05:00 – 23:00, kể cả ngày lễ', 4.9, 187, 268, 'Sân bóng mở cửa hằng ngày từ 05:00 đến 23:00 với hệ thống đặt sân tự động, mặt cỏ nhân tạo thế hệ mới mềm và êm chân. Được nhiều đội bóng phong trào tại Buôn Ma Thuột đánh giá cao về chất lượng và dịch vụ.', '[\"Nhận sân đến 23:00\", \"Cỏ thế hệ mới êm chân\", \"Đặt sân tự động\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Căng tin\", \"Wifi miễn phí\", \"Ghế khán giả\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Night%20view%20of%20an%20empty%20green%20football%20pitch%20with%20bright%20stadium%20lights%20and%20misty%20air%2C%20deep%20shadows%2C%20dramatic%20sports%20atmosphere%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\"]', 1, 'active', '15 Mai Hắc Đế, Thắng Lợi, Buôn Ma Thuột, Đắk Lắk', 'Nhận sân xuyên đêm theo yêu cầu, có phòng thay đồ riêng.', 5, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c07', 'nha-thi-dau-cau-long-buon-ma-thuot', NULL, 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'badminton', 'Sân cầu lông', 'Tân Lợi', '02 Y Moan, P. Tân Lợi, TP. Buôn Ma Thuột', 90000, 110000, '90.000đ/giờ • Thuê vợt 20.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 90000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:00\", \"price\": 110000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.8, 154, 158, 'Nhà thi đấu trong nhà với 6 sân tiêu chuẩn, thảm chống trượt và trần cao thoáng, ánh sáng không chói mắt. Có huấn luyện viên nhận dạy kèm cho người mới bắt đầu.', '[\"6 sân trong nhà\", \"Thảm chống trượt\", \"Có HLV dạy kèm\"]', '[\"Điều hòa & quạt trần\", \"Phòng thay đồ\", \"Bãi giữ xe\", \"Cho thuê vợt\", \"Căng tin nước uống\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20net%20close%20up%20on%20a%20green%20indoor%20court%20with%20white%20line%20markings%20and%20polished%20wooden%20floor%2C%20soft%20sports%20lighting%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn\", \"Sân tập luyện\"]', 1, 'active', '02 Y Moan, Tân Lợi, Buôn Ma Thuột, Đắk Lắk', '', 6, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c08', 'cau-long-tan-an-smash', 5, 'Cầu lông Tân An Smash', 'badminton', 'Sân cầu lông', 'Tân An', '61 Nguyễn Công Trứ, P. Tân An, TP. Buôn Ma Thuột', 70000, 90000, '70.000đ/giờ • Khung sáng 60.000đ', '[{\"id\": \"early\", \"label\": \"Sáng sớm\", \"shortLabel\": \"Sáng sớm\", \"start\": \"05:30\", \"end\": \"11:00\", \"price\": 60000}, {\"id\": \"midday\", \"label\": \"Giữa ngày\", \"shortLabel\": \"Giữa ngày\", \"start\": \"11:00\", \"end\": \"17:00\", \"price\": 70000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:30\", \"price\": 90000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 92, 171, 'Sân cầu lông trong nhà tại trung tâm Tân An, 4 sân thảm PVC, phù hợp cho nhóm bạn chơi buổi tối. Có bán cầu và nước uống tại chỗ.', '[\"4 sân thảm PVC\", \"Giá khung sáng tiết kiệm\", \"Bán cầu & nước uống\"]', '[\"Bãi giữ xe\", \"Bán cầu lông\", \"Nước uống\", \"Quạt trần\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Empty%20badminton%20court%20from%20a%20low%20angle%20showing%20green%20mat%20and%20white%20boundary%20lines%2C%20soft%20indoor%20lighting%2C%20calm%20minimal%20sports%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02b&orientation=landscape\"]', '05:30', '22:30', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'active', '61 Nguyễn Công Trứ, Tân An, Buôn Ma Thuột, Đắk Lắk', '', 7, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c09', 'cau-long-khanh-xuan', NULL, 'Cầu lông Khánh Xuân', 'badminton', 'Sân cầu lông', 'Khánh Xuân', '33 Đinh Tiên Hoàng, P. Khánh Xuân, TP. Buôn Ma Thuột', 80000, 100000, '80.000đ/giờ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 80000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"21:30\", \"price\": 100000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.5, 66, 184, 'Sân cầu lông 3 sân trong nhà thuộc phường Khánh Xuân, không gian yên tĩnh, phù hợp cho gia đình và nhóm bạn chơi thể thao buổi sáng.', '[\"Không gian yên tĩnh\", \"Gần chợ Khánh Xuân\", \"Có sân cho gia đình\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Nước uống\", \"Quạt trần\"]', '[\"https://readdy.ai/api/search-image?query=Simple%20indoor%20badminton%20hall%20with%20three%20green%20courts%2C%20wooden%20floor%2C%20white%20nets%2C%20daylight%20through%20high%20windows%2C%20clean%20calm%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20racket%20and%20shuttlecock%20resting%20on%20a%20green%20indoor%20court%20floor%2C%20soft%20natural%20light%2C%20minimal%20still%20life%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03b&orientation=landscape\"]', '05:00', '21:30', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'active', '33 Đinh Tiên Hoàng, Khánh Xuân, Buôn Ma Thuột, Đắk Lắk', '', 8, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c10', 'cau-long-victory-bmt', 2, 'Cầu lông Victory BMT', 'badminton', 'Sân cầu lông', 'Thành Công', '17 Tôn Đức Thắng, P. Thành Công, TP. Buôn Ma Thuột', 100000, 130000, '100.000đ/giờ • Sân VIP 130.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 100000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"23:00\", \"price\": 130000, \"peak\": true}]', 30000, 'Mở cửa tất cả các ngày trong tuần', 4.9, 203, 326, 'Câu lạc bộ cầu lông cao cấp nhất Buôn Ma Thuột với 8 sân thảm BWF, trần cao 12m và hệ thống chiếu sáng chống chói. Có khu vực khởi động và phòng tập thể lực riêng.', '[\"8 sân thảm chuẩn BWF\", \"Trần cao 12m\", \"Khu khởi động riêng\"]', '[\"Điều hòa\", \"Phòng thay đồ\", \"Tủ đồ có khóa\", \"Bãi giữ xe\", \"Căng tin\", \"Wifi miễn phí\", \"Cho thuê vợt\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20court%20corner%20with%20green%20mat%2C%20net%20post%2C%20white%20lines%20and%20polished%20floor%2C%20warm%20indoor%20lighting%2C%20premium%20sports%20interior%20detail%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân tiêu chuẩn\", \"Sân VIP\"]', 1, 'active', '17 Tôn Đức Thắng, Thành Công, Buôn Ma Thuột, Đắk Lắk', '8 sân thảm BWF, trần cao 12m, có điều hòa.', 9, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c11', 'cau-long-pho-nui', NULL, 'Cầu lông Phố Núi', 'badminton', 'Sân cầu lông', 'Thống Nhất', '05 Nơ Trang Long, P. Thống Nhất, TP. Buôn Ma Thuột', 65000, 80000, '65.000đ/giờ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"17:00\", \"price\": 65000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"21:00\", \"price\": 80000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.3, 38, 210, 'Sân cầu lông giá rẻ dành cho học sinh, sinh viên tại phường Thống Nhất. Sân đang bảo trì 1 trong 3 sân, 2 sân còn lại hoạt động bình thường.', '[\"Giá rẻ cho sinh viên\", \"Gần trường học\", \"Nhận đặt theo tháng\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Quạt trần\"]', '[\"https://readdy.ai/api/search-image?query=Basic%20indoor%20badminton%20court%20with%20green%20floor%20mat%20and%20white%20net%2C%20simple%20gym%20hall%20interior%2C%20daylight%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20shuttlecock%20on%20wooden%20bench%20beside%20an%20indoor%20court%2C%20soft%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05b&orientation=landscape\"]', '06:00', '21:00', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'maintenance', '05 Nơ Trang Long, Thống Nhất, Buôn Ma Thuột, Đắk Lắk', '', 10, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c12', 'cau-long-hoa-thang-arena', NULL, 'Cầu lông Hòa Thắng Arena', 'badminton', 'Sân cầu lông', 'Hòa Thắng', '210 Lý Thường Kiệt, P. Hòa Thắng, TP. Buôn Ma Thuột', 75000, 95000, '75.000đ/giờ • Combo 3 giờ 200.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 75000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:00\", \"price\": 95000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 81, 223, 'Sân cầu lông mới khai trương cuối năm 2025 với 5 sân thảm xanh, trần cao và hệ thống thông gió tốt. Có ưu đãi combo 3 giờ cho nhóm đông người.', '[\"5 sân mới khai trương\", \"Ưu đãi combo 3 giờ\", \"Thông gió tốt\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Quạt trần\", \"Nước uống\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=New%20indoor%20badminton%20arena%20with%20five%20green%20mats%2C%20high%20ceiling%20with%20ventilation%20fans%2C%20bright%20even%20lighting%2C%20modern%20clean%20sports%20hall%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20net%20and%20green%20court%20mat%20in%20a%20bright%20air%20conditioned%20sports%20hall%2C%20white%20walls%2C%20minimal%20modern%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn\"]', 1, 'active', '210 Lý Thường Kiệt, Hòa Thắng, Buôn Ma Thuột, Đắk Lắk', '', 11, NULL, '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('c13', 'san-bong-dai-hoc-tay-nguyen', 2, 'Sân bóng Đại Học Tây Nguyên', 'football', 'Sân bóng đá', 'Ea Tam', '567 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột', 170000, 220000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":170000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":220000,\"peak\":true}]', NULL, '', 4.7, 38, 124, 'Cơ sở Sân bóng Đại Học Tây Nguyên tọa lạc tại 567 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Cỏ nhân tạo mới 2026\",\"Đèn LED 400W chống chói\",\"Gần khu ĐH Tây Nguyên\"]', '[\"Bãi giữ xe\",\"Phòng thay đồ\",\"Căng tin nước uống\",\"Cho thuê giày & bóng\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Side%20angle%20of%20an%20empty%20artificial%20turf%20football%20field%20at%20dusk%20with%20tall%20light%20poles%2C%20white%20goal%20frame%2C%20tidy%20green%20grass%2C%20calm%20evening%20sky%2C%20architectural%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\",\"Sân 7 người\"]', 1, 'active', '567 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột', NULL, 13, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c14', 'san-bong-nguyen-tat-thanh', 5, 'Sân bóng Nguyễn Tất Thành', 'football', 'Sân bóng đá', 'Tân An', '128 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', 190000, 250000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":190000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":250000,\"peak\":true}]', NULL, '', 4.8, 42, 145, 'Cơ sở Sân bóng Nguyễn Tất Thành tọa lạc tại 128 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Mặt cỏ mềm chuẩn FIFA\",\"Khán đài có mái che\",\"Giữ xe ô tô rộng\"]', '[\"Bãi giữ xe\",\"Nhà vệ sinh sạch\",\"Nước uống\",\"Tủ giữ đồ\",\"Trọng tài hỗ trợ\"]', '[\"https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Goal%20net%20close%20up%20on%20an%20empty%20green%20football%20field%20at%20twilight%2C%20dewy%20turf%20texture%2C%20soft%20blue%20evening%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\",\"Sân 7 người\"]', 0, 'active', '128 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', NULL, 14, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c15', 'san-bong-le-hong-phong', 2, 'Sân bóng Lê Hồng Phong', 'football', 'Sân bóng đá', 'Thống Nhất', '45 Lê Hồng Phong, P. Thống Nhất, TP. Buôn Ma Thuột', 160000, 210000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":160000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":210000,\"peak\":true}]', NULL, '', 4.5, 29, 98, 'Cơ sở Sân bóng Lê Hồng Phong tọa lạc tại 45 Lê Hồng Phong, P. Thống Nhất, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Vị trí trung tâm phố\",\"Giá sinh viên buổi chiều\",\"Thoát nước nhanh\"]', '[\"Bãi giữ xe\",\"Nước uống\",\"Cho thuê áo pitch\"]', '[\"https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Green%20artificial%20turf%20detail%20texture%20with%20white%20painted%20line%20on%20a%20small%20football%20court%2C%20soft%20evening%20light%2C%20minimal%20close%20up%20sports%20surface%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\"]', 0, 'active', '45 Lê Hồng Phong, P. Thống Nhất, TP. Buôn Ma Thuột', NULL, 15, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c16', 'san-bong-phan-chu-trinh', 5, 'Sân bóng Phan Chu Trinh', 'football', 'Sân bóng đá', 'Thắng Lợi', '210 Phan Chu Trinh, P. Thắng Lợi, TP. Buôn Ma Thuột', 200000, 260000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":200000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":260000,\"peak\":true}]', NULL, '', 4.9, 54, 168, 'Cơ sở Sân bóng Phan Chu Trinh tọa lạc tại 210 Phan Chu Trinh, P. Thắng Lợi, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Sân 7 tiêu chuẩn giải phủi\",\"Camera quay bàn thắng\",\"Phòng tắm nóng lạnh\"]', '[\"Bãi giữ xe\",\"Phòng thay đồ\",\"Căng tin\",\"Wifi miễn phí\",\"Y tế sơ cứu\"]', '[\"https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Corner%20view%20of%20an%20empty%20football%20pitch%20with%20white%20corner%20flag%20and%20green%20turf%2C%20stadium%20lights%20glowing%2C%20calm%20night%20atmosphere%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 7 người\"]', 0, 'active', '210 Phan Chu Trinh, P. Thắng Lợi, TP. Buôn Ma Thuột', NULL, 16, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c17', 'san-bong-tran-phu-arena', 2, 'Sân bóng Trần Phú Arena', 'football', 'Sân bóng đá', 'Thành Công', '88 Trần Phú, P. Thành Công, TP. Buôn Ma Thuột', 180000, 230000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":180000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":230000,\"peak\":true}]', NULL, '', 4.6, 33, 112, 'Cơ sở Sân bóng Trần Phú Arena tọa lạc tại 88 Trần Phú, P. Thành Công, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Hai cụm sân ghép linh hoạt\",\"Cỏ cao 50mm êm chân\",\"Khu café ngồi chờ\"]', '[\"Bãi giữ xe\",\"Café sân bóng\",\"Phòng thay đồ\",\"Nước uống\"]', '[\"https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Empty%20five%20a%20side%20football%20pitch%20seen%20from%20above%20at%20dusk%2C%20crisp%20white%20markings%2C%20green%20turf%2C%20surrounding%20fence%20and%20trees%2C%20aerial%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\",\"Sân 7 người\"]', 1, 'active', '88 Trần Phú, P. Thành Công, TP. Buôn Ma Thuột', NULL, 17, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c18', 'san-bong-mai-hac-de', 5, 'Sân bóng Mai Hắc Đế', 'football', 'Sân bóng đá', 'Tân Thành', '165 Mai Hắc Đế, P. Tân Thành, TP. Buôn Ma Thuột', 175000, 230000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":175000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":230000,\"peak\":true}]', NULL, '', 4.7, 27, 94, 'Cơ sở Sân bóng Mai Hắc Đế tọa lạc tại 165 Mai Hắc Đế, P. Tân Thành, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Lưới bao cao 8m an toàn\",\"Miễn phí nước lọc bình\",\"Đặt cố định giảm 10%\"]', '[\"Bãi giữ xe\",\"Nước uống\",\"Áo tập miễn phí\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Night%20view%20of%20an%20empty%20green%20football%20pitch%20with%20bright%20stadium%20lights%20and%20misty%20air%2C%20deep%20shadows%2C%20dramatic%20sports%20atmosphere%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\"]', 0, 'active', '165 Mai Hắc Đế, P. Tân Thành, TP. Buôn Ma Thuột', NULL, 18, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c19', 'san-bong-y-ngong-sport', 2, 'Sân bóng Y Ngông Sport', 'football', 'Sân bóng đá', 'Tân Lợi', '312 Y Ngông, P. Tân Lợi, TP. Buôn Ma Thuột', 220000, 280000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":220000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":280000,\"peak\":true}]', NULL, '', 4.8, 49, 152, 'Cơ sở Sân bóng Y Ngông Sport tọa lạc tại 312 Y Ngông, P. Tân Lợi, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Khu liên hợp sân 7 và 11\",\"Hạt cao su EPDM không mùi\",\"Âm thanh tổ chức giải\"]', '[\"Bãi giữ xe ô tô\",\"Phòng thay đồ\",\"Căng tin\",\"Bảng tỷ số điện tử\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Side%20angle%20of%20an%20empty%20artificial%20turf%20football%20field%20at%20dusk%20with%20tall%20light%20poles%2C%20white%20goal%20frame%2C%20tidy%20green%20grass%2C%20calm%20evening%20sky%2C%20architectural%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 7 người\",\"Sân 11 người\"]', 0, 'active', '312 Y Ngông, P. Tân Lợi, TP. Buôn Ma Thuột', NULL, 19, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c20', 'san-bong-nguyen-cong-tru', 5, 'Sân bóng Nguyễn Công Trứ', 'football', 'Sân bóng đá', 'Khánh Xuân', '74 Nguyễn Công Trứ, P. Khánh Xuân, TP. Buôn Ma Thuột', 150000, 195000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":150000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":195000,\"peak\":true}]', NULL, '', 4.4, 21, 76, 'Cơ sở Sân bóng Nguyễn Công Trứ tọa lạc tại 74 Nguyễn Công Trứ, P. Khánh Xuân, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Giá mềm khu Khánh Xuân\",\"Thoáng mát nhiều cây xanh\",\"Sân mới cải tạo\"]', '[\"Bãi giữ xe\",\"Nước uống\",\"Cho thuê bóng\"]', '[\"https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Goal%20net%20close%20up%20on%20an%20empty%20green%20football%20field%20at%20twilight%2C%20dewy%20turf%20texture%2C%20soft%20blue%20evening%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\"]', 0, 'active', '74 Nguyễn Công Trứ, P. Khánh Xuân, TP. Buôn Ma Thuột', NULL, 20, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c21', 'san-bong-giai-phong-center', 2, 'Sân bóng Giải Phóng Center', 'football', 'Sân bóng đá', 'Tân An', '19 Giải Phóng, P. Tân An, TP. Buôn Ma Thuột', 210000, 270000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":210000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":270000,\"peak\":true}]', NULL, '', 4.8, 37, 131, 'Cơ sở Sân bóng Giải Phóng Center tọa lạc tại 19 Giải Phóng, P. Tân An, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Liền kề Siêu thị Metro cũ\",\"Hệ thống chiếu sáng đồng đều\",\"Đặt online duyệt tức thì\"]', '[\"Bãi giữ xe\",\"Phòng thay đồ\",\"Căng tin nước uống\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Green%20artificial%20turf%20detail%20texture%20with%20white%20painted%20line%20on%20a%20small%20football%20court%2C%20soft%20evening%20light%2C%20minimal%20close%20up%20sports%20surface%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\",\"Sân 7 người\"]', 1, 'active', '19 Giải Phóng, P. Tân An, TP. Buôn Ma Thuột', NULL, 21, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c22', 'cau-long-le-duan-smash', 2, 'Cầu lông Lê Duẩn Smash', 'badminton', 'Sân cầu lông', 'Ea Tam', '412 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột', 80000, 100000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":80000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":100000,\"peak\":true}]', NULL, '', 4.7, 34, 118, 'Cơ sở Cầu lông Lê Duẩn Smash tọa lạc tại 412 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"6 thảm Enlio chống trượt\",\"Ánh sáng ngang không lóa mắt\",\"Trần cao 10m\"]', '[\"Bãi giữ xe\",\"Cho thuê vợt\",\"Bán cầu\",\"Nước uống\",\"Quạt làm mát\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20court%20corner%20with%20green%20mat%2C%20net%20post%2C%20white%20lines%20and%20polished%20floor%2C%20warm%20indoor%20lighting%2C%20premium%20sports%20interior%20detail%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 0, 'active', '412 Lê Duẩn, P. Ea Tam, TP. Buôn Ma Thuột', NULL, 22, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c23', 'cau-long-hoang-dieu-club', 5, 'Cầu lông Hoàng Diệu Club', 'badminton', 'Sân cầu lông', 'Thắng Lợi', '95 Hoàng Diệu, P. Thắng Lợi, TP. Buôn Ma Thuột', 85000, 110000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":85000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":110000,\"peak\":true}]', NULL, '', 4.8, 41, 140, 'Cơ sở Cầu lông Hoàng Diệu Club tọa lạc tại 95 Hoàng Diệu, P. Thắng Lợi, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Khu trung tâm sầm uất\",\"Sàn gỗ giảm chấn dưới thảm\",\"Có nhóm đánh vãng lai tối\"]', '[\"Điều hòa\",\"Phòng thay đồ\",\"Bãi giữ xe\",\"Bán phụ kiện cầu lông\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Basic%20indoor%20badminton%20court%20with%20green%20floor%20mat%20and%20white%20net%2C%20simple%20gym%20hall%20interior%2C%20daylight%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20shuttlecock%20on%20wooden%20bench%20beside%20an%20indoor%20court%2C%20soft%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 0, 'active', '95 Hoàng Diệu, P. Thắng Lợi, TP. Buôn Ma Thuột', NULL, 23, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c24', 'cau-long-y-moan-arena', 2, 'Cầu lông Y Moan Arena', 'badminton', 'Sân cầu lông', 'Tân Lợi', '150 Y Moan Ênuôl, P. Tân Lợi, TP. Buôn Ma Thuột', 90000, 115000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":90000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":115000,\"peak\":true}]', NULL, '', 4.9, 46, 156, 'Cơ sở Cầu lông Y Moan Arena tọa lạc tại 150 Y Moan Ênuôl, P. Tân Lợi, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"8 sân khoảng cách rộng rãi\",\"Sàn đạt chuẩn tổ chức giải tỉnh\",\"Có HLV kèm cơ bản\"]', '[\"Bãi giữ xe ô tô\",\"Phòng tắm\",\"Căng tin\",\"Căng vợt lấy ngay\"]', '[\"https://readdy.ai/api/search-image?query=New%20indoor%20badminton%20arena%20with%20five%20green%20mats%2C%20high%20ceiling%20with%20ventilation%20fans%2C%20bright%20even%20lighting%2C%20modern%20clean%20sports%20hall%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20net%20and%20green%20court%20mat%20in%20a%20bright%20air%20conditioned%20sports%20hall%2C%20white%20walls%2C%20minimal%20modern%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân thi đấu BWF\"]', 0, 'active', '150 Y Moan Ênuôl, P. Tân Lợi, TP. Buôn Ma Thuột', NULL, 24, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c25', 'cau-long-ly-tu-trong', 5, 'Cầu lông Lý Tự Trọng', 'badminton', 'Sân cầu lông', 'Tân An', '202 Lý Tự Trọng, P. Tân An, TP. Buôn Ma Thuột', 75000, 95000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":75000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":95000,\"peak\":true}]', NULL, '', 4.6, 28, 96, 'Cơ sở Cầu lông Lý Tự Trọng tọa lạc tại 202 Lý Tự Trọng, P. Tân An, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"4 sân thảm PVC mới tinh\",\"Không gian thoáng đãng\",\"Ưu đãi học sinh sinh viên\"]', '[\"Bãi giữ xe\",\"Nước uống\",\"Quạt trần công suất lớn\",\"Cho thuê vợt\"]', '[\"https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20net%20close%20up%20on%20a%20green%20indoor%20court%20with%20white%20line%20markings%20and%20polished%20wooden%20floor%2C%20soft%20sports%20lighting%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 1, 'active', '202 Lý Tự Trọng, P. Tân An, TP. Buôn Ma Thuột', NULL, 25, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c26', 'cau-long-nguyen-van-cu', 2, 'Cầu lông Nguyễn Văn Cừ', 'badminton', 'Sân cầu lông', 'Tân Lập', '68 Nguyễn Văn Cừ, TP. Buôn Ma Thuột', 80000, 105000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":80000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":105000,\"peak\":true}]', NULL, '', 4.7, 31, 109, 'Cơ sở Cầu lông Nguyễn Văn Cừ tọa lạc tại 68 Nguyễn Văn Cừ, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Đèn LED chuyên dụng cầu lông\",\"Có máy bắn cầu luyện tập\",\"Giữ xe miễn phí\"]', '[\"Bãi giữ xe\",\"Phòng thay đồ\",\"Máy bắn cầu\",\"Nước uống\"]', '[\"https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Empty%20badminton%20court%20from%20a%20low%20angle%20showing%20green%20mat%20and%20white%20boundary%20lines%2C%20soft%20indoor%20lighting%2C%20calm%20minimal%20sports%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 0, 'active', '68 Nguyễn Văn Cừ, TP. Buôn Ma Thuột', NULL, 26, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c27', 'cau-long-ngo-quyen-sport', 5, 'Cầu lông Ngô Quyền Sport', 'badminton', 'Sân cầu lông', 'Tân Thành', '118 Ngô Quyền, P. Tân Thành, TP. Buôn Ma Thuột', 70000, 90000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":70000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":90000,\"peak\":true}]', NULL, '', 4.5, 22, 82, 'Cơ sở Cầu lông Ngô Quyền Sport tọa lạc tại 118 Ngô Quyền, P. Tân Thành, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Giá giờ sáng chỉ 70k/giờ\",\"Thân thiện cho gia đình\",\"Sân sạch sẽ thoáng mát\"]', '[\"Bãi giữ xe\",\"Quạt trần\",\"Nước uống\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Simple%20indoor%20badminton%20hall%20with%20three%20green%20courts%2C%20wooden%20floor%2C%20white%20nets%2C%20daylight%20through%20high%20windows%2C%20clean%20calm%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20racket%20and%20shuttlecock%20resting%20on%20a%20green%20indoor%20court%20floor%2C%20soft%20natural%20light%2C%20minimal%20still%20life%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 0, 'active', '118 Ngô Quyền, P. Tân Thành, TP. Buôn Ma Thuột', NULL, 27, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c28', 'cau-long-hung-vuong-pro', 2, 'Cầu lông Hùng Vương Pro', 'badminton', 'Sân cầu lông', 'Thành Công', '27 Hùng Vương, P. Thành Công, TP. Buôn Ma Thuột', 95000, 120000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":95000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":120000,\"peak\":true}]', NULL, '', 4.9, 52, 164, 'Cơ sở Cầu lông Hùng Vương Pro tọa lạc tại 27 Hùng Vương, P. Thành Công, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Hệ thống làm mát hơi nước\",\"Thảm dày 5mm bảo vệ khớp gối\",\"Khu ngồi chờ máy lạnh\"]', '[\"Điều hòa\",\"Tủ đồ khóa từ\",\"Phòng thay đồ\",\"Bãi giữ xe\",\"Căng tin\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20court%20corner%20with%20green%20mat%2C%20net%20post%2C%20white%20lines%20and%20polished%20floor%2C%20warm%20indoor%20lighting%2C%20premium%20sports%20interior%20detail%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân thi đấu BWF\"]', 0, 'active', '27 Hùng Vương, P. Thành Công, TP. Buôn Ma Thuột', NULL, 28, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39'),
('c29', 'cau-long-hoa-thang-badminton', 5, 'Cầu lông Hòa Thắng Badminton', 'badminton', 'Sân cầu lông', 'Hòa Thắng', 'Km 7 Quốc lộ 27, Xã Hòa Thắng, TP. Buôn Ma Thuột', 70000, 90000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":70000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":90000,\"peak\":true}]', NULL, '', 4.6, 19, 71, 'Cơ sở Cầu lông Hòa Thắng Badminton tọa lạc tại Km 7 Quốc lộ 27, Xã Hòa Thắng, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"Bãi đỗ ô tô cực rộng\",\"Trần cao thoáng gió tự nhiên\",\"Nhận đặt lịch cố định tháng\"]', '[\"Bãi giữ xe\",\"Nước uống\",\"Bán cầu ống\",\"Phòng thay đồ\"]', '[\"https://readdy.ai/api/search-image?query=Basic%20indoor%20badminton%20court%20with%20green%20floor%20mat%20and%20white%20net%2C%20simple%20gym%20hall%20interior%2C%20daylight%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20shuttlecock%20on%20wooden%20bench%20beside%20an%20indoor%20court%2C%20soft%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 1, 'active', 'Km 7 Quốc lộ 27, Xã Hòa Thắng, TP. Buôn Ma Thuột', NULL, 29, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39');
INSERT INTO `courts` (`id`, `slug`, `owner_id`, `name`, `sport`, `sport_label`, `area`, `address`, `price_per_hour`, `peak_price`, `price_note`, `price_bands`, `field_price_step`, `operating_note`, `rating`, `review_count`, `monthly_bookings`, `description`, `highlights`, `facilities`, `images`, `open_time`, `close_time`, `weekly_hours`, `field_types`, `featured`, `status`, `map_query`, `note`, `sort_order`, `deleted_at`, `created_at`, `updated_at`) VALUES
('c30', 'cau-long-ama-jhao-center', 2, 'Cầu lông Ama Jhao Center', 'badminton', 'Sân cầu lông', 'Tân Lập', '44 Ama Jhao, P. Tân Lập, TP. Buôn Ma Thuột', 85000, 105000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":85000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"22:00\",\"price\":105000,\"peak\":true}]', NULL, '', 4.7, 36, 121, 'Cơ sở Cầu lông Ama Jhao Center tọa lạc tại 44 Ama Jhao, P. Tân Lập, TP. Buôn Ma Thuột, phục vụ đặt sân trực tuyến 24/7 với cơ sở vật chất khang trang và bảng giá minh bạch.', '[\"5 sân mới khai trương\",\"Ánh sáng chuẩn không bóng mờ\",\"Có dịch vụ căng vợt điện tử\"]', '[\"Bãi giữ xe\",\"Căng vợt điện tử\",\"Phòng thay đồ\",\"Nước uống\",\"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=New%20indoor%20badminton%20arena%20with%20five%20green%20mats%2C%20high%20ceiling%20with%20ventilation%20fans%2C%20bright%20even%20lighting%2C%20modern%20clean%20sports%20hall%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06a&orientation=landscape\",\"https://readdy.ai/api/search-image?query=Badminton%20net%20and%20green%20court%20mat%20in%20a%20bright%20air%20conditioned%20sports%20hall%2C%20white%20walls%2C%20minimal%20modern%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn đơn/đôi\"]', 0, 'active', '44 Ama Jhao, P. Tân Lập, TP. Buôn Ma Thuột', NULL, 30, NULL, '2026-12-02 18:15:39', '2026-12-02 18:15:39');

-- --------------------------------------------------------

--
-- Table structure for table `inventory_logs`
--

CREATE TABLE `inventory_logs` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `service_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('import','export','adjust') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'import',
  `quantity` int NOT NULL DEFAULT '0',
  `unit_cost` int NOT NULL DEFAULT '0',
  `note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `inventory_logs`
--

INSERT INTO `inventory_logs` (`id`, `owner_id`, `service_id`, `service_name`, `type`, `quantity`, `unit_cost`, `note`, `created_at`) VALUES
('inv-01', 2, 'sv-ball', 'Thuê bóng thi đấu', 'import', 48, 6000, 'Nhập kho đầu tuần từ đại lý BMT', '2026-11-19 14:05:57'),
('inv-seed-01', 2, 'sv-revive', 'Revive chanh muối', 'import', 120, 10000, 'Nhập 5 thùng nước giải khát phục vụ cuối tuần', '2026-11-18 09:30:00'),
('inv-seed-02', 2, 'sv-water', 'Nước suối Aquafina 500ml', 'import', 200, 5000, 'Nhập kho lô nước ngọt lớn từ đại lý Tân An', '2026-11-19 10:15:00'),
('inv-seed-03', 2, 'sv-shuttle', 'Hộp cầu lông (12 quả)', 'import', 25, 52000, 'Bổ sung ống cầu lông Ba Sao cho sân Victory', '2026-11-19 14:00:00'),
('inv-seed-04', 2, 'sv-racket', 'Thuê vợt cầu lông (Yonex Nanoray)', 'export', 2, 0, 'Thanh lý 2 vợt gãy khung do va chạm khi khách chơi', '2026-11-20 08:30:00'),
('inv-seed-05', 2, 'sv-bib', 'Thuê áo bib (Cam · Size L)', 'adjust', 12, 0, 'Kiểm kê định kỳ thứ Sáu hàng tuần', '2026-11-20 11:00:00');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'system',
  `role_scope` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'all',
  `link` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `dedup_key` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `title`, `body`, `type`, `role_scope`, `link`, `is_read`, `dedup_key`, `meta`, `created_at`) VALUES
('nt-01', 3, 'Chào mừng bạn đến với Đặt Sân BMT 24H!', 'Bạn đang có 2 voucher ưu đãi trong Ví voucher. Đặt sân ngay để áp dụng nhé.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, NULL, NULL, '2026-11-19 14:05:57'),
('nt-02', 3, 'Lịch cố định đang hoạt động', 'Lịch cố định Sân bóng BMT Arena (Thứ 3 & Thứ 6, 18:00) đã được chủ sân xác nhận.', 'booking', 'customer', '/tai-khoan?tab=recurring', 0, NULL, NULL, '2026-11-19 14:05:57'),
('nt-03', 2, 'Có đơn đặt sân mới cần duyệt', 'Kiểm tra danh sách đơn đặt sân hôm nay để xác nhận lịch sớm cho khách.', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, NULL, '2026-11-19 14:05:57'),
('nt-261123132729-52b634', 14, 'Đơn đặt sân #BMT20261123-7647 đã được duyệt!', 'Chủ sân đã xác nhận đơn đặt sân tại Sân bóng Thắng Lợi ngày 24/11/2026. Vui lòng kiểm tra vé và giờ chơi.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-23 13:27:29'),
('nt-261203220026-104097', 3, 'Đánh giá sân sau lượt chơi #BMT261130B03', 'Bạn vừa hoàn thành trận tại Cầu lông Khánh Xuân ngày 30/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT261130B03', 0, 'review_invite:BMT261130B03', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"demo-ov-20261130-b3\",\"bookingCode\":\"BMT261130B03\",\"courtId\":\"c09\",\"courtName\":\"Cầu lông Khánh Xuân\"}', '2026-12-03 22:00:26'),
('nt-261203220026-133377', 3, 'Đánh giá sân sau lượt chơi #BMT261129B01', 'Bạn vừa hoàn thành trận tại Nhà thi đấu Cầu lông Buôn Ma Thuột ngày 29/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT261129B01', 0, 'review_invite:BMT261129B01', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"demo-ov-20261129-b1\",\"bookingCode\":\"BMT261129B01\",\"courtId\":\"c07\",\"courtName\":\"Nhà thi đấu Cầu lông Buôn Ma Thuột\"}', '2026-12-03 22:00:26'),
('nt-261203220027-43392d', 3, 'Đánh giá sân sau lượt chơi #BMT261129F02', 'Bạn vừa hoàn thành trận tại Sân bóng FC Đắk Lắk ngày 29/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT261129F02', 0, 'review_invite:BMT261129F02', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"demo-ov-20261129-f2\",\"bookingCode\":\"BMT261129F02\",\"courtId\":\"c02\",\"courtName\":\"Sân bóng FC Đắk Lắk\"}', '2026-12-03 22:00:27'),
('nt-261203220107-a723e7', 3, 'Đánh giá sân sau lượt chơi #BMT261128B05', 'Bạn vừa hoàn thành trận tại Nhà thi đấu Cầu lông Buôn Ma Thuột ngày 28/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT261128B05', 0, 'review_invite:BMT261128B05', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"demo-ov-20261128-b5\",\"bookingCode\":\"BMT261128B05\",\"courtId\":\"c07\",\"courtName\":\"Nhà thi đấu Cầu lông Buôn Ma Thuột\"}', '2026-12-03 22:01:07'),
('nt-261203220155-109ef0', 1, 'Khiếu nại mới: Tài khoản Lộc Sport', 'Lý do: Chủ sân phản hồi thiếu lịch sự · Cần kiểm tra và xử lý.', 'system', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rep:rp-seed-4', '{\"kind\":\"report\",\"reportId\":\"rp-seed-4\",\"severity\":\"low\"}', '2026-12-03 22:01:55'),
('nt-261203220155-16d362', 1, 'Voucher THEM30P sắp hết hạn!', 'Tặng 30 phút chơi thêm sẽ hết hiệu lực lúc 17:33 04/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'voucher_exp:uv-261202173343-a6efcf', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"THEM30P\",\"expiresAt\":\"2026-12-04T17:33:43+07:00\"}', '2026-12-03 22:01:55'),
('nt-261203220155-2226e6', 3, 'Đánh giá sân sau lượt chơi #BMT261128F01', 'Bạn vừa hoàn thành trận tại Sân bóng BMT Arena ngày 28/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT261128F01', 0, 'review_invite:BMT261128F01', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"demo-ov-20261128-f1\",\"bookingCode\":\"BMT261128F01\",\"courtId\":\"c01\",\"courtName\":\"Sân bóng BMT Arena\"}', '2026-12-03 22:01:55'),
('nt-261203220155-3696dc', 1, 'Khiếu nại mới: Sân bóng FC Đắk Lắk', 'Lý do: Thông tin giá chưa đúng · Cần kiểm tra và xử lý.', 'system', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rep:rp-seed-2', '{\"kind\":\"report\",\"reportId\":\"rp-seed-2\",\"severity\":\"medium\"}', '2026-12-03 22:01:55'),
('nt-261203220155-9483ad', 1, 'Khiếu nại mới: Cầu lông Victory BMT', 'Lý do: Đề xuất bổ sung nước uống điện giải · Cần kiểm tra và xử lý.', 'system', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rep:rp-hungsport-1', '{\"kind\":\"report\",\"reportId\":\"rp-hungsport-1\",\"severity\":\"low\"}', '2026-12-03 22:01:55'),
('nt-261203220530-5a78a4', 2, 'Đơn đặt sân mới #BMT20261203-3084 chờ duyệt', 'Quản trị viên BMT đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261203-3084', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261203220530-453aa3\",\"bookingCode\":\"BMT20261203-3084\"}', '2026-12-03 22:05:30'),
('nt-261203220530-fa9210', 1, 'Đã gửi yêu cầu đặt sân #BMT20261203-3084', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (06:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261203-3084', 0, 'cust_new:BMT20261203-3084', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261203220530-453aa3\",\"bookingCode\":\"BMT20261203-3084\"}', '2026-12-03 22:05:30'),
('nt-261203221351-382cc1', 2, 'Khách đã hủy đơn #BMT20261203-3084', 'Quản trị viên BMT vừa hủy yêu cầu đặt sân Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261203-3084', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261203220530-453aa3\",\"bookingCode\":\"BMT20261203-3084\"}', '2026-12-03 22:13:51'),
('nt-261203221351-51b0c0', 1, 'Khách hủy giữ sân #BMT20261203-3084', 'Quản trị viên BMT đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261203-3084', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261203220530-453aa3\",\"bookingCode\":\"BMT20261203-3084\"}', '2026-12-03 22:13:51'),
('nt-261203221351-bb0481', 4, 'Khách hủy giữ sân #BMT20261203-3084', 'Quản trị viên BMT đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261203-3084', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261203220530-453aa3\",\"bookingCode\":\"BMT20261203-3084\"}', '2026-12-03 22:13:51'),
('nt-261203221359-187879', 1, 'Đơn đặt sân mới #BMT20261203-2458', 'Quản trị viên BMT vừa đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261203-2458', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:13:59'),
('nt-261203221359-1f2aa9', 4, 'Đơn đặt sân mới #BMT20261203-2458', 'Quản trị viên BMT vừa đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261203-2458', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:13:59'),
('nt-261203221359-3b6209', 2, 'Đơn đặt sân mới #BMT20261203-2458 chờ duyệt', 'Quản trị viên BMT đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261203-2458', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:13:59'),
('nt-261203221359-7e5b47', 1, 'Đã gửi yêu cầu đặt sân #BMT20261203-2458', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (06:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261203-2458', 0, 'cust_new:BMT20261203-2458', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:13:59'),
('nt-261203221427-8261f5', 2, 'Khách đã hủy đơn #BMT20261203-2458', 'Quản trị viên BMT vừa hủy yêu cầu đặt sân Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261203-2458', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:14:27'),
('nt-261203221427-b635c5', 4, 'Khách hủy giữ sân #BMT20261203-2458', 'Quản trị viên BMT đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261203-2458', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:14:27'),
('nt-261203221427-d1ff8f', 1, 'Khách hủy giữ sân #BMT20261203-2458', 'Quản trị viên BMT đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261203-2458', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261203221359-90d311\",\"bookingCode\":\"BMT20261203-2458\"}', '2026-12-03 22:14:27'),
('nt-261203221521-195de1', 1, 'Đã gửi yêu cầu đặt sân #BMT20261203-3028', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (06:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261203-3028', 0, 'cust_new:BMT20261203-3028', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261203221521-d33cd0\",\"bookingCode\":\"BMT20261203-3028\"}', '2026-12-03 22:15:21'),
('nt-261203221521-532c51', 4, 'Đơn đặt sân mới #BMT20261203-3028', 'Quản trị viên BMT vừa đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261203-3028', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221521-d33cd0\",\"bookingCode\":\"BMT20261203-3028\"}', '2026-12-03 22:15:21'),
('nt-261203221521-5ee985', 1, 'Đơn đặt sân mới #BMT20261203-3028', 'Quản trị viên BMT vừa đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261203-3028', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221521-d33cd0\",\"bookingCode\":\"BMT20261203-3028\"}', '2026-12-03 22:15:21'),
('nt-261203221521-8ccdd0', 2, 'Đơn đặt sân mới #BMT20261203-3028 chờ duyệt', 'Quản trị viên BMT đặt Sân bóng Thắng Lợi lúc 06:00 ngày 04/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261203-3028', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261203221521-d33cd0\",\"bookingCode\":\"BMT20261203-3028\"}', '2026-12-03 22:15:21'),
('nt-261203222806-57561b', 2, 'Đơn đặt sân mới #BMT20261203-6991 chờ duyệt', 'Công Thành Đặng đặt Sân bóng Thắng Lợi lúc 07:00 ngày 04/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261203-6991', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261203222805-25f42a\",\"bookingCode\":\"BMT20261203-6991\"}', '2026-12-03 22:28:06'),
('nt-261203222806-88af6a', 14, 'Đã gửi yêu cầu đặt sân #BMT20261203-6991', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (07:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261203-6991', 1, 'cust_new:BMT20261203-6991', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261203222805-25f42a\",\"bookingCode\":\"BMT20261203-6991\"}', '2026-12-03 22:28:06'),
('nt-261203222806-a0bc2c', 1, 'Đơn đặt sân mới #BMT20261203-6991', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 07:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261203-6991', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203222805-25f42a\",\"bookingCode\":\"BMT20261203-6991\"}', '2026-12-03 22:28:06'),
('nt-261203222806-b73629', 4, 'Đơn đặt sân mới #BMT20261203-6991', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 07:00 ngày 04/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261203-6991', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261203222805-25f42a\",\"bookingCode\":\"BMT20261203-6991\"}', '2026-12-03 22:28:06'),
('nt-261204142947-2a4f10', 14, 'Chúc mừng trúng Giảm 10% tiền sân (QUAY10)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, NULL, '{\"voucherCode\":\"QUAY10\"}', '2026-12-04 14:29:47'),
('nt-261204164810-3431c5', 5, 'Đơn đặt sân mới #BMT20261204-2340 chờ duyệt', 'Công Thành Đặng đặt Sân bóng FC Đắk Lắk lúc 17:00 ngày 04/12/2026 (400.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-2340', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164810-e8895a\",\"bookingCode\":\"BMT20261204-2340\"}', '2026-12-04 16:48:10'),
('nt-261204164810-474a6e', 4, 'Đơn đặt sân mới #BMT20261204-2340', 'Công Thành Đặng vừa đặt Sân bóng FC Đắk Lắk lúc 17:00 ngày 04/12/2026 (400.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-2340', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164810-e8895a\",\"bookingCode\":\"BMT20261204-2340\"}', '2026-12-04 16:48:10'),
('nt-261204164810-7dbf80', 1, 'Đơn đặt sân mới #BMT20261204-2340', 'Công Thành Đặng vừa đặt Sân bóng FC Đắk Lắk lúc 17:00 ngày 04/12/2026 (400.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-2340', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164810-e8895a\",\"bookingCode\":\"BMT20261204-2340\"}', '2026-12-04 16:48:10'),
('nt-261204164810-c9d3e6', 14, 'Đã gửi yêu cầu đặt sân #BMT20261204-2340', 'Đơn tại Sân bóng FC Đắk Lắk ngày 04/12/2026 (17:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-2340', 0, 'cust_new:BMT20261204-2340', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204164810-e8895a\",\"bookingCode\":\"BMT20261204-2340\"}', '2026-12-04 16:48:10'),
('nt-261204173922-b38c2b', 1, 'Đơn đặt sân mới #BMT20261204-1542', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-1542', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:22'),
('nt-261204173922-b71784', 4, 'Đơn đặt sân mới #BMT20261204-1542', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-1542', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:22'),
('nt-261204173922-b96adb', 14, 'Đã gửi yêu cầu đặt sân #BMT20261204-1542', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (18:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-1542', 0, 'cust_new:BMT20261204-1542', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:22'),
('nt-261204173922-e2bdab', 2, 'Đơn đặt sân mới #BMT20261204-1542 chờ duyệt', 'Công Thành Đặng đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-1542', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:22'),
('nt-261204173946-26c428', 1, 'Khách hủy giữ sân #BMT20261204-1542', 'Công Thành Đặng đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-1542', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:46'),
('nt-261204173946-34306c', 4, 'Khách hủy giữ sân #BMT20261204-1542', 'Công Thành Đặng đã hủy yêu cầu đặt tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-1542', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:46'),
('nt-261204173946-8c3fd3', 2, 'Khách đã hủy đơn #BMT20261204-1542', 'Công Thành Đặng vừa hủy yêu cầu đặt sân Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261204-1542', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261204173922-5df35e\",\"bookingCode\":\"BMT20261204-1542\"}', '2026-12-04 17:39:46'),
('nt-261204174256-4a3d76', 14, 'Đã gửi yêu cầu đặt sân #BMT20261204-9538', 'Đơn tại Sân bóng Thắng Lợi ngày 04/12/2026 (18:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-9538', 0, 'cust_new:BMT20261204-9538', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:42:56'),
('nt-261204174256-87108e', 2, 'Đơn đặt sân mới #BMT20261204-9538 chờ duyệt', 'Công Thành Đặng đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-9538', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:42:56'),
('nt-261204174256-9fe07b', 1, 'Đơn đặt sân mới #BMT20261204-9538', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-9538', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:42:56'),
('nt-261204174256-f26212', 4, 'Đơn đặt sân mới #BMT20261204-9538', 'Công Thành Đặng vừa đặt Sân bóng Thắng Lợi lúc 18:00 ngày 04/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-9538', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:42:56'),
('nt-261204174317-e37180', 14, 'Còn 15 phút chuyển cọc đơn #BMT20261204-9538!', 'Chủ sân đã duyệt đơn tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi). Vui lòng chuyển 75.000đ trước 17:58:17 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261204-9538', 0, 'hold_active:BMT20261204-9538:2026-12-04 17:58:17', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\",\"holdExpiresAt\":\"2026-12-04T17:58:17+07:00\",\"depositAmount\":75000}', '2026-12-04 17:43:17'),
('nt-261204174452-1e3ae0', 2, 'Đơn #BMT20261204-9538 đã cọc qua Ngân hàng', 'Khách Công Thành Đặng đã chuyển khoản thành công.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261204-9538', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:44:52'),
('nt-261204174452-affe0d', 14, 'Thanh toán đơn #BMT20261204-9538 thành công!', 'Hệ thống tự động nhận tiền qua chuyển khoản ngân hàng. Vé QR đặt sân của bạn đã sẵn sàng!', 'payment', 'customer', '/don-dat-san/BMT20261204-9538?ve=1', 0, 'paid_cust:BMT20261204-9538', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\"}', '2026-12-04 17:44:52'),
('nt-261204174453-73b90a', 14, 'Sắp đến giờ ra sân #BMT20261204-9538 (còn 16 phút)', 'Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi) bắt đầu lúc 18:00 ngày 04/12/2026. Bấm để mở vé QR nhận sân nhanh!', 'reminder', 'customer', '/don-dat-san/BMT20261204-9538?ve=1', 0, 'remind_30m:BMT20261204-9538', '{\"kind\":\"reminder\",\"stage\":\"30m\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\",\"courtName\":\"Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)\",\"startSlot\":\"18:00\",\"startAt\":\"2026-12-04T18:00:00+07:00\"}', '2026-12-04 17:44:53'),
('nt-261204174819-68472e', 2, 'Đơn đặt sân mới #BMT20261204-2673 chờ duyệt', 'Công Thành Đặng đặt Cầu lông Victory BMT lúc 18:00 ngày 04/12/2026 (130.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-2673', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:19'),
('nt-261204174819-692ef2', 14, 'Đã gửi yêu cầu đặt sân #BMT20261204-2673', 'Đơn tại Cầu lông Victory BMT ngày 04/12/2026 (18:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-2673', 0, 'cust_new:BMT20261204-2673', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:19'),
('nt-261204174819-9600b5', 1, 'Đơn đặt sân mới #BMT20261204-2673', 'Công Thành Đặng vừa đặt Cầu lông Victory BMT lúc 18:00 ngày 04/12/2026 (130.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-2673', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:19'),
('nt-261204174819-b37e52', 4, 'Đơn đặt sân mới #BMT20261204-2673', 'Công Thành Đặng vừa đặt Cầu lông Victory BMT lúc 18:00 ngày 04/12/2026 (130.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-2673', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:19'),
('nt-261204174825-a3f00f', 14, 'Còn 15 phút chuyển cọc đơn #BMT20261204-2673!', 'Chủ sân đã duyệt đơn tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi). Vui lòng chuyển 39.000đ trước 18:03:25 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261204-2673', 0, 'hold_active:BMT20261204-2673:2026-12-04 18:03:25', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\",\"holdExpiresAt\":\"2026-12-04T18:03:25+07:00\",\"depositAmount\":39000}', '2026-12-04 17:48:25'),
('nt-261204174855-0ec081', 4, 'Khách hủy giữ sân #BMT20261204-2673', 'Công Thành Đặng đã hủy yêu cầu đặt tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-2673', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:55'),
('nt-261204174855-ae71ff', 1, 'Khách hủy giữ sân #BMT20261204-2673', 'Công Thành Đặng đã hủy yêu cầu đặt tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-2673', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:55'),
('nt-261204174855-e378b1', 2, 'Khách đã hủy đơn #BMT20261204-2673', 'Công Thành Đặng vừa hủy yêu cầu đặt sân Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261204-2673', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261204174819-4b4e04\",\"bookingCode\":\"BMT20261204-2673\"}', '2026-12-04 17:48:55'),
('nt-261204174917-34850a', 14, 'Đã gửi yêu cầu đặt sân #BMT20261204-7716', 'Đơn tại Cầu lông Victory BMT ngày 05/12/2026 (12:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-7716', 0, 'cust_new:BMT20261204-7716', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:17'),
('nt-261204174917-6e6d97', 2, 'Đơn đặt sân mới #BMT20261204-7716 chờ duyệt', 'Công Thành Đặng đặt Cầu lông Victory BMT lúc 12:00 ngày 05/12/2026 (100.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-7716', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:17'),
('nt-261204174917-93ba3c', 1, 'Đơn đặt sân mới #BMT20261204-7716', 'Công Thành Đặng vừa đặt Cầu lông Victory BMT lúc 12:00 ngày 05/12/2026 (100.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-7716', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:17'),
('nt-261204174917-b7107d', 4, 'Đơn đặt sân mới #BMT20261204-7716', 'Công Thành Đặng vừa đặt Cầu lông Victory BMT lúc 12:00 ngày 05/12/2026 (100.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-7716', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:17'),
('nt-261204174925-d0d128', 14, 'Còn 15 phút chuyển cọc đơn #BMT20261204-7716!', 'Chủ sân đã duyệt đơn tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi). Vui lòng chuyển 30.000đ trước 18:04:25 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261204-7716', 0, 'hold_active:BMT20261204-7716:2026-12-04 18:04:25', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\",\"holdExpiresAt\":\"2026-12-04T18:04:25+07:00\",\"depositAmount\":30000}', '2026-12-04 17:49:25'),
('nt-261204174947-7d5c30', 14, 'Thanh toán đơn #BMT20261204-7716 thành công!', 'Hệ thống tự động nhận tiền qua chuyển khoản ngân hàng. Vé QR đặt sân của bạn đã sẵn sàng!', 'payment', 'customer', '/don-dat-san/BMT20261204-7716?ve=1', 0, 'paid_cust:BMT20261204-7716', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:47'),
('nt-261204174947-f52537', 2, 'Đơn #BMT20261204-7716 đã cọc qua Ngân hàng', 'Khách Công Thành Đặng đã chuyển khoản thành công.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261204-7716', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:49:47'),
('nt-261204175300-55501a', 1, 'Yêu cầu hoàn cọc đơn #BMT20261204-7716', 'Công Thành Đặng hủy đơn tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi), cần hoàn 30.000đ.', 'payment', 'admin', '/quan-tri?tab=payments', 0, 'adm_ref:ref-261204175300-4fe200', '{\"bookingCode\":\"BMT20261204-7716\",\"amount\":30000}', '2026-12-04 17:53:00'),
('nt-261204175300-59b3a2', 2, 'Khách hủy đơn #BMT20261204-7716', 'Công Thành Đặng đã hủy đơn ngày 05/12/2026. Lý do: Bận việc gia đình, không thể ra sân', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261204-7716', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:53:00'),
('nt-261204175300-83863b', 1, 'Khách hủy đơn #BMT20261204-7716', 'Công Thành Đặng đã hủy đơn tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi). Lý do: Bận việc gia đình, không thể ra sân', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-7716', '{\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:53:00'),
('nt-261204175300-eada16', 2, 'Yêu cầu hoàn cọc đơn #BMT20261204-7716', 'Khách hàng Công Thành Đặng đã hủy đơn trước giờ chơi. Cần hoàn 30.000đ qua STK: vietcombank 0561000631960 (dang cong thanh)', 'payment', 'owner', '/chu-san?tab=payments', 0, 'ow_ref:ref-261204175300-4fe200', '{\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\",\"amount\":30000}', '2026-12-04 17:53:00'),
('nt-261204175300-fda01c', 4, 'Khách hủy đơn #BMT20261204-7716', 'Công Thành Đặng đã hủy đơn tại Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi). Lý do: Bận việc gia đình, không thể ra sân', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261204-7716', '{\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\"}', '2026-12-04 17:53:00'),
('nt-261204180818-9a42ab', 14, 'Đã hoàn tiền cọc đơn #BMT20261204-7716', 'Chủ sân đã hoàn số tiền cọc 30.000đ cho bạn.', 'payment', 'customer', '/don-dat-san/BMT20261204-7716', 0, 'refund_cust:BMT20261204-7716', '{\"bookingId\":\"cb-261204174917-07ae28\",\"bookingCode\":\"BMT20261204-7716\",\"amount\":30000}', '2026-12-04 18:08:18'),
('nt-261204200839-ccd76b', 14, 'Đánh giá sân sau lượt chơi #BMT20261204-9538', 'Lượt chơi tại Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi) đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261204-9538', 0, 'review_invite:BMT20261204-9538', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261204174256-8241a1\",\"bookingCode\":\"BMT20261204-9538\",\"courtId\":\"c06\",\"courtName\":\"Sân bóng Thắng Lợi (Sân 5 người - Ngoài trời - Theo buổi)\"}', '2026-12-04 20:08:39'),
('nt-hs-01', 2, 'Đơn đặt sân mới cần duyệt', 'Khách hàng Trần Thanh Tùng vừa gửi yêu cầu đặt Sân Cầu lông Victory BMT khung giờ 18:00 - 19:00 hôm nay.', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, NULL, '2026-11-20 14:15:00'),
('nt-hs-02', 2, 'Khách đã cọc VietQR thành công', 'Đơn BMT20261120-001 (Sân bóng BMT Arena) đã nhận thanh toán cọc 150.000đ qua VietQR Vietcombank.', 'payment', 'owner', '/chu-san?tab=payments', 0, NULL, NULL, '2026-11-20 11:30:00'),
('nt-hs-03', 2, 'Đánh giá 5 sao mới từ khách hàng', 'Khách hàng Lê Phương Mai vừa đánh giá 5 sao cho cụm sân Cầu lông Victory BMT.', 'system', 'owner', '/chu-san?tab=customers&sub=reviews', 0, NULL, NULL, '2026-11-20 10:15:00'),
('nt-hs-04', 2, 'Nhắc lịch ca trực nhân viên', 'Nhân viên Nguyễn Văn Tài (Quản lý ca tối) bắt đầu ca trực từ 16:30 đến 22:30 hôm nay.', 'system', 'owner', '/chu-san?tab=staff', 1, NULL, NULL, '2026-11-20 08:00:00');

-- --------------------------------------------------------

--
-- Table structure for table `owner_requests`
--

CREATE TABLE `owner_requests` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int NOT NULL,
  `business_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `sports` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'football',
  `court_count` int NOT NULL DEFAULT '1',
  `note` text COLLATE utf8mb4_unicode_ci,
  `images` text COLLATE utf8mb4_unicode_ci,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `admin_note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `reviewed_by` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `reviewed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `owner_services`
--

CREATE TABLE `owner_services` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('drink','rental','food','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'drink',
  `sport` enum('all','football','badminton') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'all',
  `court_ids` text COLLATE utf8mb4_unicode_ci,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cái',
  `price` int NOT NULL DEFAULT '0',
  `stock` int NOT NULL DEFAULT '0',
  `has_variants` tinyint(1) NOT NULL DEFAULT '0',
  `attributes_schema` text COLLATE utf8mb4_unicode_ci,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `show_on_booking` tinyint(1) NOT NULL DEFAULT '1',
  `is_shared` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` int NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `owner_services`
--

INSERT INTO `owner_services` (`id`, `owner_id`, `name`, `category`, `sport`, `court_ids`, `unit`, `price`, `stock`, `has_variants`, `attributes_schema`, `active`, `show_on_booking`, `is_shared`, `sort_order`) VALUES
('sv-ball', 2, 'Thuê bóng thi đấu', 'rental', 'football', NULL, 'quả', 20000, 12, 1, '[{\"name\":\"Loại bóng\",\"options\":[\"Bóng số 4 (Sân 5 người)\",\"Bóng số 5 (Sân 7 & 11 người)\"]}]', 1, 1, 0, 3),
('sv-bib', 2, 'Thuê áo bib', 'rental', 'football', NULL, 'bộ', 30000, 5, 1, '[{\"name\":\"Màu sắc\",\"options\":[\"Cam\",\"Xanh neon\",\"Đỏ\"]},{\"name\":\"Kích cỡ\",\"options\":[\"L (Dưới 70kg)\",\"XL (Trên 70kg)\"]}]', 1, 1, 1, 4),
('sv-racket', 2, 'Thuê vợt cầu lông', 'rental', 'badminton', NULL, 'cây', 25000, 8, 1, '[{\"name\":\"Dòng vợt\",\"options\":[\"Yonex Nanoray\",\"Lining Windstorm\"]},{\"name\":\"Độ căng cước\",\"options\":[\"10.5 kg\",\"11.0 kg\"]}]', 1, 1, 1, 5),
('sv-revive', 2, 'Revive chanh muối', 'drink', 'all', NULL, 'chai', 15000, 96, 1, '[{\"name\":\"Quy cách & Nhiệt độ\",\"options\":[\"Chai 500ml (Ướp lạnh)\",\"Chai 500ml (Nhiệt độ phòng)\",\"Lốc 6 chai (Ướp lạnh)\"]}]', 1, 1, 1, 1),
('sv-shuttle', 2, 'Hộp cầu lông (12 quả)', 'other', 'badminton', NULL, 'hộp', 65000, 15, 0, NULL, 1, 1, 1, 6),
('sv-water', 2, 'Nước suối Aquafina 500ml', 'drink', 'all', NULL, 'chai', 10000, 115, 1, '[{\"name\":\"Quy cách & Nhiệt độ\",\"options\":[\"Chai 500ml (Ướp lạnh)\",\"Chai 500ml (Nhiệt độ phòng)\",\"Chai lớn 1.5L (Ướp lạnh)\"]}]', 1, 1, 1, 0);

-- --------------------------------------------------------

--
-- Table structure for table `owner_settings`
--

CREATE TABLE `owner_settings` (
  `owner_id` int NOT NULL,
  `deposit_rate` int NOT NULL DEFAULT '30',
  `cancel_cutoff_hours` int NOT NULL DEFAULT '4',
  `hold_minutes` int NOT NULL DEFAULT '15',
  `auto_approve` tinyint(1) NOT NULL DEFAULT '0',
  `policy_note` text COLLATE utf8mb4_unicode_ci,
  `show_services_on_booking` tinyint(1) NOT NULL DEFAULT '1',
  `allow_service_variants` tinyint(1) NOT NULL DEFAULT '1',
  `use_shared_services` tinyint(1) NOT NULL DEFAULT '1',
  `hidden_shared_services` text COLLATE utf8mb4_unicode_ci,
  `notify_new_booking` tinyint(1) NOT NULL DEFAULT '1',
  `notify_cancel` tinyint(1) NOT NULL DEFAULT '1',
  `notify_review` tinyint(1) NOT NULL DEFAULT '1',
  `bank_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `bank_account` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `bank_holder` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `owner_settings`
--

INSERT INTO `owner_settings` (`owner_id`, `deposit_rate`, `cancel_cutoff_hours`, `hold_minutes`, `auto_approve`, `policy_note`, `show_services_on_booking`, `allow_service_variants`, `use_shared_services`, `hidden_shared_services`, `notify_new_booking`, `notify_cancel`, `notify_review`, `bank_name`, `bank_account`, `bank_holder`, `updated_at`) VALUES
(2, 30, 4, 15, 0, 'Khách đến trước 10 phút để nhận sân. Hủy trước 4 giờ hoàn 100% cọc.', 1, 1, 1, NULL, 1, 1, 1, 'Vietcombank', '0231000688999', 'TRAN QUOC HUNG', '2026-12-03 22:21:40');

-- --------------------------------------------------------

--
-- Table structure for table `owner_staff`
--

CREATE TABLE `owner_staff` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `court_id` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Nhân viên lễ tân',
  `permissions` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON',
  `status` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `owner_staff`
--

INSERT INTO `owner_staff` (`id`, `owner_id`, `court_id`, `full_name`, `phone`, `email`, `password_hash`, `role_name`, `permissions`, `status`, `created_at`) VALUES
('st-01', 2, 'c01', 'Nguyễn Văn Tài', '0935 111 222', 'tai.nv@hungsport.vn', '$2y$10$/M4wh/88l5Jfz0SO64sClOUVmc/IywQptlnFGzJypbI0wZfMvLmtm', 'Quản lý', '[\"overview\",\"bookings\",\"courts\",\"services\",\"payments\",\"promotions\",\"customers\"]', 'active', '2026-11-19 14:05:57'),
('st-02', 2, 'c01', 'Lê Thị Ngọc', '0935 333 444', 'ngoc.lt@hungsport.vn', '$2y$10$/M4wh/88l5Jfz0SO64sClOUVmc/IywQptlnFGzJypbI0wZfMvLmtm', 'Lễ tân & thu ngân', '[\"bookings\",\"services\"]', 'active', '2026-11-19 14:05:57'),
('st-03', 2, NULL, 'Trần Đình Trọng', '0935 555 666', 'trong.td@hungsport.vn', '$2y$10$/M4wh/88l5Jfz0SO64sClOUVmc/IywQptlnFGzJypbI0wZfMvLmtm', 'Thu ngân & đối soát ca sáng', '[\"bookings\",\"services\",\"payments\"]', 'active', '2026-11-20 15:28:33'),
('st-04', 2, NULL, 'Võ Hoàng Yến', '0935 777 888', 'yen.vh@hungsport.vn', '$2y$10$/M4wh/88l5Jfz0SO64sClOUVmc/IywQptlnFGzJypbI0wZfMvLmtm', 'Chăm sóc khách hàng & Voucher', '[\"customers\",\"promotions\"]', 'active', '2026-11-20 15:28:33'),
('st-05', 2, NULL, 'Đặng Hữu Phúc', '0935 999 000', 'phuc.dh@hungsport.vn', '$2y$10$/M4wh/88l5Jfz0SO64sClOUVmc/IywQptlnFGzJypbI0wZfMvLmtm', 'Kỹ thuật & bảo trì sân cỏ', '[\"courts\"]', 'inactive', '2026-11-20 15:29:00'),
('st-261123144549-0e8613', 2, 'c01', 'Nhân Thị Viên', '0948580142', 'nhanvienletan@gmail.com', '$2y$10$UipZ9M67m6g.tapCZxs9BeTLIy6YMnAs4SIT70YpKJpnWj.SlslZW', 'Nhân viên lễ tân', '[\"bookings\",\"services\"]', 'active', '2026-11-23 14:45:49');

-- --------------------------------------------------------

--
-- Table structure for table `payouts`
--

CREATE TABLE `payouts` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `owner_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `period_label` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gross_amount` int NOT NULL DEFAULT '0',
  `commission_rate` int NOT NULL DEFAULT '5',
  `commission_amount` int NOT NULL DEFAULT '0',
  `net_amount` int NOT NULL DEFAULT '0',
  `status` enum('pending','transferred') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `transferred_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payouts`
--

INSERT INTO `payouts` (`id`, `owner_id`, `owner_name`, `period_label`, `gross_amount`, `commission_rate`, `commission_amount`, `net_amount`, `status`, `note`, `transferred_at`, `created_at`) VALUES
('po-01', 2, 'Hưng Sport BMT', 'Tháng 11/2026', 4850000, 5, 242500, 4607500, 'pending', 'Đối soát doanh thu đặt sân online kỳ hiện tại', NULL, '2026-11-19 14:05:57'),
('po-02', 5, 'Lộc Sport', 'Tháng 11/2026', 2100000, 5, 105000, 1995000, 'transferred', 'Đã chuyển khoản đợt 1 qua VietQR', NULL, '2026-11-19 14:05:57');

-- --------------------------------------------------------

--
-- Table structure for table `promotions`
--

CREATE TABLE `promotions` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int DEFAULT NULL,
  `owner_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `discount_type` enum('percent','amount') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'percent',
  `discount_value` int NOT NULL DEFAULT '0',
  `max_discount` int DEFAULT NULL,
  `min_order` int NOT NULL DEFAULT '0',
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `weekdays` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: 1=Thứ Hai … 7=Chủ Nhật',
  `start_time` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `end_time` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `usage_limit` int DEFAULT NULL,
  `countdown_hours` int NOT NULL DEFAULT '24',
  `status` enum('active','paused') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `promotions`
--

INSERT INTO `promotions` (`id`, `owner_id`, `owner_name`, `code`, `title`, `description`, `discount_type`, `discount_value`, `max_discount`, `min_order`, `start_date`, `end_date`, `weekdays`, `start_time`, `end_time`, `usage_limit`, `countdown_hours`, `status`, `created_at`, `updated_at`) VALUES
('promo-hungsport-3', 2, 'Hưng Sport BMT', 'VICTORY10', 'Ưu đãi Cầu lông Cuối tuần', 'Giảm 10% khi đặt sân cầu lông Victory BMT vào Thứ Bảy hoặc Chủ Nhật.', 'percent', 10, 40000, 120000, '2026-11-10', '2027-01-15', '[6,7]', '07:00', '22:00', 200, 24, 'active', '2026-11-20 15:29:17', '2026-11-20 15:29:17'),
('promo-hungsport-4', 2, 'Hưng Sport BMT', 'TRIAN50', 'Tri ân khách hàng thân thiết 50K', 'Chương trình tri ân đã tạm dừng đón đợt khuyến mãi Tết.', 'amount', 50000, NULL, 500000, '2026-10-15', '2026-11-15', '[]', '', '', 50, 24, 'paused', '2026-11-20 15:29:17', '2026-11-20 15:29:17'),
('promo-seed-1', 2, 'Hưng Sport BMT', 'GIOVANG', 'Giờ vàng buổi sáng', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00 từ Thứ 2 đến Thứ 6.', 'percent', 20, 60000, 100000, '2026-10-01', '2026-12-31', '[1,2,3,4,5]', '05:00', '15:00', 300, 24, 'active', '2026-11-10 15:54:00', '2026-11-20 15:29:17'),
('promo-seed-2', 2, 'Hưng Sport BMT', 'BMT30K', 'Giảm 30K cho hóa đơn từ 300K', 'Áp dụng cho mọi khung giờ, tất cả các ngày trong tuần tại cụm sân Hưng Sport.', 'amount', 30000, NULL, 300000, '2026-11-01', '2026-12-15', '[]', '', '', 150, 24, 'active', '2026-11-10 15:54:00', '2026-11-20 15:29:17'),
('promo-seed-3', 5, 'Lộc Sport', 'CUOITUAN', 'Cuối tuần sôi động', 'Giảm 10% cho đơn đặt Thứ Bảy, Chủ Nhật.', 'percent', 10, 50000, 0, '2026-11-07', '2027-01-09', '[6,7]', '', '', NULL, 24, 'active', '2026-11-10 15:54:00', '2026-11-10 15:54:00'),
('promo-seed-4', NULL, 'Hệ thống BMT 24H', 'CHAOMUNG', 'Chào mừng thành viên mới', 'Giảm 15% cho lần đặt sân đầu tiên.', 'percent', 15, 40000, 0, '2026-11-15', '2027-02-08', '[]', '', '', 500, 24, 'active', '2026-11-10 15:54:00', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `recurring_bookings`
--

CREATE TABLE `recurring_bookings` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int DEFAULT NULL,
  `customer_id` int DEFAULT NULL,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `weekdays` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'JSON: 1=T2..7=CN',
  `start_slot` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL,
  `duration_minutes` int NOT NULL DEFAULT '60',
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `price_per_session` int NOT NULL DEFAULT '0',
  `status` enum('active','paused','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `note` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `recurring_bookings`
--

INSERT INTO `recurring_bookings` (`id`, `court_id`, `court_name`, `owner_id`, `customer_id`, `customer_name`, `customer_phone`, `weekdays`, `start_slot`, `duration_minutes`, `start_date`, `end_date`, `price_per_session`, `status`, `note`, `created_at`) VALUES
('rec-01', 'c01', 'Sân bóng BMT Arena', 2, 10, 'Trần Thanh Tùng', '0913 888 999', '[2,5]', '18:00', 120, '2026-11-01', '2027-02-28', 480000, 'active', 'Đội FC Ea Tam đá cố định tối Thứ 3 & Thứ 6 hằng tuần.', '2026-11-19 14:05:57'),
('rec-02', 'c10', 'Cầu lông Victory BMT', 2, 11, 'Lê Phương Mai', '0932 777 666', '[3,6]', '19:00', 60, '2026-11-01', '2027-01-31', 130000, 'active', 'Nhóm Cầu lông Victory sinh hoạt định kỳ Thứ 4 & Thứ 7.', '2026-11-19 14:05:57'),
('rec-03', 'c06', 'Sân bóng Tân An', 2, 12, 'Bùi Văn Khoa', '0912 774 019', '[1,4]', '17:30', 90, '2026-11-10', '2027-02-10', 300000, 'active', 'Đội FC Báo chí Đắk Lắk đá giao hữu chiều Thứ 2 & Thứ 5.', '2026-11-20 15:29:17'),
('rec-04', 'c10', 'Cầu lông Victory BMT', 2, 9, 'Hoàng Minh Đức', '0905 123 456', '[7]', '06:00', 120, '2026-11-15', '2027-03-30', 180000, 'active', 'CLB Cầu lông Sáng Khỏe tập luyện sáng Chủ Nhật hằng tuần.', '2026-11-20 15:29:17');

-- --------------------------------------------------------

--
-- Table structure for table `refunds`
--

CREATE TABLE `refunds` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `booking_code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `court_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `amount` int NOT NULL DEFAULT '0',
  `method` enum('cash','transfer','vietqr') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cash',
  `status` enum('pending','completed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'completed',
  `bank_bin` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_name` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_account` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_holder` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `refunds`
--

INSERT INTO `refunds` (`id`, `owner_id`, `booking_code`, `customer_name`, `court_name`, `amount`, `method`, `status`, `bank_bin`, `bank_name`, `bank_account`, `bank_holder`, `note`, `completed_at`, `created_at`) VALUES
('rf-261204180818-9873ab', 2, 'BMT20261204-7716', 'Công Thành Đặng', 'Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 30000, 'transfer', 'completed', NULL, NULL, NULL, NULL, '', NULL, '2026-12-04 18:08:18'),
('rf-seed-01', 2, 'BMT20261114-045', 'Trần Thanh Tùng', 'Sân bóng BMT Arena', 60000, 'vietqr', 'completed', NULL, NULL, NULL, NULL, 'Hoàn 100% tiền cọc cho khách do mưa bão lớn ngập sân chiều 14/11.', NULL, '2026-11-14 17:30:00'),
('rf-seed-02', 2, 'BMT20261117-088', 'Phan Hữu Đạt', 'Sân bóng Tân An', 100000, 'transfer', 'completed', NULL, NULL, NULL, NULL, 'Khách báo hủy trước 8 tiếng theo đúng chính sách hoàn tiền của sân.', NULL, '2026-11-17 11:20:00'),
('rf-seed-03', 2, 'BMT20261119-041', 'Lê Phương Mai', 'Cầu lông Victory BMT', 50000, 'cash', 'completed', NULL, NULL, NULL, NULL, 'Trả lại tiền thừa dịch vụ trực tiếp tại quầy thanh toán.', NULL, '2026-11-19 20:15:00');

-- --------------------------------------------------------

--
-- Table structure for table `reports`
--

CREATE TABLE `reports` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_type` enum('review','court','account','booking') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'review',
  `target_id` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `target_label` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `reporter_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `reporter_contact` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `detail` text COLLATE utf8mb4_unicode_ci,
  `severity` enum('low','medium','high') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'medium',
  `status` enum('open','reviewing','resolved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `resolution_note` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `resolved_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reports`
--

INSERT INTO `reports` (`id`, `target_type`, `target_id`, `target_label`, `reporter_name`, `reporter_contact`, `reason`, `detail`, `severity`, `status`, `resolution_note`, `resolved_at`, `created_at`, `updated_at`) VALUES
('rp-hungsport-1', 'court', 'c10', 'Cầu lông Victory BMT', 'Nguyễn Hải Nam', '0918 223 344', 'Đề xuất bổ sung nước uống điện giải', 'Căng tin nên nhập thêm nước Pocari Sweat hoặc Revive chanh muối lạnh vì buổi tối anh em đánh cầu tiêu hao nhiều nước.', 'low', 'open', '', NULL, '2026-11-20 09:30:00', '2026-11-20 09:30:00'),
('rp-hungsport-2', 'booking', 'BMT20261118-091', 'Đơn BMT20261118-091 – Sân bóng BMT Arena', 'Trần Văn Thắng', '0905 889 911', 'Đèn sân góc phải hơi chập chờn', 'Khung giờ tối qua cột đèn số 3 góc khán đài thỉnh thoảng nhấp nháy, nhờ sân kiểm tra lại giúp anh em.', 'medium', 'resolved', 'Đã cho nhân viên kỹ thuật thay chấn lưu mới sáng nay, hoạt động bình thường.', '2026-11-19 10:00:00', '2026-11-18 21:00:00', '2026-11-18 21:00:00'),
('rp-seed-1', 'review', 'rv-seed-07', 'Đánh giá của Phan Gia Bảo – Cầu lông Hòa Thắng Arena', 'Chủ sân Hòa Thắng Arena', '0905 000 111', 'Nội dung quảng cáo', 'Đánh giá chứa số điện thoại bán hàng, không liên quan tới sân.', 'high', 'resolved', '', NULL, '2026-11-08 15:54:00', '2026-11-10 15:54:00'),
('rp-seed-2', 'court', 'c02', 'Sân bóng FC Đắk Lắk', 'Đỗ Quang Huy', 'huy.do@gmail.com', 'Thông tin giá chưa đúng', 'Giá niêm yết sân 7 trên web thấp hơn giá thu thực tế 30.000đ.', 'medium', 'open', '', NULL, '2026-11-09 15:54:00', '2026-11-10 15:54:00'),
('rp-seed-3', 'booking', 'BMT20261103-174', 'Đơn BMT20261103-174', 'Nguyễn Văn Tâm', '0977 123 456', 'Không được hoàn cọc', 'Đơn đã hủy trước 6 tiếng nhưng chưa nhận lại tiền cọc.', 'high', 'reviewing', '', NULL, '2026-11-10 10:54:00', '2026-11-10 15:54:00'),
('rp-seed-4', 'account', '5', 'Tài khoản Lộc Sport', 'Khách ẩn danh', 'Chưa cung cấp', 'Chủ sân phản hồi thiếu lịch sự', 'Nhắn tin hỏi giá nhưng bị trả lời cộc lốc.', 'low', 'open', '', NULL, '2026-11-07 15:54:00', '2026-11-10 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `booking_id` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'NULL = đánh giá công khai không gắn đơn',
  `booking_code` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `court_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `booking_label` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `rating` tinyint NOT NULL,
  `comment` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `tags` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON',
  `owner_reply` text COLLATE utf8mb4_unicode_ci,
  `owner_replied_at` datetime DEFAULT NULL,
  `moderation_status` enum('approved','pending','hidden') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'approved',
  `moderation_note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `moderated_by` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`id`, `booking_id`, `booking_code`, `court_id`, `customer_name`, `booking_label`, `rating`, `comment`, `tags`, `owner_reply`, `owner_replied_at`, `moderation_status`, `moderation_note`, `moderated_by`, `created_at`) VALUES
('rv-hungsport-01', NULL, NULL, 'c05', 'Hoàng Minh Đức', 'Đã đá tại sân Ea Tam Sport', 5, 'Mặt cỏ sân Ea Tam rất êm, hệ thống đèn chiếu sáng tốt và bãi giữ xe thoải mái. Nhóm mình đá giải phong trào rất hài lòng!', '[\"M\\u1eb7t s\\u00e2n t\\u1ed1t\",\"\\u0110\\u00e8n s\\u00e1ng\",\"B\\u00e3i xe r\\u1ed9ng\"]', 'Cảm ơn anh Đức và đội bóng đã ủng hộ Ea Tam Sport!', '2026-11-19 18:00:00', 'approved', '', '', '2026-11-19 16:30:00'),
('rv-hungsport-02', NULL, NULL, 'c10', 'Lê Phương Mai', 'Đã chơi tại Cầu lông Victory BMT', 5, 'Sân thảm tiêu chuẩn BWF, trần cao không bị chói đèn. Nhân viên quầy rất niềm nở, cho mượn dụng cụ chu đáo.', '[\"Th\\u1ea3m \\u00eam\",\"Nh\\u00e2n vi\\u00ean th\\u00e2n thi\\u1ec7n\"]', NULL, NULL, 'approved', '', '', '2026-11-20 10:15:00'),
('rv-seed-01', 'cb-b04', 'BMT20261030-204', 'c06', 'Nguyễn Minh Quân', 'Lượt chơi đã hoàn thành', 5, 'Sân cỏ mới, đèn sáng đều, chủ sân hỗ trợ nhiệt tình. Sẽ quay lại cùng đội!', '[\"Mặt sân tốt\", \"Đèn sáng\", \"Nhân viên thân thiện\"]', 'Cảm ơn anh Quân và cả đội, hẹn gặp lại các anh tuần sau nhé!', '2026-11-04 15:54:00', 'approved', '', '', '2026-11-03 15:54:00'),
('rv-seed-02', 'cb-b05', 'BMT20261022-119', 'c07', 'Nguyễn Minh Quân', 'Lượt chơi đã hoàn thành', 4, 'Nhà thi đấu rộng, thảm tốt, giờ cao điểm hơi đông nhưng vẫn ổn.', '[\"Sạch sẽ\", \"Thảm đẹp\"]', NULL, NULL, 'approved', '', '', '2026-10-26 15:54:00'),
('rv-seed-03', NULL, NULL, 'c01', 'Trần Thanh Tùng', 'Khách ghé sân', 5, 'Đá tối thứ 6 rất thích, mặt cỏ êm chân, bãi xe rộng rãi.', '[\"Mặt sân tốt\", \"Bãi xe rộng\"]', 'Cảm ơn anh Tùng đã ủng hộ BMT Arena!', '2026-11-08 15:54:00', 'approved', '', '', '2026-11-07 15:54:00'),
('rv-seed-04', NULL, NULL, 'c01', 'Lê Hoàng Phúc', 'Khách ghé sân', 4, 'Giá hợp lý, chỉ mong căng tin có thêm nước điện giải.', '[\"Giá hợp lý\"]', NULL, NULL, 'approved', '', '', '2026-11-01 15:54:00'),
('rv-seed-05', NULL, NULL, 'c10', 'Võ Ngọc Anh', 'Khách ghé sân', 5, 'Sân VIP có điều hòa, trần cao, đánh rất đã. Đặt online nhanh gọn.', '[\"Có điều hòa\", \"Đặt nhanh\"]', NULL, NULL, 'approved', '', '', '2026-11-06 15:54:00'),
('rv-seed-06', NULL, NULL, 'c02', 'Đỗ Quang Huy', 'Khách ghé sân', 3, 'Mặt sân ổn nhưng hôm mình đá đèn một trụ bị yếu.', '[\"Mặt sân tốt\"]', NULL, NULL, 'approved', '', '', '2026-10-29 15:54:00'),
('rv-seed-07', NULL, NULL, 'c12', 'Phan Gia Bảo', 'Khách ghé sân', 2, 'Spam quảng cáo bán giày tại zalo 09xx...', '[]', NULL, NULL, 'hidden', 'Nội dung quảng cáo, vi phạm quy định', '', '2026-11-08 15:54:00');

-- --------------------------------------------------------

--
-- Table structure for table `service_variants`
--

CREATE TABLE `service_variants` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `sku` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attributes` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'JSON: {"Màu sắc":"Cam","Kích cỡ":"L"}',
  `price` int NOT NULL DEFAULT '0',
  `stock` int NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `service_variants`
--

INSERT INTO `service_variants` (`id`, `service_id`, `owner_id`, `sku`, `name`, `attributes`, `price`, `stock`, `active`, `sort_order`, `created_at`, `updated_at`) VALUES
('sv-ball-v1', 'sv-ball', 2, 'BALL-S4', 'Bóng số 4 (Sân 5 người)', '{\"Loại bóng\":\"Bóng số 4 (Sân 5 người)\"}', 20000, 8, 1, 14, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-ball-v2', 'sv-ball', 2, 'BALL-S5', 'Bóng số 5 (Sân 7 & 11 người)', '{\"Loại bóng\":\"Bóng số 5 (Sân 7 & 11 người)\"}', 30000, 6, 1, 15, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-bib-v1', 'sv-bib', 2, 'BIB-CAM-L', 'Màu Cam · Size L', '{\"Màu sắc\":\"Cam\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 11, 1, 1, '2026-11-20 14:31:35', '2026-12-02 17:18:39'),
('sv-bib-v2', 'sv-bib', 2, 'BIB-CAM-XL', 'Màu Cam · Size XL', '{\"Màu sắc\":\"Cam\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 8, 1, 2, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-bib-v3', 'sv-bib', 2, 'BIB-XANH-L', 'Màu Xanh neon · Size L', '{\"Màu sắc\":\"Xanh neon\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 15, 1, 3, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-bib-v4', 'sv-bib', 2, 'BIB-XANH-XL', 'Màu Xanh neon · Size XL', '{\"Màu sắc\":\"Xanh neon\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 10, 1, 4, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-bib-v5', 'sv-bib', 2, 'BIB-DO-L', 'Màu Đỏ · Size L', '{\"Màu sắc\":\"Đỏ\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 10, 1, 5, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-bib-v6', 'sv-bib', 2, 'BIB-DO-XL', 'Màu Đỏ · Size XL', '{\"Màu sắc\":\"Đỏ\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 10, 1, 6, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-racket-v1', 'sv-racket', 2, 'VOT-YN-105', 'Yonex Nanoray · 10.5 kg', '{\"Dòng vợt\":\"Yonex Nanoray\",\"Độ căng cước\":\"10.5 kg\"}', 25000, 6, 1, 7, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-racket-v2', 'sv-racket', 2, 'VOT-YN-110', 'Yonex Nanoray · 11.0 kg', '{\"Dòng vợt\":\"Yonex Nanoray\",\"Độ căng cước\":\"11.0 kg\"}', 30000, 4, 1, 8, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-racket-v3', 'sv-racket', 2, 'VOT-LN-105', 'Lining Windstorm · 10.5 kg', '{\"Dòng vợt\":\"Lining Windstorm\",\"Độ căng cước\":\"10.5 kg\"}', 25000, 5, 1, 9, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-racket-v4', 'sv-racket', 2, 'VOT-LN-110', 'Lining Windstorm · 11.0 kg', '{\"Dòng vợt\":\"Lining Windstorm\",\"Độ căng cước\":\"11.0 kg\"}', 30000, 5, 1, 10, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('sv-water-v1', 'sv-water', 2, 'AQ-500-COLD', 'Chai 500ml · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Ướp lạnh)\"}', 10000, 57, 1, 11, '2026-11-20 14:31:35', '2026-12-02 17:18:39'),
('sv-water-v2', 'sv-water', 2, 'AQ-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Nhiệt độ phòng)\"}', 10000, 38, 1, 12, '2026-11-20 14:31:35', '2026-12-02 17:18:39'),
('sv-water-v3', 'sv-water', 2, 'AQ-1500-COLD', 'Chai lớn 1.5L · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai lớn 1.5L (Ướp lạnh)\"}', 20000, 20, 1, 13, '2026-11-20 14:31:35', '2026-11-20 14:31:35'),
('svvar-revive-cold', 'sv-revive', 2, 'REV-500-COLD', 'Chai 500ml · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Ướp lạnh)\"}', 15000, 50, 1, 1, '2026-12-04 17:14:33', '2026-12-04 17:14:33'),
('svvar-revive-pack', 'sv-revive', 2, 'REV-PACK-6', 'Lốc 6 chai · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Lốc 6 chai (Ướp lạnh)\"}', 80000, 10, 1, 3, '2026-12-04 17:14:33', '2026-12-04 17:14:33'),
('svvar-revive-room', 'sv-revive', 2, 'REV-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Nhiệt độ phòng)\"}', 15000, 36, 1, 2, '2026-12-04 17:14:33', '2026-12-04 17:14:33');

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `skey` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `svalue` text COLLATE utf8mb4_unicode_ci,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`skey`, `svalue`, `updated_at`) VALUES
('migrated_hold_15m', '1', '2026-12-03 22:21:40');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `role` enum('customer','owner','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'customer',
  `business_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `status` enum('active','suspended') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `oauth_provider` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `oauth_id` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `notify_prefs` text COLLATE utf8mb4_unicode_ci,
  `favorites` text COLLATE utf8mb4_unicode_ci COMMENT 'JSON: danh sách slug sân yêu thích',
  `reset_token` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reset_expires` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `full_name`, `phone`, `address`, `role`, `business_name`, `status`, `oauth_provider`, `oauth_id`, `avatar`, `notify_prefs`, `favorites`, `reset_token`, `reset_expires`, `created_at`, `updated_at`) VALUES
(1, 'admin@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Quản trị viên BMT', '0262 399 8888', 'TP. Buôn Ma Thuột', 'admin', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-01-01 08:00:00', '2026-11-10 15:54:00'),
(2, 'chusan@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Trần Quốc Hưng', '0935771246', '58 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', 'owner', 'Hưng Sport BMT', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-01-12 09:00:00', '2026-11-30 17:59:32'),
(3, 'khach@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Nguyễn Minh Quân', '0912 345 678', '45 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[\"san-bong-bmt-arena\", \"cau-long-victory-bmt\"]', NULL, NULL, '2025-03-18 10:00:00', '2026-12-04 20:09:00'),
(4, 'kiemduyet@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Lê Thu Hà', '0905 112 233', 'TP. Buôn Ma Thuột', 'admin', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-06-02 10:00:00', '2026-11-10 15:54:00'),
(5, 'chusan2@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Phạm Văn Lộc', '0918 556 778', 'P. Tân An, TP. Buôn Ma Thuột', 'owner', 'Lộc Sport', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-04-20 10:00:00', '2026-11-10 15:54:00'),
(9, 'duc.hm@gmail.com', '$2y$10$7C3NZz2RFWPIjUf/9VnqAuMbP6sN4b1yLX.VCJnDjU.6uJ4yMv2oG', 'Hoàng Minh Đức', '0905 123 456', '12 Phan Bội Châu, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-10-01 08:00:00', '2026-11-10 15:00:00'),
(10, 'tung.tt@gmail.com', '$2y$10$7C3NZz2RFWPIjUf/9VnqAuMbP6sN4b1yLX.VCJnDjU.6uJ4yMv2oG', 'Trần Thanh Tùng', '0913 888 999', '45 Yersin, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-10-01 08:00:00', '2026-11-10 15:00:00'),
(11, 'mai.lp@gmail.com', '$2y$10$7C3NZz2RFWPIjUf/9VnqAuMbP6sN4b1yLX.VCJnDjU.6uJ4yMv2oG', 'Lê Phương Mai', '0932 777 666', '78 Hùng Vương, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-10-01 08:00:00', '2026-11-10 15:00:00'),
(12, 'khoa.bv@gmail.com', '$2y$10$7C3NZz2RFWPIjUf/9VnqAuMbP6sN4b1yLX.VCJnDjU.6uJ4yMv2oG', 'Bùi Văn Khoa', '0912 774 019', '89 Trần Phú, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-10-01 08:00:00', '2026-11-10 15:00:00'),
(13, 'dat.ph@gmail.com', '$2y$10$7C3NZz2RFWPIjUf/9VnqAuMbP6sN4b1yLX.VCJnDjU.6uJ4yMv2oG', 'Phan Hữu Đạt', '0908 444 555', '102 Ama Khê, TP. Buôn Ma Thuột', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-10-01 08:00:00', '2026-11-10 15:00:00'),
(14, 'emailcuatoi3@gmail.com', '$2y$10$h3qTMznKDD3meDFPzxxmVeUZKl4tb2hXbsWllPnX34RN2Oq.69NF6', 'Công Thành Đặng', '0948580148', '', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', '031ab54227eb0210f442d728319201d4a52803ffc3db1950', '2026-11-30 18:59:56', '2026-11-23 13:05:18', '2026-11-30 17:59:56');

-- --------------------------------------------------------

--
-- Table structure for table `user_vouchers`
--

CREATE TABLE `user_vouchers` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int NOT NULL,
  `code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `discount_type` enum('percent','amount','gift') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'percent',
  `discount_value` int NOT NULL DEFAULT '0',
  `min_order` int NOT NULL DEFAULT '0',
  `source` enum('promo','wheel','system') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'promo',
  `status` enum('available','used','expired') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'available',
  `expires_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_vouchers`
--

INSERT INTO `user_vouchers` (`id`, `user_id`, `code`, `title`, `description`, `discount_type`, `discount_value`, `min_order`, `source`, `status`, `expires_at`, `created_at`) VALUES
('uv-01', 3, 'BMT10', 'Giảm 10% khung giờ sáng – chiều', 'Áp dụng cho đơn đặt sân từ 150.000đ trên toàn hệ thống.', 'percent', 10, 150000, 'promo', 'available', '2026-12-19 00:00:00', '2026-11-19 14:05:57'),
('uv-02', 3, 'VONGQUAY20K', 'Voucher 20.000đ từ Vòng quay ưu đãi', 'Quà tặng thành viên Đặt Sân BMT 24H, dùng cho mọi sân.', 'amount', 20000, 100000, 'wheel', 'available', '2026-12-19 00:00:00', '2026-11-19 14:05:57'),
('uv-261202173343-a6efcf', 1, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', 'gift', 0, 0, 'wheel', 'available', '2026-12-04 17:33:43', '2026-12-02 17:33:43'),
('uv-261202174452-570d63', 1, 'CHAOMUNG', 'Chào mừng thành viên mới', 'Giảm 15% cho lần đặt sân đầu tiên.', 'percent', 15, 0, 'promo', 'available', '2026-12-03 17:44:52', '2026-12-02 17:44:52'),
('uv-261202174458-d46d79', 1, 'GIOVANG', 'Giờ vàng buổi sáng', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00 từ Thứ 2 đến Thứ 6.', 'percent', 20, 100000, 'promo', 'available', '2026-12-03 17:45:12', '2026-12-02 17:44:58'),
('uv-261204142947-c0320e', 14, 'QUAY10', 'Giảm 10% tiền sân', 'Áp dụng cho mọi khung giờ từ 100.000đ', 'percent', 10, 0, 'wheel', 'available', '2026-12-06 14:29:47', '2026-12-04 14:29:47');

-- --------------------------------------------------------

--
-- Table structure for table `wheel_spins`
--

CREATE TABLE `wheel_spins` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int NOT NULL,
  `prize_code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prize_title` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prize_desc` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `spun_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `wheel_spins`
--

INSERT INTO `wheel_spins` (`id`, `user_id`, `prize_code`, `prize_title`, `prize_desc`, `spun_at`) VALUES
('ws-261202173343-bdd9cc', 1, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', '2026-12-02 17:33:43'),
('ws-261204142947-5ac5d3', 14, 'QUAY10', 'Giảm 10% tiền sân', 'Áp dụng cho mọi khung giờ từ 100.000đ', '2026-12-04 14:29:47');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin_roles`
--
ALTER TABLE `admin_roles`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `admin_role_assignments`
--
ALTER TABLE `admin_role_assignments`
  ADD PRIMARY KEY (`user_id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `blocked_slots`
--
ALTER TABLE `blocked_slots`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_slot` (`court_id`,`block_date`,`slot`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `idx_court_date` (`court_id`,`booking_date`),
  ADD KEY `idx_customer` (`customer_id`),
  ADD KEY `idx_phone` (`customer_phone`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `chatbot_history`
--
ALTER TABLE `chatbot_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_session` (`session_id`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `contents`
--
ALTER TABLE `contents`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `courts`
--
ALTER TABLE `courts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`),
  ADD KEY `idx_owner` (`owner_id`);

--
-- Indexes for table `inventory_logs`
--
ALTER TABLE `inventory_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_inv_owner` (`owner_id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_nt_user` (`user_id`,`is_read`),
  ADD KEY `idx_nt_dedup` (`user_id`,`dedup_key`);

--
-- Indexes for table `owner_requests`
--
ALTER TABLE `owner_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `status` (`status`);

--
-- Indexes for table `owner_services`
--
ALTER TABLE `owner_services`
  ADD PRIMARY KEY (`id`),
  ADD KEY `owner_id` (`owner_id`);

--
-- Indexes for table `owner_settings`
--
ALTER TABLE `owner_settings`
  ADD PRIMARY KEY (`owner_id`);

--
-- Indexes for table `owner_staff`
--
ALTER TABLE `owner_staff`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_staff_owner` (`owner_id`),
  ADD KEY `idx_staff_court` (`court_id`);

--
-- Indexes for table `payouts`
--
ALTER TABLE `payouts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_payout_owner` (`owner_id`);

--
-- Indexes for table `promotions`
--
ALTER TABLE `promotions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `recurring_bookings`
--
ALTER TABLE `recurring_bookings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_rec_owner` (`owner_id`),
  ADD KEY `idx_rec_customer` (`customer_id`);

--
-- Indexes for table `refunds`
--
ALTER TABLE `refunds`
  ADD PRIMARY KEY (`id`),
  ADD KEY `owner_id` (`owner_id`);

--
-- Indexes for table `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `booking_id` (`booking_id`),
  ADD KEY `idx_court` (`court_id`);

--
-- Indexes for table `service_variants`
--
ALTER TABLE `service_variants`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_sv_service` (`service_id`),
  ADD KEY `idx_sv_owner` (`owner_id`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`skey`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_oauth` (`oauth_provider`,`oauth_id`);

--
-- Indexes for table `user_vouchers`
--
ALTER TABLE `user_vouchers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_uv_user_code` (`user_id`,`code`),
  ADD KEY `idx_uv_user` (`user_id`);

--
-- Indexes for table `wheel_spins`
--
ALTER TABLE `wheel_spins`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ws_user_time` (`user_id`,`spun_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `blocked_slots`
--
ALTER TABLE `blocked_slots`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `admin_role_assignments`
--
ALTER TABLE `admin_role_assignments`
  ADD CONSTRAINT `admin_role_assignments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `blocked_slots`
--
ALTER TABLE `blocked_slots`
  ADD CONSTRAINT `blocked_slots_ibfk_1` FOREIGN KEY (`court_id`) REFERENCES `courts` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `courts`
--
ALTER TABLE `courts`
  ADD CONSTRAINT `courts_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `owner_requests`
--
ALTER TABLE `owner_requests`
  ADD CONSTRAINT `owner_requests_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `owner_services`
--
ALTER TABLE `owner_services`
  ADD CONSTRAINT `owner_services_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `refunds`
--
ALTER TABLE `refunds`
  ADD CONSTRAINT `refunds_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`court_id`) REFERENCES `courts` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
