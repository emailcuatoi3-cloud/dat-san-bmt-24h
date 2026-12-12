-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 11, 2026 at 11:15 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.36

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
('content_editor', 'Biên tập nội dung', 'Quản lý banner, tin tức, FAQ, danh mục và khuyến mãi.', '[\"overview\", \"categories\", \"content\", \"promotions\"]', '2026-11-09 17:48:57'),
('moderator', 'Kiểm duyệt viên', 'Kiểm duyệt đánh giá, xử lý báo cáo và đơn đặt sân.', '[\"overview\", \"bookings\", \"moderation\", \"audit\"]', '2026-11-09 17:48:57'),
('super_admin', 'Quản trị cấp cao', 'Toàn quyền trên mọi module.', '[\"overview\", \"accounts\", \"courts\", \"bookings\", \"invoices\", \"categories\", \"content\", \"moderation\", \"promotions\", \"audit\"]', '2026-11-09 17:48:57'),
('support', 'Hỗ trợ khách hàng', 'Tra cứu tài khoản, đơn đặt sân và hóa đơn.', '[\"overview\", \"accounts\", \"bookings\", \"invoices\"]', '2026-11-09 17:48:57');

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
(4, 'moderator', 'Quản trị viên BMT', '2026-11-09 17:48:57');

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
(1, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Cấp quyền chủ sân', 'chusan2@bmt24h.vn', 'Đổi vai trò từ Khách hàng sang Chủ sân', 'success', '2026-11-03 17:48:57'),
(2, 4, 'Lê Thu Hà', 'moderator', 'moderation', 'Ẩn đánh giá', 'Đánh giá của Phan Gia Bảo', 'Nội dung quảng cáo, vi phạm quy định', 'warning', '2026-11-07 17:48:57'),
(3, 1, 'Quản trị viên BMT', 'super_admin', 'content', 'Xuất bản nội dung', 'Giờ vàng giảm 20% buổi sáng', 'Banner trang chủ', 'info', '2026-11-08 17:48:57'),
(4, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Duyệt đăng ký chủ sân', 'Sân bóng đá Điện Biên · abc@gmail.com', '', 'success', '2026-11-13 16:25:14'),
(5, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Duyệt đăng ký chủ sân', 'Sân bóng đá Điện Biên · khach@bmt24h.vn', '', 'success', '2026-11-13 16:25:55'),
(6, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Đổi vai trò tài khoản', 'khach@bmt24h.vn', 'Chủ sân → Khách hàng', 'warning', '2026-11-16 16:38:45'),
(7, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-22 19:30:37'),
(8, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-11-22 19:30:37'),
(9, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'abc@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 19:32:43'),
(10, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'khach@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 3', 'warning', '2026-11-22 19:33:36'),
(11, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'khach@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 19:33:45'),
(12, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-11-22 19:34:23'),
(13, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-22 19:36:08'),
(14, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-11-22 19:36:09'),
(15, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'abc@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 19:51:52'),
(16, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-22 19:51:59'),
(17, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'khach@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 3', 'warning', '2026-11-22 19:51:59'),
(18, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'khach@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 19:54:07'),
(19, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-11-22 19:54:25'),
(20, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 19:54:29'),
(21, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-22 20:09:30'),
(22, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'vunamphi1202@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 6', 'warning', '2026-11-22 20:09:31'),
(23, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'vunamphi1202@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 20:10:38'),
(24, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-11-22 20:10:45'),
(25, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-22 20:10:58'),
(26, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Sân bóng FC Đắk Lắk', '', 'info', '2026-11-22 20:17:07'),
(27, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Sân bóng FC Đắk Lắk', '', 'info', '2026-11-22 20:17:07'),
(28, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Tài khoản Lộc Sport', '', 'info', '2026-11-22 20:17:25'),
(29, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Tài khoản Lộc Sport', '', 'info', '2026-11-22 20:17:25'),
(30, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Tài khoản Lộc Sport', '', 'info', '2026-11-22 20:17:25'),
(31, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận báo cáo', 'Tài khoản Lộc Sport', '', 'info', '2026-11-22 20:17:25'),
(32, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261120-7887 · Sân bóng Hòa Thắng', '', 'success', '2026-11-22 20:17:40'),
(33, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-22 20:36:57'),
(34, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thu hồi bộ quyền quản trị', 'admin@bmt24h.vn', '', 'warning', '2026-11-22 20:36:57'),
(35, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261125-5492 · Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi)', '', 'success', '2026-11-25 16:39:22'),
(36, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261125-3650 · Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-11-25 16:41:59'),
(37, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-25 16:55:01'),
(38, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-11-25 16:55:01'),
(39, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-25 16:55:03'),
(40, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-11-25 16:55:09'),
(41, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-25 16:57:54'),
(42, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-11-25 17:00:47'),
(43, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-11-25 17:01:49'),
(44, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261125-5087 · Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-11-25 17:18:54'),
(45, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261125-8839 · Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi)', '', 'success', '2026-11-25 17:48:18'),
(46, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-11-30 16:44:43'),
(47, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Đổi vai trò tài khoản', 'admin@gmail.com', 'Khách hàng → Quản trị viên', 'warning', '2026-11-30 16:44:43'),
(48, 8, 'admin', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@gmail.com', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-02 17:25:45'),
(49, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-12-02 17:25:45'),
(50, 7, 'Nguyễn Văn A', 'super_admin', 'accounts', 'Thoát Ghost Login', 'abc@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-02 17:25:47'),
(51, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-12-02 17:28:06'),
(52, 7, 'Nguyễn Văn A', 'super_admin', 'accounts', 'Thoát Ghost Login', 'abc@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-02 17:28:10'),
(53, 8, 'admin', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-7276 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', '', 'success', '2026-12-05 16:39:33'),
(54, 8, 'admin', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-1412 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', '', 'success', '2026-12-05 16:42:48'),
(55, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-3168 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', '', 'success', '2026-12-05 17:29:16'),
(56, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-5372 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', '', 'success', '2026-12-05 17:47:03'),
(57, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-05 17:51:46'),
(58, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'abc@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 7', 'warning', '2026-12-05 17:51:46'),
(59, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'abc@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-05 17:51:53'),
(60, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-2658 · Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-05 18:03:35'),
(61, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261205-2658 · Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-05 18:03:39'),
(62, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận đơn liên hệ', 'Nguyễn Trần Định An · Tôi cần hỗ trợ đặt sân', 'dinhan27107@gmail.com', 'info', '2026-12-07 14:34:52'),
(63, 1, 'Quản trị viên BMT', 'super_admin', 'moderation', 'Tiếp nhận đơn liên hệ', 'Nguyễn Trần Định An · Tôi cần hỗ trợ đặt sân', 'dinhan27107@gmail.com', 'info', '2026-12-07 14:34:54'),
(64, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-07 14:36:20'),
(65, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Đổi vai trò tài khoản', 'dinhan27107@gmail.com', 'Khách hàng → Quản trị viên', 'warning', '2026-12-07 14:36:20'),
(66, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Đổi vai trò tài khoản', 'dinhan27107@gmail.com', 'Quản trị viên → Khách hàng', 'warning', '2026-12-07 14:36:37'),
(67, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Duyệt đăng ký chủ sân', 'Sân bóng đá An Định · dinhan27107@gmail.com', '', 'success', '2026-12-07 14:37:52'),
(68, 1, 'Quản trị viên BMT', 'super_admin', 'settings', 'Cập nhật cấu hình Email SMTP', 'mail_enabled, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name, mail_admin_notify', '', 'success', '2026-12-07 16:59:18'),
(69, 1, 'Quản trị viên BMT', 'super_admin', 'settings', 'Kiểm tra gửi Email SMTP', 'datsanbmt24h@gmail.com', 'Đã gửi email kiểm tra thành công tới datsanbmt24h@gmail.com qua smtp.gmail.com:587 (4336ms).', 'success', '2026-12-07 17:00:05'),
(70, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261207-6613 · Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-07 17:18:09'),
(71, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261207-6613 · Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-07 17:18:13'),
(72, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261207-4057 · Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-07 17:20:43'),
(73, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261207-7286 · Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-07 18:03:27'),
(74, 1, 'Quản trị viên BMT', 'super_admin', 'bookings', 'Duyệt đơn đặt sân', 'BMT20261207-1214 · Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', '', 'success', '2026-12-07 18:11:22'),
(75, 8, 'admin', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@gmail.com', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-08 19:18:11'),
(76, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'dinhan27107@gmail.com', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 14', 'warning', '2026-12-08 19:18:11'),
(77, 8, 'admin', 'super_admin', 'accounts', 'Thoát Ghost Login', 'dinhan27107@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-08 19:19:36'),
(78, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan2@bmt24h.vn', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 5', 'warning', '2026-12-08 19:19:55'),
(79, 8, 'admin', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan2@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-08 19:25:40'),
(80, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan@bmt24h.vn', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 2', 'warning', '2026-12-08 19:26:13'),
(81, 8, 'admin', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-08 19:26:17'),
(82, 8, 'admin', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@gmail.com', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-08 19:41:54'),
(83, 8, 'admin', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan@bmt24h.vn', 'Quản trị viên admin bắt đầu phiên giả lập tài khoản ID 2', 'warning', '2026-12-08 19:41:54'),
(84, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-09 17:42:11'),
(85, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'dinhan27107@gmail.com', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 14', 'warning', '2026-12-09 17:42:11'),
(86, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'dinhan27107@gmail.com', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-09 17:42:16'),
(90, 4, 'Lê Thu Hà', 'moderator', 'settings', 'Cập nhật cấu hình hệ thống', 'site_name', '', 'success', '2026-12-11 14:48:10'),
(91, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-11 14:48:11'),
(92, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Ghost Login (Đăng nhập danh nghĩa)', 'chusan@bmt24h.vn', 'Quản trị viên Quản trị viên BMT bắt đầu phiên giả lập tài khoản ID 2', 'warning', '2026-12-11 14:48:11'),
(93, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Thoát Ghost Login', 'chusan@bmt24h.vn', 'Quản trị viên đã kết thúc phiên giả lập và trở lại tài khoản quản trị.', 'info', '2026-12-11 14:48:11'),
(96, 1, 'Quản trị viên BMT', 'super_admin', 'courts', 'Đánh dấu sân nổi bật', 'Sân bóng Hòa Thắng', '', 'info', '2026-12-11 14:48:13'),
(97, 1, 'Quản trị viên BMT', 'super_admin', 'courts', 'Bỏ nổi bật sân', 'Sân bóng Hòa Thắng', '', 'info', '2026-12-11 14:48:13'),
(101, 4, 'Lê Thu Hà', 'moderator', 'settings', 'Cập nhật cấu hình hệ thống', 'site_name', '', 'success', '2026-12-11 14:48:49'),
(102, 1, 'Quản trị viên BMT', 'super_admin', 'accounts', 'Xác thực Sudo Mode', 'admin@bmt24h.vn', 'Mở khóa phiên quản trị nhạy cảm thành công (15 phút)', 'info', '2026-12-11 14:49:36');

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
(1, 'c01', '2026-11-10', '06:00', '2026-11-09 17:48:57'),
(2, 'c01', '2026-11-10', '07:00', '2026-11-09 17:48:57'),
(3, 'c10', '2026-11-11', '12:00', '2026-11-09 17:48:57'),
(4, 'c06', '2026-11-09', '22:00', '2026-11-09 17:48:57');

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
  `promo_code` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
  `checkin_reminder_sent_at` datetime DEFAULT NULL,
  `pending_reminder_sent_at` datetime DEFAULT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `action_log` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `code`, `source`, `court_id`, `court_name`, `sport`, `area`, `image`, `customer_id`, `customer_name`, `customer_phone`, `customer_email`, `booking_date`, `start_slot`, `duration_minutes`, `slots`, `unit_price`, `base_total`, `discount_amount`, `promo_code`, `total_price`, `deposit_amount`, `extras`, `payment_method`, `payment_status`, `payment_label`, `refund_info`, `status`, `approved_at`, `reject_reason`, `cancel_reason`, `cancelled_by`, `hold_expires_at`, `checked_in_at`, `checkin_reminder_sent_at`, `pending_reminder_sent_at`, `note`, `action_log`, `created_at`, `updated_at`) VALUES
('cb-261109180458-0918a4', 'BMT20261109-3150', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 6, 'Nguyễn Văn A', '0123456789', 'vunamphi1202@gmail.com', '2026-11-13', '08:00', 60, '[\"08:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, '2026-11-09 18:14:58', NULL, NULL, NULL, NULL, NULL, '2026-11-09 18:04:58', '2026-11-13 16:25:05'),
('cb-261111173415-a663d8', 'BMT20261111-1904', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'svdv', '0123456789', NULL, '2026-11-11', '21:00', 60, '[\"21:00\"]', 100000, 130000, 0, NULL, 130000, 39000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, '2026-11-11 17:44:15', NULL, NULL, NULL, NULL, NULL, '2026-11-11 17:34:15', '2026-11-13 16:25:05'),
('cb-261111175022-6a2e73', 'BMT20261111-6553', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', NULL, 'svdv', '0123456789', NULL, '2026-11-20', '16:00', 60, '[\"16:00\"]', 350000, 400000, 0, NULL, 400000, 120000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, '2026-11-11 18:00:22', NULL, NULL, NULL, NULL, NULL, '2026-11-11 17:50:22', '2026-11-21 15:26:14'),
('cb-261116165022-26abc0', 'BMT20261116-6119', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-28', '08:00', 60, '[\"08:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'refunded', NULL, NULL, 'cancelled', NULL, 'afffffffffa', NULL, NULL, '2026-11-16 17:00:22', '2026-11-25 16:28:52', NULL, NULL, '', NULL, '2026-11-16 16:50:22', '2026-11-25 16:29:32'),
('cb-261116170624-582fec', 'BMT20261116-4517', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-16', '21:00', 60, '[\"21:00\"]', 100000, 130000, 0, NULL, 130000, 39000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', '2026-11-16 17:21:33', NULL, NULL, NULL, '2026-11-16 17:16:24', NULL, NULL, NULL, NULL, NULL, '2026-11-16 17:06:24', '2026-11-18 20:15:00'),
('cb-261116172016-b04880', 'BMT20261116-8152', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-27', '15:00', 60, '[\"15:00\"]', 200000, 200000, 0, NULL, 200000, 60000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-11-16 17:21:46', NULL, 'Hết thời gian giữ chỗ (5 phút) do chưa thanh toán tiền cọc.', NULL, '2026-11-16 17:26:46', NULL, NULL, NULL, NULL, NULL, '2026-11-16 17:20:16', '2026-11-16 17:28:33'),
('cb-261116174126-bc6e88', 'BMT20261116-3515', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'badminton', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-28', '09:00', 60, '[\"09:00\"]', 90000, 90000, 0, NULL, 90000, 27000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-11-16 17:57:27', NULL, 'Hết thời gian giữ chỗ (5 phút) do chưa thanh toán tiền cọc.', NULL, '2026-11-16 18:02:27', NULL, NULL, NULL, NULL, NULL, '2026-11-16 17:41:26', '2026-11-16 18:03:12'),
('cb-261116174243-991f4d', 'BMT20261116-6429', 'online', 'c08', 'Cầu lông Tân An Smash', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-18', '09:30', 60, '[\"09:30\"]', 70000, 60000, 0, NULL, 60000, 18000, '[]', 'vietqr-deposit', 'deposit_paid', NULL, NULL, 'completed', '2026-11-16 17:45:22', NULL, NULL, NULL, '2026-11-16 17:50:22', NULL, NULL, NULL, NULL, NULL, '2026-11-16 17:42:43', '2026-11-18 20:15:00'),
('cb-261120131543-53c73d', 'BMT20261120-7887', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', 'Hòa Thắng', 'https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-21', '19:30', 60, '[\"19:30\"]', 150000, 540000, 0, NULL, 540000, 162000, '[{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v1\",\"sku\":\"BIB-CAM-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size L\",\"price\":30000,\"quantity\":6,\"total\":180000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v3\",\"sku\":\"BIB-XANH-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Xanh neon · Size L\",\"price\":30000,\"quantity\":6,\"total\":180000}]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'completed', '2026-11-22 20:17:40', NULL, NULL, NULL, '2026-11-22 20:22:40', NULL, NULL, NULL, NULL, NULL, '2026-11-20 13:15:43', '2026-11-22 20:17:40'),
('cb-261122191525-fb489e', 'BMT20261122-2985', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-11-24', '13:00', 60, '[\"13:00\"]', 350000, 730000, 40000, 'CHAOMUNG', 690000, 207000, '[{\"id\":\"sv-water\",\"variantId\":\"sv-water-v1\",\"sku\":\"AQ-500-COLD\",\"label\":\"Nước suối Aquafina 500ml\",\"variantName\":\"Chai 500ml · Ướp lạnh\",\"price\":10000,\"quantity\":2,\"total\":20000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v1\",\"sku\":\"BIB-CAM-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size L\",\"price\":30000,\"quantity\":6,\"total\":180000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v3\",\"sku\":\"BIB-XANH-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Xanh neon · Size L\",\"price\":30000,\"quantity\":6,\"total\":180000}]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-22 20:10:55', NULL, NULL, NULL, '2026-11-22 20:15:55', NULL, NULL, NULL, NULL, NULL, '2026-11-22 19:15:25', '2026-11-24 18:33:04'),
('cb-261124220531-0d583e', 'BMT20261124-3893', 'online', 'oc-c6a828f1', 'Sân bóng đá Điện Biên', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-12-05', '14:00', 60, '[\"14:00\"]', 180000, 180000, 0, NULL, 180000, 54000, '[]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-24 22:05:41', NULL, NULL, NULL, '2026-11-24 22:10:41', NULL, NULL, NULL, NULL, NULL, '2026-11-24 22:05:31', '2026-12-05 16:34:22'),
('cb-261125163910-a8ef0a', 'BMT20261125-5492', 'online', 'c02', 'Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi)', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-11-26', '14:00', 60, '[\"14:00\"]', 350000, 410000, 0, NULL, 410000, 123000, '[{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v1\",\"sku\":\"BIB-CAM-L\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size L\",\"price\":30000,\"quantity\":1,\"total\":30000},{\"id\":\"sv-bib\",\"variantId\":\"sv-bib-v2\",\"sku\":\"BIB-CAM-XL\",\"label\":\"Thuê áo bib\",\"variantName\":\"Màu Cam · Size XL\",\"price\":30000,\"quantity\":1,\"total\":30000}]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-25 16:39:22', NULL, NULL, NULL, '2026-11-25 16:44:22', NULL, NULL, NULL, NULL, NULL, '2026-11-25 16:39:10', '2026-11-30 16:30:34'),
('cb-261125164139-5c67ad', 'BMT20261125-3650', 'online', 'oc-c6a828f1', 'Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-12-03', '18:00', 60, '[\"18:00\"]', 180000, 240000, 0, NULL, 240000, 72000, '[]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-25 16:41:59', NULL, NULL, NULL, '2026-11-25 16:46:59', NULL, NULL, NULL, NULL, NULL, '2026-11-25 16:41:39', '2026-12-04 14:38:49'),
('cb-261125171846-449421', 'BMT20261125-5087', 'online', 'oc-c6a828f1', 'Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-11-26', '06:00', 60, '[\"06:00\"]', 180000, 180000, 0, NULL, 180000, 54000, '[]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-25 17:18:54', NULL, NULL, NULL, '2026-11-25 17:23:54', NULL, NULL, NULL, NULL, NULL, '2026-11-25 17:18:46', '2026-11-30 16:30:34'),
('cb-261125174813-9d7d0f', 'BMT20261125-8839', 'online', 'c09', 'Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi)', 'badminton', 'Khánh Xuân', 'https://readdy.ai/api/search-image?query=Simple%20indoor%20badminton%20hall%20with%20three%20green%20courts%2C%20wooden%20floor%2C%20white%20nets%2C%20daylight%20through%20high%20windows%2C%20clean%20calm%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03a&orientation=landscape', 1, 'Quản trị viên BMT', '0262399888', 'admin@bmt24h.vn', '2026-12-04', '06:00', 60, '[\"06:00\"]', 80000, 80000, 0, NULL, 80000, 24000, '[]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-11-25 17:48:18', NULL, NULL, NULL, '2026-11-25 17:53:18', NULL, NULL, NULL, NULL, NULL, '2026-11-25 17:48:13', '2026-12-04 14:38:49'),
('cb-261204164733-b4fbea', 'BMT20261204-9222', 'online', 'c02', 'Sân bóng FC Đắk Lắk (Sân 11 người - Ngoài trời - Theo buổi)', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-12-04', '19:00', 60, '[\"19:00\"]', 350000, 670000, 0, NULL, 670000, 201000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-04T16:47:33+07:00\",\"actor\":\"Nguyễn Minh Quân\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 11 người · Ngoài trời · Theo buổi\"}]', '2026-12-04 16:47:33', '2026-12-04 16:47:33'),
('cb-261205163922-fd18ab', 'BMT20261205-7276', 'online', 'c08', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-07', '06:30', 60, '[\"06:30\"]', 70000, 60000, 0, NULL, 60000, 18000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-05 16:39:33', NULL, 'Khách hủy giữ sân', 'customer', '2026-12-05 16:54:33', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T16:39:22+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-05T16:41:40+07:00\",\"actor\":\"an\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-05 16:39:22', '2026-12-05 16:41:40'),
('cb-261205164233-e23e7f', 'BMT20261205-1412', 'online', 'c08', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-08', '13:30', 60, '[\"13:30\"]', 70000, 70000, 0, NULL, 70000, 21000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-05 16:42:48', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-05 16:57:48', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T16:42:33+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-05T16:57:49+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-05 16:42:33', '2026-12-05 16:57:49'),
('cb-261205172815-dc1436', 'BMT20261205-3168', 'online', 'c08', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-16', '19:30', 60, '[\"19:30\"]', 70000, 90000, 0, NULL, 90000, 27000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-05 17:29:16', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-05 17:44:16', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T17:28:15+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-05T17:44:17+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-05 17:28:15', '2026-12-05 17:44:17'),
('cb-261205174316-7d675b', 'BMT20261205-5234', 'online', 'c10', 'Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-16', '14:00', 60, '[\"14:00\"]', 100000, 100000, 0, NULL, 100000, 30000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T17:43:16+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"}]', '2026-12-05 17:43:16', '2026-12-05 17:43:16'),
('cb-261205174407-70c157', 'BMT20261205-8177', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-05', '20:00', 60, '[\"20:00\"]', 90000, 110000, 0, NULL, 110000, 33000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T17:44:07+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"}]', '2026-12-05 17:44:07', '2026-12-05 17:44:07'),
('cb-261205174506-7946e2', 'BMT20261205-5372', 'online', 'c08', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-07', '07:30', 60, '[\"07:30\"]', 70000, 60000, 0, NULL, 60000, 18000, '[]', 'vietqr-deposit', 'deposit_claimed', NULL, NULL, 'completed', '2026-12-05 17:47:03', NULL, NULL, NULL, '2026-12-05 18:02:03', '2026-12-08 19:22:38', NULL, NULL, '', '[{\"at\":\"2026-12-05T17:45:06+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"},{\"at\":\"2026-12-08T19:22:38+07:00\",\"actor\":\"Phạm Văn Lộc\",\"action\":\"Check-in nhận sân\",\"detail\":\"Xác thực 4 số cuối (5372) tại quầy\"}]', '2026-12-05 17:45:06', '2026-12-08 19:22:38'),
('cb-261205180322-0fe9b1', 'BMT20261205-2658', 'online', 'c04', 'Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi)', 'football', 'Tân Thành', 'https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-09', '09:00', 60, '[\"09:00\"]', 250000, 250000, 0, NULL, 250000, 75000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-05 18:03:39', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-05 18:18:39', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-05T18:03:22+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 7 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-07T14:07:45+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-05 18:03:22', '2026-12-07 14:07:45'),
('cb-261207165328-4f0cbb', 'BMT20261207-3974', 'online', 'c08', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 14, 'Nguyễn Trần Định An', '0326156044', 'dinhan27107@gmail.com', '2026-12-18', '13:30', 60, '[\"13:30\"]', 70000, 70000, 0, NULL, 70000, 21000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-07T16:53:28+07:00\",\"actor\":\"Nguyễn Trần Định An\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân tiêu chuẩn · Trong nhà · Theo buổi\"}]', '2026-12-07 16:53:28', '2026-12-07 16:53:28'),
('cb-261207171615-1fd3f7', 'BMT20261207-6613', 'online', 'oc-7d6e0695', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '2026-12-10', '20:00', 60, '[\"20:00\"]', 180000, 240000, 0, NULL, 240000, 72000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-07 17:18:13', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-07 17:33:13', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-07T17:16:15+07:00\",\"actor\":\"Nguyễn Minh Quân\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-07T17:33:13+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-07 17:16:15', '2026-12-07 17:33:13'),
('cb-261207171939-27311b', 'BMT20261207-4057', 'online', 'oc-7d6e0695', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-17', '20:00', 60, '[\"20:00\"]', 180000, 240000, 0, NULL, 240000, 72000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-07 17:20:43', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-07 17:35:43', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-07T17:19:39+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-07T17:35:43+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-07 17:19:39', '2026-12-07 17:35:43'),
('cb-261207180259-4ad6a3', 'BMT20261207-7286', 'online', 'oc-7d6e0695', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-17', '20:00', 60, '[\"20:00\"]', 180000, 240000, 0, NULL, 240000, 72000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-07 18:03:27', NULL, 'Khách hủy giữ sân', 'customer', '2026-12-07 18:18:27', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-07T18:02:59+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-07T18:09:09+07:00\",\"actor\":\"an\",\"action\":\"Khách tự hủy đơn\",\"detail\":\"Khách hủy giữ sân khi chưa chuyển khoản\"}]', '2026-12-07 18:02:59', '2026-12-07 18:09:09'),
('cb-261207181030-4b3682', 'BMT20261207-1214', 'online', 'oc-7d6e0695', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi)', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape', 20, 'an', '0123456789', 'ntda27107@gmail.com', '2026-12-18', '20:00', 60, '[\"20:00\"]', 180000, 240000, 0, NULL, 240000, 72000, '[]', 'vietqr-deposit', 'unpaid', NULL, NULL, 'cancelled', '2026-12-07 18:11:22', NULL, 'Hết thời gian giữ chỗ (15 phút) do chưa thanh toán tiền cọc.', 'system', '2026-12-07 18:26:22', NULL, NULL, NULL, NULL, '[{\"at\":\"2026-12-07T18:10:30+07:00\",\"actor\":\"an\",\"action\":\"Tạo yêu cầu đặt sân\",\"detail\":\"Sân 5 người · Ngoài trời · Theo buổi\"},{\"at\":\"2026-12-08T14:55:15+07:00\",\"actor\":\"Hệ thống\",\"action\":\"Tự động hủy đơn\",\"detail\":\"Quá hạn giữ chỗ 15 phút chưa thanh toán tiền cọc\"}]', '2026-12-07 18:10:30', '2026-12-08 14:55:15'),
('cb-b01', 'BMT20261106-142', 'online', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-09', '18:00', 120, '[\"18:00\", \"19:00\"]', 180000, 360000, 0, NULL, 360000, 108000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Đội mình 10 người, cần thuê thêm 2 bộ áo bib.', NULL, '2026-11-05 09:00:00', '2026-11-10 14:30:13'),
('cb-b02', 'BMT20261109-318', 'online', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-12', '19:00', 60, '[\"19:00\"]', 100000, 100000, 0, NULL, 100000, 30000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'cancelled', '2026-11-16 17:21:47', NULL, 'Hết thời gian giữ chỗ (5 phút) do chưa thanh toán tiền cọc.', NULL, '2026-11-16 17:26:47', NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt.', NULL, '2026-11-06 09:00:00', '2026-11-16 17:28:33'),
('cb-b03', 'BMT20261114-075', 'online', 'c04', 'Sân bóng Tân Thành', 'football', 'Tân Thành', 'https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-17', '17:00', 120, '[\"17:00\", \"18:00\"]', 250000, 500000, 0, NULL, 500000, 150000, NULL, 'vietqr', 'deposit_paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Trận giao hữu với FC Ea Tam.', NULL, '2026-11-04 09:00:00', '2026-11-18 20:15:00'),
('cb-b04', 'BMT20261030-204', 'online', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-02', '20:00', 120, '[\"20:00\", \"21:00\"]', 200000, 400000, 0, NULL, 400000, 120000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Đá xong thanh toán tiền mặt tại quầy.', NULL, '2026-10-30 09:00:00', '2026-11-09 17:48:57'),
('cb-b05', 'BMT20261022-119', 'online', 'c07', 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'badminton', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-25', '06:00', 120, '[\"06:00\", \"07:00\"]', 90000, 180000, 0, NULL, 180000, 54000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Chơi buổi sáng cùng nhóm Phố Núi.', NULL, '2026-10-23 09:00:00', '2026-11-09 17:48:57'),
('cb-b06', 'BMT20261015-060', 'online', 'c02', 'Sân bóng FC Đắk Lắk', 'football', 'Tân An', 'https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-18', '19:00', 60, '[\"19:00\"]', 350000, 350000, 0, NULL, 350000, 105000, NULL, 'vietqr', 'unpaid', NULL, NULL, 'cancelled', NULL, NULL, 'Bận việc gia đình, không thể ra sân.', NULL, NULL, NULL, NULL, NULL, 'Đặt sân 7 người cho đội công ty.', NULL, '2026-10-15 09:00:00', '2026-11-09 17:48:57'),
('cb-b07', 'BMT20260928-233', 'online', 'c08', 'Cầu lông Tân An Smash', 'badminton', 'Tân An', 'https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-10-01', '18:00', 60, '[\"18:00\"]', 70000, 70000, 0, NULL, 70000, 21000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-09-28 09:00:00', '2026-11-09 17:48:57'),
('cb-b08', 'BMT20260912-087', 'online', 'c03', 'Sân bóng Hòa Thắng', 'football', 'Hòa Thắng', 'https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape', 3, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-09-15', '07:00', 120, '[\"07:00\", \"08:00\"]', 150000, 300000, 0, NULL, 300000, 90000, NULL, 'vietqr', 'paid', NULL, NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Đá buổi sáng cuối tuần cùng anh em trong xóm.', NULL, '2026-09-12 09:00:00', '2026-11-09 17:48:57'),
('ob-ob1', 'BMT20261106-149', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-09', '18:00', 120, '[\"18:00\", \"19:00\"]', 200000, 400000, 0, NULL, 400000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'completed', '2026-11-16 17:32:37', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Đội mình 10 người, cần thuê thêm 2 bộ áo bib.', NULL, '2026-11-05 08:00:00', '2026-11-16 17:33:58'),
('ob-ob10', 'BMT20261031-011', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Lý Thanh Tùng', '0932 118 640', 'thanhtung.ly@gmail.com', '2026-11-03', '06:00', 120, '[\"06:00\", \"07:00\"]', 100000, 200000, 0, NULL, 200000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm chơi buổi sáng, đã hoàn tất.', NULL, '2026-10-31 08:00:00', '2026-11-09 17:48:57'),
('ob-ob11', 'BMT20261103-174', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Trịnh Bảo Châu', '0987 220 913', 'baochau.trinh@gmail.com', '2026-11-06', '21:00', 60, '[\"21:00\"]', 220000, 220000, 0, NULL, 220000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'cancelled', NULL, 'Khách chủ động hủy trước 8 giờ, đã mở lại khung giờ.', NULL, NULL, NULL, NULL, NULL, NULL, 'Khách báo bận đột xuất.', NULL, '2026-11-03 08:00:00', '2026-11-09 17:48:57'),
('ob-ob12', 'BMT20261029-063', 'owner', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', NULL, 'Ngô Quốc Việt', '0918 300 442', 'quocviet.ngo@gmail.com', '2026-11-01', '18:00', 120, '[\"18:00\", \"19:00\"]', 190000, 380000, 0, NULL, 380000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-10-29 08:00:00', '2026-11-09 17:48:57'),
('ob-ob2', 'BMT20261105-206', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Lê Hoàng Nam', '0905 112 334', 'hoangnam.le@gmail.com', '2026-11-08', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'cancelled', NULL, 'Khung giờ này đã có khách khác giữ sân', NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt và 1 hộp cầu.', NULL, '2026-11-06 08:00:00', '2026-11-16 17:34:12'),
('ob-ob3', 'BMT20261107-118', 'owner', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', NULL, 'Phạm Anh Tuấn', '0977 664 512', 'anhtuan.pham@gmail.com', '2026-11-10', '20:00', 120, '[\"20:00\", \"21:00\"]', 250000, 500000, 0, NULL, 500000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'completed', '2026-11-16 17:28:35', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Trận giao hữu giữa FC Ea Tam và FC Tân Lợi.', NULL, '2026-11-06 08:00:00', '2026-11-16 17:32:13'),
('ob-ob4', 'BMT20261108-091', 'owner', 'c05', 'Sân bóng Ea Tam Sport', 'football', 'Ea Tam', 'https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape', NULL, 'Đỗ Thị Mai', '0938 220 774', 'thimai.do@gmail.com', '2026-11-11', '17:00', 60, '[\"17:00\"]', 160000, 160000, 0, NULL, 160000, 0, NULL, 'cash', 'unpaid', 'Thanh toán tại sân', NULL, 'completed', '2026-11-16 17:31:23', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm công nhân khu Ea Tam, đá sau giờ tan ca.', NULL, '2026-11-07 08:00:00', '2026-11-16 17:32:13'),
('ob-ob5', 'BMT20261106-233', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Trần Thu Hà', '0913 887 265', 'thuha.tran@gmail.com', '2026-11-09', '17:00', 120, '[\"17:00\", \"18:00\"]', 130000, 260000, 0, NULL, 260000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm cầu lông Phố Núi, chơi cố định thứ Sáu.', NULL, '2026-11-04 08:00:00', '2026-11-10 14:30:13'),
('ob-ob6', 'BMT20261109-325', 'owner', 'c10', 'Cầu lông Victory BMT', 'badminton', 'Thành Công', 'https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape', NULL, 'Nguyễn Minh Quân', '0912 345 678', 'minhquan.nguyen@gmail.com', '2026-11-12', '19:00', 60, '[\"19:00\"]', 130000, 130000, 0, NULL, 130000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nhóm 4 người, cần thuê 2 vợt.', NULL, '2026-11-06 08:00:00', '2026-11-13 16:25:05'),
('ob-ob7', 'BMT20261110-147', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Vũ Đức Thành', '0966 431 208', 'ducthanh.vu@gmail.com', '2026-11-13', '18:00', 180, '[\"18:00\", \"19:00\", \"20:00\"]', 220000, 660000, 0, NULL, 660000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Chuyển khoản', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Giải nội bộ công ty, cần kẻ sân và bơm 3 quả bóng.', NULL, '2026-11-05 08:00:00', '2026-11-16 16:36:26'),
('ob-ob8', 'BMT20261102-055', 'owner', 'c01', 'Sân bóng BMT Arena', 'football', 'Tân Lợi', 'https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape', NULL, 'Bùi Văn Khoa', '0912 774 019', 'vankhoa.bui@gmail.com', '2026-11-05', '19:00', 120, '[\"19:00\", \"20:00\"]', 220000, 440000, 0, NULL, 440000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Thanh toán tiền mặt tại quầy, đã thu đủ.', NULL, '2026-11-02 08:00:00', '2026-11-09 17:48:57'),
('ob-ob9', 'BMT20261101-082', 'owner', 'c06', 'Sân bóng Thắng Lợi', 'football', 'Thắng Lợi', 'https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape', NULL, 'Hoàng Nhật Minh', '0904 552 881', 'nhatminh.hoang@gmail.com', '2026-11-04', '17:00', 60, '[\"17:00\"]', 200000, 200000, 0, NULL, 200000, 0, NULL, 'cash', 'paid', 'Đã thu đủ · Tiền mặt', NULL, 'completed', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-01 08:00:00', '2026-11-09 17:48:57');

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
('cat-am-1', 'amenity', 'Bãi giữ xe miễn phí', 'bai-giu-xe', 'Khu vực để xe máy và ô tô có bảo vệ', 'ri-parking-box-line', 1, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-am-2', 'amenity', 'Đèn LED chiếu sáng', 'den-led', 'Hệ thống chiếu sáng tiêu chuẩn thi đấu buổi tối', 'ri-lightbulb-flash-line', 2, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-am-3', 'amenity', 'Phòng thay đồ & tắm', 'phong-thay-do', 'Khu vệ sinh, thay đồ sạch sẽ riêng biệt', 'ri-t-shirt-line', 3, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-am-4', 'amenity', 'Căng tin nước uống', 'cang-tin', 'Phục vụ nước suối, nước tăng lực, khăn lạnh', 'ri-cup-line', 4, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-am-5', 'amenity', 'Wifi miễn phí', 'wifi-mien-phi', 'Phủ sóng wifi tốc độ cao tại khu chờ', 'ri-wifi-line', 5, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-am-6', 'amenity', 'Cho thuê bóng / vợt', 'cho-thue-dung-cu', 'Hỗ trợ thuê bóng thi đấu, áo bib, vợt cầu lông', 'ri-ping-pong-line', 6, 1, '2026-11-18 19:53:53', '2026-11-18 19:53:53'),
('cat-area-1', 'area', 'Tân Lợi', 'tan-loi', 'Phường Tân Lợi, TP. Buôn Ma Thuột', 'ri-map-pin-line', 1, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-2', 'area', 'Tân An', 'tan-an', 'Phường Tân An, TP. Buôn Ma Thuột', 'ri-map-pin-line', 2, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-3', 'area', 'Thắng Lợi', 'thang-loi', 'Phường Thắng Lợi, TP. Buôn Ma Thuột', 'ri-map-pin-line', 3, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-4', 'area', 'Tân Thành', 'tan-thanh', 'Phường Tân Thành, TP. Buôn Ma Thuột', 'ri-map-pin-line', 4, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-5', 'area', 'Hòa Thắng', 'hoa-thang', 'Phường Hòa Thắng, TP. Buôn Ma Thuột', 'ri-map-pin-line', 5, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-6', 'area', 'Ea Tam', 'ea-tam', 'Phường Ea Tam, TP. Buôn Ma Thuột', 'ri-map-pin-line', 6, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-7', 'area', 'Khánh Xuân', 'khanh-xuan', 'Phường Khánh Xuân, TP. Buôn Ma Thuột', 'ri-map-pin-line', 7, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-8', 'area', 'Thành Công', 'thanh-cong', 'Phường Thành Công, TP. Buôn Ma Thuột', 'ri-map-pin-line', 8, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-area-9', 'area', 'Thống Nhất', 'thong-nhat', 'Phường Thống Nhất, TP. Buôn Ma Thuột', 'ri-map-pin-line', 9, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-badminton', 'sport', 'Cầu lông', 'cau-long', 'Sân thảm tiêu chuẩn và sân VIP', 'ri-ping-pong-line', 2, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('cat-football', 'sport', 'Bóng đá', 'bong-da', 'Sân 5, sân 7 và sân 11 người', 'ri-football-line', 1, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57');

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
('ch-261124192713-cd23ea', NULL, 'hpv5fk6phcbbr4sk1omuraa5hi', 'Gia san bong da', 'Chào bạn! Dưới đây là bảng giá chi tiết các sân bóng đá tại TP. Buôn Ma Thuột qua nền tảng **Đặt Sân BMT 24H**:\n\n1. **Sân bóng Hòa Thắng** *(12 Trường Chinh, P. Hòa Thắng)*\n   - Giá thường: 150.000đ/h | Giờ cao điểm: 1', 'gemini', 0, '2026-11-24 19:27:13'),
('ch-261124192802-712cfd', 3, 'b8nrkflc9fqk4av2floaetd57l', 'Sân trống tối nay', 'Dạ, để đặt sân trống tối nay nhanh chóng nhất, bạn vui lòng **gọi trực tiếp Hotline 24/7: 0262 399 8888** nhé! \n\nVì buổi tối là khung giờ cao điểm, các sân thường có lịch thay đổi liên tục. Tổng đài viên sẽ kiểm tra trực tiếp tình trạng trống tại các cơ sở và giữ chỗ ngay cho bạn ạ!', 'gemini', 0, '2026-11-24 19:28:02'),
('ch-261124192839-e5f66b', 3, 'b8nrkflc9fqk4av2floaetd57l', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:28:39'),
('ch-261124192904-de16fd', 3, 'b8nrkflc9fqk4av2floaetd57l', 'Xem giá sân', 'Dạ, dưới đây là bảng giá chi tiết các sân thể thao tại Buôn Ma Thuột do nền tảng **Đặt Sân BMT 24H** cung cấp để bạn dễ dàng lựa chọn:\n\n⚽ **SÂN BÓNG ĐÁ:**\n*   **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h) - Sân 5: 180k • Sân 7: 320k.\n*   **Sân bóng đá Điện Biên** (241 Hà Huy Tập, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h).\n*   **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): 350.000đ/h (Cao điểm: 400.000đ/h) - Sân 7: 350k • Sân 11: 620k.\n*   **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): 150.000đ/h (Cao điểm: 180.000đ/h) - Sân 5: 150k.\n*   **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành): 250.000đ/h (Cao điểm: 300.000đ/h) - Sân 7: 250k.\n*   **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, Ea Tam): 160.000đ/h (Cao điểm: 200.000đ/h) - Sân 5: 160k • Sân 7: 290k.\n*   **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h) - Sân 5: 200k.\n\n🏸 **SÂN CẦU LÔNG:**\n*   **Nhà thi đấu Cầu lông Buôn Ma Thuột** (02 Y Moan, Tân Lợi): 90.000đ/h (Cao điểm: 110.000đ/h). Thuê vợt: 20.000đ.\n*   **Cầu lông Tân An Smash** (61 Nguyễn Công Trứ, Tân An): 70.000đ/h (Cao điểm: 90.000đ/h) • Khung sáng: 60.000đ/h.\n*   **Cầu lông Khánh Xuân** (33 Đinh Tiên Hoàng, Khánh Xuân): 80.000đ/h (Cao điểm: 100.000đ/h).\n*   **Cầu lông Victory BMT** (17 Tôn Đức Thắng, Thành Công): 100.000đ/h (Cao điểm: 130.000đ/h) • Sân VIP: 130.000đ/h.\n*   **Cầu lông Hòa Thắng Arena** (210 Lý Thường Kiệt, Hòa Thắng): 75.000đ/h (Cao điểm: 95.000đ/h) • Combo 3 giờ: 200.000đ.\n\nBạn muốn chọn sân nào để tôi hỗ trợ đặt sân hoặc tư vấn thêm về tiện ích không ạ? Nếu cần giữ sân gấp, bạn có thể gọi ngay Hotline **0262 399 8888** (24/7) nhé!', 'gemini', 0, '2026-11-24 19:29:04'),
('ch-261124193434-7c69c3', NULL, '7lr25eb943grkl5pb33g6che3c', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:34:34'),
('ch-261124193443-486787', NULL, '7c29sql3i6b4pnqh8p6fm330qn', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:34:43'),
('ch-261124193551-bd9c9e', NULL, 'go2oc40ddg4f3uj73o9mno65ct', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:35:51'),
('ch-261124193556-f9f1bd', NULL, 'b0vtq9276ie460bbrptrb0tb8s', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:35:56'),
('ch-261124193633-e28787', NULL, 'tjmlk4ilajssi39cpg5io589qn', 'Gia san bong da', 'Chào bạn, tại TP. Buôn Ma Thuột, nền tảng **Đặt Sân BMT 24H** hiện đang liên kết với các sân bóng đá với mức giá chi tiết như sau:\n\n⚽ **Danh sách & Giá sân bóng đá:**\n1. **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Giờ cao điểm: 240.000đ/h) - Có sân 5 và sân 7.\n2. **Sân bóng đá Điện Biên** (241 Hà Huy Tập, Tân Lợi): 180.000đ/h (Giờ cao điểm: 240.000đ/h).\n3. **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): 350.000đ/h (Giờ cao điểm: 400.000đ/h) - Có sân 7 và sân 11.\n4. **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): 150.000đ/h (Giờ cao điểm: 180.000đ/h) - Sân 5.\n5. **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành): 250.000đ/h (Giờ cao điểm: 300.000đ/h) - Sân 7.\n6. **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, Ea Tam): 160.000đ/h (Giờ cao điểm: 200.000đ/h) - Có sân 5 và sân 7.\n7. **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Giờ cao điểm: 250.000đ/h) - Sân 5.\n\n📌 **Thông tin cần lưu ý khi đặt sân:**\n- **Cọc giữ chỗ:** 30% tổng tiền sân qua chuyển khoản VietQR (thời gian thanh toán: 5 phút sau khi chủ sân duyệt đơn).\n- **Chính sách hủy sân:** Hoàn 100% tiền cọc nếu hủy trước giờ chơi từ 4 giờ trở lên. Trong vòng 4 giờ trước giờ chơi, tính năng hủy online sẽ khóa, vui lòng gọi hotline để được hỗ trợ.\n\nBạn muốn đặt sân nào hoặc ở khu vực nào để mình hỗ trợ giữ sân nhanh chóng nhé! Hoặc bạn có thể gọi ngay **Hotline 24/7: 0262 399 8888**.', 'gemini', 0, '2026-11-24 19:36:33'),
('ch-261124193900-a0db43', NULL, 'vesvkipjgojt05dgr4a2c3q5p0', 'Gia san bong da', 'Chào bạn! Dưới đây là bảng giá các sân bóng đá tại Buôn Ma Thuột do **Đặt Sân BMT 24H** tổng hợp:\n\n* **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi):\n  * Giá: 180.000đ/h (Giờ cao điểm: 240.000đ/h)\n  * Chi tiết: Sân 5: 180.000đ • Sân 7: 320.000đ\n\n* **Sân bóng đá Điện Biên** (241 Hà Huy Tập, Tân Lợi):\n  * Giá: 180.000đ/h (Giờ cao điểm: 240.000đ/h)\n\n* **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An):\n  * Giá: 350.000đ/h (Giờ cao điểm: 400.000đ/h)\n  * Chi tiết: Sân 7: 350.000đ • Sân 11: 620.000đ\n\n* **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng):\n  * Giá: 150.000đ/h (Giờ cao điểm: 180.000đ/h)\n  * Chi tiết: Sân 5: 150.000đ\n\n* **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành):\n  * Giá: 250.000đ/h (Giờ cao điểm: 300.000đ/h)\n  * Chi tiết: Sân 7: 250.000đ\n\n* **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, Ea Tam):\n  * Giá: 160.000đ/h (Giờ cao điểm: 200.000đ/h)\n  * Chi tiết: Sân 5: 160.000đ • Sân 7: 290.000đ\n\n* **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi):\n  * Giá: 200.000đ/h (Giờ cao điểm: 250.000đ/h)\n  * Chi tiết: Sân 5: 200.000đ\n\n---\n📌 **Chính sách đặt và hủy sân:**\n- **Cọc giữ chỗ:** 30% tổng tiền sân qua VietQR trong vòng 5 phút sau khi chủ sân duyệt đơn.\n- **Hủy sân:** Hoàn 100% tiền cọc nếu hủy trước giờ chơi từ 4 giờ trở lên. Dưới 4 giờ, nút hủy online sẽ khóa, vui lòng gọi Hotline để được hỗ trợ.\n\nBạn muốn đặt sân nào hoặc cần tư vấn thêm khu vực nào không? Hãy chọn sân trực tiếp trên website hoặc gọi ngay **Hotline 24/7: 0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-11-24 19:39:00'),
('ch-261124194006-236cf4', 3, 'sess_1795523985272_d3t2', 'Sân trống tối nay', 'Dạ, buổi tối là khung giờ cao điểm nên các sân thường có lịch thay đổi liên tục. \n\nĐể kiểm tra nhanh sân trống chính xác nhất cho tối nay và được giữ chỗ ngay, bạn vui lòng **gọi trực tiếp Hotline 24/7: 0262 399 8888** nhé! Tổng', 'gemini', 0, '2026-11-24 19:40:06'),
('ch-261124194022-f0ce17', 3, 'sess_1795523985272_d3t2', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:40:22'),
('ch-261124195305-7a9e9f', NULL, 'nmejbtvqfsk78ou8ecs17q03cm', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 19:53:05'),
('ch-261124195309-a82bbe', NULL, 'cdopc37ql0l1sd3c628usev979', 'Gia san bong da', 'Chào bạn! Dưới đây là bảng giá chi tiết các sân bóng đá tại TP. Buôn Ma Thuột do **Đặt Sân BMT 24H** tổng hợp:\n\n1. **Sân bóng BMT Arena** *(23 Lê Duẩn, Tân Lợi)*\n   - Giá chuẩn: 180.000đ/h | Giờ cao điểm: 240.000đ/h (Sân 5: 180k, Sân 7: 320k)\n2. **Sân bóng đá Điện Biên** *(241 Hà Huy Tập, Tân Lợi)*\n   - Giá chuẩn: 180.000đ/h | Giờ cao điểm: 240.000đ/h\n3. **Sân bóng FC Đắk Lắk** *(45 Nguyễn Tất Thành, Tân An)*\n   - Giá chuẩn: 350.000đ/h | Giờ cao điểm: 400.000đ/h (Sân 7: 350k, Sân 11: 620k)\n4. **Sân bóng Hòa Thắng** *(12 Trường Chinh, Hòa Thắng)*\n   - Giá chuẩn: 150.000đ/h | Giờ cao điểm: 180.000đ/h (Sân 5: 150k)\n5. **Sân bóng Tân Thành** *(88 Phan Chu Trinh, Tân Thành)*\n   - Giá chuẩn: 250.000đ/h |', 'gemini', 0, '2026-11-24 19:53:09'),
('ch-261124195419-889705', 3, 'sess_1795524849068_0lne', 'Sân trống tối nay', 'Chào bạn, để tư vấn chính xác sân trống cho tối nay tại Buôn Ma Thuột, bạn có thể cho mình biết thêm một chút thông tin được không ạ:\n\n1. Bạn muốn tìm **sân bóng đá** hay **sân cầu lông**?\n2. Bạn muốn chơi ở **khu vực nào** (ví dụ: Tân Lợi, Tân An, Hòa Thắng, Thắng Lợi,...)?\n3. Thời gian cụ thể bạn muốn ra sân là **mấy giờ**?\n\nBạn cũng có thể xem nhanh các sân đang hoạt động tại hệ thống của chúng mình:\n- **Sân bóng đá nổi bật:** *BMT Arena (Tân Lợi), Điện Biên (Tân Lợi), FC Đắk Lắk (Tân An), Hòa Thắng, Tân Thành, Ea Tam Sport, Thắng Lợi...*\n- **Sân cầu lông nổi bật:** *Nhà thi đấu Cầu lông BMT (Tân Lợi), Tân An Smash, Khánh Xuân, Victory BMT (Thành Công), Hòa Thắng Arena...*\n\nHãy phản hồi lại để mình check sân trống giúp bạn ngay nhé! Hoặc bạn có thể gọi trực tiếp Hotline **0262 399 8888** (hỗ trợ 24/7) để đặt sân siêu tốc ạ.', 'gemini', 0, '2026-11-24 19:54:19'),
('ch-261124195441-5c0041', 3, 'sess_1795524849068_0lne', 'Xem giá sân', 'Dưới đây là bảng giá chi tiết các sân bóng đá và sân cầu lông tại TP. Buôn Ma Thuột do **Đặt Sân BMT 24H** cung cấp:\n\n### ⚽ DANH SÁCH SÂN BÓNG ĐÁ\n1. **[Sân bóng BMT', 'gemini', 0, '2026-11-24 19:54:41'),
('ch-261124195513-b580c5', 3, 'sess_1795524849068_0lne', 'Xem giá sân', 'Dưới đây là bảng giá chi tiết các sân thể thao tại TP. Buôn Ma Thuột để bạn dễ dàng lựa chọn:\n\n### ⚽ Sân Bóng Đá\n*   **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): \n    *   Giá: 180.000đ/h (Giờ cao điểm: 240.000đ/h) - Sân 5: 180.000đ | Sân 7: 320.000đ\n*   **Sân bóng đá Điện Biên** (241 Hà Huy Tập, Tân Lợi): \n    *   Giá: 180.000đ/h (Giờ cao điểm: 240.000đ/h)\n*   **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): \n    *   Giá: 350.000đ/h (Giờ cao điểm: 400.000đ/h) - Sân 7: 350.000đ | Sân 11: 620.000đ\n*   **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): \n    *   Giá: 150.000đ/h (Giờ cao điểm: 180.000đ/h) - Sân 5: 150.000đ\n*   **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành): \n    *   Giá: 250.000đ/h (Giờ cao điểm: 300.000đ/h) - Sân 7: 250.000đ\n*   **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, Ea Tam): \n    *   Giá: 160.000đ/h (Giờ cao điểm: 200.000đ/h) - Sân 5: 160.000đ | Sân 7: 290.000đ\n*   **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): \n    *   Giá: 200.000đ/h (Giờ cao điểm: 250.000đ/h) - Sân 5: 200.000đ\n\n---\n\n### 🏸 Sân Cầu Lông\n*   **Nhà thi đấu Cầu lông Buôn Ma Thuột** (02 Y Moan, Tân Lợi): \n    *   Giá: 90.000đ/h (Giờ cao điểm: 110.000đ/h)', 'gemini', 0, '2026-11-24 19:55:13'),
('ch-261124200842-b576fc', NULL, 'lmmsr5h7m4igsfbt1p9pf28gl7', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** (tùy giờ thường hay cao điểm). \n\nDưới đây là 3 sân tiêu biểu:\n• **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n• **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n• **Sân bóng Tân Thành (Tân Thành):** 250.000đ/h (Cao điểm: 300.000đ/h)\n\nBạn muốn đặt sân nào hoặc cần tư vấn thêm khu vực khác không? Hãy gọi ngay Hotline **0262 399 8888** để được hỗ trợ giữ sân nhanh nhất nhé!', 'gemini', 0, '2026-11-24 20:08:42'),
('ch-261124200913-9d457a', 3, 'sess_1795524849068_0lne', 'Sân trống tối nay', 'Mức giá chung tại BMT: Sân bóng đá (150k - 400k/h), Sân cầu lông (75k - 130k/h). \n\nMột số sân tiêu biểu bạn có thể đặt tối nay:\n• **Sân bóng BMT Arena** (Tân Lợi): 180k - 240k/h\n• **Sân bóng FC Đắk Lắk** (Tân An): 350k - 400k/h\n• **Cầu lông Khánh Xuân**: 80k - 100k/h\n• **Cầu lông Victory BMT** (Thành Công): 100k - 130k/h\n\nBạn muốn đặt sân nào? Hãy gọi ngay Hotline **0262 399 8888** để giữ sân nhanh chóng nhé!', 'gemini', 0, '2026-11-24 20:09:13'),
('ch-261124200919-251c76', 3, 'sess_1795524849068_0lne', 'Vòng quay ưu đãi', 'Chào bạn! Chương trình \"Vòng quay ưu đãi\" hiện đang có nhiều phần quà hấp dẫn như voucher giảm giá giờ chơi, nước uống miễn phí và các phần quà thể thao giá trị tại **Đặt Sân BMT 24H**. \n\nBạn hãy truy cập ngay ứng dụng/website của chúng tôi hoặc liên hệ Hotline **0262 399 8888** để tham gia quay thưởng và nhận ưu đãi cho lần đặt sân tiếp theo nhé! Chúc bạn có những trải nghiệm thể thao thật tuyệt vời!', 'gemini', 0, '2026-11-24 20:09:19'),
('ch-261124200925-0d8463', 3, 'sess_1795524849068_0lne', 'Chính sách hủy', 'Chính sách hủy sân của **Đặt Sân BMT 24H** rất linh hoạt:\n- **Hủy trước giờ chơi từ 4 giờ trở lên:** Hoàn 100% tiền cọc.\n- **Dưới 4 giờ trước giờ chơi:** Tính năng hủy online sẽ khóa, vui lòng gọi **Hotline 0262 399 8888** để chủ sân hỗ trợ. \n\nBạn cần hỗ trợ hủy sân nào cứ báo em nhé!', 'gemini', 0, '2026-11-24 20:09:25'),
('ch-261124201843-eff6a3', NULL, '624jbl3po18phv760c3ej7topq', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ - 400.000đ/giờ** tùy sân và khung giờ. \n\nDưới đây là một số sân tiêu biểu:\n• **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n• **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n• **Sân bóng Tân Thành (Tân Thành):** 250.000đ/h (Cao điểm: 300.000đ/h)\n• **Sân bóng FC Đắk Lắk (Tân An):** 350.000đ/h (Cao điểm: 400.000đ/h)\n\nBạn muốn đặt sân nào và vào khung giờ mấy? Hãy liên hệ Hotline **0262 399 8888** để được hỗ trợ giữ sân nhanh nhất nhé!', 'gemini', 0, '2026-11-24 20:18:43'),
('ch-261124203322-2e1e44', NULL, 'vkrj293dg4gfp8fd1n9so3kcsn', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ - 400.000đ/giờ** (tùy khung giờ thường và cao điểm). \n\nDưới đây là một số sân tiêu biểu:\n- **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n- **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n- **Sân bóng Tân Thành (Tân Thành):** 250.000đ/h (Cao điểm: 300.000đ/h)\n- **Sân bóng FC Đắk Lắk (Tân An):** 350.000đ/h (Cao điểm: 400.000đ/h)\n\nBạn muốn đặt sân nào hoặc cần tư vấn thêm khu vực cụ thể không? Hãy gọi ngay Hotline **0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-11-24 20:33:22'),
('ch-261124210509-78fc22', NULL, 'e685rujnn3p3pelmbe973d31c4', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 21:05:09'),
('ch-261124210512-fd284b', NULL, '7go57nnmcvo9l4bljrucoq72d0', 'Gia san bong da', 'Chào anh/chị! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** tùy sân và giờ cao điểm. \n\nDưới đây là 3 sân tiêu biểu:\n• **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n• **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n• **Sân bóng FC Đắk Lắk (Tân An):** 350.000đ/h (Cao điểm: 400.000đ/h)\n\nAnh/chị muốn đặt sân nào hoặc cần tư vấn thêm, vui lòng liên hệ Hotline **0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-11-24 21:05:12'),
('ch-261124214333-43ca9c', NULL, 'pjvoksc6htot9pjas5hl1lk1kl', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 21:43:33'),
('ch-261124214335-daa70c', NULL, 'funlvlsjgijor0g2dve1jga9t5', 'Gia san bong da', 'Chào anh/chị! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ đến 400.000đ/giờ** (tùy giờ thường hay cao điểm). \n\nDưới đây là 3 sân tiêu biểu:\n• **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n• **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n• **Sân bóng Tân Thành (Tân Thành):** 250.000đ/h (Cao điểm: 300.000đ/h)\n\nAnh/chị muốn đặt sân nào hoặc cần tư vấn thêm cứ nhắn em nhé! Hoặc gọi ngay Hotline **0262 399 8888** để được hỗ trợ nhanh ạ.', 'gemini', 0, '2026-11-24 21:43:35'),
('ch-261124220214-242bd3', NULL, 'vhin35gf2jj2ctis95o12lvbrn', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:02:14'),
('ch-261124220303-a5ab2c', NULL, 'ifom3st1qr4q2svkjfmvbg6o71', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:03:03'),
('ch-261124220357-571246', NULL, '7t7il88e8bs5vmsckrdqu2kpcf', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:03:57'),
('ch-261124220449-d7d237', NULL, 'c576g4pos9ohngo6u4160qvciq', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:04:49'),
('ch-261124220544-56765d', NULL, 'nlnbvouvdivjqdb8ngv7a3hvf5', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:05:44'),
('ch-261124220617-440be7', NULL, 'ls9i7fdigkijra87bfblkeuv95', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:06:17'),
('ch-261124220705-61fc4f', NULL, 'blfd3gma4ald5a6aon833r2qdq', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-11-24 22:07:05'),
('ch-261124220911-11c7ef', NULL, 'ntvphj265mdu62bgqo2v019d2j', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** tùy khung giờ (giờ cao điểm sẽ cao hơn một chút). \n\nDưới đây là 3 sân tiêu biểu:\n1. **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n2. **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n3. **Sân bóng FC Đắk Lắk (Tân An):** 350.000đ/h (Cao điểm: 400.000đ/h)\n\nBạn muốn đặt sân nào hoặc cần tư vấn thêm, hãy nhắn lại hoặc gọi ngay **Hotline 0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-11-24 22:09:11'),
('ch-261124221020-0d62cd', 3, 'sess_1795524849068_0lne', 'Xem giá sân', 'Mức giá sân tại Buôn Ma Thuột: \n- **Sân bóng đá:** 150.000đ - 400.000đ/h\n- **Sân cầu lông:** 70.000đ - 130.000đ/h\n\nMột số sân tiêu biểu:\n• **Sân bóng BMT Arena** (Tân Lợi): 180k - 240k/h\n• **Sân bóng FC Đắk Lắk** (Tân An): 350k - 400k/h\n• **Cầu lông Khánh Xuân:** 80k - 100k/h\n• **Cầu lông Victory BMT** (Thành Công): 100k - 130k/h\n\nBạn muốn xem giá chi tiết khu vực hoặc môn nào, hãy nhắn em hoặc gọi Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-11-24 22:10:20'),
('ch-261124221621-21718f', NULL, '1mmfes0sso83l6kd6fl3t1ee3n', 'Gia san bong da', 'Chào anh/chị! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** (tùy giờ thường hay cao điểm). \n\nMột số sân tiêu biểu:\n• **Sân BMT Arena** (Tân Lợi): 180k - 240k/h\n• **Sân FC Đắk Lắk** (Tân An): 350k - 400k/h\n• **Sân Hòa Thắng** (Hòa Thắng): 150k - 180k/h\n• **Sân Tân Thành** (Tân Thành): 250k - 300k/h\n\nAnh/chị muốn đặt sân nào hoặc cần tư vấn khung giờ cụ thể, hãy nhắn em hoặc gọi ngay Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-11-24 22:16:21'),
('ch-261125144833-663673', NULL, 'sess_1795533397616_izjy', 'Sân trống tối nay', 'Chào bạn, để check sân trống tối nay nhanh nhất, bạn muốn đặt **sân bóng đá** hay **sân cầu lông** ở khu vực nào tại BMT? \n\nKhoảng giá chung tại hệ thống:\n- Bóng đá: 150.000đ - 400.000đ/h\n- Cầu lông: 70.000đ - 130.000đ/h\n\nBạn hãy cho mình xin loại môn và khu vực mong muốn nhé, hoặc gọi ngay Hotline **0262 399 8888** để được hỗ trợ giữ sân gấp!', 'gemini', 0, '2026-11-25 14:48:33'),
('ch-261125145105-fb452a', NULL, 'lgvk06e4aceav5f27uke5itg20', 'Gia san bong da', 'Chào anh/chị! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** (tùy giờ thường hay cao điểm). \n\nEm gợi ý 3 sân tiêu biểu:\n1. **Sân bóng Hòa Thắng (Hòa Thắng):** 150k/h (Cao điểm: 180k/h)\n2. **Sân bóng BMT Arena (Tân Lợi):** 180k/h (Cao điểm: 240k/h)\n3. **Sân bóng FC Đắk Lắk (Tân An):** 350k/h (Cao điểm: 400k/h)\n\nAnh/chị muốn đặt sân nào? Cần hỗ trợ nhanh vui lòng gọi Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-11-25 14:51:05'),
('ch-261125154150-3ab50b', NULL, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Tại Buôn Ma Thuột, giá thuê sân như sau:\n- **Sân bóng đá:** 150.000đ - 400.000đ/h (Ví dụ: Sân Hòa Thắng 150k/h, BMT Arena 180k/h, FC Đắk Lắk 350k/h).\n- **Sân cầu lông:** 70.000đ - 130.000đ/h (Ví dụ: Tân An Smash 70k/h, Cầu lông BMT 90k/h, Victory 100k/h).\n\nGiá trên có thể chênh lệch nhẹ vào giờ cao điểm. Bạn muốn đặt sân nào hoặc ở khu vực nào để mình kiểm tra trống lịch nhé! \n\n📞 Hotline hỗ trợ 24/7: **0262 399 8888**.', 'gemini', 0, '2026-11-25 15:41:50'),
('ch-261125154156-88ba3d', NULL, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Dạ, tối nay lượng khách đặt sân tại BMT rất đông nên các khung giờ đẹp (18h - 20h) thường kín nhanh ạ. \n\nBạn muốn tìm **sân bóng đá** hay **sân cầu lông** và ở **khu vực nào** (như Tân Lợi, Tân An, Hòa Thắng...) để mình kiểm tra chính xác sân còn trống cho bạn nhé? \n\nHoặc bạn có thể gọi ngay Hotline **0262 399 8888** để được giữ sân nhanh nhất tối nay nha!', 'gemini', 0, '2026-11-25 15:41:56'),
('ch-261125154400-85a404', NULL, '3v6vnpjs96p5shaj6nh01aghbi', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại BMT dao động từ **150.000đ - 400.000đ/giờ** (tùy giờ thường hay cao điểm). \n\nDưới đây là 3 sân tiêu biểu:\n• **Sân bóng Hòa Thắng (Hòa Thắng):** 150.000đ/h (Cao điểm: 180.000đ/h)\n• **Sân bóng BMT Arena (Tân Lợi):** 180.000đ/h (Cao điểm: 240.000đ/h)\n• **Sân bóng FC Đắk Lắk (Tân An):** 350.000đ/h (Cao điểm: 400.000đ/h)\n\nBạn muốn đặt sân nào? Cần hỗ trợ nhanh, hãy gọi ngay Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-11-25 15:44:00'),
('ch-261125154448-af1b3d', 2, 'sess_1795596278739_hi48', 'Cách đặt sân', 'Để đặt sân tại Đặt Sân BMT 24H, bạn làm theo các bước sau:\n\n1. Chọn sân, ngày và giờ chơi mong muốn.\n2. Sau khi chủ sân duyệt đơn, bạn chuyển khoản cọc 30% tổng tiền sân qua VietQR trong vòng **5 phút** để giữ chỗ.\n3. Nhận thông xác nhận đặt sân thành công.\n\n*Lưu ý:* Hủy sân trước giờ chơi từ 4 giờ trở lên được hoàn 100% tiền cọc. Dưới 4 giờ, nút hủy online sẽ khóa, bạn vui lòng gọi hotline **0262 399 8888** để được hỗ trợ nhanh nhé! Bạn muốn đặt sân nào ở BMT ạ?', 'gemini', 0, '2026-11-25 15:44:48'),
('ch-261125154501-e27f90', 2, 'sess_1795596278739_hi48', 'Vòng quay ưu đãi', 'Dạ hiện tại nền tảng \"Đặt Sân BMT 24H\" chưa tích hợp tính năng Vòng quay ưu đãi. Tuy nhiên, chúng tôi luôn có mức giá tốt nhất cho khách hàng đặt sân thường xuyên và cố định! \n\nBạn muốn tìm sân bóng đá hay sân cầu lông tại Buôn Ma Thuột để mình tư vấn và hỗ trợ giữ chỗ luôn nhé? Cần gấp, bạn cứ gọi Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-11-25 15:45:01'),
('ch-261125155155-16c5c1', NULL, 'qonoomb7m1vdj26l3ki8vnlfmd', 'Gia san bong da', 'Giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ - 400.000đ/giờ** (tùy khung giờ thường hay giờ cao điểm). \n\nDưới đây là một số cụm sân tiêu biểu:\n• **Sân bóng Thắng Lợi** (15 Mai Hắc Đế): 200.000đ - 250.000đ/h | 05:00-23:00 (4.9★)\n• **Sân bóng BMT Arena** (23 Lê Duẩn): 180.000đ - 240.000đ/h | 05:00-23:00 (4.8★)\n• **Sân bóng Tân Thành** (88 Phan Chu Trinh): 250.000đ - 300.000đ/h | 06:00-23:00 (4.6★)\n• **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành): 350.000đ - 400.000đ/h | 06:00-22:30 (4.7★)\n\nHôm nay các sân vẫn còn nhiều khung giờ trống. Bạn có muốn đặt sân hoặc cần tư vấn mã giảm giá không? Hãy liên hệ Hotline **0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-11-25 15:51:55'),
('ch-261125155336-0db3d3', 2, 'sess_1795596278739_hi48', 'Vòng quay ưu đãi', 'Dạ, tính năng **Vòng quay ưu đãi** đã có sẵn trên website tại mục **Ưu đãi → Vòng quay ưu đãi** rồi ạ! \n\n* **Thể lệ:** Khách hàng đã đăng nhập được quay miễn phí **1 lượt mỗi 48 giờ**.\n* **Phần thưởng hấp dẫn:** QUAY10 (Giảm 10%), QUAY20K, QUAY50K, NUOCFREE (Nước suối miễn phí), QUAY15 và THEM30P. Mã trúng thưởng sẽ tự động lưu vào **Tài khoản → Ví voucher** trong 48 giờ.\n\nNgoài ra, bạn cũng có thể săn ngay các mã đang hot như `CHAOMUNG` (Giảm 15%) hay `GIOVANG` (Giảm 20% buổi sáng). \n\nBạn hãy ghé mục **Ưu đãi** trên website để trải nghiệm ngay hoặc liên hệ Hotline **0262 399 8888** nếu cần hỗ trợ đặt sân nhé!', 'gemini', 0, '2026-11-25 15:53:36'),
('ch-261125155414-34ff30', 2, 'sess_1795596278739_hi48', 'Chính sách hủy', 'Chính sách hủy sân tại Đặt Sân BMT 24H như sau:\n\n* **Hoàn 100% tiền cọc:** Khi bạn hủy sân trước giờ chơi từ **4 giờ trở lên**.\n* **Dưới 4 giờ trước giờ chơi:** Tính năng hủy online sẽ tự động khóa. Bạn vui lòng liên hệ trực tiếp Hotline **0262 399 8888** để được chủ sân hỗ trợ.\n\nBạn cần tư vấn hoặc đặt sân nào tại Buôn Ma Thuột cứ nhắn mình nhé!', 'gemini', 0, '2026-11-25 15:54:14'),
('ch-261202172510-972570', NULL, 'sde8o8mn9pgftq17hg13sjdhhp', 'Gia san bong da', 'Mức giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ đến 400.000đ/giờ** (tùy thuộc vào khung giờ thường hay giờ cao điểm). \n\nDưới đây là một số sân tiêu biểu:\n*   **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h)\n*   **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): 350.000đ/h (Cao điểm: 400.000đ/h)\n*   **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h)\n*   **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): 150.000đ/h (Cao điểm: 180.000đ/h)\n\nMời bạn truy cập mục **Tìm sân** trên website để chọn giờ và đặt sân, hoặc gọi Hotline **0262 399 8888** để được hỗ trợ nhanh nhất nhé!', 'gemini', 0, '2026-12-02 17:25:10'),
('ch-261204170502-a58b37', NULL, 'jhqrheps4h2005qbuprabqaoth', 'Gia san bong da', 'Chào bạn! Khoảng giá sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ - 400.000đ/giờ** tùy khung giờ (thường và cao điểm). \n\nDưới đây là một số cụm sân bóng tiêu biểu:\n* **Sân bóng Thắng Lợi** (15 Mai Hắc Đế): 200.000đ/h (Cao điểm: 250.000đ/h) | ⭐ 4.9\n* **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h) | ⭐ 4.8\n* **Sân bóng Tân Thành** (88 Phan Chu Trinh): 250.000đ/h (Cao điểm: 300.000đ/h) | ⭐ 4.6\n* **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành): 350.000đ/h (Cao điểm: 400.000đ/h) | ⭐ 4.7 *(Lưu ý: Khung giờ 19:00 tối nay đã có lịch)*\n\nBạn muốn đặt sân nào? Hãy chọn sân hoặc liên hệ Hotline **0262 399 8888** để được hỗ trợ nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:05:02'),
('ch-261204170620-eb9d03', NULL, '4661tpclmem1i8qcsvo0c2g6ef', 'Gia san bong da', 'Giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ đến 400.000đ/giờ** (tùy khung giờ thường hoặc cao điểm). \n\nDưới đây là một số sân tiêu biểu:\n* **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h)\n* **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): 350.000đ/h (Cao điểm: 400.000đ/h)\n* **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h)\n* **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): 150.000đ/h (Cao điểm: 180.000đ/h)\n\nMời bạn chọn sân và tiến hành đặt lịch trực tiếp trên website, hoặc gọi ngay Hotline **0262 399 8888** để được hỗ trợ giữ sân nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:06:20'),
('ch-261204171031-ef3e6f', 3, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:10:31'),
('ch-261204171146-d5027a', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:11:46'),
('ch-261204171222-f23a6c', 3, 'sess_1795596103347_76wm', 'Cách đặt sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:12:22'),
('ch-261204171232-2e9cb4', 3, 'sess_1795596103347_76wm', 'Vòng quay ưu đãi', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Website đã tích hợp Vòng quay ưu đãi tại mục Ưu đãi (/uu-dai#vong-quay): bạn có thể quay 1 lượt mỗi tuần khi đăng nhập để nhận voucher giảm giá (QUAY10, QUAY20K, QUAY50K, NUOCFREE...) lưu thẳng vào Ví voucher. Các mã nổi bật đang chạy: TANG20K, GIOVANG, BMT30K, CUOITUAN. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:12:32'),
('ch-261204171342-35e002', 3, 'sess_1795596103347_76wm', 'Vòng quay ưu đãi', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Website đã tích hợp Vòng quay ưu đãi tại mục Ưu đãi (/uu-dai#vong-quay): bạn có thể quay 1 lượt mỗi tuần khi đăng nhập để nhận voucher giảm giá (QUAY10, QUAY20K, QUAY50K, NUOCFREE...) lưu thẳng vào Ví voucher. Các mã nổi bật đang chạy: TANG20K, GIOVANG, BMT30K, CUOITUAN. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:13:42'),
('ch-261204173505-7d3d68', 3, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:35:05'),
('ch-261204173514-18c8f0', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:35:14'),
('ch-261204173715-3d891f', 3, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:37:15'),
('ch-261204173732-743495', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:37:32'),
('ch-261204173900-9bcafb', NULL, '2rftf4cqp15vkh5ua5uejbsr7h', 'Gia san bong da', 'Giá sân bóng đá tại BMT 24H: 150.000đ - 400.000đ/h; giờ cao điểm cao hơn. Gợi ý:\n\n• Hòa Thắng: 150.000đ/h, cao điểm 180.000đ/h.  \n• BMT Arena: 180.000đ/h, cao điểm 240.000đ/h.  \n• Thắng Lợi: 200.000đ/h, cao điểm 250.000đ/h.  \n• FC Đắk Lắk: 350.000đ/h, cao điểm 400.000đ/h.\n\nNếu cần cầu lông: 70.000đ - 130.000đ/h. Mời bạn đặt sân Buôn Ma Thuột ngay hoặc liên hệ Hotline 0262 399 8888.', 'deepseek', 0, '2026-12-04 17:39:00'),
('ch-261204173933-39ac62', NULL, '9soil9tcngg7ra80nopgtomp60', 'Gia san bong da', 'Giá sân bóng đá tại Buôn Ma Thuột: 150.000đ - 400.000đ/h, giờ cao điểm cao hơn.\n\nGợi ý:\n- Hòa Thắng: 150.000đ/h, cao điểm 180.000đ/h\n- BMT Arena: 180.000đ/h, cao điểm 240.000đ/h\n- Thắng Lợi: 200.000đ/h, cao điểm 250.000đ/h, 4.9★\n- FC Đắk Lắk: 350.000đ/h, cao điểm 400.000đ/h\n\nAnh/chị mở mục Tìm sân để chọn khung giờ và đặt ngay. Cần hỗ trợ gọi Hotline 0262 399 8888.', 'deepseek', 0, '2026-12-04 17:39:33'),
('ch-261204174148-8ad8c1', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Tối nay 04/12/2026: FC Đắk Lắk đã có lịch lúc 19:00; các khung còn lại và sân khác vẫn mở đặt trên web. Giá: bóng đá 150.000-400.000đ/h, cầu lông 70.000-130.000đ/h. Xem mục Tìm sân/Bản đồ sân; gợi ý BMT Arena, Điện Biên, Thắng Lợi, Victory BMT. Mời bấm nút gợi ý để đặt sân hoặc gọi Hotline 0262 399 8888.', 'deepseek', 0, '2026-12-04 17:41:48'),
('ch-261204174458-5afbea', NULL, 'vct0i2qua0ik604gv0rgvt6ovc', 'Gia san bong da', 'Giá sân bóng đá tại BMT 24H: 150.000đ–400.000đ/h, tùy sân và khung giờ. Một số sân tiêu biểu: Sân bóng Hòa Thắng 150.000đ/h, Sân bóng Ea Tam Sport 160.000đ/h, Sân bóng BMT Arena 180.000đ/h, Sân bóng FC Đắk Lắk 350.000đ/h. Giờ cao điểm có thể cao hơn. Bạn muốn đặt sân lúc nào? Gọi Hotline 0262 399 8888 để được giữ chỗ nhanh.', 'deepseek', 0, '2026-12-04 17:44:58'),
('ch-261204174554-27ce6e', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Tối nay 04/12/2026: FC Đắk Lắk bận lúc 19:00. Các sân/khung khác vẫn trống để đặt. Giá bóng đá 150.000-400.000đ/h; cầu lông 70.000-130.000đ/h. Gợi ý: BMT Arena, Điện Biên, Thắng Lợi, Victory BMT. Vào /tim-san hoặc /ban-do để chọn sân. Đặt ngay hoặc gọi Hotline 0262 399 8888.', 'deepseek', 0, '2026-12-04 17:45:54'),
('ch-261204174613-8f08e1', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:46:13'),
('ch-261204174714-1ab509', 3, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bảng giá tham khảo tại Buôn Ma Thuột: Sân bóng đá mini 5-7 người dao động 150.000đ - 400.000đ/giờ; Sân cầu lông tiêu chuẩn dao động 65.000đ - 130.000đ/giờ tùy khung giờ. Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:47:14'),
('ch-261204174737-ad6634', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Tối nay (04/12/2026), các sân thể thao tại TP. Buôn Ma Thuột hầu hết vẫn trống, ngoại trừ Sân bóng FC Đắk Lắk bận lúc 19:00. Bạn có thể thoải mái chọn các sân khác như Sân bóng BMT Arena, Sân bóng Thắng Lợi, Nhà thi đấu Cầu lông Buôn Ma Thuột,... \n\nMời bạn truy cập mục Tìm sân trên website hoặc gọi ngay Hotline **0262 399 8888** để giữ chỗ sân ưng ý ngay nhé!', 'gemini', 0, '2026-12-04 17:47:37'),
('ch-261204174924-e34b8a', NULL, 'eab681vghq74nu77jupojr447k', 'Gia san bong da', 'Dạ, giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ đến 400.000đ/giờ** (tùy khung giờ thường hay giờ cao điểm). \n\nDưới đây là một số cụm sân bóng đá tiêu biểu:\n• **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h) | 05:00-23:00\n• **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h) | 05:00-23:00\n• **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành): 250.000đ/h (Cao điểm: 300.000đ/h) | 06:00-23:00\n• **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): 350.000đ/h (Cao điểm: 400.000đ/h) | 06:00-22:30\n\nMời bạn chọn sân và đặt lịch ngay trên website, hoặc gọi Hotline **0262 399 8888** để được hỗ trợ nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:49:24'),
('ch-261204175041-76e9d3', 3, 'sess_1795596103347_76wm', 'Vòng quay ưu đãi', 'Chào bạn! Tính năng **Vòng quay ưu đãi** đã có sẵn trên hệ thống tại mục **Ưu đãi → Vòng quay ưu đãi**. \n\nKhách hàng đã đăng nhập được quay miễn phí 1 lượt mỗi tuần (7 ngày/lượt). Các phần thưởng hấp dẫn gồm:\n- **QUAY10**: Giảm 10% đơn từ 100k\n- **QUAY20K**: Voucher 20.000đ\n- **NUOCFREE**: Tặng 2 chai nước suối\n- **QUAY15**: Giảm 15% giờ vàng (05:00-16:00)\n- **QUAY50K**: Voucher VIP 50.000đ đơn từ 300k\n- **THEM30P**: Tặng 30 phút chơi thêm\n\nMã trúng thưởng sẽ tự động lưu vào **Tài khoản → Ví voucher** với thời hạn sử dụng trong 48 giờ. \n\nMời bạn truy cập website để tham gia quay ngay hoặc liên hệ Hotline **0262 399 8888** để được hỗ trợ chi tiết nhé!', 'gemini', 0, '2026-12-04 17:50:41'),
('ch-261204175045-c20d50', 3, 'sess_1795596103347_76wm', 'Chính sách hủy', 'Chào bạn! Chính sách hủy sân của **Đặt Sân BMT 24H** như sau:\n\n- **Hoàn 100% tiền cọc** khi bạn hủy sân trước giờ chơi từ **4 giờ trở lên**.\n- Dưới 4 giờ trước giờ chơi, tính năng hủy online sẽ tự động khóa. Bạn vui lòng liên hệ trực tiếp qua **Hotline 0262 399 8888** để được chủ sân hỗ trợ xử lý.\n\nMời bạn tiếp tục đặt sân hoặc liên hệ hotline nếu cần hỗ trợ thêm nhé!', 'gemini', 0, '2026-12-04 17:50:45'),
('ch-261204175050-268304', 3, 'sess_1795596103347_76wm', 'Xem giá sân', 'Chào bạn! Khoảng giá thuê sân thực tế tại Buôn Ma Thuột như sau:\n- **Sân bóng đá:** 150.000đ - 400.000đ/giờ (Ví dụ: Sân Hòa Thắng 150k-180k/h, BMT Arena 180k-240k/h, FC Đắk Lắk 350k-400k/h).\n- **Sân cầu lông:** 70.000đ - 130.000đ/giờ (Ví dụ: Cầu lông Tân An Smash 70k-90k/h, Nhà thi đấu Cầu lông BMT 90k-110k/h, Victory BMT 100k-130k/h).\n\nMời bạn truy cập mục **Tìm sân** trên website hoặc gọi ngay Hotline **0262 399 8888** để chọn sân và xem giá chi tiết theo khung giờ nhé!', 'gemini', 0, '2026-12-04 17:50:50'),
('ch-261204175109-50b455', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hôm nay (04/12/2026), các sân tại Buôn Ma Thuột phần lớn vẫn còn trống các khung giờ. \n\nLưu ý nhỏ là **Sân bóng FC Đắk Lắk** đã kín lịch khung **19:00**, còn lại các khung giờ khác và toàn bộ 12 cụm sân khác đều đang mở cửa nhận đặt lịch trực tiếp. \n\nBạn muốn đặt sân bóng đá hay cầu lông và vào khung giờ nào để tôi kiểm tra và hỗ trợ giữ sân nhanh chóng? Hoặc bạn có thể gọi ngay Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-12-04 17:51:09'),
('ch-261204175353-4de865', 3, 'sess_1795596103347_76wm', 'Sân trống tối nay', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 17:53:53'),
('ch-261204175432-4ac0da', NULL, '3acv876a68qhmglrah3oq1rsjt', 'Gia san bong da', 'Chào bạn! Giá thuê sân bóng đá tại Buôn Ma Thuột dao động từ **150.000đ đến 400.000đ/giờ** (tùy thuộc vào khung giờ thường hay giờ cao điểm và từng cụm sân). \n\nHệ thống hiện có nhiều sân chất lượng như BMT Arena, Điện Biên, FC Đắk Lắk, Thắng Lợi,... đang mở cửa đón khách mỗi ngày.\n\nMời bạn ghé mục **Tìm sân** trên website để chọn sân phù hợp hoặc liên hệ Hotline **0262 399 8888** để được hỗ trợ đặt sân nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:54:32'),
('ch-261204175510-bbcbf5', 3, 'sess_1796381637296_d7y3', 'Sân trống tối nay', 'Hệ thống hiện có nhiều khung giờ trống tối nay tại các cụm sân bóng đá (150.000đ - 400.000đ/h) và cầu lông (70.000đ - 130.000đ/h) trên toàn TP. Buôn Ma Thuột. *(Riêng sân bóng FC Đắk Lắk đã kín lịch lúc 19:00).*\n\nMời bạn truy cập mục **Tìm sân** để chọn sân phù hợp hoặc liên hệ Hotline **0262 399 8888** để được hỗ trợ giữ sân nhanh nhất nhé!', 'gemini', 0, '2026-12-04 17:55:10'),
('ch-261204175801-21302d', NULL, 'am5jnocgcj4t2ituka5pms2llq', 'Gia san bong da', 'Chào bạn! Dưới đây là thông tin chi tiết về giá sân bóng đá tại khu vực TP. Buôn Ma Thuột để bạn dễ dàng lựa chọn:\n\n- Khoảng giá chung: Sân bóng đá dao động từ **150.000đ - 400.000đ/giờ** tùy thuộc vào khung giờ và cụm sân.\n\nMột số sân bóng tiêu biểu đang còn trống khung giờ tối nay (04/12/2026):\n- **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): **150.000đ/h** (Cao điểm: 180.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): **160.000đ/h** (Cao điểm: 200.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): **200.000đ/h** (Cao điểm: 250.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): **250.000đ/h** (Cao điểm: 300.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): **350.000đ/h** (Cao điểm: 400.000đ/h). Trống tối nay: 18:00, 20:00, 21:00.\n\nBạn có thể ghé mục Ưu đãi trên website để săn mã giảm giá hoặc tham gia Vòng quay ưu đãi nhận voucher trước khi đặt lịch. Mời bạn chọn sân và đặt lịch ngay hoặc gọi Hotline **0262 399 8888** để được hỗ trợ nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:58:01'),
('ch-261204175836-38d43b', 3, 'sess_1796381637296_d7y3', 'Xem giá sân', 'Chào bạn, hiện tại bảng giá dịch vụ tại các cụm sân trên hệ thống Đặt Sân BMT 24H được chia theo từng bộ môn như sau:\n\n- **Sân bóng đá:** Mức giá dao động từ **150.000đ đến 400.000đ/giờ** (tùy khung giờ thường hoặc cao điểm). Ví dụ:\n  - **Sân bóng Hòa Thắng:** 150.000đ/h (Cao điểm: 180.000đ/h)\n  - **Sân bóng BMT Arena:** 180.000đ/h (Cao điểm: 240.000đ/h)\n  - **Sân bóng Thắng Lợi:** 200.000đ/h (Cao điểm: 250.000đ/h)\n  - **Sân bóng Tân Thành:** 250.000đ/h (Cao điểm: 300.000đ/h)\n  - **Sân bóng FC Đắk Lắk:** 350.000đ/h (Cao điểm: 400.000đ/h)\n\n- **Sân cầu lông:** Mức giá dao động từ **70.000đ đến 130.000đ/giờ**. Ví dụ:\n  - **Cầu lông Tân An Smash:** 70.000đ/h (Cao điểm: 90.000đ/h)\n  - **Cầu lông Hòa Thắng Arena:** 75.000đ/h (Cao điểm: 95.000đ/h)\n  - **Cầu lông Khánh Xuân:** 80.000đ/h (Cao điểm: 100.000đ/h)\n  - **Nhà thi đấu Cầu lông Buôn Ma Thuột:** 90.000đ/h (Cao điểm: 110.000đ/h)\n  - **Cầu lông Victory BMT:** 100.000đ/h (Cao điểm: 130.000đ/h)\n\nBạn có thể ghé mục **Ưu đãi** trên website để săn mã giảm giá (như GIOVANG, TANG20K, CHAOMUNG) trước khi đặt sân để tiết kiệm chi phí nhé. \n\nMời bạn chọn sân phù hợp hoặc liên hệ Hotline **0262 399 8888** để được tư vấn và giữ chỗ ngay!', 'gemini', 0, '2026-12-04 17:58:36'),
('ch-261204175848-2b3300', 3, 'sess_1796381637296_d7y3', 'Sân trống tối nay', 'Chào bạn, hệ thống Đặt Sân BMT 24H hiện có các khung giờ trống tối nay (18:00, 19:00, 20:00, 21:00) tại các cụm sân trên địa bàn TP. Buôn Ma Thuột:\n\n- **Sân bóng Hòa Thắng** (12 Trường Chinh): 150.000đ/h (Cao điểm: 180.000đ/h) — Trống đủ khung giờ tối nay.\n- **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h) — Trống đủ khung giờ tối nay.\n- **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h) — Trống đủ khung giờ tối nay.\n- **Cầu lông Tân An Smash** (61 Nguyễn Công Trứ, Tân An): 70.000đ/h (Cao điểm: 90.000đ/h) — Trống đủ khung giờ tối nay.\n- **Cầu lông Khánh Xuân** (33 Đinh Tiên Hoàng, Khánh Xuân): 80.000đ/h (Cao điểm: 100.000đ/h) — Trống đủ khung giờ tối nay.\n- **Nhà thi đấu Cầu lông Buôn Ma Thuột** (02 Y Moan, Tân Lợi): 90.000đ/h (Cao điểm: 110.000đ/h) — Trống đủ khung giờ tối nay.\n\nLưu ý chính sách cọc giữ chỗ: Chuyển khoản 30% tiền sân qua VietQR trong vòng 15 phút sau khi hệ thống/chủ sân xác nhận. Hủy sân trước giờ chơi từ 4 tiếng trở lên được hoàn 100% tiền cọc.\n\nMời bạn truy cập mục **Tìm sân** trên website để chọn sân ưng ý hoặc gọi ngay Hotline **0262 399 8888** để được hỗ trợ giữ chỗ nhanh chóng nhé!', 'gemini', 0, '2026-12-04 17:58:48'),
('ch-261204180350-56dfe3', NULL, '6rafv8kbd2lbpps2c2as4ub1kb', 'Gia san bong da', 'Chào bạn! Hiện tại Trợ lý AI đang hoạt động ở chế độ giải đáp cơ bản (bị kết nối gián đoạn). Bạn có thể tra cứu nhanh danh sách sân, bảng giá và đặt sân trực tiếp tại website, hoặc liên hệ Hotline 0262 399 8888 để được hỗ trợ nhanh nhất 24/7 nhé!', 'offline', 1, '2026-12-04 18:03:50'),
('ch-261204180356-bd9b0c', NULL, '6tjkfr880da39f95ug2pv64ljc', 'Gia san bong da', 'Chào bạn, hệ thống **Đặt Sân BMT 24H** xin gửi thông tin chi tiết về giá và danh sách sân bóng đá tại khu vực TP. Buôn Ma Thuột như sau:\n\n- **Khoảng giá chung:** Giá thuê sân bóng đá dao động từ **150.000đ đến 400.000đ/giờ** tùy thuộc vào khung giờ thường hay giờ cao điểm.\n- **Danh sách sân bóng đá tiêu biểu (sắp xếp theo mức giá):**\n  - **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): 150.000đ/h (Cao điểm: 180.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): 160.000đ/h (Cao điểm: 200.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng đá Điện Biên** (241 Hà Huy Tập): 180.000đ/h (Cao điểm: 240.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): 200.000đ/h (Cao điểm: 250.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): 250.000đ/h (Cao điểm: 300.000đ/h) — Trống tối nay: 19:00, 20:00, 21:00\n  - **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): 350.000đ/h (Cao điểm: 400.000đ/h) — Trống tối nay: 20:00, 21:00\n\nMời bạn chọn sân ưng ý và liên hệ ngay với chúng tôi hoặc gọi **Hotline 0262 399 8888** để được giữ chỗ nhanh chóng!', 'gemini', 0, '2026-12-04 18:03:56');
INSERT INTO `chatbot_history` (`id`, `user_id`, `session_id`, `user_message`, `bot_reply`, `provider`, `is_fallback`, `created_at`) VALUES
('ch-261205141548-d585e7', NULL, 'hmp8e6ml473q2eeue171t4k0hr', 'Gia san bong da', 'Chào bạn! Dưới đây là thông tin chi tiết về giá và khung giờ trống tối nay cho các sân bóng đá tại Buôn Ma Thuột:\n\n- Khoảng giá tham khảo: Từ **150.000đ đến 400.000đ/giờ** (giá có thể tăng vào giờ cao điểm).\n- Khung giờ trống tối nay (05/12/2026): Hầu hết các sân đều đang trống các khung giờ **17:00, 18:00, 19:00, 20:00, 21:00**.\n\nChi tiết các sân bóng đá tiêu biểu:\n- **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): **150.000đ/h** (Cao điểm: 180.000đ/h).\n- **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): **160.000đ/h** (Cao điểm: 200.000đ/h).\n- **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h).\n- **Sân bóng đá Điện Biên** (241 Hà Huy Tập): **180.000đ/h** (Cao điểm: 240.000đ/h).\n- **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): **200.000đ/h** (Cao điểm: 250.000đ/h).\n- **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): **250.000đ/h** (Cao điểm: 300.000đ/h).\n- **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): **350.000đ/h** (Cao điểm: 400.000đ/h).\n\nBạn có thể ghé mục **Ưu đãi** trên website để săn các mã giảm giá như `GIOVANG` hoặc `CHAOMUNG` trước khi đặt sân. Mời bạn chọn sân và liên hệ Hotline **0262 399 8888** để giữ sân ngay nhé!', 'gemini', 0, '2026-12-05 14:15:48'),
('ch-261205173357-2fe2fb', 20, 'sess_1796463373939_2c78', 'Xem giá sân', 'Dạ, bảng giá các sân thể thao tại TP. Buôn Ma Thuột trên hệ thống Đặt Sân BMT 24H cụ thể như sau:\n\n- **Sân bóng đá (Dao động từ 150.000đ - 400.000đ/h):**\n  - **Sân bóng Hòa Thắng:** 12 Trường Chinh, P. Hòa Thắng | Giá: 150.000đ/h (Cao điểm: 180.000đ/h)\n  - **Sân bóng Ea Tam Sport:** 102 Nguyễn Văn Cừ, P. Ea Tam | Giá: 160.000đ/h (Cao điểm: 200.000đ/h)\n  - **Sân bóng BMT Arena:** 23 Lê Duẩn, P. Tân Lợi | Giá: 180.000đ/h (Cao điểm: 240.000đ/h)\n  - **Sân bóng đá Điện Biên:** 241 Hà Huy Tập | Giá: 180.000đ/h (Cao điểm: 240.000đ/h)\n  - **Sân bóng Thắng Lợi:** 15 Mai Hắc Đế, P. Thắng Lợi | Giá: 200.000đ/h (Cao điểm: 250.000đ/h)\n\n- **Sân cầu lông (Dao động từ 70.000đ - 130.000đ/h):**\n  - **Cầu lông Tân An Smash:** 61 Nguyễn Công Trứ, P. Tân An | Giá: 70.000đ/h (Cao điểm: 90.000đ/h)\n  - **Cầu lông Hòa Thắng Arena:** 210 Lý Thường Kiệt, P. Hòa Thắng | Giá: 75.000đ/h (Cao điểm: 95.000đ/h)\n  - **Cầu lông Khánh Xuân:** 33 Đinh Tiên Hoàng, P. Khánh Xuân | Giá: 80.000đ/h (Cao điểm: 100.000đ/h)\n  - **Nhà thi đấu Cầu lông Buôn Ma Thuột:** 02 Y Moan, P. Tân Lợi | Giá: 90.000đ/h (Cao điểm: 110.000đ/h)\n  - **Cầu lông Victory BMT:** 17 Tôn Đức Thắng, P. Thành Công | Giá: 100.000đ/h (Cao điểm: 130.000đ/h)\n\nCác sân trên đều đang có khung giờ trống tối nay (18:00, 19:00, 20:00, 21:00). Bạn có thể vào mục Tìm sân hoặc Bản đồ sân để xem chi tiết. \n\nMời bạn chọn sân và liên hệ Hotline **0262 399 8888** hoặc đặt trực tiếp trên website để giữ chỗ nhé!', 'gemini', 0, '2026-12-05 17:33:57'),
('ch-261205173423-c0a8e0', 20, 'sess_1796463373939_2c78', 'Sân trống tối nay', 'Dạ, danh sách các sân thể thao đang còn khung giờ trống tối nay (18:00, 19:00, 20:00, 21:00) trên hệ thống như sau:\n\n- **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): 150.000đ/h (Cao điểm: 180.000đ/h)\n- **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): 160.000đ/h (Cao điểm: 200.000đ/h)\n- **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): 180.000đ/h (Cao điểm: 240.000đ/h)\n- **Sân bóng đá Điện Biên** (241 Hà Huy Tập): 180.000đ/h (Cao điểm: 240.000đ/h)\n- **Cầu lông Tân An Smash** (61 Nguyễn Công Trứ, P. Tân An): 70.000đ/h (Cao điểm: 90.000đ/h)\n- **Cầu lông Hòa Thắng Arena** (210 Lý Thường Kiệt, P. Hòa Thắng): 75.000đ/h (Cao điểm: 95.000đ/h)\n- **Cầu lông Khánh Xuân** (33 Đinh Tiên Hoàng, P. Khánh Xuân): 80.000đ/h (Cao điểm: 100.000đ/h)\n- **Nhà thi đấu Cầu lông Buôn Ma Thuột** (02 Y Moan, P. Tân Lợi): 90.000đ/h (Cao điểm: 110.000đ/h)\n\nChính sách cọc giữ chỗ là 30% qua VietQR trong vòng 15 phút. Bạn có thể ghé mục Săn mã giảm giá hoặc Vòng quay ưu đãi để lấy mã giảm trước khi đặt.\n\nMời bạn chọn sân ưng ý và liên hệ Hotline **0262 399 8888** hoặc đặt trực tiếp trên website để giữ chỗ nhé!', 'gemini', 0, '2026-12-05 17:34:23'),
('ch-261205173935-a1dbf3', NULL, 'od81sr78pkqlpmm0ppe76eplbf', 'Gia san bong da', 'Chào bạn, nền tảng **Đặt Sân BMT 24H** xin gửi thông tin chi tiết về giá và danh sách các sân bóng đá tại TP. Buôn Ma Thuột như sau:\n\n- **Khoảng giá chung:** Giá thuê sân bóng đá dao động từ **150.000đ đến 400.000đ/giờ** tùy thuộc vào khung giờ (giờ cao điểm áp dụng mức giá cao hơn). \n- **Danh sách các sân bóng tiêu biểu (Tối nay đều còn trống các khung giờ 18:00, 19:00, 20:00, 21:00):**\n  - **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): **150.000đ/h** (Cao điểm: 180.000đ/h) | Đánh giá: 4.5★\n  - **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): **160.000đ/h** (Cao điểm: 200.000đ/h) | Đánh giá: 4.4★\n  - **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h) | Đánh giá: 4.8★\n  - **Sân bóng đá Điện Biên** (241 Hà Huy Tập, P. Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h)\n  - **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): **200.000đ/h** (Cao điểm: 250.000đ/h) | Đánh giá: 4.9★\n  - **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): **250.000đ/h** (Cao điểm: 300.000đ/h) | Đánh giá: 4.6★\n  - **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): **350.000đ/h** (Cao điểm: 400.000đ/h) | Đánh giá: 4.7★\n\nMời bạn chọn sân và giờ phù hợp để đặt lịch. Nếu cần hỗ trợ nhanh, vui lòng liên hệ Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-12-05 17:39:35'),
('ch-261205173938-d3fe5b', NULL, 'mgdeajemmqh04bta7gloipb3fg', 'Gia san bong da', 'Chào bạn, nền tảng **Đặt Sân BMT 24H** xin gửi thông tin chi tiết về giá và danh sách các sân bóng đá tại TP. Buôn Ma Thuột để bạn dễ dàng lựa chọn:\n\n- **Khoảng giá chung**: Sân bóng đá dao động từ **150.000đ - 400.000đ/giờ** tùy thuộc vào khung giờ thường hay giờ cao điểm.\n- **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): Giá **150.000đ/h** (Cao điểm: 180.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): Giá **160.000đ/h** (Cao điểm: 200.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): Giá **180.000đ/h** (Cao điểm: 240.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng đá Điện Biên** (241 Hà Huy Tập, P. Tân Lợi): Giá **180.000đ/h** (Cao điểm: 240.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): Giá **200.000đ/h** (Cao điểm: 250.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): Giá **250.000đ/h** (Cao điểm: 300.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n- **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): Giá **350.000đ/h** (Cao điểm: 400.000đ/h). Trống tối nay: 18:00, 19:00, 20:00, 21:00.\n\nBạn có thể ghé mục **Ưu đãi** trên website để săn các mã giảm giá hấp dẫn trước khi đặt lịch. Mời bạn tiến hành đặt sân hoặc gọi ngay **Hotline 0262 399 8888** để được hỗ trợ nhanh chóng!', 'gemini', 0, '2026-12-05 17:39:38'),
('ch-261205174051-af512b', NULL, 'f371m7v2c3fri1jm06sielfgal', 'Gia san bong da', 'Chào bạn! Dưới đây là thông tin chi tiết về giá và khung giờ trống tối nay (05/12/2026) của các sân bóng đá tại TP. Buôn Ma Thuột trên hệ thống **Đặt Sân BMT 24H**:\n\n- Khoảng giá chung: Từ **150.000đ - 400.000đ/giờ** tùy thuộc vào khung giờ thường hay giờ cao điểm.\n- **Sân bóng Hòa Thắng** (12 Trường Chinh, Hòa Thắng): **150.000đ/h** (Cao điểm: 180.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, Ea Tam): **160.000đ/h** (Cao điểm: 200.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng BMT Arena** (23 Lê Duẩn, Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng đá Điện Biên** (241 Hà Huy Tập, Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, Thắng Lợi): **200.000đ/h** (Cao điểm: 250.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng Tân Thành** (88 Phan Chu Trinh, Tân Thành): **250.000đ/h** (Cao điểm: 300.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n- **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, Tân An): **350.000đ/h** (Cao điểm: 400.000đ/h) | Trống tối nay: 18:00, 19:00, 20:00, 21:00\n\nBạn có thể ghé mục **Ưu đãi** để lưu mã giảm giá như `CHAOMUNG` hoặc tham gia **Vòng quay ưu đãi** để nhận voucher hấp dẫn trước khi đặt lịch. \n\nMời bạn chọn sân và tiến hành đặt lịch ngay, hoặc liên hệ Hotline **0262 399 8888** để được tư vấn giữ sân nhanh chóng nhé!', 'gemini', 0, '2026-12-05 17:40:51'),
('ch-261208141225-312329', 8, 'sess_1796637367169_xu07', 'Xem giá sân', 'Dạ chào bạn, hệ thống **Đặt Sân BMT 24H** hiện đang có 14 cụm sân hoạt động tại TP. Buôn Ma Thuột với mức giá như sau:\n\n- **Môn Bóng đá**: Giá dao động từ **150.000đ - 400.000đ/h**. Một số sân tiêu biểu:\n  - **Sân bóng Hòa Thắng** (12 Trường Chinh): 150.000đ/h (Cao điểm: 180.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ): 160.000đ/h (Cao điểm: 200.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng BMT Arena** (23 Lê Duẩn): 180.000đ/h (Cao điểm: 240.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng Thắng Lợi** (15 Mai Hắc Đế): 200.000đ/h (Cao điểm: 250.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n\n- **Môn Cầu lông**: Giá dao động từ **70.000đ - 130.000đ/h**. Một số sân tiêu biểu:\n  - **Cầu lông Tân An Smash** (61 Nguyễn Công Trứ): 70.000đ/h (Cao điểm: 90.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Cầu lông Hòa Thắng Arena** (210 Lý Thường Kiệt): 75.000đ/h (Cao điểm: 95.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Cầu lông Khánh Xuân** (33 Đinh Tiên Hoàng): 80.000đ/h (Cao điểm: 100.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Nhà thi đấu Cầu lông Buôn Ma Thuột** (02 Y Moan): 90.000đ/h (Cao điểm: 110.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n\nMời bạn chọn sân và giờ phù hợp để đặt lịch, hoặc liên hệ Hotline **0262 399 8888** để được hỗ trợ nhanh chóng nhé!', 'gemini', 0, '2026-12-08 14:12:25'),
('ch-261211144129-5d6c33', NULL, 'd27k7dulktvojr0u8i3q206bud', 'Gia san bong da', 'Chào bạn! Nền tảng \"Đặt Sân BMT 24H\" xin gửi đến bạn thông tin chi tiết về giá sân bóng đá tại khu vực TP. Buôn Ma Thuột hôm nay:\n\n- **Khoảng giá thực tế**: Sân bóng đá dao động từ **150.000đ - 400.000đ/giờ** tùy thuộc vào khung giờ thường hay giờ cao điểm.\n\n- **Danh sách một số sân tiêu biểu**:\n  - **Sân bóng Hòa Thắng** (12 Trường Chinh, P. Hòa Thắng): **150.000đ/h** (Cao điểm: 180.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng Ea Tam Sport** (102 Nguyễn Văn Cừ, P. Ea Tam): **160.000đ/h** (Cao điểm: 200.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng BMT Arena** (23 Lê Duẩn, P. Tân Lợi): **180.000đ/h** (Cao điểm: 240.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng Thắng Lợi** (15 Mai Hắc Đế, P. Thắng Lợi): **200.000đ/h** (Cao điểm: 250.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng Tân Thành** (88 Phan Chu Trinh, P. Tân Thành): **250.000đ/h** (Cao điểm: 300.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n  - **Sân bóng FC Đắk Lắk** (45 Nguyễn Tất Thành, P. Tân An): **350.000đ/h** (Cao điểm: 400.000đ/h) | Trống tối nay: 17:00, 18:00, 19:00, 20:00, 21:00\n\nMời bạn chọn sân và khung giờ phù hợp để tiến hành đặt lịch ngay trên website. Nếu cần hỗ trợ nhanh, bạn vui lòng liên hệ Hotline **0262 399 8888** nhé!', 'gemini', 0, '2026-12-11 14:41:29');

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
  `status` enum('new','in_progress','resolved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'new',
  `admin_note` text COLLATE utf8mb4_unicode_ci,
  `replied_by` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `replied_at` datetime DEFAULT NULL,
  `mail_sent` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `phone`, `email`, `topic`, `message`, `status`, `admin_note`, `replied_by`, `replied_at`, `mail_sent`, `created_at`) VALUES
(1, 'Nguyễn Trần Định An', '0123456789', 'dinhan27107@gmail.com', 'Tôi cần hỗ trợ đặt sân', 'adfsv', 'in_progress', '', NULL, NULL, 0, '2026-12-05 17:35:11'),
(2, 'Nguyễn Trần Định An', '0323456789', 'dinhan27107@gmail.com', 'Tôi cần hỗ trợ đặt sân', 'sgbfzvx', 'in_progress', '', NULL, NULL, 0, '2026-12-07 14:08:50'),
(3, 'an', '0123456789', 'ntda27107@gmail.com', 'Tôi cần hỗ trợ đặt sân', 'abcđdfc', 'new', NULL, NULL, NULL, 0, '2026-12-07 14:40:00');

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
('banner-1', 'banner', 'Giờ vàng giảm 20% buổi sáng', 'gio-vang', 'Nhập mã GIOVANG khi đặt sân từ 05:00 đến 15:00 các ngày trong tuần.', '', 'https://readdy.ai/api/search-image?query=Wide%20shot%20of%20a%20floodlit%20artificial%20turf%20football%20pitch%20at%20night%20in%20a%20tropical%20Vietnamese%20city%2C%20deep%20green%20grass%2C%20white%20line%20markings%2C%20glowing%20stadium%20lights%2C%20dramatic%20dark%20sky%2C%20atmospheric%20haze%2C%20cinematic%20sports%20photography&width=1600&height=900&seq=bmt-hero-pitch-01&orientation=landscape', '/uu-dai', 'published', 1, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-1', 'faq', 'Tôi có cần tạo tài khoản để đặt sân không?', '', 'Không bắt buộc. Bạn chỉ cần họ tên và số điện thoại là có thể gửi yêu cầu đặt sân. Tạo tài khoản sẽ giúp bạn theo dõi lịch sử, xem lại mã đặt sân và hủy đơn nhanh hơn.', 'Không bắt buộc. Bạn chỉ cần họ tên và số điện thoại là có thể gửi yêu cầu đặt sân. Tạo tài khoản sẽ giúp bạn theo dõi lịch sử, xem lại mã đặt sân và hủy đơn nhanh hơn.', '', '', 'published', 1, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-2', 'faq', 'Giá thuê sân tại Buôn Ma Thuột là bao nhiêu?', '', 'Sân bóng đá từ 150.000đ/giờ (sân 5) đến 620.000đ/giờ (sân 11). Sân cầu lông từ 65.000đ/giờ đến 130.000đ/giờ với sân VIP. Giá được niêm yết theo từng sân và từng loại sân, khung 17:00 - 21:00 có thể ph', 'Sân bóng đá từ 150.000đ/giờ (sân 5) đến 620.000đ/giờ (sân 11). Sân cầu lông từ 65.000đ/giờ đến 130.000đ/giờ với sân VIP. Giá được niêm yết theo từng sân và từng loại sân, khung 17:00 - 21:00 có thể phụ thu 10%.', '', '', 'published', 0, 2, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-3', 'faq', 'Sân còn trống thì giữ chỗ trong bao lâu?', '', 'Khung giờ bạn chọn được tạm giữ 10 phút trong lúc hoàn tất thông tin. Quá thời gian này, hệ thống mở lại khung giờ cho người chơi khác để tránh trùng lịch.', 'Khung giờ bạn chọn được tạm giữ 10 phút trong lúc hoàn tất thông tin. Quá thời gian này, hệ thống mở lại khung giờ cho người chơi khác để tránh trùng lịch.', '', '', 'published', 0, 3, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-4', 'faq', 'Chính sách hủy sân và hoàn cọc như thế nào?', '', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử ', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử lý tay. Lỗi từ phía sân thì luôn hoàn 100%. Đơn đã hủy không thể khôi phục, bạn hủy trực tiếp trong mục \"Đơn sắp tới\" ở trang tài khoản.', '', '', 'published', 0, 4, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-5', 'faq', 'Sân có cho thuê bóng, áo bib và vợt không?', '', 'Phần lớn sân tặng kèm bóng và lưới. Áo bib cho thuê 10.000đ/bộ, bơm bóng miễn phí. Sân cầu lông cho thuê vợt 20.000đ/cây và có bán ống cầu tại chỗ.', 'Phần lớn sân tặng kèm bóng và lưới. Áo bib cho thuê 10.000đ/bộ, bơm bóng miễn phí. Sân cầu lông cho thuê vợt 20.000đ/cây và có bán ống cầu tại chỗ.', '', '', 'published', 0, 5, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('faq-6', 'faq', 'Có chỗ gửi xe không? Thanh toán bằng cách nào?', '', 'Tất cả sân trong hệ thống đều có bãi giữ xe, phần lớn miễn phí cho khách đặt sân. Bạn có thể thanh toán tại sân bằng tiền mặt hoặc chuyển khoản theo mã đặt sân.', 'Tất cả sân trong hệ thống đều có bãi giữ xe, phần lớn miễn phí cho khách đặt sân. Bạn có thể thanh toán tại sân bằng tiền mặt hoặc chuyển khoản theo mã đặt sân.', '', '', 'published', 0, 6, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('news-1', 'news', 'Khai trương cụm sân cầu lông Hòa Thắng Arena', 'khai-truong-hoa-thang-arena', '6 sân thảm tiêu chuẩn BWF, có điều hòa, mở cửa từ 05:00 đến 23:00.', 'Cụm sân cầu lông Hòa Thắng Arena chính thức tham gia hệ thống Đặt Sân BMT 24H.', '', '/san/cau-long-hoa-thang-arena', 'published', 0, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('news-2', 'news', 'Giải bóng đá phong trào BMT Cup 2026', 'bmt-cup-2026', 'Bản nháp thông báo giải đấu cuối năm.', '', '', '', 'draft', 0, 2, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('policy-1', 'policy', 'Chính sách hủy sân & hoàn cọc', 'chinh-sach-huy', 'Hủy trước 4 giờ hoàn 100% cọc; lỗi từ sân hoàn 100%.', 'Bạn chỉ có thể hủy và được hoàn 100% tiền cọc khi còn cách giờ chơi từ 4 giờ trở lên. Trong 4 giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline 0262 399 8888 để được xử lý tay. Lỗi từ phía sân thì luôn hoàn 100%. Đơn đã hủy không thể khôi phục, bạn hủy trực tiếp trong mục \"Đơn sắp tới\" ở trang tài khoản.', '', '', 'published', 1, 1, '2026-11-09 17:48:57', '2026-11-09 17:48:57');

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
('c01', 'san-bong-bmt-arena', 2, 'Sân bóng BMT Arena', 'football', 'Sân bóng đá', 'Tân Lợi', '23 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột', 180000, 240000, 'Sân 5: 180.000đ • Sân 7: 320.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 180000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 240000, \"peak\": true}]', 140000, 'Mở cửa tất cả các ngày trong tuần, kể cả ngày lễ', 4.7, 3, 214, 'Cụm sân cỏ nhân tạo BMT Arena gồm 3 sân 5 người và 1 sân 7 người, mặt cỏ mới thay năm 2025, hệ thống đèn LED 4 trụ cho ánh sáng đều khắp sân. Sân nằm ngay trung tâm thành phố, thuận tiện cho các đội bóng phong trào sau giờ làm.', '[\"Cỏ nhân tạo mới thay 2025\", \"Đèn LED 4 trụ sáng đều\", \"Có sân 5 và sân 7 người\"]', '[\"Bãi giữ xe miễn phí\", \"Phòng thay đồ\", \"Wifi miễn phí\", \"Căng tin nước uống\", \"Ghế khán giả\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20five%20a%20side%20football%20pitch%20under%20bright%20floodlights%20at%20night%2C%20vivid%20green%20turf%2C%20white%20line%20markings%2C%20green%20net%20fence%2C%20clean%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Side%20angle%20of%20an%20empty%20artificial%20turf%20football%20field%20at%20dusk%20with%20tall%20light%20poles%2C%20white%20goal%20frame%2C%20tidy%20green%20grass%2C%20calm%20evening%20sky%2C%20architectural%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-01b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\", \"Sân 7 người\"]', 1, 'active', '23 Lê Duẩn, Tân Lợi, Buôn Ma Thuột, Đắk Lắk', 'Cỏ nhân tạo mới thay 2025, đèn LED 4 trụ.', 0, NULL, '2026-11-09 17:48:57', '2026-12-11 14:47:54'),
('c02', 'san-bong-fc-dak-lak', 5, 'Sân bóng FC Đắk Lắk', 'football', 'Sân bóng đá', 'Tân An', '45 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', 350000, 400000, 'Sân 7: 350.000đ • Sân 11: 620.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"16:00\", \"price\": 350000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"22:30\", \"price\": 400000, \"peak\": true}]', 270000, 'Mở cửa tất cả các ngày trong tuần', 4.7, 98, 93, 'Sân bóng FC Đắk Lắk sở hữu mặt cỏ nhân tạo chuẩn thi đấu cùng khán đài 200 chỗ, thường xuyên tổ chức các giải phong trào cấp thành phố. Phù hợp cho các đội 7 người và 11 người muốn thi đấu trên mặt sân rộng.', '[\"Khán đài 200 chỗ ngồi\", \"Mặt cỏ chuẩn thi đấu\", \"Thường tổ chức giải phong trào\"]', '[\"Bãi giữ xe\", \"Khán đài\", \"Phòng thay đồ\", \"Căng tin\", \"Wifi miễn phí\", \"Trọng tài theo yêu cầu\"]', '[\"https://readdy.ai/api/search-image?query=Full%20size%20eleven%20a%20side%20football%20pitch%20with%20green%20artificial%20turf%20and%20small%20spectator%20stand%2C%20evening%20sky%2C%20floodlight%20towers%2C%20clean%20highway%20fence%2C%20professional%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Goal%20net%20close%20up%20on%20an%20empty%20green%20football%20field%20at%20twilight%2C%20dewy%20turf%20texture%2C%20soft%20blue%20evening%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-02b&orientation=landscape\"]', '06:00', '22:30', NULL, '[\"Sân 7 người\", \"Sân 11 người\"]', 1, 'active', '45 Nguyễn Tất Thành, Tân An, Buôn Ma Thuột, Đắk Lắk', '', 1, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c03', 'san-bong-hoa-thang', NULL, 'Sân bóng Hòa Thắng', 'football', 'Sân bóng đá', 'Hòa Thắng', '12 Trường Chinh, P. Hòa Thắng, TP. Buôn Ma Thuột', 150000, 180000, 'Sân 5: 150.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:30\", \"end\": \"16:00\", \"price\": 150000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"22:00\", \"price\": 180000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.5, 74, 106, 'Sân 5 người giá bình dân tại phường Hòa Thắng, mặt sân phẳng và được vệ sinh hằng ngày. Đây là điểm hẹn quen thuộc của sinh viên và các nhóm bạn trẻ trong khu vực.', '[\"Giá thuê bình dân\", \"Gần khu dân cư Hòa Thắng\", \"Nhận sân đến 22 giờ\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Đèn chiếu sáng\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Compact%20neighborhood%20five%20a%20side%20football%20court%20with%20green%20turf%20surrounded%20by%20tropical%20trees%2C%20warm%20late%20afternoon%20sunlight%2C%20simple%20fence%2C%20friendly%20local%20sports%20setting%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Green%20artificial%20turf%20detail%20texture%20with%20white%20painted%20line%20on%20a%20small%20football%20court%2C%20soft%20evening%20light%2C%20minimal%20close%20up%20sports%20surface%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-03b&orientation=landscape\"]', '05:30', '22:00', NULL, '[\"Sân 5 người\"]', 0, 'active', '12 Trường Chinh, Hòa Thắng, Buôn Ma Thuột, Đắk Lắk', '', 2, NULL, '2026-11-09 17:48:57', '2026-12-11 14:48:13'),
('c04', 'san-bong-tan-thanh', NULL, 'Sân bóng Tân Thành', 'football', 'Sân bóng đá', 'Tân Thành', '88 Phan Chu Trinh, P. Tân Thành, TP. Buôn Ma Thuột', 250000, 300000, 'Sân 7: 250.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"16:00\", \"price\": 250000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 300000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 63, 119, 'Sân 7 người có mái che lưới cao, hạn chế mất bóng và phù hợp cả khi trời mưa nhẹ. Khu vực để xe rộng, có phòng thay đồ riêng cho từng đội.', '[\"Có lưới chắn bóng cao\", \"Phòng thay đồ riêng\", \"Sân 7 người rộng rãi\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Wifi miễn phí\", \"Căng tin\", \"Ghế khán giả\"]', '[\"https://readdy.ai/api/search-image?query=Seven%20a%20side%20football%20field%20with%20high%20ball%20netting%20around%20the%20pitch%2C%20evening%20floodlights%2C%20green%20turf%2C%20clean%20urban%20sports%20facility%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Corner%20view%20of%20an%20empty%20football%20pitch%20with%20white%20corner%20flag%20and%20green%20turf%2C%20stadium%20lights%20glowing%2C%20calm%20night%20atmosphere%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-04b&orientation=landscape\"]', '06:00', '23:00', NULL, '[\"Sân 7 người\"]', 1, 'active', '88 Phan Chu Trinh, Tân Thành, Buôn Ma Thuột, Đắk Lắk', '', 3, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c05', 'san-bong-ea-tam-sport', 2, 'Sân bóng Ea Tam Sport', 'football', 'Sân bóng đá', 'Ea Tam', '102 Nguyễn Văn Cừ, P. Ea Tam, TP. Buôn Ma Thuột', 160000, 200000, 'Sân 5: 160.000đ • Sân 7: 290.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 160000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 200000, \"peak\": true}]', 130000, 'Mở cửa tất cả các ngày trong tuần', 4.4, 51, 96, 'Cụm sân gần khu công nghiệp Ea Tam, phục vụ đông đảo anh em công nhân và các đội bóng sau giờ tan ca. Có dịch vụ cho thuê áo bib và bơm bóng miễn phí.', '[\"Mở cửa đến 23 giờ\", \"Cho thuê áo bib\", \"Gần khu công nghiệp Ea Tam\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Cho thuê áo bib\", \"Đèn chiếu sáng\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Artificial%20grass%20football%20court%20at%20night%20with%20bright%20white%20floodlights%2C%20green%20turf%2C%20industrial%20area%20in%20the%20background%2C%20atmospheric%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Empty%20five%20a%20side%20football%20pitch%20seen%20from%20above%20at%20dusk%2C%20crisp%20white%20markings%2C%20green%20turf%2C%20surrounding%20fence%20and%20trees%2C%20aerial%20sports%20venue%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-05b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\", \"Sân 7 người\"]', 0, 'active', '102 Nguyễn Văn Cừ, Ea Tam, Buôn Ma Thuột, Đắk Lắk', 'Đang thay lưới chắn bóng phía Đông, mở lại từ 10/11.', 4, NULL, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('c06', 'san-bong-thang-loi-24h', 2, 'Sân bóng Thắng Lợi', 'football', 'Sân bóng đá', 'Thắng Lợi', '15 Mai Hắc Đế, P. Thắng Lợi, TP. Buôn Ma Thuột', 200000, 250000, 'Sân 5: 200.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"16:00\", \"price\": 200000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"16:00\", \"end\": \"23:00\", \"price\": 250000, \"peak\": true}]', NULL, 'Mở cửa hằng ngày 05:00 – 23:00, kể cả ngày lễ', 4.9, 187, 268, 'Sân bóng mở cửa hằng ngày từ 05:00 đến 23:00 với hệ thống đặt sân tự động, mặt cỏ nhân tạo thế hệ mới mềm và êm chân. Được nhiều đội bóng phong trào tại Buôn Ma Thuột đánh giá cao về chất lượng và dịch vụ.', '[\"Nhận sân đến 23:00\", \"Cỏ thế hệ mới êm chân\", \"Đặt sân tự động\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Căng tin\", \"Wifi miễn phí\", \"Ghế khán giả\", \"Lưới & bóng miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20five%20a%20side%20football%20court%20illuminated%20at%20night%2C%20lush%20green%20turf%2C%20glowing%20floodlights%2C%20modern%20clubhouse%20building%20beside%20the%20pitch%2C%20cinematic%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Night%20view%20of%20an%20empty%20green%20football%20pitch%20with%20bright%20stadium%20lights%20and%20misty%20air%2C%20deep%20shadows%2C%20dramatic%20sports%20atmosphere%2C%20no%20people&width=1000&height=700&seq=bmt-court-fb-06b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân 5 người\"]', 1, 'active', '15 Mai Hắc Đế, Thắng Lợi, Buôn Ma Thuột, Đắk Lắk', 'Nhận sân xuyên đêm theo yêu cầu, có phòng thay đồ riêng.', 5, NULL, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('c07', 'nha-thi-dau-cau-long-buon-ma-thuot', NULL, 'Nhà thi đấu Cầu lông Buôn Ma Thuột', 'badminton', 'Sân cầu lông', 'Tân Lợi', '02 Y Moan, P. Tân Lợi, TP. Buôn Ma Thuột', 90000, 110000, '90.000đ/giờ • Thuê vợt 20.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 90000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:00\", \"price\": 110000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.8, 154, 158, 'Nhà thi đấu trong nhà với 6 sân tiêu chuẩn, thảm chống trượt và trần cao thoáng, ánh sáng không chói mắt. Có huấn luyện viên nhận dạy kèm cho người mới bắt đầu.', '[\"6 sân trong nhà\", \"Thảm chống trượt\", \"Có HLV dạy kèm\"]', '[\"Điều hòa & quạt trần\", \"Phòng thay đồ\", \"Bãi giữ xe\", \"Cho thuê vợt\", \"Căng tin nước uống\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Indoor%20badminton%20hall%20with%20several%20courts%2C%20green%20court%20mats%2C%20high%20ceiling%20and%20bright%20even%20lighting%2C%20clean%20modern%20sports%20facility%2C%20wide%20angle%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20net%20close%20up%20on%20a%20green%20indoor%20court%20with%20white%20line%20markings%20and%20polished%20wooden%20floor%2C%20soft%20sports%20lighting%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-01b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn\", \"Sân tập luyện\"]', 1, 'active', '02 Y Moan, Tân Lợi, Buôn Ma Thuột, Đắk Lắk', '', 6, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c08', 'cau-long-tan-an-smash', 5, 'Cầu lông Tân An Smash', 'badminton', 'Sân cầu lông', 'Tân An', '61 Nguyễn Công Trứ, P. Tân An, TP. Buôn Ma Thuột', 70000, 90000, '70.000đ/giờ • Khung sáng 60.000đ', '[{\"id\": \"early\", \"label\": \"Sáng sớm\", \"shortLabel\": \"Sáng sớm\", \"start\": \"05:30\", \"end\": \"11:00\", \"price\": 60000}, {\"id\": \"midday\", \"label\": \"Giữa ngày\", \"shortLabel\": \"Giữa ngày\", \"start\": \"11:00\", \"end\": \"17:00\", \"price\": 70000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:30\", \"price\": 90000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 92, 171, 'Sân cầu lông trong nhà tại trung tâm Tân An, 4 sân thảm PVC, phù hợp cho nhóm bạn chơi buổi tối. Có bán cầu và nước uống tại chỗ.', '[\"4 sân thảm PVC\", \"Giá khung sáng tiết kiệm\", \"Bán cầu & nước uống\"]', '[\"Bãi giữ xe\", \"Bán cầu lông\", \"Nước uống\", \"Quạt trần\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=Clean%20indoor%20badminton%20courts%20with%20PVC%20floor%20mats%20in%20a%20simple%20sports%20hall%2C%20white%20net%20dividers%2C%20bright%20ceiling%20lights%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Empty%20badminton%20court%20from%20a%20low%20angle%20showing%20green%20mat%20and%20white%20boundary%20lines%2C%20soft%20indoor%20lighting%2C%20calm%20minimal%20sports%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-02b&orientation=landscape\"]', '05:30', '22:30', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'active', '61 Nguyễn Công Trứ, Tân An, Buôn Ma Thuột, Đắk Lắk', '', 7, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c09', 'cau-long-khanh-xuan', NULL, 'Cầu lông Khánh Xuân', 'badminton', 'Sân cầu lông', 'Khánh Xuân', '33 Đinh Tiên Hoàng, P. Khánh Xuân, TP. Buôn Ma Thuột', 80000, 100000, '80.000đ/giờ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 80000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"21:30\", \"price\": 100000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.5, 66, 184, 'Sân cầu lông 3 sân trong nhà thuộc phường Khánh Xuân, không gian yên tĩnh, phù hợp cho gia đình và nhóm bạn chơi thể thao buổi sáng.', '[\"Không gian yên tĩnh\", \"Gần chợ Khánh Xuân\", \"Có sân cho gia đình\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Nước uống\", \"Quạt trần\"]', '[\"https://readdy.ai/api/search-image?query=Simple%20indoor%20badminton%20hall%20with%20three%20green%20courts%2C%20wooden%20floor%2C%20white%20nets%2C%20daylight%20through%20high%20windows%2C%20clean%20calm%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20racket%20and%20shuttlecock%20resting%20on%20a%20green%20indoor%20court%20floor%2C%20soft%20natural%20light%2C%20minimal%20still%20life%20sports%20photography%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-03b&orientation=landscape\"]', '05:00', '21:30', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'active', '33 Đinh Tiên Hoàng, Khánh Xuân, Buôn Ma Thuột, Đắk Lắk', '', 8, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c10', 'cau-long-victory-bmt', 2, 'Cầu lông Victory BMT', 'badminton', 'Sân cầu lông', 'Thành Công', '17 Tôn Đức Thắng, P. Thành Công, TP. Buôn Ma Thuột', 100000, 130000, '100.000đ/giờ • Sân VIP 130.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 100000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"23:00\", \"price\": 130000, \"peak\": true}]', 30000, 'Mở cửa tất cả các ngày trong tuần', 4.9, 203, 326, 'Câu lạc bộ cầu lông cao cấp nhất Buôn Ma Thuột với 8 sân thảm BWF, trần cao 12m và hệ thống chiếu sáng chống chói. Có khu vực khởi động và phòng tập thể lực riêng.', '[\"8 sân thảm chuẩn BWF\", \"Trần cao 12m\", \"Khu khởi động riêng\"]', '[\"Điều hòa\", \"Phòng thay đồ\", \"Tủ đồ có khóa\", \"Bãi giữ xe\", \"Căng tin\", \"Wifi miễn phí\", \"Cho thuê vợt\"]', '[\"https://readdy.ai/api/search-image?query=Premium%20indoor%20badminton%20club%20with%20eight%20green%20BWF%20mats%2C%20very%20high%20ceiling%2C%20professional%20sports%20lighting%2C%20modern%20interior%20design%2C%20wide%20architectural%20shot%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20court%20corner%20with%20green%20mat%2C%20net%20post%2C%20white%20lines%20and%20polished%20floor%2C%20warm%20indoor%20lighting%2C%20premium%20sports%20interior%20detail%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-04b&orientation=landscape\"]', '05:00', '23:00', NULL, '[\"Sân tiêu chuẩn\", \"Sân VIP\"]', 1, 'active', '17 Tôn Đức Thắng, Thành Công, Buôn Ma Thuột, Đắk Lắk', '8 sân thảm BWF, trần cao 12m, có điều hòa.', 9, NULL, '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('c11', 'cau-long-pho-nui', NULL, 'Cầu lông Phố Núi', 'badminton', 'Sân cầu lông', 'Thống Nhất', '05 Nơ Trang Long, P. Thống Nhất, TP. Buôn Ma Thuột', 65000, 80000, '65.000đ/giờ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"06:00\", \"end\": \"17:00\", \"price\": 65000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"21:00\", \"price\": 80000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.3, 38, 210, 'Sân cầu lông giá rẻ dành cho học sinh, sinh viên tại phường Thống Nhất. Sân đang bảo trì 1 trong 3 sân, 2 sân còn lại hoạt động bình thường.', '[\"Giá rẻ cho sinh viên\", \"Gần trường học\", \"Nhận đặt theo tháng\"]', '[\"Bãi giữ xe\", \"Nước uống\", \"Quạt trần\"]', '[\"https://readdy.ai/api/search-image?query=Basic%20indoor%20badminton%20court%20with%20green%20floor%20mat%20and%20white%20net%2C%20simple%20gym%20hall%20interior%2C%20daylight%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20shuttlecock%20on%20wooden%20bench%20beside%20an%20indoor%20court%2C%20soft%20light%2C%20minimal%20clean%20composition%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-05b&orientation=landscape\"]', '06:00', '21:00', NULL, '[\"Sân tiêu chuẩn\"]', 0, 'maintenance', '05 Nơ Trang Long, Thống Nhất, Buôn Ma Thuột, Đắk Lắk', '', 10, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('c12', 'cau-long-hoa-thang-arena', NULL, 'Cầu lông Hòa Thắng Arena', 'badminton', 'Sân cầu lông', 'Hòa Thắng', '210 Lý Thường Kiệt, P. Hòa Thắng, TP. Buôn Ma Thuột', 75000, 95000, '75.000đ/giờ • Combo 3 giờ 200.000đ', '[{\"id\": \"morning\", \"label\": \"Buổi sáng và chiều\", \"shortLabel\": \"Sáng – chiều\", \"start\": \"05:00\", \"end\": \"17:00\", \"price\": 75000}, {\"id\": \"evening\", \"label\": \"Buổi tối\", \"shortLabel\": \"Tối\", \"start\": \"17:00\", \"end\": \"22:00\", \"price\": 95000, \"peak\": true}]', NULL, 'Mở cửa tất cả các ngày trong tuần', 4.6, 81, 223, 'Sân cầu lông mới khai trương cuối năm 2025 với 5 sân thảm xanh, trần cao và hệ thống thông gió tốt. Có ưu đãi combo 3 giờ cho nhóm đông người.', '[\"5 sân mới khai trương\", \"Ưu đãi combo 3 giờ\", \"Thông gió tốt\"]', '[\"Bãi giữ xe\", \"Phòng thay đồ\", \"Quạt trần\", \"Nước uống\", \"Wifi miễn phí\"]', '[\"https://readdy.ai/api/search-image?query=New%20indoor%20badminton%20arena%20with%20five%20green%20mats%2C%20high%20ceiling%20with%20ventilation%20fans%2C%20bright%20even%20lighting%2C%20modern%20clean%20sports%20hall%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06a&orientation=landscape\", \"https://readdy.ai/api/search-image?query=Badminton%20net%20and%20green%20court%20mat%20in%20a%20bright%20air%20conditioned%20sports%20hall%2C%20white%20walls%2C%20minimal%20modern%20interior%2C%20no%20people&width=1000&height=700&seq=bmt-court-bd-06b&orientation=landscape\"]', '05:00', '22:00', NULL, '[\"Sân tiêu chuẩn\"]', 1, 'active', '210 Lý Thường Kiệt, Hòa Thắng, Buôn Ma Thuột, Đắk Lắk', '', 11, NULL, '2026-11-09 17:48:57', '2026-11-18 20:29:22'),
('oc-7d6e0695', 'san-bong-da-an-dinh', 14, 'Sân bóng đá An Định', 'football', 'Sân bóng đá', 'Tân Lợi', '9 Lý Tự Trọng', 180000, 240000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":180000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":240000,\"peak\":true}]', NULL, '', 0.0, 0, 0, 'Cơ sở Sân bóng đá An Định tại Buôn Ma Thuột.', '[\"Sân mới đăng ký\",\"Đặt lịch online 24/7\"]', '[\"Bãi giữ xe\",\"Nước uống\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape\"]', '05:00', '23:00', NULL, NULL, 0, 'active', '9 Lý Tự Trọng', NULL, 0, NULL, '2026-12-07 14:37:52', '2026-12-07 14:37:52'),
('oc-c6a828f1', 'san-bong-da-dien-bien-49', 3, 'Sân bóng đá Điện Biên', 'football', 'Sân bóng đá', 'Tân Lợi', '241 Hà Huy Tập, TP. Buôn Ma Thuột', 180000, 240000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":180000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":240000,\"peak\":true}]', NULL, '', 0.0, 0, 0, 'Cơ sở Sân bóng đá Điện Biên tại Buôn Ma Thuột.', '[\"Sân mới đăng ký\",\"Đặt lịch online 24/7\"]', '[\"Bãi giữ xe\",\"Nước uống\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape\"]', '05:00', '23:00', NULL, NULL, 0, 'active', '241 Hà Huy Tập, TP. Buôn Ma Thuột', NULL, 0, NULL, '2026-11-22 20:38:28', '2026-11-22 20:38:28'),
('oc-u7-01', 'san-bong-da-dien-bien', 7, 'Sân bóng đá Điện Biên', 'football', 'Sân bóng đá', 'Tân Lợi', '241 hà huy tập', 180000, 240000, '', '[{\"id\":\"morning\",\"label\":\"Buổi sáng và chiều\",\"shortLabel\":\"Sáng – chiều\",\"start\":\"05:00\",\"end\":\"17:00\",\"price\":180000},{\"id\":\"evening\",\"label\":\"Buổi tối\",\"shortLabel\":\"Tối\",\"start\":\"17:00\",\"end\":\"23:00\",\"price\":240000,\"peak\":true}]', NULL, '', 0.0, 0, 0, 'Sân đăng ký bởi Nguyễn Văn A', '[\"Sân mới đăng ký\",\"Đặt lịch online 24/7\"]', '[\"Bãi giữ xe\",\"Nước uống\"]', '[\"https://readdy.ai/api/search-image?query=Modern%20artificial%20grass%20football%20field%20with%20white%20goal%20net%20at%20golden%20hour%2C%20trimmed%20green%20turf%2C%20surrounding%20green%20mesh%20fence%2C%20warm%20sunlight%2C%20clean%20editorial%20sports%20photography%2C%20no%20people&width=900&height=700&seq=bmt-cat-football-01&orientation=landscape\"]', '05:00', '23:00', NULL, NULL, 0, 'active', '241 hà huy tập', NULL, 0, NULL, '2026-11-18 20:29:22', '2026-11-18 20:29:22');

-- --------------------------------------------------------

--
-- Table structure for table `i18n_translations`
--

CREATE TABLE `i18n_translations` (
  `id` int UNSIGNED NOT NULL,
  `lang` varchar(8) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_hash` char(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `origin` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ai',
  `hits` int UNSIGNED NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `i18n_translations`
--

INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(1, 'en', '4ba9bd605ebe91c2aa4d7a28e54f29abe4d7f9aa', 'Ưu đãi & mã giảm giá - Đặt Sân BMT 24H', 'Promotions & discount codes - Đặt Sân BMT 24H', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(3, 'en', 'cdd7da8f6b17ee910e2cccccf1d464b02efb2d04', 'ĐẶT SÂN BMT', 'BOOK BMT COURT', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(4, 'en', 'a9531cafb82cdb6a66e60db7daaad26ee3cbc07b', '24H', '24H', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(5, 'en', '70a74409192bf3b6a7cd2fbd9298c1557689a3a9', 'ĐẶT SÂN THỂ THAO BUÔN MA THUỘT', 'BUON MA THUOT SPORTS COURT BOOKING', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(6, 'en', '48403e80e32d9d092fd582f66e77289fd0c94fe8', 'Tiện ích', 'Utilities', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(7, 'en', '1b005d88073f1e711b13fa6361f84b6f1a4ffc2a', 'Mã giảm giá & ưu đãi giờ vàng', 'Discount codes & peak hour promotions', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(8, 'en', '97a8669cb965059cc8caebc40d1d3f0790bbf1fa', 'Săn voucher giảm giá & ưu đãi khung giờ thấp điểm', 'Hunt for discount vouchers & off-peak time slot promotions', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(9, 'en', 'd0b754a0d51b08c84d50beda689df435e1988485', 'Quay may mắn nhận mã giảm giá vào Ví voucher', 'Spin the lucky wheel to get discount codes into your voucher wallet', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(10, 'en', '9222f1d6ded67fe339c1f991feea7ac914aa7bf0', 'Chia đội công bằng, ghép cặp và bốc sân may mắn', 'Fair team split, pairing and lucky court draw', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(11, 'en', '62894af0b23c71f17a1950ead6e326f3a67ecf81', 'Trợ lý AI', 'AI Assistant', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(12, 'en', '7310bd8d63ed75382bca3ae80dc59eb6c3c00926', 'Hỏi đáp giá sân, lịch trống, chính sách 24/7', 'Q&A for court prices, available schedules, 24/7 policies', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(13, 'en', 'ed3200233b405259f698cd86b23a8b747b762ad9', 'Xem toàn bộ sân quanh Buôn Ma Thuột trên bản đồ', 'View all courts around Buôn Ma Thuột on the map', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(14, 'en', '91f75d75a135d870ffab06b3785295a8289c1e00', 'Về BMT 24H', 'About BMT 24H', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(15, 'en', 'f99cee347bb83dd907aff4054833391b52f2f153', 'Câu chuyện, sứ mệnh và các cột mốc phát triển', 'Story, mission and development milestones', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(16, 'en', 'e3c49cb6e809778be7ea25a9965a4cc309d39bcc', 'Chính sách đặt, hủy, hoàn cọc', 'Booking, cancellation & deposit refund policies', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(17, 'en', 'be439248ea381a37f5bacbb7672668e1d79fba59', 'Quy định đặt cọc, giữ chỗ 15 phút và hoàn cọc', 'Regulations on deposits, 15-minute reservation hold and deposit refunds', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(18, 'en', '1c026d9e510a00d0ebad61a760d10e4e58f3891a', 'Giải đáp nhanh thắc mắc của người chơi', 'Quick answers to players\' questions', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(19, 'en', '85ebe39d57f29d274cdff09c315b9670e63106f9', 'VI', 'VI', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(20, 'en', '734a78cd06d0929c433f487754d18bf073e43bf6', 'EN', 'EN', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(21, 'en', 'dbd1da18720a652cb47269790ad6ea46174f3df3', 'MQ', 'MQ', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(22, 'en', 'f58c10209195db8b5cfd3b5301618b0ab10f9e47', 'Minh Quân', 'Minh Quân', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(23, 'en', 'b70d1e2772e9bfab13c605bfe87372c38311c6a7', 'Hồ sơ cá nhân', 'Personal profile', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(24, 'en', 'aead15cee3554bb857df02b8f779571e8aac5d87', 'Lịch cố định của tôi', 'My recurring schedule', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(25, 'en', '0bb96dba786fe5e1b0d4e5bb20b2322cdad9f20a', 'Ví voucher', 'Voucher wallet', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(26, 'en', 'abc470f5012f55ab24f8bfb3f23f85d8bc8e8d14', 'Kênh quản lý', 'Management channel', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(27, 'en', 'bd33be9f1ee58ca632333258d13c97d2a4f4c9a2', 'Quản lý sân, lịch đặt và doanh thu', 'Manage courts, bookings and revenue', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(28, 'en', '3880d0e961ceeaa818e830a777fbf5b38a0a5ed0', 'Ưu đãi & Tiện ích', 'Promotions & Utilities', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(29, 'en', '72d037714178228c3e727759b70ba1eb05b87d93', 'Giới thiệu & Liên hệ', 'Introduction & Contact', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(30, 'en', 'f6f71880953fb584392956577a69de422cfc09e5', 'Ưu đãi & mã giảm giá', 'Promotions & discount codes', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(31, 'en', '606bbb75c6136112650625c71fd40d983357c18a', 'Tổng hợp mã giảm giá đang chạy từ các chủ sân trên Đặt Sân BMT 24H. Chọn mã phù hợp, sao chép và dán khi đặt sân để trả ít hơn cho buổi chơi.', 'Summary of active discount codes from court owners on Đặt Sân BMT 24H. Choose the suitable code, copy and paste when booking a court to pay less for your game.', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(32, 'en', 'c32f42931c7f4ff75eab60b12fb0bb904a0b08f7', 'Đặt sân và dùng mã', 'Book court and use code', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(33, 'en', '3465dfbe6d1bca5da0642b9d5eae956801f2b290', 'Mở ví voucher', 'Open voucher wallet', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(34, 'en', '811406b7e77941cf3192b970c9dbb738d2b1604a', 'mã', 'code', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(35, 'en', 'd47dcd7bc9f0cf0be4ca06cbbc0a5eed9783af42', 'Đang dùng được ngay', 'Available to use now', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(36, 'en', '2c66345a55dea898c29f0209d922290267ae59c1', 'Mức giảm cao nhất hiện có', 'Highest discount currently available', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(37, 'en', '5d80e8d6b7774a3962d0464d72523f2db0ce9550', 'Chương trình sắp mở', 'Upcoming programs', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(38, 'en', '800a832b86d6331275936f5ba0914c14fe1b530d', 'Nhập mã ưu đãi mới', 'Enter new promotion code', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(39, 'en', 'e55168acec7b1875650f31626f168824611c6268', 'Kiểm tra tính khả dụng', 'Check availability', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(40, 'en', '743b5a18212a4bff073f1fcb8e7b772070f4b0c2', 'Bạn có mã ưu đãi hoặc voucher riêng?', 'Do you have a personal promotion code or voucher?', 'ai', 1, '2026-12-04 15:14:42', '2026-12-04 15:14:42'),
(41, 'en', '56e44891481ded26f16070753a93d3059fa3b8f1', 'Nhập mã vào đây để kiểm tra ngay mức giảm, hạn dùng và điều kiện áp dụng trước khi đặt sân.', 'Enter code here to instantly check discount amount, expiry, and terms before booking a court.', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(42, 'en', '92fed438fe4175331add30d6c3b792b5f9546e26', 'Kiểm tra mã', 'Check code', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(43, 'en', '35d2f2c89e09c7779417bead7c614d0812460f4e', 'Tất cả ưu đãi', 'All promotions', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(44, 'en', '882b6969554a8170bdcfcc997abbe953803466d1', 'Ưu đãi giờ vàng', 'Peak hours promotion', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(45, 'en', '1b1848d7459709113585387f75f40bc56e44ea01', 'Dùng được ngay', 'Usable now', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(46, 'en', '689853b7446e9bb5284ecc927e70007e80f5c6b0', 'Sắp mở', 'Coming soon', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(47, 'en', 'f5eb432c5636b4c7ab7c4bce8318f91b884f07c0', '30K', '30K', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(48, 'en', 'cea454542b002fd8f56cddd4d9f49c9fdcb5221b', 'Giảm 30.000đ', '30,000đ off', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(49, 'en', '4bd64991c531d52b32af9670a0a3bf0f794f17b0', 'Đang áp dụng', 'Active', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(50, 'en', '595af9d74fa565ac28e9fa6608b1c2772bee08b0', 'Giảm 30K cho đơn từ 300K', '30K off for bookings from 300K', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(51, 'en', 'ed961098939f43eab6e82e18befe6eb97cc3352b', 'Áp dụng mọi khung giờ, mọi ngày trong tuần.', 'Applicable to all time slots, every day of the week.', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(52, 'en', '4090c36fa95600e6f3ed1c05f16422504b73a3d3', 'BMT30K', 'BMT30K', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(53, 'en', '09a1db3ed41ff46bdf6ce7103fbb97caaa6dfbeb', 'Sao chép', 'Copy', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(54, 'en', '648f886116b4dc188dcd48a410e883397a4647e5', 'Đơn từ 300.000đ', 'Orders from 300,000đ', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(55, 'en', '13abc5861384af291b5543a523257b413b49fe4b', 'Hưng Sport BMT', 'Hưng Sport BMT', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(56, 'en', '55a4862a21f1e5b5563c53628d8d05aa3d61fa8d', 'Còn 99/100', '99/100 remaining', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(57, 'en', 'c5fb8390f9c58d5b27e1d1029904a5d67364cb38', 'Đã lưu 1', 'Saved 1', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(58, 'en', '9c9e205d7a254cce995a445a467659a369a4317a', 'Hiệu lực 24h sau khi lưu ví', 'Valid 24h after saving to wallet', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(59, 'en', '90a77238b68c3001256171842d9443d8e842bc9f', 'Lưu ví', 'Save to wallet', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(60, 'en', 'e737b99a7b10042b1941bb29296dfaabdb546be3', '20K', '20K', 'ai', 1, '2026-12-04 15:14:43', '2026-12-04 15:14:43'),
(61, 'en', '2f97ed5a3c45a0cbe066983f40524b332a3ffcac', 'Giảm 20.000đ', '20,000đ off', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(62, 'en', 'a047cf69ef588ddaa413d6580cb0cb3e17981dd2', 'Giảm giá cuối tuần', 'Weekend discount', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(63, 'en', '1538f304f290be3b29a1819e1dd7fe0bb7ac31f7', 'Giảm 20k cho đơn đặt sân từ 100k', '20k off for bookings from 100k', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(64, 'en', '3f4099eb20e2d713adbda67b00a7daeecaf1bcd2', 'TANG20K', 'TANG20K', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(65, 'en', '0f0f10f1c3e5e6b05b3e1ee6c8aeee7614d765b5', 'T7, CN', 'Sat, Sun', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(66, 'en', 'f1ac908069b2d270cff10bf07f4e028a5e9faf3b', 'Đơn từ 100.000đ', 'Orders from 100,000đ', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(67, 'en', '20867035a725429699587670a449d0c4a7ba4dee', 'Còn 49/50', '49/50 remaining', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(68, 'en', '8c7dbceaded40340ee5e94b244b0557f9899d569', 'giảm giá', 'discount', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(69, 'en', '059a47619303f8e33c6ff69b0a97c20f1cf7d61a', 'Giờ vàng', 'Peak hours', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(70, 'en', 'ef42e18f87f9c6911c5a4635229196c18dbe1b48', 'Giảm 20%, tối đa 60.000đ', '20% off, max 60,000đ', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(71, 'en', '87ebbdb6cff8fd0adae4fad281f2ef9f733a7b48', 'Giờ vàng buổi sáng', 'Morning peak hours', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(72, 'en', '1acb22c33bfb8a54e518362669521e58eb2530f2', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00.', '20% off for morning time slots from 05:00 to 15:00.', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(73, 'en', '4c04c357dab0bc03db84549b3177b465b53e560b', 'GIOVANG', 'GIOVANG', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(74, 'en', '24072ec4f121a621898c68135060ecab3e53a365', 'T2, T3, T4, T5, T6', 'Mon, Tue, Wed, Thu, Fri', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(75, 'en', 'e4889d3fec91cfd03a4127b1c59b7b414a6a34e1', 'Còn 199/200', '199/200 remaining', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(76, 'en', '55cbde6ec209bf9c65f0a2d5b10d6b46083818b6', 'Đếm ngược:', 'Countdown:', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(77, 'en', 'eee457ba30b117e40635901b79c95a2e5ea36424', 'Đã lưu ví', 'Saved to wallet', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(78, 'en', 'cfe7a08704404232bf2840df95ab67f8800668e7', 'Giảm 15%, tối đa 40.000đ', '15% off, max 40,000đ', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(79, 'en', '09c9e3ccbb03bbda8edcd15c1686339cfe88215c', 'Chào mừng thành viên mới', 'Welcome new member', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(80, 'en', '5db5786db003374dee5fe833e3683809b4a7e079', 'Giảm 15% cho lần đặt sân đầu tiên.', '15% off for the first court booking.', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(81, 'en', '12c14d065103f63887d7e4b59df2b0ab004ac8d5', 'CHAOMUNG', 'CHAOMUNG', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(82, 'en', 'fd231cdb9e0aa26a2ad440e58eb742dea20c995b', 'Hệ thống BMT 24H', 'BMT 24H System', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(83, 'en', 'bb8240143e593fa8a34fcb521bcf100f35cfe813', 'Còn 499/500', '499/500 remaining', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(84, 'en', '8320f6ac890bb46703cba301613c263a96e1aa37', 'Giảm 10%, tối đa 50.000đ', '10% off, max 50,000đ', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(85, 'en', 'f6f59778408e787e6ec57b79efc8dad4016810d0', 'Cuối tuần sôi động', 'Vibrant weekend', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(86, 'en', '8449256acf688aa921932a27ba8acddfd319a45b', 'Giảm 10% cho đơn đặt Thứ Bảy, Chủ Nhật.', '10% off for Saturday and Sunday bookings.', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(87, 'en', '8f0da7173aa61bc403dab0feab17079f19e52bd4', 'CUOITUAN', 'CUOITUAN', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(88, 'en', 'f4c700f9c354568859f948e57175b6ccc143363c', 'Lộc Sport', 'Lộc Sport', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(89, 'en', '9e18a13fe0178e23cb20374a053cc8f5e70dc687', 'Quay lại sau', 'Come back later', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(91, 'en', 'c015352255be74ea8dba7edaea27213706336aa8', 'Quay may mắn nhận voucher giảm giá vào ví', 'Spin for a chance to win discount vouchers to your wallet', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(92, 'en', '70679d991750c0c5ea8c76f9df9a6f49595278c3', 'Mỗi', 'Every', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(93, 'en', 'b3b900cb99ad451434484bac1a74ad22e11b7b5b', 'tuần (1 lượt / 7 ngày)', 'week (1 turn / 7 days)', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(94, 'en', 'd6557fd7421ba5667817ef0c4250d900b9ca5109', 'bạn nhận 1 lượt quay miễn phí để trúng mã giảm 10%, 15%, 20.000đ, 50.000đ hoặc tặng nước uống. Nếu đã đăng nhập, phần thưởng tự động lưu vào', 'you get 1 free spin to win a 10%, 15%, 20,000đ, 50,000đ discount code or free drinks. If logged in, rewards are automatically saved to', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(95, 'en', '4110e7129380bd3afe754d5d4bd197f02bf017be', 'Tài khoản → Ví voucher', 'Account → Voucher wallet', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(96, 'en', '33c90abefdfc90cd812f7c9a61a9b3425396b933', 'Xem ví voucher', 'View voucher wallet', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(97, 'en', '1ed68483500ee521edf7960422bb55b6dd6c812b', 'Tiền sân', 'Court fee', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(98, 'en', '409ca9fe0f2e45fd4f6f6c4c22a6cf4a68b85eb7', 'Voucher', 'Voucher', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(99, 'en', '415bf588ae443cf028a55c6433504449525acfae', '2 Nước', '2 Drinks', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(100, 'en', 'a999e72204aeb918908797e64e2e9c0e71e42393', 'Miễn phí', 'Free', 'ai', 1, '2026-12-04 15:14:47', '2026-12-04 15:14:47'),
(101, 'en', 'ffa69f55b1007fc804800eba7e267004098291c1', '50K', '50K', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(102, 'en', '944b88d06011c7c4cc9ad9252c1846cdd1e62b21', 'VIP', 'VIP', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(103, 'en', '21df2e747e11f3502f5c061c97333040612e5874', '+30 Phút', '+30 Mins', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(104, 'en', 'c336a84489cfc2743e87f2ae0370b3ca761cbe32', 'Chơi thêm', 'Extend play', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(105, 'en', '0ccd720b1e1986a5d06dae339232549cee96c2e8', 'Đã quay', 'Spun', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(106, 'en', '27af731e209e81485ce967199a1f2994332cd4c0', 'Quay ngay miễn phí', 'Spin free now', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(107, 'en', 'a96f188a8b797c63ebb634a65135ae7daac8ff66', 'Lượt quay tiếp theo sau', 'Next spin in', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(108, 'en', '368c4575744ac67735387dae32dab97f6bb608cf', 'Ngày', 'Days', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(109, 'en', '75f92388b1cd687da292f83ae16f1213ed53cbbe', 'Giờ', 'Hours', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(110, 'en', '34ca51a42abb2f2a52b29a3ca7bc7138966f295c', 'Phút', 'Minutes', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(111, 'en', '70b78cf019d055b595bcc118db2b13c434485b25', 'Giây', 'Seconds', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(112, 'en', 'b2289a129e311e3d5717fdf39ab059f230dd9d1e', 'Phần thưởng lượt quay gần nhất của bạn', 'Your most recent spin reward', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(113, 'en', '82788841b634fb0ac35ea8fcebed648196cebc3e', 'Tặng 2 chai nước suối', 'Complimentary 2 bottles of water', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(114, 'en', 'c56d0460a8a98c2dc918e483de1ba4ac8e590c57', 'NUOCFREE', 'NUOCFREE', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(115, 'en', '74f0bbec8845a90ec05034478fedcb95fb05944a', 'Đưa mã cho nhân viên sân khi check-in ·', 'Show code to court staff upon check-in ·', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(116, 'en', 'a1472bc5402b7f5ab54d18bd5d1d79092d000e9a', 'Đã lưu trong Tài khoản → Ví voucher', 'Saved in Account → Voucher wallet', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(117, 'en', '23819d5c16e368fb8486564d912342039b6dca88', 'Sao chép mã', 'Copy code', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(118, 'en', 'ce0f411a1c9fe324e2ecbda21b278f13e673534b', 'Đặt sân dùng ngay', 'Book court and use now', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(119, 'en', '76707aa175d2aa1454a171f60428a6ecc33ac1bf', 'Giảm 10% tiền sân', '10% off court fee', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(120, 'en', 'deb731374e1cbf484b5fcc6764d98897a99933cb', 'Áp dụng cho mọi khung giờ từ 100.000đ', 'Applicable to all time slots from 100.000đ', 'ai', 1, '2026-12-04 15:14:49', '2026-12-04 15:14:49'),
(121, 'en', 'c6b1806bc9310275a47cd2fd6d2e7386018b72e8', 'Voucher 20.000đ', 'Voucher 20.000đ', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(122, 'en', '54691c17bdd9fe40aabf7f4337477c24df0fd544', 'Trừ trực tiếp 20.000đ vào đơn đặt sân', 'Directly deduct 20,000đ from the booking', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(123, 'en', '4a9768fab0628379ad61cfc011fe3685fe4972f3', 'FREE', 'FREE', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(124, 'en', '00b93d6e9f0144df5bb917ad0351757d49fd4a78', 'Trúng', 'Won', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(125, 'en', '19b9d8a5238954276ccef3b4f5d4f759423596d4', 'Đưa mã cho nhân viên sân khi check-in', 'Show the code to the court staff upon check-in', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(126, 'en', '86850e10ccdac20147344f8730df72de4b9b17ea', 'Giảm 15% giờ vàng', '15% off peak hours', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(127, 'en', 'e470697d4badc411e38e174a9c223575d6ab32e3', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'Applicable for morning – afternoon slots 05:00 - 16:00', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(128, 'en', 'cea4b9b84a1e026a288d337d7c9d6e836da99083', 'Voucher VIP 50.000đ', 'VIP Voucher 50.000đ', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(129, 'en', '063f1d235505fa8e0c7d60c6d6f08857fdc7ccbe', 'Áp dụng cho đơn đặt từ 300.000đ', 'Applicable for bookings from 300,000đ', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(130, 'en', '2003dd4c8dad0b2658dd9195f3e2b2a1edea3602', '+30P', '+30M', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(131, 'en', '9c4ad553cffe5ad1259d6af5a03f43c7f34fd5d5', 'Tặng 30 phút chơi thêm', 'Bonus 30 minutes of extra play time', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(132, 'en', '161aff399cdd3f6409e92ecc58dd6e9e6b6092ec', 'Áp dụng khi sân còn trống khung liền kề', 'Applicable when an adjacent time slot is available', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(133, 'en', '6f4a850d7be7b9a5c00dcd5760c342b68489ddf6', 'Cách dùng mã', 'How to use the code', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(134, 'en', '067bd2476c528daf490f9a5fbe05f2db4b1235c2', 'Ba bước để trả ít hơn cho buổi chơi', 'Three steps to pay less for your game', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(135, 'en', 'ec7849b1b9334b5ffa8a944edde594b59ca35caf', 'Chọn ưu đãi phù hợp', 'Choose the right promotion', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(136, 'en', '8ec6b4acd991bb5de037cf1a5bfc6348ed499205', 'Lọc theo khung giờ, ngày trong tuần và mức giảm để chọn mã đúng với buổi chơi của bạn.', 'Filter by time slot, day of the week, and discount rate to pick the right code for your game.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(137, 'en', '08a3e49d96588398e12d12fe699ee6defd238106', 'Bấm vào ô mã hoặc nút “Lấy mã”. Mã được lưu tạm vào bộ nhớ, dán lại rất nhanh.', 'Tap the code box or the “Get code” button. The code is temporarily saved to your clipboard for quick pasting.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(138, 'en', '316afdaab6c72327229f8a877f05642cb169c7f5', 'Dán mã khi đặt sân', 'Paste the code when booking a court', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(139, 'en', '2f203660cb18b54389ac55bf138bb0aa488d00a1', 'Ở bước điền thông tin, dán mã vào ô “Mã giảm giá” rồi bấm áp dụng. Giá giảm hiện ngay trên tóm tắt đơn.', 'At the information step, paste the code into the “Discount code” box and tap apply. The discounted price will show immediately on the booking summary.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(140, 'en', '1d0304a133e311c9aa7b73255cb15781c35468d4', 'Mỗi lượt đặt chỉ dùng một mã. Mã áp dụng cho tiền sân và dịch vụ thêm, không áp dụng cho đơn đã thanh toán trước đó.', 'Only one code per booking. The code applies to court fees and extra services, and cannot be used for previously paid bookings.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(141, 'en', 'bdb08032a6734110ca8e7ca0550168d836afe009', 'Bạn là chủ sân và muốn kéo khách vào khung giờ thấp điểm?', 'Are you a court owner looking to attract guests during off-peak hours?', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(142, 'en', 'cd29519d7c30778b6a2e1697a71b4ca9447cb376', 'Tạo mã giảm giá theo phần trăm hoặc số tiền, giới hạn ngày và khung giờ áp dụng ngay trong kênh chủ sân.', 'Create discount codes by percentage or fixed amount, with customizable days and time slots right in the court owner channel.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(143, 'en', '9fd315959c7218a56922f29787928382e194ef12', 'Miễn phí đăng ký, nhận đơn đặt sân mỗi ngày.', 'Free registration, receive court bookings every day.', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(144, 'en', '7f3eb29f2cafa948876e0100ba0f43c23d6f3858', 'Đặt sân & Tiện ích', 'Court Booking & Amenities', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(145, 'en', 'af89c77a204d159e00ceca34c8609b76d917cf3a', 'Ưu đãi & giờ vàng', 'Promotions & Peak Hours', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(146, 'en', '006ed1b07d6757ed655a36bd7762bd8b66967667', 'Giới thiệu & Hỗ trợ', 'About & Support', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(147, 'en', 'bb082c18f65cc20d30ed14bfa13244d4336aefbe', 'TP. Buôn Ma Thuột, Tỉnh Đắk Lắk', 'Buon Ma Thuot City, Dak Lak Province', 'manual', 3, '2026-12-04 15:14:56', '2026-12-05 14:25:44'),
(148, 'en', '242f76e4a5cad5d558b8d920ada1f3d3093bc421', 'Trợ lý AI BMT 24H', 'BMT 24H AI Assistant', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(149, 'en', '8d7c0f5f00d83c3a39fb062e7c8d08be72f91bb7', 'Lịch sử chat', 'Chat history', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(150, 'en', '202f270fdcc1a4e78c70c9639d9e5be746d1177a', '5 cuộc trò chuyện', '5 conversations', 'ai', 1, '2026-12-04 15:14:56', '2026-12-04 15:14:56'),
(153, 'en', '66dff4ea1929cefa8153d90f8448a268fcf7a98e', '1 lượt quay / tuần', '1 spin / week', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(154, 'en', '23f2a27d72a07fa75cf12596b4e276547abf0c1a', 'Sẵn sàng thử vận may — 100% lượt quay có quà!', 'Ready to test your luck — 100% of spins win a prize!', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(155, 'en', '113e84386679d3bd8ca2e8db4fa66f0d2facb1fc', 'Nhấn nút', 'Tap the button', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(156, 'en', '80bb2155921e15cb7bcc96ff2884d1eba3066566', 'QUAY', 'SPIN', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(157, 'en', '73162b768dec279a3f22da390bde60908859ad90', 'ở giữa vòng quay để nhận voucher áp dụng trực tiếp khi đặt sân.', 'in the center of the wheel to get a voucher applied directly when booking a court.', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(158, 'en', '0b78404456986e2ac72471af86b56d73330cadb1', 'Logo Đặt Sân BMT 24H', 'Đặt Sân BMT 24H Logo', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(159, 'en', '4993440c239380eb89af2f59b49453fd5e11afc0', 'Tiếng Việt', 'Tiếng Việt', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(160, 'en', '649df08a448ee3fa90f3746baaf6b0907df42c91', 'English', 'English', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(161, 'en', 'ceffd7fdbaf188d39792ef19f38d14446e693f52', 'Xem thông tin tài khoản', 'View account info', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(162, 'en', 'c766e665183df1bd0aa1d956b163b9e6375ea465', 'Breadcrumb', 'Breadcrumb', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(163, 'en', 'ccc763e2291b10830737554cd56c49b81ade550a', 'Nhập mã (VD: GIOVANG, BMT30K...)', 'Enter code (Ex: GIOVANG, BMT30K...)', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(164, 'en', '9d063f3028581971bf82e6838ccd83e9571caf09', 'Xóa mã', 'Remove code', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(165, 'en', '339a8bf6c7f34fe8c84f05ba9f2e962d8a0591aa', 'Tìm mã, tên chương trình hoặc chủ sân', 'Search code, program name or court owner', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(166, 'en', '26c101a09bebd0a3cee80fe2045ea7d99068016f', 'Tìm mã giảm giá', 'Search discount code', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(167, 'en', '3741536f147cfed621de6bcb24bc00250b6e2f91', 'Quay vòng quay ưu đãi', 'Spin the promotion wheel', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(168, 'en', '68074b808a6b4cb6bfdef8565357226035058dd9', 'Messenger', 'Messenger', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(169, 'en', '558865a16feb9f751b8bcebf46a954afbeba0b24', 'YouTube', 'YouTube', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(170, 'en', 'fc49f156a23f93395806335a3103252c619434f0', 'TikTok', 'TikTok', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(172, 'en', '5f83fdea75e32fa3c388f9edf387f6a43937b05b', '0 cuộc trò chuyện', '0 conversations', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(173, 'en', '4ada53ede043716bf87a8e5b970e0396b67286ca', 'Chào bạn, mình là trợ lý AI của Đặt Sân BMT 24H. Bạn cần hỏi về giá sân, khung giờ trống, lịch cố định hay ưu đãi hôm nay?', 'Hello, I am the AI assistant of Đặt Sân BMT 24H. Do you need to ask about court prices, available time slots, fixed schedules, or today\'s promotions?', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(174, 'en', '79673a010ea6c6ebc250eb81319f6d95f3f91e29', 'Chào bạn! Tại Buôn Ma Thuột, giá thuê sân như sau: •', 'Hello! In Buôn Ma Thuột, court rental prices are as follows: •', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(175, 'en', 'c8dc1a4a71cb56d91a0b8cf9d8a6955bcc300511', 'Sân bóng đá:', 'Football pitch:', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(176, 'en', '59e4f8a4e3402c306bf0ab018c97d3d4c9b9fb93', '150.000đ - 400.000đ/h (Ví dụ: Sân Hòa Thắng 150k/h, BMT Arena 180k/h, FC Đắk Lắk 350k/h). •', '150,000đ - 400,000đ/h (Example: Hòa Thắng pitch 150k/h, BMT Arena 180k/h, FC Đắk Lắk 350k/h). •', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(177, 'en', '0264dfc811d80e160cb5a5661463effd34dd3654', 'Sân cầu lông:', 'Badminton court:', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(178, 'en', '87b6f3ef2e7df911151e4f55f9f1099d20a6915b', '70.000đ - 130.000đ/h (Ví dụ: Tân An Smash 70k/h, Cầu lông BMT 90k/h, Victory 100k/h). Giá trên có thể chênh lệch nhẹ vào giờ cao điểm. Bạn muốn đặt sân nào hoặc ở khu vực nào để mình kiểm tra trống lịch nhé! 📞 Hotline hỗ trợ 24/7:', '70,000đ - 130,000đ/h (Example: Tân An Smash 70k/h, BMT Badminton 90k/h, Victory 100k/h). Prices above may vary slightly during peak hours. Which court or area would you like to book so I can check availability for you! 📞 24/7 Support Hotline:', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(179, 'en', 'e41112938be16fb934981e8048b9d35ecb8bb6c5', 'Xem sân còn trống', 'View available courts', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(180, 'en', 'f6f9b01c40e54c2f08139d8893b5791600395cb2', 'Dạ, tối nay lượng khách đặt sân tại BMT rất đông nên các khung giờ đẹp (18h - 20h) thường kín nhanh ạ. Bạn muốn tìm', 'Yes, tonight the number of court bookings in BMT is very high, so prime time slots (6 PM - 8 PM) usually fill up fast. What are you looking for', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(181, 'en', 'ebddd6b268d91849108444d7fc5c9941138e8ee0', 'hay', 'or', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(182, 'en', 'c230e5267b409c78d9a95737f800f23d428f3af0', 'và ở', 'and in', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(183, 'en', 'a755fe524a88ea08d107bfd8127bac55705c7aaf', 'khu vực nào', 'which area', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(184, 'en', '4fe847e6f772ae61cc4138d82af099ab1c1cd42e', '(như Tân Lợi, Tân An, Hòa Thắng...) để mình kiểm tra chính xác sân còn trống cho bạn nhé? Hoặc bạn có thể gọi ngay Hotline', '(such as Tân Lợi, Tân An, Hòa Thắng...) so I can accurately check available courts for you? Or you can call the Hotline right away', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(185, 'en', 'eb1c7396dab277fe37e45f1ff1fc7b4e182fc480', 'để được giữ sân nhanh nhất tối nay nha!', 'to secure a court the fastest tonight!', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(186, 'en', '7e7e1d6ec9575dee35780970cae3afa6ae29aedd', 'Lịch sử tự lưu', 'Auto-saved history', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(187, 'en', '97f29fa617ee9a65cb2a863142a4d3b211834dfb', 'Lịch sử chat (', 'Chat history (', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(188, 'en', '91c6e2e20a40dc555517e450f2e2549257eed71d', 'Các cuộc trò chuyện của bạn', 'Your conversations', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(189, 'en', 'b18c67361ad720e10a06a13a0f5e1ee13c154b2e', 'Sao chép mã giảm giá', 'Copy discount code', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(190, 'en', '805bbf660458aa2135ef329f6530467041ae71a5', 'Vòng quay ưu đãi 6 phần thưởng', 'Promotion wheel 6 rewards', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(191, 'en', 'bbc9341e81c3d84243113e1a2f4c959760fe3c59', 'Xem lịch sử trò chuyện', 'View chat history', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(192, 'en', '420f2d7a60b8b5065706322a11169c86f7cd8fc5', 'Bắt đầu đoạn chat mới', 'Start new chat', 'ai', 1, '2026-12-04 15:17:51', '2026-12-04 15:17:51'),
(193, 'en', '7446edd519e9b76694e1ae67d68c1b1c5d197d19', 'Đoạn chat mới', 'New chat', 'ai', 1, '2026-12-04 15:17:52', '2026-12-04 15:17:52'),
(194, 'en', '5c1e1129c0384721066f82936bbcfe689907df92', 'Đóng cửa sổ', 'Close window', 'ai', 1, '2026-12-04 15:17:52', '2026-12-04 15:17:52'),
(195, 'en', 'bcbc6bedf32659a4161e29ca76bca6929e987c98', 'Quay lại hội thoại', 'Back to conversation', 'ai', 1, '2026-12-04 15:17:52', '2026-12-04 15:17:52'),
(196, 'en', 'f69d2c6a1260e39cd5fbbf30eab901d426ad3025', 'Quay lại chat', 'Back to chat', 'ai', 1, '2026-12-04 15:17:52', '2026-12-04 15:17:52'),
(197, 'en', '3bf9eb1573f3aafb84bf775b23d7fcf6f206491a', 'Mở trợ lý tư vấn đặt sân', 'Open court booking assistant', 'ai', 1, '2026-12-04 15:17:52', '2026-12-04 15:17:52'),
(229, 'en', 'd4cd03a0a7a30fa24c4df5aed22ecc3f4f1b4547', 'Ngẫu nhiên & Ghép đội', 'Random & Matchmaking', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(230, 'en', '200309756494e2c71b8ebc6607333672faa623e2', 'Ngẫu nhiên & Ghép đội giao lưu', 'Random & Friendly Matchmaking', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(231, 'en', '545ef234eed8e97849919ae5c4c2de5b421fc7d0', 'Các công cụ tiện ích cho cộng đồng thể thao Buôn Ma Thuột: chia đội nội bộ, bắt cặp giao lưu ngẫu nhiên giữa các đội và chọn sân thay bạn khi chưa quyết định được.', 'Utilities for the Buôn Ma Thuột sports community: internal team shuffling, random friendly matchups between teams, and court selection for you when you haven\'t decided yet.', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(232, 'en', '2ba3f5c50f43941378027f7bdb4f2cd7d58038a0', 'Chia đội nội bộ', 'Internal Team Shuffling', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(233, 'en', '0f897e605a87942db997d11283e92264888bda31', 'Xáo trộn ngẫu nhiên, chia đều 2 đội bóng hoặc ghép đôi cầu lông.', 'Random shuffle, divide evenly into 2 football teams or pair up for badminton.', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(234, 'en', '91ffb3883963105dcf25a2e80474fbf2e4d31745', 'Bắt cặp giao lưu', 'Friendly Matchmaking', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(235, 'en', '0bb2679ea7e5b6cfe6398ea13152a3b385873a4b', 'Nhập tên đội & số người, hệ thống tự động ghép đối thủ phù hợp.', 'Enter team name & number of people, the system will automatically match a suitable opponent.', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(236, 'en', '4309e2ef3f1e2e28ea4de7c4ffba29a2413279dd', 'Nhập file (Word, Excel, TXT...)', 'Import file (Word, Excel, TXT...)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(237, 'en', '95e572eede2374691d73713928bd151cff9c78d3', 'File mẫu', 'Template file', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(238, 'en', 'f32fd8ecc9113df2dbe3720dacc81a35bada830b', 'Xóa nhanh', 'Quick clear', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(239, 'en', '2341d9b3b63a8c968e4e7ce3eedd8fa8038dc85d', 'Chọn môn, khu vực, khung giờ và mức đánh giá sân bạn muốn chơi, sau đó để hệ thống đề xuất ngẫu nhiên nhiều sân còn trống phù hợp.', 'Select sport, area, time slot, and court review rating you want to play, then let the system randomly suggest multiple available courts that fit.', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(240, 'en', '1876f527cc4f7089e75908ea525cd41cc1b0971f', 'Khung giờ (hôm nay)', 'Time slot (today)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(241, 'en', '4b34095c308a27a18a7c47a0bfcba7992da47f73', 'Đánh giá sân', 'Court review', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(242, 'en', '30333d83584f5bf13e5732d6f19178580eb5ca27', 'Tất cả đánh giá', 'All reviews', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(243, 'en', '9bee41157b15516cb1e0c6db58eeea1214dd9ed8', 'Từ 4.8★ trở lên (Xuất sắc)', '4.8★ & up (Excellent)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(244, 'en', '7ffba578d06c965f3844cb5f02692bacfb241b4b', 'Từ 4.5★ trở lên (Rất tốt)', '4.5★ & up (Very good)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(245, 'en', '6e392e940dbf6e23753cae522cf1aee2e9fb5791', 'Từ 4.0★ trở lên (Tốt)', '4.0★ & up (Good)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(246, 'en', '3f3b651cdddc5f4882eb1a0ceda48c9c0878aabb', 'Chỉ sân đã có đánh giá', 'Courts with reviews only', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(247, 'en', 'f1d056a41d02b9fcc2fe0080d37b3bebe3ff872d', 'Chọn giúp tôi', 'Pick for me', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(248, 'en', 'c49d5eb90f4d17d331c2be1a840d466796a92434', 'Ghép đội & Bắt cặp đối thủ (Thử nghiệm)', 'Team & Opponent Matchmaking (Beta)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(249, 'en', '3f4e54de84bbcf89c117ccfb7010d077d2bf4883', 'Bắt cặp giao lưu ngẫu nhiên giữa các đội', 'Random friendly matchmaking between teams', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(250, 'en', '4dadf281c080b2436c68b79b14a401baa383dd32', 'Đội bạn đang thiếu đối thủ cọ xát? Nhập tên đội và số lượng thành viên, hệ thống sẽ tự động ghép cặp ngẫu nhiên với một đội đối thủ phù hợp tại Buôn Ma Thuột.', 'Is your team lacking sparring opponents? Enter your team name and number of members, the system will automatically match you randomly with a suitable opponent team in Buôn Ma Thuột.', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(251, 'en', 'e47fe06109964fd7e4b3e65315b7190f12c8e7d7', 'Tính năng thử nghiệm', 'Beta feature', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(252, 'en', '0ccbab10e94453952108602d4188505cfe9b3bf3', 'Tên đội của bạn', 'Your team name', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(253, 'en', '8d6f2283cabadfdbccc6f807e17901335283f18d', 'Số người chơi', 'Number of players', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(254, 'en', '2e7a386074e00e0a40f73e77bdba8247353cb6b6', '5 người (Sân 5)', '5 players (Pitch 5)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(255, 'en', 'b352086fb2121f892216fccb44e3b44a00331cb5', '7 người (Sân 7)', '7 players (Pitch 7)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(256, 'en', 'fb562fc417490f254f857308510756966df70db8', '11 người (Sân lớn 11)', '11 players (Large pitch 11)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(257, 'en', 'c470633a57dd71240973e645e268202054723b9a', '2 người (Đôi cầu lông)', '2 players (Badminton doubles)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(258, 'en', 'd51c14a6ebaab5acf5a3a028b613386f0a47507a', '4 người (Nhóm cầu lông)', '4 players (Badminton group)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(259, 'en', '2a6f5666a968c51de28f41e07a3a0c09116e6719', '6 người (Nhóm cầu lông)', '6 players (Badminton group)', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(260, 'en', '2878cbf1c02011eed7d4d03afcef19ab4bf23c4e', 'Bóng đá mini', 'Mini football', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(261, 'en', 'af2d91ceec2d9096f79a195ff4b8bf09e5fe0b85', 'Trình độ / Phong cách', 'Level / Style', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(262, 'en', '1121c392a84e2a15b7e46a30f73916c013ff988d', 'Phong trào vui vẻ, rèn thể lực', 'Casual & fun, fitness training', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(263, 'en', '167d7c1e43b7fa7fa9a1d3a026086da943076b7d', 'Trung bình khá, có chút kèo nước', 'Intermediate, friendly wager matches', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(264, 'en', 'c92617416cf7ad4fe10174c6c60ef58bdb3511f0', 'Bán chuyên, cọ xát nhiệt huyết', 'Semi-pro, passionate sparring', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(265, 'en', 'f078af7d59314156978529e3e9d5a2ff200e0f05', 'Giao lưu cuối tuần, lịch sự ít va chạm', 'Weekend friendly, polite with minimal collisions', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(266, 'en', 'bd31bbef657dc309cf3c3092a34f3af135c93e5e', 'Đá thể lực sau giờ làm, kèo nhẹ', 'Post-work fitness match, light game', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(267, 'en', '17ee48c1c9a96f0f3e1fd2ccde29da6e1386fb0e', 'Bắt cặp ngẫu nhiên ngay', 'Random match now', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(268, 'en', 'ac97f82bf2b4f4b3764b5682a883abb50b6f6d0a', 'Đưa đội vào hàng chờ', 'Add team to waiting list', 'ai', 1, '2026-12-04 15:18:20', '2026-12-04 15:18:20'),
(269, 'en', '37056843597ff95077064d5e971577b0e3a3ca80', 'Đang có', 'Active', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(270, 'en', '579284361ecf168731a6ff7fcaa0bc83046a4a0c', 'đội đang tìm đối thủ tại BMT', 'teams looking for opponents in BMT', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(271, 'en', '7b308f8e7543731ad3c2d1c85980067e7469c066', 'Hàng chờ các đội đang tìm đối thủ giao lưu tại BMT', 'Queue of teams looking for friendly matches in BMT', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(272, 'en', 'a9eb29d53240ebc71a76194f58e9532c20777af5', 'Bấm \"Ghép ngay\" để bắt cặp trực tiếp', 'Tap \"Match now\" to pair directly', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(273, 'en', 'ca439eab39af78d535594188842b9fefc5ffb60e', 'Hỗ trợ Word (.docx, .doc, .rtf, .odt), Excel (.xlsx, .csv), Text (.txt, .md, .tsv, .json)', 'Supports Word (.docx, .doc, .rtf, .odt), Excel (.xlsx, .csv), Text (.txt, .md, .tsv, .json)', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(274, 'en', '71d7a878dba77d33071348dd0f50bdfbef850ca4', 'Tải file CSV mẫu', 'Download sample CSV file', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(275, 'en', '9b0bebe8be9e5d860f6ae314960f2f9c5f1710dd', 'Xóa nhanh toàn bộ chữ trong danh sách', 'Clear all text in the list quickly', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(276, 'en', '4d53295bfd662b9308062daf2722c00a23c6c6f0', 'VD: FC Ea Tam, Ban Mê United...', 'Ex: FC Ea Tam, Ban Mê United...', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(277, 'en', 'b3f51b340ca21aa419103bb7f055b196ed6f126f', 'Chọn mẫu hoặc tự ghi...', 'Select a template or write your own...', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(278, 'en', '8d319585dd07df0407f4a7db1c6ef742708b73c1', 'Chọn mẫu phong cách', 'Choose style template', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(279, 'en', '21886cd89da7d9c1d94c4522c12c9a218f16e192', 'Ngẫu nhiên & chia đội - Đặt Sân BMT 24H', 'Random & team split - Đặt Sân BMT 24H', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(280, 'en', 'db2e72a85c0111353856a8c589d0e27ff19b7c19', 'Bóng đá • 7 người', 'Football • 7-a-side', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(281, 'en', 'e047e46aebdf81b579dab407cb493252adfaee89', 'FC Ban Mê United', 'FC Ban Mê United', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(282, 'en', '07ff93bda3111526f32b4098ab0fd91c04ddb32f', 'Kèo nước ngọt, đá nhiệt tình', 'Soft drinks match, play with enthusiasm', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(283, 'en', 'ec71e0740133c6df1961c373b580b4818f39e078', 'Tuấn (0914 234 567)', 'Tuấn (0914 234 567)', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(284, 'en', 'b1e1932f9f4493d73b901e43031e1478b1b8b4fe', 'Ghép ngay', 'Match now', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(285, 'en', 'a06761f9e0a3e275ca461813d891fce287edff01', 'Bóng đá • 5 người', 'Football • 5-a-side', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(286, 'en', '58de71f44d84d6507899b2ee2de9eeda110ebdf9', 'FC Ea Tam Phố Núi', 'FC Ea Tam Phố Núi', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(287, 'en', '72af4358edc5aaa0ac10a94f67da4772dbb157da', 'Thể lực vui vẻ, sau trận giao lưu', 'Fun fitness, social gathering after the match', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(288, 'en', '956533b65e21a94915f83b0ebc2ab8379b877a83', 'Hùng (0988 345 678)', 'Hùng (0988 345 678)', 'ai', 1, '2026-12-04 15:18:24', '2026-12-04 15:18:24'),
(289, 'en', 'f57fad8872ecae435ee72bf220940d387ceaec85', 'Cầu lông • 2 người', 'Badminton • 2 players', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(290, 'en', 'de8d4bec141af435cd302f2ffe6a566db2c9c6bd', 'CLB Cầu Lông Đắk Lắk Trẻ', 'CLB Cầu Lông Đắk Lắk Trẻ', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(291, 'en', '933b8dba6983787837cfe240f72af4c6c4da56ed', 'Đánh đôi cọ xát kinh nghiệm', 'Playing doubles to gain experience', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(292, 'en', 'edf3a53ed8f608c11f23326f6b1b1630af900fea', 'Trang (0905 123 789)', 'Trang (0905 123 789)', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(293, 'en', '2fb9692d305947a6ddff793126fdb3ee9b66499e', 'P. Tự An', 'P. Tự An', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(294, 'en', '3f60b2fb727130b64899694d3e33519e1509db01', 'FC Buôn Ma Thuột Legend', 'FC Buôn Ma Thuột Legend', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(295, 'en', '1104d64d23199585e954e7a999822ef2d0157b23', 'Cọ xát nhiệt huyết, kỹ thuật tốt', 'Passionate play, good technique', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(296, 'en', 'ff2defd26b7cbc49067c0f92ef2fc0acdd28172f', 'Bảo (0935 456 789)', 'Bảo (0935 456 789)', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(297, 'en', 'c77bc43c00312012c6c8572eec980c0a25a36886', 'Cầu lông • 4 người', 'Badminton • 4 players', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(298, 'en', '9542c9ce367b025292bc969559ebb4873506b489', 'P. Tân Lập', 'P. Tân Lập', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(299, 'en', '82531f6a5cd66b6acc1552d17c3934b0ccb2e763', 'Cầu Lông Kpă Klơng', 'Cầu Lông Kpă Klơng', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(300, 'en', 'defdf8203bfc52424fa107c42db6d1eb7314b321', 'Đánh đôi phong trào, vui là chính', 'Recreational doubles, fun is priority', 'ai', 1, '2026-12-04 15:18:28', '2026-12-04 15:18:28'),
(301, 'en', 'fbde3cc8c616d74a084bf61b6aac8217b5d24c43', 'Huy (0979 678 901)', 'Huy (0979 678 901)', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(302, 'en', '3f1d174f387e866f07f27408fb419c11dfa9a54d', 'FC Cao Nguyên Xanh', 'FC Cao Nguyên Xanh', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(303, 'en', '80181f9cc8998a7b8c1dde004a2c101735678b08', 'Đội văn phòng, thể thao cuối ngày', 'Office team, evening sports', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(304, 'en', 'f1433873791c9dd47b32b6c92985ca286f027329', 'Long (0918 890 123)', 'Long (0918 890 123)', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(305, 'en', 'cfe621c0abc46b4a73b61b3f18402862cf7ce893', 'FC Y Jut Brothers', 'FC Y Jut Brothers', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(306, 'en', 'b3f76fe2f2c5111757d055f0ee7339b79ab00a91', 'Bán chuyên, chạy nhiều, đá chắc', 'Semi-pro, high stamina, solid play', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(307, 'en', '7ae29f4a774479b7217f957f186959cce90d5d72', 'Thành (0947 567 890)', 'Thành (0947 567 890)', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(308, 'en', '787a8688f23c14b50caef94d57e84d67e95c4ca8', 'P. Tân Tiến', 'P. Tan Tien', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(309, 'en', '4bd4951c014be820d5c146c095899a7efe2df4e3', 'Cầu Lông Cư M\'gar - BMT', 'Cầu Lông Cư M\'gar - BMT', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(310, 'en', 'b83a13da0858b1f0f0e36237affd08545c04b1b0', 'Đôi nam nữ giao lưu cuối tuần', 'Weekend mixed doubles', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(311, 'en', '8bf296e4c72bd1697c536fd4fb5cea6276a2e5e5', 'Đức (0962 345 012)', 'Đức (0962 345 012)', 'ai', 2, '2026-12-04 15:30:37', '2026-12-05 14:25:44'),
(312, 'en', 'e53c97ff0a72f04de035f0d80dda87428e856332', 'Tìm kiếm sân thể thao - Đặt Sân BMT 24H', 'Search sports courts - Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 15:30:39', '2026-12-05 14:25:44'),
(313, 'en', '739d9877434035733ec17816152d5a48e252aa17', 'Tất cả sân bóng đá', 'All football pitches', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(314, 'en', '48923de16d9ed3a504e690108e409a32176050b6', 'Phường Tân Lợi', 'Tan Loi Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(315, 'en', '59cacbc6c1e5aa11d133c8c02ba385b4728ecff2', 'Phường Tân An', 'Tan An Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(316, 'en', '04f272b6a1cb950728027fa0215768bc54399c6a', 'Phường Thắng Lợi', 'Thang Loi Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(317, 'en', 'f36d17b578762b5a25523de7fadfe546d922ccab', 'Phường Tân Thành', 'Tan Thanh Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(318, 'en', '39d9aec5c609ac53e1d6d3edb6a0447ea24425f6', 'Phường Hòa Thắng', 'Hoa Thang Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(319, 'en', '601a8c3e07826ae3636f79be2cbdd909b0e13f5c', 'Phường Ea Tam', 'Ea Tam Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(320, 'en', 'bf85bc48ae915603dcb0401ffb13ebf18eaf4d72', 'Phường Khánh Xuân', 'Khanh Xuan Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(321, 'en', '93a8df60c40d5d5869aea09339f244888d0051db', 'Phường Thành Công', 'Thanh Cong Ward', 'ai', 2, '2026-12-04 15:30:44', '2026-12-05 14:25:44'),
(322, 'en', 'b2f8c9b9c8967793c45409c5d0bd19a2ca287ac5', 'Phường Thống Nhất', 'Thong Nhat Ward', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(323, 'en', '726688b4558fce396e5bf3ad1af73c20a4ce6986', '13 sân sẵn sàng nhận đặt', '13 courts available for booking', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(324, 'en', 'a7f222fdefc4eaddb81c1dcb2722a0f71e43bfdf', 'Mở cửa 05:00 - 23:00 hằng ngày', 'Open 05:00 - 23:00 daily', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(325, 'en', '3dddc3cd23061b78cd8184b0d6d56e401c799095', 'Buổi tối', 'Evening', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(326, 'en', 'c8be166cd85cbdf0fe2b73a5b9f3373012a078d5', 'Mở cửa 06:00 - 22:30 hằng ngày', 'Open 06:00 - 22:30 daily', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(327, 'en', '05e1ee4b1c8e53aa9727b9d105862d2f5e11ff88', 'Mở cửa 06:00 - 23:00 hằng ngày', 'Open 06:00 - 23:00 daily', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(328, 'en', '3f26fe06a66c4759e3465315d4aa41999d0ceb52', 'Mở cửa 05:30 - 22:00 hằng ngày', 'Open 05:30 - 22:00 daily', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(329, 'en', 'f1cd5aef8b52721e289c0c76c20a728f64db4a6b', 'Sân bóng Thắng Lợi - sân bóng đá tại Buôn Ma Thuột', 'Thang Loi football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(330, 'en', '1780be61af726c579912ac1fd329487d0e21ee59', 'Lưu vào sân yêu thích', 'Save to favorite courts', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(331, 'en', 'd8de3a54d4a962b35a5758f8c89e790ee08e6002', 'Sân bóng BMT Arena - sân bóng đá tại Buôn Ma Thuột', 'BMT Arena football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(332, 'en', '7b938ad0d4af2efe4e8b13d914b1879ee5328768', 'Bỏ khỏi sân yêu thích', 'Remove from favorite courts', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(333, 'en', '15799d27a935dc89aab48d7e41081cc6c57f6731', 'Sân bóng FC Đắk Lắk - sân bóng đá tại Buôn Ma Thuột', 'FC Đắk Lắk football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(334, 'en', 'b0ab971fb07ad3e01b0d7f8bc9ace19dc58d5285', 'Sân bóng Tân Thành - sân bóng đá tại Buôn Ma Thuột', 'Tan Thanh football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(335, 'en', '88dba5a9a06a204b93ef7f391453b7856ee52f12', 'Sân bóng Hòa Thắng - sân bóng đá tại Buôn Ma Thuột', 'Hoa Thang football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(336, 'en', 'b46ce0c1b42799860bc8dd278bd66db5f199b2d4', 'Sân bóng Ea Tam Sport - sân bóng đá tại Buôn Ma Thuột', 'Ea Tam Sport football pitch - football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 15:30:45', '2026-12-05 14:25:44'),
(596, 'en', '6d837a514fa8eb8c972b740e5a256942d86c84a3', 'Ưu đãi & mã giảm giá - Đặt Sân BMT {{0}}H', 'Promotions & discount codes - Đặt Sân BMT {{0}}H', 'ai', 2, '2026-12-04 15:55:05', '2026-12-05 14:25:44'),
(597, 'en', '615f6531c8118e1ed62096d85a0e7a317895da79', '{{0}} ngày {{1}}', '{{0}} days {{1}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(598, 'en', '3431901f73d6ef438a1fc7b0ef2fb629bafd3400', 'Hỏi đáp giá sân, lịch trống, chính sách {{0}}', 'Inquire about court prices, available schedules, and {{0}} policy', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(599, 'en', '10f3eaa49e003fb1543ef3ad6c1d40366dbba777', 'Về BMT {{0}}H', 'About BMT {{0}}H', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(600, 'en', '83174612e08db790e56d28a3d22064f8ff322497', 'Quy định đặt cọc, giữ chỗ {{0}} phút và hoàn cọc', 'Deposit policy, {{0}}-minute reservation hold, and refund policy', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(602, 'en', '73094d52a9c84b6f3b68466c9ad42f865cfba964', '{{0}} thông báo chưa đọc', '{{0}} unread notification', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(603, 'en', '4d7c1baf3552f602944d386a6cc6d28553c01f90', 'Tất cả ({{0}})', 'All ({{0}})', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(604, 'en', '90f95e717ce3da7fed8361a1e6114c1d661ae217', 'Cá nhân ({{0}})', 'Personal ({{0}})', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(605, 'en', 'd084477ba234a8ba5ddab142fda5605e7f8c9787', 'Chủ sân ({{0}})', 'Court owner ({{0}})', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(606, 'en', 'c978ad4b4da04d50a35bed2eac653f95eba2aea2', 'Chưa đọc ({{0}})', 'Unread ({{0}})', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(607, 'en', '9ee05de8cee139550d3434f4d259ce5819bbc8a4', 'Chúc mừng trúng Tặng {{0}} chai nước suối (NUOCFREE)!', 'Congratulations on winning Free {{0}} bottle of water (NUOCFREE)!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(608, 'en', 'aef0594e98ff8ce636bbf54c9d9b18f374ec4ac2', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'The reward from the Promotion Lucky Wheel has been saved to your voucher wallet and is ready to apply when booking a court.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(609, 'en', 'f8341d455a6227c6193065b7f4167aa00e647614', '{{0}} giờ trước', '{{0}} hours ago', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(610, 'en', '4cbabade73c616d50fc983262082de78fc0704f9', 'Đánh giá sân sau lượt chơi #BMT{{0}}-{{1}}', 'Review the court after your match #BMT{{0}}-{{1}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(611, 'en', '22ae43eaf0c3ef92279d110cddd12766940301b8', 'Bạn vừa hoàn thành trận tại Sân bóng FC Đắk Lắk ngày {{0}}. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'You just completed a match at Dak Lak Football Pitch on {{0}}. Share your feedback to help other players!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(612, 'en', '7c0b9d17c96266216f12a260169becc43a7934ae', 'Bạn vừa hoàn thành trận tại Sân bóng Hòa Thắng ngày {{0}}. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'You just completed a match at Hoa Thang Football Pitch on {{0}}. Share your feedback to help other players!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(613, 'en', 'a66e3d5c26cbefbafea51f94c2ac4f67d662bfd0', 'Hoàn tiền cọc đơn #BMT{{0}}-{{1}}', 'Deposit refund for booking #BMT{{0}}-{{1}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(614, 'en', '4b27a912c651277bdefef8f67f8cc694fd12671e', 'Chủ sân đã hoàn số tiền {{0}} cho bạn.', 'The court owner has refunded {{0}} to you.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(615, 'en', '27724136c086e86ea6d0750416df69ec1878f7fa', 'Đơn đặt sân #BMT{{0}}-{{1}} đã bị từ chối / hủy', 'Booking #BMT{{0}}-{{1}} has been rejected / cancelled', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(616, 'en', 'b29f33c44124fb7daa9981b26c667c55b5a418e8', 'Lý do: afffffffffa.', 'Reason: afffffffffa.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(617, 'en', '111b5d64358f8ee732355a354e3758569c8607b7', 'Đơn đặt sân #BMT{{0}}-{{1}} đã được duyệt!', 'Booking #BMT{{0}}-{{1}} has been approved!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(618, 'en', '424574abf5e847c6b4b5fec5ca51b0bed5c94924', 'Chủ sân đã xác nhận đơn đặt sân tại Sân bóng đá Điện Biên ngày {{0}}. Vui lòng kiểm tra vé và giờ chơi.', 'The court owner has confirmed the booking at Dien Bien Football Pitch on {{0}}. Please check your ticket and playing time.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(619, 'en', 'bc9c8cc8916647df705e852e336c9356cda933d8', 'Xác nhận thanh toán đơn #BMT{{0}}-{{1}} thành công!', 'Payment confirmation for booking #BMT{{0}}-{{1}} successful!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(620, 'en', '5c139e85e785d659e8dd3cada7ec467662b9ded1', 'Hệ thống đã nhận tiền cọc {{0}} cho đơn đặt sân tại Sân bóng Thắng Lợi. Vé đặt sân của bạn đã chính thức được kích hoạt!', 'The system has received the deposit of {{0}} for the booking at Thang Loi Football Pitch. Your booking ticket has been officially activated!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(621, 'en', '14f0e065ce8f6791de8b299b0a084360f667edaf', 'Chủ sân đã xác nhận đơn đặt sân tại Sân bóng Thắng Lợi ngày {{0}}. Vui lòng kiểm tra vé và giờ chơi.', 'The court owner has confirmed the booking at Thang Loi Football Pitch on {{0}}. Please check your ticket and playing time.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(622, 'en', '9cd65111095f3d994a67a9a7c993c29ce5bb3cb2', 'Đăng ký chủ sân đã được duyệt!', 'Court owner registration approved!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(623, 'en', '88bc129df429b900f8fea66adf830a19aab4c99f', 'Chúc mừng bạn! Yêu cầu đăng ký cơ sở \"Sân bóng đá Điện Biên\" đã được phê duyệt. Kênh chủ sân đã sẵn sàng hoạt động.', 'Congratulations! Your registration request for \"Dien Bien Football Pitch\" has been approved. The court owner channel is now ready to operate.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(624, 'en', '5bf45e381debd1e8a591afb5deae77a505e86448', 'Lịch cố định đang hoạt động', 'Active recurring schedule', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(625, 'en', '5c7b4c5e2bdb0495f62e1a7e335eba476dece6c3', 'Lịch cố định Sân bóng BMT Arena (Thứ {{0}} & Thứ {{1}}, {{2}}) đã được chủ sân xác nhận.', 'Recurring schedule for BMT Arena Football Pitch (Monday {{0}} & Tuesday {{1}}, {{2}}) has been confirmed by the court owner.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(626, 'en', 'cdbe603a33b1e2dbe2e68d9f4ce01ec1d88716d9', 'Chào mừng bạn đến với Đặt Sân BMT {{0}}H!', 'Welcome to Đặt Sân BMT {{0}}H!', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(627, 'en', '11aeb068145b783b7099bbfd843fe280bef2cf20', 'Bạn đang có {{0}} voucher ưu đãi trong Ví voucher. Đặt sân ngay để áp dụng nhé.', 'You have {{0}} promotional vouchers in your voucher wallet. Book a court now to apply them.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(628, 'en', 'd33811cb96f577915bd9ca351d6011a545681a22', 'Xem tất cả thông báo →', 'View all notifications →', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(629, 'en', '77e013aa0bc29e7c055c943ca4c5cc2b53024569', 'Tổng hợp mã giảm giá đang chạy từ các chủ sân trên Đặt Sân BMT {{0}}H. Chọn mã phù hợp, sao chép và dán khi đặt sân để trả ít hơn cho buổi chơi.', 'Summary of active discount codes from court owners on Đặt Sân BMT {{0}}H. Choose a suitable code, copy and paste it when booking to pay less for your session.', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(630, 'en', 'e74afacf3a640a23dc2b2def4d9c0dd0383ee8f3', '{{0}}K', '{{0}}K', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(631, 'en', 'e3e9bbd273f42d33be5af0d479ee5bff01e5ddad', 'Giảm {{0}}', 'Discount {{0}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(632, 'en', 'cf12ce3e88c136cfdd4b8c6f0402b2976cc80c3c', 'Giảm {{0}}K cho đơn từ {{1}}K', 'Discount {{0}}K for orders from {{1}}K', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(634, 'en', '17db7b63b7476c3940d35ec9d642bd200b663429', 'Đơn từ {{0}}', 'Orders from {{0}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(635, 'en', '79ade5eb9ae49cb69fdf60434acf1de88d568474', 'Còn {{0}}', 'Remaining {{0}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(636, 'en', '181c0ea151baf8e9e0784b887d95450e093825c9', 'Đã lưu {{0}}', 'Saved {{0}}', 'ai', 2, '2026-12-04 15:55:08', '2026-12-05 14:25:44'),
(637, 'en', '96a4ee9cc7eb637dde3fda3e208d5a1d72d319af', 'Hiệu lực {{0}}h sau khi lưu ví', 'Valid for {{0}}h after saving to wallet', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(638, 'en', 'd56e2eafb669eb5d49e7619ec2735d82a93e180b', 'Giảm {{0}}k cho đơn đặt sân từ {{1}}k', 'Discount {{0}}k for bookings from {{1}}k', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(640, 'en', 'd0562d6a709b6da292288c8e772ea3758f5f0e15', 'T{{0}}, CN', 'Sat{{0}}, Sun', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(641, 'en', 'e3fb94dfa5303644e1c7d4fe094318e48947d23c', 'Giảm {{0}}, tối đa {{1}}', 'Discount {{0}}, max {{1}}', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(642, 'en', 'b2e5be2af8e576cbb59de92a7ede9691f81480ab', 'Giảm {{0}} cho các khung giờ sáng từ {{1}} đến {{2}}.', 'Discount {{0}} for morning time slots from {{1}} to {{2}}.', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(643, 'en', '1c0488fc129ddd70744f146ea7e8fab431915e92', 'T{{0}}, T{{1}}, T{{2}}, T{{3}}, T{{4}}', 'Mon{{0}}, Tue{{1}}, Wed{{2}}, Thu{{3}}, Fri{{4}}', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(644, 'en', 'f79e59c961c560aa48380ab7468997015e4e3faa', 'Giảm {{0}} cho lần đặt sân đầu tiên.', 'Discount {{0}} for the first court booking.', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(645, 'en', 'ebdb9007f4890a2c7589429eececbc793b562a26', 'Hệ thống BMT {{0}}H', 'BMT {{0}}H System', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(646, 'en', '0114032b6dbdd69c8575cce5ad9955def93db4b0', 'Giảm {{0}} cho đơn đặt Thứ Bảy, Chủ Nhật.', 'Discount {{0}} for Saturday and Sunday bookings.', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(647, 'en', 'a837c1f8f698173559f3a3bc4fd714843cc9ff35', 'tuần ({{0}} lượt / {{1}} ngày)', 'week ({{0}} turns / {{1}} days)', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(648, 'en', '39710d9ad756f5209919969d3db5b52aec5cca83', 'bạn nhận {{0}} lượt quay miễn phí để trúng mã giảm {{1}}, {{2}}, {{3}}, {{4}} hoặc tặng nước uống. Nếu đã đăng nhập, phần thưởng tự động lưu vào', 'you get {{0}} free spins to win discount codes {{1}}, {{2}}, {{3}}, {{4}} or free drinks. If logged in, rewards are automatically saved to', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(649, 'en', '7ecd56c4625bd582b999215dc873f55fb1799276', '{{0}} Nước', '{{0}} Drink', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(650, 'en', 'e5786740b69f7f453aecf8b6680f130e7367fad4', '+{{0}} Phút', '+{{0}} Minutes', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(651, 'en', 'e7017ac78536b876de2cbff6d9cdc556ca5bb1ad', 'Tặng {{0}} chai nước suối', 'Free {{0}} bottle of mineral water', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(652, 'en', 'f9f14c4b99694b1eef2471551cd19d6dc1ce23d4', 'Giảm {{0}} tiền sân', 'Discount {{0}} on court fee', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(653, 'en', 'e294105c80fe74f5a9373988ba2f6ce8b4b9fcd1', 'Áp dụng cho mọi khung giờ từ {{0}}', 'Applies to all time slots from {{0}}', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(654, 'en', '1a82194d4fff0386cd258d0b42cb614f4871579f', 'Voucher {{0}}', 'Voucher {{0}}', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(655, 'en', 'fb09707fa8740da88df50db98eb583cc5d66fbd7', 'Trừ trực tiếp {{0}} vào đơn đặt sân', 'Directly deduct {{0}} from the booking', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(656, 'en', '5ba33cc1d1e0d149be8f0b8ce9c792c8931b8cde', 'Giảm {{0}} giờ vàng', 'Discount {{0}} during peak hours', 'ai', 2, '2026-12-04 15:55:09', '2026-12-05 14:25:44'),
(657, 'en', '3d6d867c650d041e83d0c33691b6d11b4e28e4fd', 'Cài đặt thông báo', 'Notification settings', 'ai', 2, '2026-12-04 16:27:54', '2026-12-05 14:25:44'),
(658, 'en', '91b9ab257fa2927ff3c725df854a4b90dc060ed7', 'Áp dụng khung sáng – chiều {{0}} - {{1}}', 'Applicable for morning – afternoon time slot {{0}} - {{1}}', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(659, 'en', 'd99aa3696e0344493705cb41a6d895a4e77cca72', 'Voucher VIP {{0}}', 'VIP Voucher {{0}}', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(660, 'en', '89549be19c72642150c21033098c0b3aa86278c4', 'Áp dụng cho đơn đặt từ {{0}}', 'Applicable for bookings from {{0}}', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(662, 'en', '1de8ff6036f94549b8dbb873eebe038ebbc6ee5d', 'Tặng {{0}} phút chơi thêm', 'Free {{0}} extra playing minutes', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(664, 'en', 'a36c5e4c454aa8683e3f81d11de7651f0fde91fb', '. Tất cả các quyền được bảo lưu.', '. All rights reserved.', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(665, 'en', '632fd6743192646e7811297923e1bdc0ab2d8bae', 'Trợ lý AI BMT {{0}}H', 'BMT AI Assistant {{0}}H', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(666, 'en', '3c279998a8fdf22960c144e976a533eb86b4bd46', '{{0}} cuộc trò chuyện', '{{0}} conversations', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(667, 'en', '87c9ce7df57fdc9f79a1448555107fa49c464aea', 'Chào bạn, mình là trợ lý AI của Đặt Sân BMT {{0}}H. Bạn cần hỏi về giá sân, khung giờ trống, lịch cố định hay ưu đãi hôm nay?', 'Hello, I am the AI assistant of Đặt Sân BMT {{0}}H. Do you need to ask about court prices, available time slots, recurring schedules, or today\'s promotions?', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(668, 'en', '43c63bef12554b084c8490159290be0ada21ff57', '{{0}} - {{1}}/h (Ví dụ: Sân Hòa Thắng {{2}}k/h, BMT Arena {{3}}k/h, FC Đắk Lắk {{4}}k/h). •', '{{0}} - {{1}}/h (Example: Hòa Thắng court {{2}}k/h, BMT Arena {{3}}k/h, FC Đắk Lắk {{4}}k/h). •', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(669, 'en', 'b3842895d3fcc68c27044880d0c30faa84dcb820', '{{0}} - {{1}}/h (Ví dụ: Tân An Smash {{2}}k/h, Cầu lông BMT {{3}}k/h, Victory {{4}}k/h). Giá trên có thể chênh lệch nhẹ vào giờ cao điểm. Bạn muốn đặt sân nào hoặc ở khu vực nào để mình kiểm tra trống lịch nhé! 📞 Hotline hỗ trợ {{5}}:', '{{0}} - {{1}}/h (Example: Tân An Smash {{2}}k/h, BMT badminton court {{3}}k/h, Victory {{4}}k/h). Prices above may vary slightly during peak hours. Which court or area would you like to book so I can check availability for you! 📞 Support hotline {{5}}:', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(670, 'en', '2a5fae67e06e51d6e4481556660167c6191cc2bc', 'Dạ, tối nay lượng khách đặt sân tại BMT rất đông nên các khung giờ đẹp ({{0}}h - {{1}}h) thường kín nhanh ạ. Bạn muốn tìm', 'Yes, tonight the number of court bookings in BMT is very high, so prime time slots ({{0}}h - {{1}}h) usually fill up quickly. Would you like to find', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(671, 'en', 'adaaeca6d53b42d6ed55d59b5838705b98ed10f8', 'Nhập mã (VD: GIOVANG, BMT{{0}}K...)', 'Enter code (Ex: GIOVANG, BMT{{0}}K...)', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(672, 'en', 'e0585f68e43b4f435e65e97a4f677fdb4d998b87', 'Vòng quay ưu đãi {{0}} phần thưởng', 'Promotion lucky wheel {{0}} rewards', 'ai', 2, '2026-12-04 16:27:57', '2026-12-05 14:25:44'),
(673, 'en', 'cce42c90876af12a7d242e19a152185065cc8b9e', 'Không có thông báo nào trong mục này.', 'No notifications in this section.', 'ai', 2, '2026-12-04 16:32:12', '2026-12-05 14:25:44'),
(674, 'en', '397312cbb4a8765fbb5dda872b27cb82d8128db4', 'Đặt sân - Đặt Sân BMT {{0}}H', 'Book a court - Đặt Sân BMT {{0}}H', 'ai', 2, '2026-12-04 16:55:46', '2026-12-05 14:25:44'),
(675, 'en', 'd3bf033d8364bd3b2c84fd5ca7c0a5b7ed7656cb', 'Đã gửi yêu cầu đặt sân #BMT{{0}}-{{1}}', 'Booking request #BMT{{0}}-{{1}} sent', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(676, 'en', 'aa411fe6ad7637a8150889ebbb0577dc4df7996c', 'Đơn tại Sân bóng FC Đắk Lắk ngày {{0}} ({{1}}) đang chờ chủ sân xác nhận.', 'Booking at Sân bóng FC Đắk Lắk on {{0}} ({{1}}) is pending court owner confirmation.', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(677, 'en', 'b8301e0f8861b3415f60046333d109e180faa5fd', '{{0}} phút trước', '{{0}} minutes ago', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(678, 'en', '29988455759f148b58ce15adf48c41f616729104', 'Bước {{0}}', 'Step {{0}}', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(679, 'en', 'f3873a6a6b2c642a8ff17f5c013bde1d75af2bfc', 'Chọn sân & giờ', 'Select court & time', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(680, 'en', '3b82e806f06a5d47879cc03f2351c3eab6099a49', 'Duyệt & Chuyển cọc', 'Review & Transfer deposit', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(681, 'en', '282999ef685e9b1f18a37093e22a786e064537b4', 'Thông tin người đặt', 'Booker information', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(682, 'en', '36b9564ee7dc458881e4b2afc1036c37a40bc004', '{{0}} số, bắt đầu bằng {{1}}. Chủ sân gọi xác nhận theo số này.', '{{0}} digits, starting with {{1}}. The court owner will call to confirm using this number.', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(683, 'en', '1576299185d626b4ccf0e2be9d08f52d35183575', 'Email nhận thông tin đặt sân', 'Email for booking details', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(684, 'en', '04487343000d6004575ac06799e9563946268f37', 'Bắt buộc. Thông tin đơn đặt sân và vé điện tử QR sẽ được gửi về email này.', 'Required. Booking information and QR e-ticket will be sent to this email.', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(685, 'en', '6b6162b469f414611895b962a1fe8a54e93b1016', 'Dịch vụ & Đồ thuê tại sân', 'Services & Rental items at the court', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(686, 'en', 'ec81ce4bd61a8bce736cade47e73cee1a6a5d95a', 'Phục vụ trực tiếp tại sân. Bấm \"Chọn phân loại\" để chọn quy cách, kích cỡ theo nhu cầu.', 'Provided directly at the court. Tap \"Select option\" to choose specifications and sizes as needed.', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(687, 'en', '6c504785ec0e095785f8790a3c73da198f2b81c0', 'Nước suối Aquafina {{0}}ml', 'Aquafina bottled water {{0}}ml', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(688, 'en', 'd7a0d98584db472ed604c4f04656a553df83824d', '{{0}} phân loại', '{{0}} options', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(689, 'en', '04a6714f705982ba6d9d2ff736c4ff72dcc5b68b', 'Chọn quy cách & nhiệt độ', 'Select specification & temperature', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(690, 'en', '9116abee86c109b407b23cc3bb88ca10715b1d90', 'Chọn phân loại', 'Select option', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(691, 'en', 'a77bf4d713dbd6b02377d09ed33db3304d72c42e', 'Revive chanh muối', 'Revive salted lemon', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(692, 'en', '590dcf5e16e34d422be94ab71df3f04a5e19bba9', '{{0}}/chai', '{{0}}/bottle', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(693, 'en', '1d8d878e6eac53aeddf473c85573372a803a6924', 'Chọn dùng', 'Select', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(694, 'en', '6fe71c7f3daa4a98c8f4ded459b2a1b1b75ab42b', 'Sting dâu', 'Sting strawberry', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(695, 'en', 'd2da401bf0051028cc39efd4fa8ba63ac11180f1', 'Chọn dòng vợt, độ căng cước', 'Select racquet series, string tension', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(696, 'en', 'd8f9ec44d5a58dcb19ea1a5e2f8bb88e36be6619', 'Hộp cầu lông ({{0}} quả)', 'Badminton shuttlecock tube ({{0}} shuttlecocks)', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(697, 'en', 'b542f6b94c3b77b6f1a254991296ad50c741dcf6', '{{0}}/hộp', '{{0}}/tube', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(698, 'en', '5683b737bf57ef0cb8c376703c72579aa6fc15e9', 'Mã giảm giá', 'Discount code', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(699, 'en', '2f7bad7abccfcc2f15be37c3087fb628ea89fa34', 'Xem tất cả mã đang chạy', 'View all active codes', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(700, 'en', '7f3e511eb80081fae0b6a382bb6088b38ad1c02c', 'Nhập mã ưu đãi của chủ sân nếu bạn có hoặc chọn từ danh sách voucher.', 'Enter the court owner\'s promotion code if you have one or select from the voucher list.', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(701, 'en', '1e948c591368ab41a45fee75eb55f43727dc0402', 'Áp dụng', 'Apply', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(702, 'en', 'e5ab0cd518286146f4beec8812e3dd625b1e81a9', 'Chọn voucher', 'Select voucher', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(703, 'en', '794d6ba0e1eb5103abddeb26103ad651a571db6c', 'Gửi yêu cầu đặt sân', 'Send booking request', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(704, 'en', '0ae10dc22e8854b9dfa7fadc59f1df37a250aee0', 'Hạng sân', 'Court tier', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(705, 'en', '6728f7b0ade4fa9d49cc641aa3d29d69f1ea165d', 'Không gian', 'Space', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(706, 'en', 'bb3e974012f24ca12247367706ed4f26c6cad2db', 'Trong nhà (Có mái che)', 'Indoor (Covered)', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(707, 'en', 'f2e5c81469efd83fffe4a5dd65c58a3d5cf3f1d7', 'Hình thức đặt', 'Booking type', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(708, 'en', 'c40817937e4c1b697c676a63b98ceae25b5e7514', 'Theo buổi', 'By session', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(709, 'en', 'ff4e69394eb3ec222698dca3d414b81dce6384f9', 'Khung giá', 'Pricing tier', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(710, 'en', 'ca1dd55d701fe2ab14d5d5722c0f73ab31737a10', 'Tối', 'Evening', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(711, 'en', '12e26b75a07c908dc808084dd25b6b12a7fef1c1', '{{0}} - {{1}} · {{2}}/giờ', '{{0}} - {{1}} · {{2}}/hour', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(712, 'en', 'dbcfc187e186b7fac1e96cfe060f16bfcb3a9f1e', 'Tiền sân gốc ({{0}} phút):', 'Original court fee ({{0}} minutes):', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(713, 'en', 'a79cf25045df97ee9b1d1f4b6ed02c2128426c94', 'Tổng tiền sân:', 'Total court fee:', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(714, 'en', '998477067cbb80e1815ce5011015164ef94e8927', 'Tiền cọc ({{0}}):', 'Deposit ({{0}}):', 'ai', 2, '2026-12-04 16:55:49', '2026-12-05 14:25:44'),
(715, 'en', '1804bf1281360db1094ead0172862a485eb8bcb1', 'Chuyển sau khi chủ sân duyệt', 'Pay after court owner approval', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(716, 'en', '7cc7f1e437a31ffbb0336eeeaf40ab59274438a9', 'Còn lại thanh toán tại sân:', 'Remaining balance payable at the court:', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(717, 'en', '83ec191a36a8f35501efbfa79fea42d55f252cdf', 'Sau khi gửi yêu cầu, chủ sân sẽ duyệt lịch. Khi chủ sân duyệt, bạn có', 'After submitting the request, the court owner will review the schedule. Once approved, you have', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(718, 'en', 'a3c75d6bf3187ea8f7eced09ae931353519772ed', '{{0}} phút', '{{0}} minutes', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(719, 'en', '39e6e37c68ab4a09bf0ce3203d62c78ed875a3ce', 'để chuyển cọc giữ chỗ. Quá {{0}} phút chưa cọc, sân sẽ tự động hủy.', 'to transfer the deposit to hold the booking. If no deposit is made after {{0}} minutes, the booking will be automatically cancelled.', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(720, 'en', '6842f84ca82872990b79ea25d98709869de5d28f', 'Ngày chơi gần nhất:', 'Nearest play date:', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(721, 'en', 'c902380ef9e413ad2cc8ae90f8766e29bf7bd90f', 'Nhập mã, ví dụ BMT{{0}}', 'Enter code, e.g., BMT{{0}}', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(722, 'en', 'ecef5365672cf3f847863faed4a2a504bcb90f51', 'Ví dụ: đội mình {{0}} người, cần thêm {{1}} áo bib...', 'Example: our team has {{0}} people, need {{1}} more bibs...', 'ai', 2, '2026-12-04 16:55:50', '2026-12-05 14:25:44'),
(723, 'en', 'f28dcddfc3a1d2ad3f8c8bd051b32bcc3a0a0a33', 'Giờ vàng giảm {{0}} buổi sáng — Nhập mã GIOVANG khi đặt sân từ {{1}} đến {{2}} các ngày trong tuần.', 'Peak hours discount {{0}} in the morning — Enter promo code GIOVANG when booking a court from {{1}} to {{2}} on weekdays.', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(724, 'en', '99586f7d0d81a7d87f15e3ae3fe2903d9423b4fc', '{{0}} sân đang hoạt động', '{{0}} active courts', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(725, 'en', 'b2c22436e8d62bdf93b4f3c2889a508706453289', '“Mình đặt sân BMT Arena cho đội mỗi thứ Ba hằng tuần. Thao tác nhanh, giá hiển thị rõ ràng và chủ sân xác nhận rất sớm. Không còn cảnh gọi điện hỏi từng sân như trước.”', '“I book BMT Arena for my team every Tuesday. Fasting booking, clear pricing, and very quick confirmation from the court owner. No more calling around for each court like before.”', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(726, 'en', 'a831647e9cdcd296e8d82b514eb9db25ef13eb02', '“Nhóm mình toàn người mới chơi, nhờ xem trước khung giờ trống và tiện ích nên chọn được sân Victory có điều hòa, chơi rất thoải mái. Giao diện dễ dùng, mẹ mình cũng đặt được.”', '“Our group consists of beginners, thanks to checking available time slots and amenities in advance, we chose Victory court with air conditioning, playing very comfortably. Easy-to-use interface, even my mother can book.”', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(728, 'en', 'fe403a2c75e40717c3b36c13db5c70a42ae26e3e', 'Trần Thu Hà', 'Trần Thu Hà', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(729, 'en', 'b5295b05b4548345e4b6266512c626db51d4ee06', '“Điểm mình thích là thông tin sân rõ: mặt cỏ, giờ mở cửa, chỗ để xe. Đặt sân Thắng Lợi lúc {{0}} giờ vẫn nhận, rất hợp với người đi làm về muộn.”', '“What I like is the clear court info: turf type, opening hours, parking lot. Booking Thắng Lợi court at {{0}} o\'clock is still accepted, very suitable for those who get off work late.”', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(731, 'en', 'fc07d1d442748bed7186910664b19ac5e7b743dc', 'Phạm Đức Long', 'Phạm Đức Long', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(732, 'en', 'd62cc6df5ecd40816a5c492ed626068134290b57', 'sân đang hợp tác', 'partnered courts', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(733, 'en', 'c3be2a92d47f215844d36fb1fea73b284040883a', 'Có sân trống? Đưa sân lên Đặt Sân BMT {{0}}H', 'Have available courts? List your court on Đặt Sân BMT {{0}}H', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(734, 'en', '82ac59569c2537a8711df71ad56b466e7239765c', 'Mở tài khoản đối tác miễn phí, đăng thông tin sân và bắt đầu nhận đơn đặt sân ngay trong tuần. Bạn toàn quyền quyết định giá, khung giờ và chính sách cọc của sân mình.', 'Open a free partner account, publish your court info, and start receiving bookings within the week. You have full control over your court\'s pricing, time slots, and deposit policy.', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(735, 'en', '53be26892188cb9e240e7351084ae245c9be7d11', 'Lịch sân tự động', 'Automated schedule', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(736, 'en', 'd2e5d712567ef4357d22ddc338cfd7d68ce374cf', 'Đơn đặt sân đổ về một màn hình, không cần ghi sổ tay.', 'Bookings flow into a single screen, no manual notebook needed.', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(737, 'en', '2a23caaa05389900c3dac7b6d4aabf0c8a345265', 'Doanh thu rõ ràng', 'Clear revenue', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(738, 'en', 'aa942fbbd0a889381f379b007743c2474229e897', 'Theo dõi doanh thu theo ngày, tuần, tháng và từng khung giờ.', 'Track revenue by day, week, month, and each time slot.', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(739, 'en', '57f7605371ad0e45d25bc559353f8eacd34d38bc', 'Đối soát chuyển khoản', 'Bank transfer reconciliation', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(740, 'en', '9a5c9f52f10b6734f28c3fe6791360ed85abb55d', 'Xác nhận cọc minh bạch, hạn chế khách bom sân.', 'Transparent deposit confirmation, minimizing no-shows.', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(741, 'en', 'a87cb57ea5a6f8d8d5ff33d15b255bf9632d25dd', 'Đã có tài khoản chủ sân', 'Already have a court owner account', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(742, 'en', '70b57e7272b84a25d0c7bd79762f4b09eb262510', 'Sân bóng đá Buôn Ma Thuột - Đặt Sân BMT {{0}}H', 'Buôn Ma Thuột Football Pitch - Đặt Sân BMT {{0}}H', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(743, 'en', '8e2c7db86204d4e9a7bf8180ebb7dfb5f30a7d3f', 'Sân bóng đá cỏ nhân tạo được chiếu sáng về đêm tại Buôn Ma Thuột', 'Artificial turf football pitch with night lighting in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(744, 'en', 'c8e5ca89fee57a80264b2da957e2118657c6b70e', 'Sân bóng đá Buôn Ma Thuột', 'Buôn Ma Thuột Football Pitch', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(745, 'en', '6f8037d5199dd7ae2b6c2d9d9a39b188202d13fb', 'Sân bóng đá tại Buôn Ma Thuột', 'Football pitch in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(746, 'en', '9497efef9e9c2747766830fa675554cf278c40da', 'Sân cầu lông Buôn Ma Thuột', 'Buôn Ma Thuột Badminton Court', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(747, 'en', '487acb20b778f444296a27a9512a051e512afcac', 'Sân cầu lông tại Buôn Ma Thuột', 'Badminton court in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(748, 'en', '40d3426c8a8a72058ed79309830685c06773d563', 'Trở thành đối tác chủ sân Đặt Sân BMT {{0}}H', 'Become a court owner partner of Đặt Sân BMT {{0}}H', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(749, 'en', '7e77a3c036d2176d1f2a0e5f6c51bcde4180807c', 'Chủ sân thể thao quản lý lịch đặt sân trên Buôn Ma Thuột', 'Sports court owners manage booking schedules in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(750, 'en', '866c3a5c9cef8747c49c6663c3389d03a77726fd', 'Đặt Sân BMT {{0}}H - Đặt sân bóng đá & cầu lông Buôn Ma Thuột', 'Đặt Sân BMT {{0}}H - Book football & badminton courts in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(751, 'en', '0db605d648d49c2503fc4b207441ae993c6a222e', 'Mở cửa {{0}} - {{1}} hằng ngày', 'Open {{0}} - {{1}} daily', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(752, 'en', 'c80fad0cf283838a2b1b83c5163939c81316ff70', 'Nhà thi đấu Cầu lông Buôn Ma Thuột - sân cầu lông tại Buôn Ma Thuột', 'Buôn Ma Thuột Badminton Arena - badminton court in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(753, 'en', 'e57feada5b6631f8908f13a98b18545cfa16a113', 'Cầu lông Victory BMT - sân cầu lông tại Buôn Ma Thuột', 'Victory BMT Badminton - badminton court in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(754, 'en', '234d0a1e8afece3eb6146b2b4328e3d49afecb56', 'Cầu lông Hòa Thắng Arena - sân cầu lông tại Buôn Ma Thuột', 'Hòa Thắng Arena Badminton - badminton court in Buôn Ma Thuột', 'ai', 2, '2026-12-04 16:55:54', '2026-12-05 14:25:44'),
(757, 'en', 'd413191e9bf69f207acac94a5782794fa0559f67', 'Đã gửi yêu cầu đặt sân #BMT20261204-9222', 'Booking request #BMT20261204-9222 sent', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(758, 'en', '2b6775a2b383096d08e67e0675a09cec7be67849', 'Đánh giá sân sau lượt chơi #BMT20261122-2985', 'Review court after play session #BMT20261122-2985', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(759, 'en', 'e80eb4ef08cced8daacae0b339f83e90263b3960', 'Đánh giá sân sau lượt chơi #BMT20261120-7887', 'Review court after play session #BMT20261120-7887', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(760, 'en', '4bc54cff0fee1f147a85b4cd29c5d65f59a70593', 'Hoàn tiền cọc đơn #BMT20261116-6119', 'Refund deposit for booking #BMT20261116-6119', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(761, 'en', '5fed16259cf1bef8263aa06c8351d98659249302', 'Đơn đặt sân #BMT20261116-6119 đã bị từ chối / hủy', 'Booking #BMT20261116-6119 has been rejected / cancelled', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(762, 'en', 'a929a6018f006358a74f937ff91900ebe4c884ae', 'Đơn đặt sân #BMT20261124-3893 đã được duyệt!', 'Booking #BMT20261124-3893 has been approved!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(763, 'en', 'a8e073f748a24790b951cacc9e7b5da2052cf8c1', 'Xác nhận thanh toán đơn #BMT20261116-6119 thành công!', 'Payment confirmation for booking #BMT20261116-6119 successful!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(764, 'en', '7f69fa4c3e6b4e5f08cd074ba8bb44703797db27', 'Đơn đặt sân #BMT20261116-6119 đã được duyệt!', 'Booking #BMT20261116-6119 has been approved!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(765, 'en', 'e9da3532c5115115014fc82f7bf948c97a930f03', 'Chào mừng bạn đến với Đặt Sân BMT 24H!', 'Welcome to Đặt Sân BMT 24H!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(766, 'en', '617aae845739c5b23fd8c2baa9718cfb27529230', 'Có sân trống? Đưa sân lên Đặt Sân BMT 24H', 'Have an empty court? List your court on Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(767, 'en', '76b25dda2670865807deb0a8d64bcc0abcad8c2a', 'Hệ thống hiện có nhiều khung giờ trống tối nay tại các cụm sân bóng đá ({{0}} - {{1}}/h) và cầu lông ({{2}} - {{3}}/h) trên toàn TP. Buôn Ma Thuột. *(Riêng sân bóng FC Đắk Lắk đã kín lịch lúc {{4}}).* Mời bạn truy cập mục', 'The system currently has many available time slots tonight at football pitches ({{0}} - {{1}}/h) and badminton courts ({{2}} - {{3}}/h) across Buôn Ma Thuột. *(FC Đắk Lắk football pitch is fully booked at {{4}}).* Please visit the section', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(768, 'en', '9526d860f9190d972303bfbbfaa51a2d959cc845', 'để chọn sân phù hợp hoặc liên hệ Hotline', 'to choose a suitable court or contact Hotline', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(769, 'en', 'ed4455b20857c34dc6c21bd94bb49bc379491e6d', 'để được hỗ trợ giữ sân nhanh nhất nhé!', 'for quick court reservation support!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(770, 'en', 'a53e06e437f22cfb20cb0781782ab40d13622768', 'Chào bạn, hiện tại bảng giá dịch vụ tại các cụm sân trên hệ thống Đặt Sân BMT 24H được chia theo từng bộ môn như sau: •', 'Hello, currently the service pricing list at court complexes on the Đặt Sân BMT 24H system is divided by sport as follows: •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(771, 'en', '55b7f5856b88b5822104b7ab8175627d9a496154', 'Mức giá dao động từ', 'Prices range from', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(772, 'en', '4f12858e24d9bfc9937bf63dd77fa02f3687ae3d', '{{0}} đến {{1}}/giờ', '{{0}} to {{1}}/hour', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(773, 'en', 'b81719325454d3e187b719eed0c29ec02d06ad41', '(tùy khung giờ thường hoặc cao điểm). Ví dụ: •', '(depending on regular or peak hours). Example: •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(774, 'en', '66228f7c532e432af8291d585908bab5a6bc2a33', 'Sân bóng Hòa Thắng:', 'Hòa Thắng football pitch:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(775, 'en', '38cda87f213d8b2103936e932ca443bcb94eb0e2', '{{0}}/h (Cao điểm: {{1}}/h) •', '{{0}}/h (Peak: {{1}}/h) •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(776, 'en', 'c5583ca3590c09ad0ec0d6b66fedf837355b6a13', 'Sân bóng BMT Arena:', 'BMT Arena football pitch:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(777, 'en', 'ef9c30f9a0dd99b3a9a0cf20e3d0cb48508d7f10', 'Sân bóng Thắng Lợi:', 'Thắng Lợi football pitch:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(778, 'en', '9e1572e29e92d0bc70c9586f5c02b97b37a4ffbb', 'Sân bóng Tân Thành:', 'Tân Thành football pitch:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(779, 'en', '6af4fcb31a64b08a6afe662796e049ceb1a94d1f', 'Sân bóng FC Đắk Lắk:', 'FC Đắk Lắk football pitch:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(780, 'en', '8bf9a1295f713b31a1d9fbd3dfc02c689910d85d', '. Ví dụ: •', '. Example: •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(781, 'en', 'ce94ce7d5f901c0130b087e81ff5478d6c56260f', 'Cầu lông Tân An Smash:', 'Tân An Smash badminton:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(782, 'en', 'cfd0b8e86a77ed65d5a3f36a7fef03317e5e8605', 'Cầu lông Hòa Thắng Arena:', 'Hòa Thắng Arena badminton:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(783, 'en', '1e3750ec71a6d17e6f13045c99ce4f5d7e8364cb', 'Cầu lông Khánh Xuân:', 'Khánh Xuân badminton:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(784, 'en', '9d90034e1812730e236e44b8c5e8dfb0f150e7de', 'Nhà thi đấu Cầu lông Buôn Ma Thuột:', 'Buôn Ma Thuột Badminton Stadium:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(785, 'en', '59e4367274f864e21301c854d8a6795dfe287a72', 'Cầu lông Victory BMT:', 'Victory BMT badminton:', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(786, 'en', '9c91190173fbcb891f8967b0587b7b5e8015018f', '{{0}}/h (Cao điểm: {{1}}/h) Bạn có thể ghé mục', '{{0}}/h (Peak: {{1}}/h) You can visit the section', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(787, 'en', '7069c5290a84b1a73933d358050e3dfea2d92a85', 'trên website để săn mã giảm giá (như GIOVANG, TANG20K, CHAOMUNG) trước khi đặt sân để tiết kiệm chi phí nhé. Mời bạn chọn sân phù hợp hoặc liên hệ Hotline', 'on the website to hunt for discount codes (such as GIOVANG, TANG20K, CHAOMUNG) before booking to save costs. Please choose a suitable court or contact Hotline', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(788, 'en', 'db85c8bf5c9f703b19142127c46f83d861dcb919', 'để được tư vấn và giữ chỗ ngay!', 'for consultation and instant reservation!', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(789, 'en', 'd8a44fa87f250204e556515bd1f44385f6fa13e9', 'Chào bạn, hệ thống Đặt Sân BMT 24H hiện có các khung giờ trống tối nay ({{0}}, {{1}}, {{2}}, {{3}}) tại các cụm sân trên địa bàn TP. Buôn Ma Thuột: •', 'Hello, the Đặt Sân BMT 24H system currently has available time slots tonight ({{0}}, {{1}}, {{2}}, {{3}}) at court complexes in Buôn Ma Thuột: •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(790, 'en', 'c7f7224fc5f7e96ccf4e84a155a9325034562a8a', '({{0}} Trường Chinh): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. •', '({{0}} Trường Chinh): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(791, 'en', 'bd199a517ec53e70916848b5944d73393a1bcb26', '({{0}} Lê Duẩn, Tân Lợi): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. •', '({{0}} Lê Duẩn, Tân Lợi): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(792, 'en', '6998a4b26abfdd3c3e2ebe4668b6efb7a9c3d3f9', '({{0}} Mai Hắc Đế, Thắng Lợi): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. •', '({{0}} Mai Hắc Đế, Thắng Lợi): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(793, 'en', '095fb979312033e776f8209f64e8bcd07c16a09b', '({{0}} Nguyễn Công Trứ, Tân An): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. •', '({{0}} Nguyễn Công Trứ, Tân An): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(794, 'en', '057b69f375e47d18ea83186ec8c9daad9e9095cd', '({{0}} Đinh Tiên Hoàng, Khánh Xuân): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. •', '({{0}} Đinh Tiên Hoàng, Khánh Xuân): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. •', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(795, 'en', '7a33cc0dc89fd4fa838e989e681dce0452338327', '({{0}} Y Moan, Tân Lợi): {{1}}/h (Cao điểm: {{2}}/h) — Trống đủ khung giờ tối nay. Lưu ý chính sách cọc giữ chỗ: Chuyển khoản {{3}} tiền sân qua VietQR trong vòng {{4}} phút sau khi hệ thống/chủ sân xác nhận. Hủy sân trước giờ chơi từ {{5}} tiếng trở lên được hoàn {{6}} tiền cọc. Mời bạn truy cập mục', '({{0}} Y Moan, Tân Lợi): {{1}}/h (Peak: {{2}}/h) — Available for all time slots tonight. Note on reservation deposit policy: Transfer {{3}} court deposit via VietQR within {{4}} minutes after the system/court owner confirms. Cancelling the court {{5}} hours or more before play time receives a {{6}} deposit refund. Please visit the section', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(796, 'en', '921e24b049b55129841414746306cb55b0adb405', 'trên website để chọn sân ưng ý hoặc gọi ngay Hotline', 'on the website to choose your preferred court or call Hotline immediately', 'ai', 2, '2026-12-04 18:04:39', '2026-12-05 14:25:44'),
(797, 'en', 'a79a2671354f5bbdef1656460c699f6a11dda40c', 'để được hỗ trợ giữ chỗ nhanh chóng nhé!', 'for quick reservation support!', 'ai', 2, '2026-12-04 18:04:40', '2026-12-05 14:25:44'),
(798, 'en', 'dac4e392116bc1aa9ee45df9761ddcd83baa2a6e', 'Sân bóng đá Buôn Ma Thuột - Đặt Sân BMT 24H', 'Buôn Ma Thuột Football Pitch - Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:04:40', '2026-12-05 14:25:44'),
(799, 'en', '4c936d93802edc9a350ffc27682356df4870f1ab', 'Trở thành đối tác chủ sân Đặt Sân BMT 24H', 'Become a court owner partner of Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:04:40', '2026-12-05 14:25:44'),
(800, 'en', '70d3c1a4edc4e501b322f8fc5b31ecd5b97c789e', 'Đặt Sân BMT 24H - Đặt sân bóng đá & cầu lông Buôn Ma Thuột', 'Đặt Sân BMT 24H - Book football & badminton courts in Buôn Ma Thuột', 'ai', 2, '2026-12-04 18:04:40', '2026-12-05 14:25:44'),
(803, 'en', '299f86d304e5df486be2efba79a139fa7f8424d9', 'Xáo trộn ngẫu nhiên, chia đều {{0}} đội bóng hoặc ghép đôi cầu lông.', 'Randomly shuffle, evenly divide {{0}} teams or pair up for badminton.', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(804, 'en', 'a1378b81cba937cd48d57a84c03879aa6c55614c', 'Từ {{0}}★ trở lên (Xuất sắc)', 'From {{0}}★ and above (Excellent)', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(805, 'en', '267240e3ee24f6d19ffa4665f33256dfe82e95e7', 'Từ {{0}}★ trở lên (Rất tốt)', 'From {{0}}★ and above (Very good)', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(806, 'en', '907d2bd42a09671b3fd7227168d77786073d4119', 'Từ {{0}}★ trở lên (Tốt)', 'From {{0}}★ and above (Good)', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(807, 'en', 'cc756007b4855bf16bca963ab96f7ca718ad9443', '{{0}} người (Sân {{1}})', '{{0}} people (Court {{1}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(808, 'en', '66fbca24f3ac79f5baf7435cc0cd06f553d66220', '{{0}} người (Sân lớn {{1}})', '{{0}} people (Large court {{1}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(809, 'en', 'b8d8c075fbd0031ac4c92ef8213a117146854cb1', '{{0}} người (Đôi cầu lông)', '{{0}} people (Badminton doubles)', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(810, 'en', '9ceebd1961e5842a66da114ffd563671083bb376', '{{0}} người (Nhóm cầu lông)', '{{0}} people (Badminton group)', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(811, 'en', '29685bc9800bc0869650e7c35db43037965a1f90', 'Bóng đá • {{0}} người', 'Football • {{0}} people', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(812, 'en', '025755f18835669b64e8ccb380eb648329e509c3', 'Tuấn ({{0}} {{1}} {{2}})', 'Tuan ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(813, 'en', '5b275da9b4a1217d53c6291bf6d1b5622deb4a2a', 'Hùng ({{0}} {{1}} {{2}})', 'Hung ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(814, 'en', '5bdde401cb21cac1e492557e3e8e8ddc516d4cbf', 'Cầu lông • {{0}} người', 'Badminton • {{0}} people', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(815, 'en', 'a264b5d8bcbddcad81be9bfeead73b762982ea7a', 'Trang ({{0}} {{1}} {{2}})', 'Trang ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(816, 'en', '66a7d446ca1fa3d8a44020a8d4bfea3f5652f6ee', 'Bảo ({{0}} {{1}} {{2}})', 'Bao ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(817, 'en', '5036b147baefb63aa71e5a0e09803d4f6c325fa4', 'Huy ({{0}} {{1}} {{2}})', 'Huy ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(818, 'en', 'fdbbc06eaf14cee20d311fb320503c2e54c547a2', 'Long ({{0}} {{1}} {{2}})', 'Long ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(819, 'en', 'a1000db9e351415cbca9aa0a14c7cbbbcc3c9d0b', 'Thành ({{0}} {{1}} {{2}})', 'Thanh ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(820, 'en', 'ce1ec31627f0ec2f33c013fd4abd51f188fed725', 'Đức ({{0}} {{1}} {{2}})', 'Duc ({{0}} {{1}} {{2}})', 'ai', 2, '2026-12-04 18:09:11', '2026-12-05 14:25:44'),
(821, 'en', '2a113054a543993f4f1347ab41066d13d32b616f', '{{0}} lượt quay / tuần', '{{0}} spins / week', 'ai', 2, '2026-12-04 18:09:13', '2026-12-05 14:25:44'),
(822, 'en', '22b69cb960f0fde8725cc0c59c2cc491547573b0', 'Sẵn sàng thử vận may — {{0}} lượt quay có quà!', 'Ready to try your luck — {{0}} spins with gifts!', 'ai', 2, '2026-12-04 18:09:13', '2026-12-05 14:25:44'),
(823, 'en', 'cfd3e188987a60c1a7398d20ac3f54b8915daece', 'Quản lý hồ sơ cá nhân, lịch sử đặt sân, lịch cố định, sân yêu thích, ví voucher và thông báo.', 'Manage personal profile, booking history, recurring bookings, favorite courts, voucher wallet, and notifications.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(824, 'en', '13043b3643f2433c1858779115e7923cf5a46ce8', 'Thành viên từ {{0}}', 'Member since {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(825, 'en', 'afe94c4118894315156b006ac1075bccddcf24e2', 'Lịch sử tư vấn AI', 'AI consultation history', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(826, 'en', 'c82e78d02290a6c9b0eac2b23c24f7d4f56cbf39', 'Xem hồ sơ cá nhân', 'View personal profile', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(827, 'en', 'c4c2983c8d1cc99f38a4ae4745383bec62a2b2d7', 'Tài khoản của tôi - Đặt Sân BMT 24H', 'My Account - Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(828, 'en', '3cb5f1bc7891c7fdafb907fbf099e08ee4df43ba', 'Tổng {{0}} đơn ({{1}} sắp tới, {{2}} lịch sử). Bấm từng đơn để xem chi tiết & vé QR.', 'Total {{0}} bookings ({{1}} upcoming, {{2}} history). Tap each booking for details & QR ticket.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(829, 'en', 'b7f8fd339352868a60b3328e1ba3da2297c925eb', 'Sắp tới', 'Upcoming', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(830, 'en', 'd761970ba8ea5e186cff5d30f12a065bf170ba78', 'Đơn sắp tới:', 'Upcoming booking:', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(831, 'en', '44125cad1e5acbcfbe7c4ba14189e3d87b849285', 'Không thấy đơn của bạn?', 'Can\'t find your booking?', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(832, 'en', 'a7b70a949bf412fea007f6afa25fb067690ec322', 'Nhập mã đơn trên vé điện tử và số điện thoại đã dùng khi đặt sân để mở lại đơn trên thiết bị này.', 'Enter the booking code on your e-ticket and the phone number used when booking to restore the booking on this device.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(833, 'en', 'c5453865895cd636030414b1300874c40f38128e', 'Số điện thoại đặt sân', 'Booking phone number', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(834, 'en', '735aa8391dfd0ce8f27cbe2ceac1c5aa870b34ec', 'Tra cứu', 'Lookup', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(835, 'en', 'f148ef547754bb5146c71fca824b99894b14f391', 'Đang tải các đơn bạn vừa đặt...', 'Loading your recent bookings...', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(836, 'en', '716766b42415bf43b00b06ba001d2d12ee7228a1', 'Cần xem bảng kê chi tiết tiền sân, tiền cọc và tải file CSV? Mở mục Hóa đơn của tôi.', 'Need a detailed breakdown of court fees, deposit, and CSV download? Open My Invoices.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(837, 'en', 'fd3d2f72c414790816e9aec19b3e2512f1ffd8e3', 'Xem hóa đơn của tôi', 'View my invoices', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(838, 'en', '7b3ec82451e905fa9d47855cac9e192cdefecbbc', 'Sân bóng FC Đắk Lắk (Sân {{0}} người - Ngoài trời - Theo buổi)', 'Đắk Lắk Football Pitch ({{0}}-a-side pitch - Outdoor - Session-based)', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(839, 'en', 'a47d8e7ece6d5be733ec2b3835c25ef2356a057c', '{{0}} - {{1}} ({{2}} giờ)', '{{0}} - {{1}} ({{2}} hours)', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(840, 'en', '95595456d64e83c564d2882fe4754ac89461eb9a', 'VietQR – chờ cọc {{0}}', 'VietQR – awaiting deposit {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(841, 'en', '77f43e8610a74e3f4c446e5351699487be558944', 'Sân bóng đá Điện Biên', 'Điện Biên Football Pitch', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(842, 'en', '471daa30f9c3053a08150e7c7cbf86608393e793', '{{0}} Hà Huy Tập, TP. Buôn Ma Thuột', '{{0}} Hà Huy Tập, Buon Ma Thuot City', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(843, 'en', 'af850a1f587b0f2f34bcee61bd0a2c7dbc0e5294', 'VietQR – đã báo cọc {{0}}', 'VietQR – deposit reported {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(844, 'en', '822c0a68ac8c2191ec30c52edc3203a5d21f6395', 'Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi)', 'Khánh Xuân Badminton (Standard court - Outdoor - Session-based)', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(845, 'en', '1c343f82114c18a5afee4a769c0fa1acf12eb9f1', 'Đặt lại sân', 'Rebook court', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(846, 'en', '35e48affd1d4142fd3aa00b91da08ca9a71d6fe5', 'Sân bóng đá Điện Biên (Sân {{0}} người - Ngoài trời - Theo buổi)', 'Điện Biên Football Pitch ({{0}}-a-side pitch - Outdoor - Session-based)', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(847, 'en', 'a03f96c5c90f5c04a4c38a72340cf4d473d37004', 'Hệ thống tự hủy (quá hạn cọc 15p):', 'Auto-cancelled (15-min deposit overdue):', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(848, 'en', 'd0e582c408f574bf5d3004843b8af167218ba0fc', 'Hết thời gian giữ chỗ ({{0}} phút) do chưa thanh toán tiền cọc.', 'Reservation hold time expired ({{0}} minutes) due to unpaid deposit.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(849, 'en', '53d040ec248d86ee43d50ff140cae665cdf88060', 'Đã hoàn cọc {{0}}', 'Deposit refunded {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(850, 'en', '8fddf5a6a680930fe9c41d260a3c1dc722b97e83', 'Chủ sân từ chối:', 'Declined by court owner:', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(851, 'en', 'e8b7419bd65636c2ef63eaddd61386c4f1d33e63', 'afffffffffa', 'afffffffffa', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(852, 'en', 'c0b7e70f7372e8992e2fade78dfac3c80b0361c2', 'Chờ chuyển cọc (', 'Awaiting deposit transfer (', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(853, 'en', '5dfb5937027733e60e9800bbbc1d0a338f507bc2', 'Chủ sân đã duyệt! Vui lòng chuyển cọc để hoàn tất giữ sân.', 'Approved by court owner! Please transfer the deposit to complete your court reservation.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(854, 'en', '3da1c16d22b144c6c05dc3745f8451e94973f190', 'Quá thời gian giữ sân, đơn sẽ tự động hủy nếu chưa thanh toán.', 'Reservation hold time exceeded, the booking will be automatically cancelled if unpaid.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(855, 'en', '8c1da62bb11521759011b0ff0226ee3f80053f33', 'Thời gian giữ sân:', 'Reservation hold time:', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(856, 'en', '45da92e510a410ab9aac51d61fe5ac6fb8b4aa9b', 'Chuyển cọc ngay (', 'Transfer deposit now (', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(857, 'en', 'dc52f4d71b6236ee7e024cb9a2cbaa531767db0f', 'VietQR – đã nhận cọc {{0}}', 'VietQR – deposit received {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(858, 'en', 'b0f5f4298668c9f18174b356dac132c8375c4d89', 'Vé QR', 'QR ticket', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(859, 'en', '8a13d58ceabbe3c2d6b4177255220326acd789d9', 'VietQR – đã thu đủ {{0}}', 'VietQR – fully collected {{0}}', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(860, 'en', '438e90c2d00365fe2355342acd0a9c7d074e4b73', 'Đã đánh giá', 'Reviewed', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(861, 'en', 'fd141ff4b6ae59ea026f57547bbd66de97fd6f48', 'Khách hàng tự hủy:', 'Cancelled by guest:', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(862, 'en', '5d7450cccbcee61351fc43bf29fc47cca247b448', 'Bận việc gia đình, không thể ra sân.', 'Family matters, unable to make it to the court.', 'ai', 2, '2026-12-04 18:11:35', '2026-12-05 14:25:44'),
(863, 'en', 'd61a4ff9aad919620039dc98c551ac960997593b', 'Mở trang chi tiết đơn', 'Open booking details page', 'ai', 2, '2026-12-04 18:11:36', '2026-12-05 14:25:44'),
(864, 'en', 'd61beefa42f9b348416f6dc7c859856624f577b7', '© {{0}} Đặt Sân BMT 24H • TP. Buôn Ma Thuột, Đắk Lắk', '© {{0}} Dat San BMT 24H • Buon Ma Thuot City, Dak Lak', 'manual', 3, '2026-12-04 18:11:44', '2026-12-05 14:25:44'),
(865, 'en', 'b4c61491ddf7b46b9f45d9fa2ab575bc8b263abd', 'Khách hàng, chủ sân và quản trị viên đều đăng nhập tại đây. Sau khi đăng nhập, hệ thống sẽ tự động đưa bạn trở lại trang bạn đang xem.', 'Customers, court owners, and administrators all sign in here. After signing in, the system will automatically return you to the page you were viewing.', 'manual', 3, '2026-12-04 18:11:44', '2026-12-05 14:25:44'),
(866, 'en', '8cc1188606e91d66a35361806777501d12cf6305', 'Sân bóng đá ban đêm tại Buôn Ma Thuột', 'Night football pitches in Buon Ma Thuot', 'ai', 2, '2026-12-04 18:11:44', '2026-12-05 14:25:44'),
(867, 'en', 'f130f7a39aaa86a4eed038751c1f8f42f68209af', 'Đăng nhập - Đặt Sân BMT 24H', 'Login - Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:11:44', '2026-12-05 14:25:44'),
(868, 'en', '04b2658c8f07ae2d79f46089e65c95d5ed7f3c04', 'Một cổng đăng ký duy nhất — chọn loại tài khoản phù hợp, hệ thống sẽ mở đúng khu vực cho bạn sau khi đăng nhập.', 'A single registration portal — choose the right account type, the system will open the correct area for you after logging in.', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(869, 'en', '307ac8fab799bf057932db9cb278ceea82a3789d', 'Bạn đăng ký với vai trò', 'You are registering as', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(870, 'en', '21ee98d817c01bb801b864a02e192df9a5b8778b', 'Khách đặt sân', 'Court guest', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(871, 'en', '0c667f8295492ad37df480dabfd378b612ecb3d5', 'Bóng đá & cầu lông', 'Football & badminton', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(872, 'en', 'cd59dc86a6f7408433d897b93bd78b85f02687d5', 'Hình ảnh sân (Tải nhiều ảnh bao quát sân)', 'Court photos (Upload multiple overview photos)', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(873, 'en', '512b30fe7080b6a6e6c512eeeb431c0a14f36253', 'Tối đa {{0}} ảnh · JPG, PNG, WEBP (≤ 8MB/ảnh)', 'Maximum {{0}} photos · JPG, PNG, WEBP (≤ 8MB/photo)', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(874, 'en', '5dd538828b14feaee3b96689bf7484b630d428fa', 'Bấm để chọn nhiều ảnh', 'Click to select multiple photos', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(875, 'en', 'e7991bec9a9d130b40838e005fc15b081aa3128d', 'hoặc kéo thả vào khung này', 'or drag and drop into this box', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(876, 'en', 'a773c4a630b96e323ea4c325f3653601a892a8b5', 'Khuyên dùng tải từ {{0}} - {{1}} ảnh: Ảnh toàn cảnh sân, mặt cỏ/mặt thảm, khán đài, đèn chiếu sáng hoặc quầy dịch vụ để duyệt nhanh hơn.', 'Recommended to upload {{0}} - {{1}} photos: Panoramic court view, turf/mat surface, stands, lighting or service counter for faster approval.', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(877, 'en', 'f28b8239ee7f8a84b9e5f3b3e2c8b104915b5e5f', 'Đã chọn {{0}} ảnh', 'Selected {{0}} photos', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(878, 'en', '4aa1dc0cac1400872381f6388d99ad42f5e41d82', 'Giới thiệu ngắn', 'Short introduction', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(879, 'en', '556b0433991a49a0aa7569794a08fa6978ffa513', '(không bắt buộc)', '(optional)', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(880, 'en', 'a9e46dd16e864ff82b1bc66d6ccd585993bba572', 'điều khoản sử dụng', 'terms of use', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(881, 'en', '6774a8e03f71fc65849120a5e18dd788be502af5', 'Loại sân, giờ mở cửa, tiện ích... giúp quản trị viên duyệt nhanh hơn', 'Court type, opening hours, amenities... help administrators approve faster', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(882, 'en', '8b9627043184523fdd82b436c4c3d8968989af33', 'Đăng ký - Đặt Sân BMT 24H', 'Register - Đặt Sân BMT 24H', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(883, 'en', '2adf5ca5611887f9b608c8f21b50ad7a86b5cda5', 'Giữ sân, theo dõi lịch đặt và nhận nhắc giờ đá.', 'Hold courts, track booking schedules and receive match reminders.', 'ai', 2, '2026-12-04 18:11:51', '2026-12-05 14:25:44'),
(886, 'en', '8630720bd054fafef5775cf38072e16588d0ada4', 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới của bạn.', 'Password reset successfully! Please sign in with your new password.', 'manual', 2, '2026-12-04 18:13:49', '2026-12-05 14:25:44'),
(1205, 'en', 'fc89a00d242f3bff005b577a3c3101bac43b5dcd', 'Đã cọc', 'Deposit paid', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1206, 'en', '06356d71e77d2c8d49519c3da5dbadb48fb6b47f', 'Chờ cọc', 'Awaiting deposit', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1207, 'en', '3ade60afa81b3b4b7f255d0b848e96341ed98217', 'Sắp xếp: Mới đặt gần nhất', 'Sort: Most recently booked', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1208, 'en', 'a3c0b64765a1fd33d845f9640c7adec012b594b6', 'Sắp xếp: Ngày chơi gần nhất', 'Sort: Nearest play date', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1209, 'en', '6718460270e0abfdffec95206211bba37b182660', 'Sắp xếp: Ngày chơi xa nhất', 'Sort: Farthest play date', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1210, 'en', '603a45cd48ea9dca71d2e9c009dcd905ab02b3b8', 'Sắp xếp: Tiền cao đến thấp', 'Sort: Price high to low', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1211, 'en', '43be370a0a7c099dd2b6ae6e0e926dfd7adb3850', 'Sắp xếp: Tiền thấp đến cao', 'Sort: Price low to high', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1212, 'en', '90cc4d4fe61db4100f0ed2de6a0f6488e103b135', 'Đã cọc / TT:', 'Deposit / Payment:', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1213, 'en', '2ae75c487d935da65014ec252b41551e02f4488b', 'Tìm theo mã đơn, tên sân, khu vực...', 'Search by booking code, court name, area...', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1214, 'en', '7ad9a3976a1df25beadffb3cbb7f38b2dc5b92e1', 'Sắp xếp lịch sử đặt sân', 'Sort booking history', 'ai', 1, '2026-12-05 14:40:16', '2026-12-05 14:40:16'),
(1215, 'en', '029642dd1348219e7fd0e0b9a6f0873d455855bb', 'Đã nhận cọc {{0}}', 'Deposit received {{0}}', 'ai', 1, '2026-12-05 14:40:20', '2026-12-05 14:40:20'),
(1216, 'en', '659ccf6a02abb874af5ad89c8f964fd6f8717a0c', 'Đã hoàn cọc ({{0}})', 'Deposit refunded ({{0}})', 'ai', 1, '2026-12-05 14:40:20', '2026-12-05 14:40:20'),
(1217, 'en', '0ab805a092789ee035e629cc333fab836d0dfb03', 'Đã thanh toán đủ {{0}}', 'Fully paid {{0}}', 'ai', 1, '2026-12-05 14:40:20', '2026-12-05 14:40:20'),
(1218, 'en', '259216cbe25273732b46a7dcc0fc86c7ed626d55', 'Đang tải thông báo...', 'Loading notifications...', 'ai', 1, '2026-12-05 14:40:25', '2026-12-05 14:40:25'),
(1219, 'en', 'fa8cb2b0362d9d1aa1002627b19af0d03ffcbec8', 'Theo dõi duyệt đơn, đếm ngược cọc {{0}} phút, nhắc lịch trước giờ chơi, đánh giá sân và tin hệ thống.', 'Track booking approvals, {{0}}-minute deposit countdown, play-time reminders, court reviews, and system messages.', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1220, 'en', 'e301efac85393e3829bf9fb6e91c06100d5f9fe3', 'Tùy chọn', 'Options', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1221, 'en', 'd2191030d76076ad612658e629e9e4572e384f01', 'Xóa tin đã đọc ({{0}})', 'Delete read messages ({{0}})', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1222, 'en', '7d6f3ff87ff8a82b52a794325e8fde95c63e5a79', 'Đọc tất cả ({{0}})', 'Mark all as read ({{0}})', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1223, 'en', 'fb1c504a997f51e3f29e9f8b27884b24146c7d9c', '{{0}} giờ trước ({{1}} {{2}})', '{{0}} hours ago ({{1}} {{2}})', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1224, 'en', '1bfcc482b93157e05078394e7ec78eaf65365023', 'Tìm theo tiêu đề hoặc mã đơn...', 'Search by title or booking code...', 'ai', 1, '2026-12-05 14:40:27', '2026-12-05 14:40:27'),
(1225, 'en', '02c492a960664c6acdad775bfc0ea6750c7d4602', 'Tham gia từ {{0}}', 'Member since {{0}}', 'ai', 1, '2026-12-05 14:41:19', '2026-12-05 14:41:19'),
(1226, 'en', '1513edffd928cd418c067a27c246e834dfd0abc1', 'Chi tiết đơn đặt sân', 'Booking details', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1227, 'en', '5bddb2d3aa742bd4ccd6478f09128e361c18acf5', 'Vé QR mở khi hoàn tất chuyển cọc', 'QR ticket opens upon deposit completion', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1228, 'en', '46a136c1bb778dd992cf021804de5c5ca04568b5', 'Vé điện tử của bạn', 'Your e-ticket', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1229, 'en', 'e53a9999f7e2c5944ee04910a4a378389224a70e', '{{0}} - {{1}} · Thứ bảy, {{2}}', '{{0}} - {{1}} · Saturday, {{2}}', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1230, 'en', '52ee989fdb22ea3cb01d9b0b798d83f8243384ab', 'Chủ sân đang duyệt đơn. Vé QR sẽ mở sau khi hoàn tất cọc.', 'Court owner is reviewing the booking. The QR ticket will open after the deposit is completed.', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1231, 'en', 'bcf283c99c280d7765851664023215b1507dbe89', 'Giá trung bình', 'Average price', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1232, 'en', '63a49d248e0fe0895ebdf35ae6c6f64a68245f2c', '{{0}}/giờ', '{{0}}/hour', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1233, 'en', '2c29c3dc9cebe21add7a0994541ecad8b3114b26', 'Địa chỉ sân:', 'Court address:', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1234, 'en', '0f073a0c48049642f747b69a457b7ddcb527abf8', 'Trạng thái cọc', 'Deposit status', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1235, 'en', '6c4fa8bcd46c63c698f3edcaf19bad4a2ed41961', 'Tổng cộng', 'Total', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1236, 'en', '2fede120248361e0bc1f141909a24961450f3768', 'Trạng thái đơn', 'Booking status', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1237, 'en', 'd82e4d1c9ee10ec2de328c44c5294f8bd47479a3', 'Yêu cầu đặt sân đã gửi', 'Booking request sent', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1238, 'en', 'e98f2f3b1746c42054fbe1d3ff61873c1d4fe1cd', 'Tạo ngày {{0}}', 'Created on {{0}}', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1239, 'en', 'b9dda8d278d79a454959e3e5120af7a5f1465f1f', 'Chủ sân xác nhận', 'Owner confirmation', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1240, 'en', '78cbe42b3b449a9f92577924e7830222eff5cd04', 'Chủ sân đã xác nhận và duyệt đơn', 'Court owner has confirmed and approved the booking', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1241, 'en', 'c70d294044ab3d675d38a6292c8bccd0df925591', 'Hoàn thành lượt chơi', 'Session completed', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1242, 'en', '63ece90e6804d5103decd55bd44aeb5e868541b2', 'Dự kiến Thứ bảy, {{0}}', 'Expected Saturday, {{0}}', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1243, 'en', 'f14542dc9ea1a6c15ddf7c005f408750915a1b83', 'Hạn hủy vé:', 'Cancellation deadline:', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1244, 'en', '38e1a60c9937e4a1f6779c8405f88f318c2b6b4f', 'Mở trang đơn', 'Open booking page', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1245, 'en', '50e77836c373cd494cef3eeb54dbf531a91594db', 'Khiếu nại', 'Report', 'ai', 1, '2026-12-05 14:41:48', '2026-12-05 14:41:48'),
(1246, 'en', '8dd6e1d7de46161c6293f5d4350c08d0127c4bfe', 'Đánh giá lượt chơi', 'Review play session', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1247, 'en', '3b4c1edf5cabb719c4ba97eebf951f1dd4a7d3a3', 'Chia sẻ cảm nhận của bạn về Cầu lông Tân An Smash', 'Share your feelings about Cầu lông Tân An Smash', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1248, 'en', 'e257313034d0a8f55760524023fcd9d4d3038ba2', 'Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi mới có thể đánh giá. Đánh giá của bạn sẽ gắn nhãn “Đã chơi” và hiển thị công khai.', 'Only customers who have booked a court and completed their session can leave a review. Your review will be labeled \"Played\" and displayed publicly.', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1249, 'en', 'd203f2b978c282821e87f8f26abad1746c80f02e', 'Đơn đã hoàn thành', 'Completed bookings', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1250, 'en', '9cd0fdd7840c64b47fb767ecce812f991660c825', 'Chất lượng sân', 'Court quality', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1251, 'en', '6d7bd13a6b7214aa434d751db9fc30248e2b37a1', 'Chọn số sao', 'Select rating', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1252, 'en', '5f5038358450890f60b55082825f7ebcd18ad52a', 'Sân có gì nổi bật?', 'What are the highlights of the court?', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1253, 'en', '558e47ff81aec4f843fec67fb3a73252e4ed008c', 'Chọn tối đa {{0}} tiêu chí bạn thấy đúng nhất.', 'Select up to {{0}} criteria that you find most accurate.', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1254, 'en', '83e12300fcfed0dfa0ea051e0e3ddc612bceda80', 'Nhân viên thân thiện', 'Friendly staff', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1255, 'en', '3f7ac52376881e6a716fbcc9e63b1045e28fc0fa', 'Dễ tìm', 'Easy to find', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1256, 'en', '9b85049e4835b682cd69b2f69302cc3f0fcacae1', 'Có chỗ giữ xe', 'Parking available', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1257, 'en', 'f294c6c122e65bdc6f5d26b628cb01652bcff611', 'Cảm nhận của bạn', 'Your feedback', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1258, 'en', 'a66072c23c086c15e5675bd2457d32435af57ca1', 'Đánh giá sẽ hiển thị công khai trên trang chi tiết sân.', 'The review will be displayed publicly on the court details page.', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1259, 'en', 'fe71eacd2b5882e743c054d0194a66e199b09fa5', 'Để sau', 'Later', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1260, 'en', '96ee09303d5a98bc052b14b9718ed0e75d92b0d2', 'Gửi đánh giá', 'Submit review', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1261, 'en', 'ddbaedf3034b196855e5ca0a50049cd10c4b07df', 'Chọn {{0}} sao', 'Select {{0}} star', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1262, 'en', 'f223f954ed2193e1149b79bda05cdf48d9939d7f', 'Ví dụ: Mặt sân cỏ êm, đèn sáng đều, nhân viên giữ xe nhiệt tình. Đội mình sẽ quay lại...', 'Example: Smooth turf, even lighting, enthusiastic parking staff. Our team will come back...', 'ai', 1, '2026-12-05 14:41:58', '2026-12-05 14:41:58'),
(1263, 'en', 'e2c7c20ef371d2e620dade72dc36709382fa925f', '{{0}} sân sẵn sàng nhận đặt', '{{0}} courts available for booking', 'ai', 1, '2026-12-05 16:50:35', '2026-12-05 16:50:35'),
(1264, 'en', 'b2a40602181e199f7c4faf2d53f2a1d6d23cbe3e', 'Tất cả sân cầu lông', 'All badminton courts', 'ai', 1, '2026-12-05 16:50:42', '2026-12-05 16:50:42'),
(1265, 'en', '29c7257299c8d9f0961c03e44cd736b2b4947efc', 'Cầu lông Tân An Smash - sân cầu lông tại Buôn Ma Thuột', 'Tan An Smash Badminton - badminton court in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:50:42', '2026-12-05 16:50:42'),
(1266, 'en', 'c7401973bf8b5ac0662a6a439e807c9436844afb', 'Cầu lông Khánh Xuân - sân cầu lông tại Buôn Ma Thuột', 'Khanh Xuan Badminton - badminton court in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:50:42', '2026-12-05 16:50:42'),
(1267, 'en', 'bfc06ba645db3068069d31f051cd01374ffe2034', 'Định vị gần tôi', 'Locate near me', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1268, 'en', 'c8df54ee345297659ab1ae37d3091c53e5c258d0', 'Bản đồ sân - Đặt Sân BMT 24H', 'Court Map - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1269, 'en', 'ac340c89d918dbebe09c6bd1419677879ea9944c', 'Đang xem: Sân bóng BMT Arena', 'Viewing: BMT Arena football pitch', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1270, 'en', 'eefc0e74694f12776fa45599d02e2ab198652de8', 'Chỉ đường Google Maps', 'Google Maps directions', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1271, 'en', '09357d8a5c1bcc65bfca216b9c037500b5104fb7', '{{0}} hà huy tập', '{{0}} ha huy tap', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1272, 'en', '0f8477196f028f5b3ec298bb25b4da784641c065', 'Bản đồ vị trí Sân bóng BMT Arena', 'Location map of BMT Arena football pitch', 'ai', 1, '2026-12-05 16:50:51', '2026-12-05 16:50:51'),
(1273, 'en', '5e8dcbe7eed074e1157be83f590613aa600d8620', 'Đặt sân - Đặt Sân BMT 24H', 'Book a court - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1274, 'en', 'ede6e8c98f7d01cc011f5b6921daae030a9ccc6d', 'Mọi khu vực', 'All areas', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1275, 'en', 'd4160716c8bfcc0221b8ffe13e812b6f128af21b', 'Mọi mức giá', 'All price ranges', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1276, 'en', 'a0f0bedc115d0bb4ea5e33dd2ad1515c6f705877', 'Phổ biến nhất', 'Most popular', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1277, 'en', 'a9bbe64b08d65bf70428aa1f7c7bac015850df3e', 'từ {{0}}/giờ', 'from {{0}}/hour', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1278, 'en', '0b833e7584c26046788ecd79fc38128a2ea81ecd', 'Chọn nhanh {{0}} ngày gần nhất hoặc mở lịch tháng bên cạnh để đặt tháng sau.', 'Quickly select the nearest {{0}} days or open the monthly calendar next to book for next month.', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1279, 'en', '2bca96bf43ad031a6be611c91719c542feb51c72', 'Tháng {{0}} / {{1}}', 'Month {{0}} / {{1}}', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1280, 'en', '81478bedde9d843cfa4d37fb757886c7bc8524ce', 'Th {{0}}', 'Mon {{0}}', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1281, 'en', '69d3c5653c9f7a822e9a635a414dc4110f4b381c', 'Chi tiết đơn', 'Booking details', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1282, 'en', '1cffb8f57fe0be736942c0d09f0dfda007bb5622', 'Chọn sân để xem chi tiết đơn của bạn.', 'Select a court to view your booking details.', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1283, 'en', 'c527d5bc46863cf93cc2f6e9fbd986aafecd8e01', 'Tìm theo tên sân, khu vực, địa chỉ...', 'Search by court name, area, address...', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1284, 'en', '4c133bc424dd2af85490a778d73314530fc10449', 'Tìm sân theo tên, khu vực hoặc địa chỉ', 'Search courts by name, area or address', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1285, 'en', '0cfd503bec522a90aa6c666dcb65c2dde8013a6a', 'Tháng trước', 'Previous month', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1286, 'en', '9495e9380e056238517c1a1dcf573ff52dc9ee10', 'Tháng sau', 'Next month', 'ai', 1, '2026-12-05 16:51:05', '2026-12-05 16:51:05'),
(1287, 'en', '4b6fc33f8f57e4b027ac749d05f9969c998c66f4', 'Đơn từ 100K', 'Orders from 100K', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1288, 'en', 'de7a1fffc1a4d15ec594775b37da6f0566a31d0c', 'Còn {{0}} lượt', '{{0}} turns left', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1289, 'en', '1e8b6f3b2412a8a98b0bfc040f8dc56a2f02a802', '24h khi lưu', '24h upon saving', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1290, 'en', '3eb7a791e80d9ff978628da96236585f7de74cdc', 'Giờ vàng {{0}}–{{1}}', 'Peak hours {{0}}–{{1}}', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1291, 'en', '779b24e55322b10311b2b1394e2214a05b86b70d', 'Tối đa 60K', 'Max 60K', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1292, 'en', 'b21cd442ea4938a24d4611ae512a328847d782e0', 'T2–T6', 'Mon–Fri', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1293, 'en', '0f4517742090c3a57ab454a5beffe5f16cdee5d1', 'Từ 100K', 'From 100K', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1294, 'en', '1b2c5bfddd9b0d9d9053b5318b90da3cea4ceb46', 'Tối đa 40K', 'Max 40K', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1295, 'en', '8278c6f05b0922d06ba1943c779e9158d384b02c', 'Tối đa 50K', 'Max 50K', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1296, 'en', '628516c54d53725859f477b18b6e6309aed6a6f5', 'Hiệu lực 24h', 'Valid for 24h', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1297, 'en', '4b87e8a291cba0c1fcdd72197cf797ca5d12d5c2', '{{0}} lượt quay / tuần · Sẵn sàng', '{{0}} spins / week · Ready', 'ai', 1, '2026-12-05 16:51:12', '2026-12-05 16:51:12'),
(1298, 'en', '3dd7581579727d88608084c70d4cf5667d7d4133', 'Quy định minh bạch, bảo vệ quyền lợi người chơi & chủ sân', 'Transparent regulations, protecting the rights of players & court owners', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1299, 'en', '227927d2ae54b434b1e396f226d7868d54bc8926', 'Đặt sân & chuyển cọc', 'Book a court & transfer deposit', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1300, 'en', 'd0a3979e11811023b90a28316304903a3e59fa55', 'Tỷ lệ cọc mặc định', 'Default deposit rate', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1301, 'en', '2903cb2190c93421082f3dba179cf9b726d37bec', 'qua VietQR sau khi chủ sân duyệt đơn. Thời gian giữ chỗ để chuyển cọc là', 'via VietQR after the court owner approves the booking. The time slot holding period for deposit transfer is', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1302, 'en', '19f0fd35a354f2ad19542cacfe48ecca2a323d93', 'Chính sách hủy đơn', 'Cancellation policy', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1303, 'en', '917e116e31606e208f19bdb726c490f4e9991eed', 'Hủy miễn phí trước giờ chơi từ', 'Free cancellation before play time from', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1304, 'en', '9a73ec002db3521fcb9e3d9330b464b410fbebc7', 'trở lên. Trong vòng {{0}} giờ cuối, vui lòng liên hệ hotline', 'or more. Within the last {{0}} hours, please contact the hotline', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1305, 'en', '8a5eb4a44a27ac0d8ec9422686410592dd989c02', 'để chủ sân hỗ trợ đổi giờ.', 'for the court owner to assist with time rescheduling.', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1306, 'en', '07af740dc13c5e9a22f9824b8d2a8998cac8769c', 'Hoàn cọc {{0}}', 'Deposit refund {{0}}', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1307, 'en', '99d5e94e51a4aacb578fdea38485f5dbc968bf01', 'Hoàn {{0}} tiền cọc nếu hủy đúng hạn hoặc sân gặp sự cố thời tiết/bảo trì đột xuất. Tiền hoàn về tài khoản khách trong {{1}} giờ.', 'Refund {{0}} of the deposit if cancelled on time or if the court encounters weather issues or unexpected maintenance. Refunds will be returned to the guest\'s account within {{1}} hours.', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1308, 'en', '6eb98d388946d6496eb0ebe3dc7837eee14ee54d', 'Khách hàng hủy sân trước giờ chơi từ {{0}} giờ trở lên được hoàn {{1}} tiền cọc. Trong vòng {{2}} giờ trước giờ chơi, nút hủy sẽ khóa — vui lòng gọi hotline để chủ sân hỗ trợ. Sau khi chủ sân duyệt đơn, khách hàng có {{3}} phút để chuyển khoản tiền cọc giữ chỗ.', 'Customers who cancel the court {{0}} hours or more before play time will receive a {{1}} deposit refund. Within {{2}} hours before play time, the cancel button will be locked — please call the hotline for assistance from the court owner. After the court owner approves the booking, customers have {{3}} minutes to transfer the deposit to hold the slot.', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1309, 'en', 'baad08965fa9ceb0b1a00d1ae4d41a66ff3486a3', 'Câu hỏi thường gặp (FAQ)', 'Frequently Asked Questions (FAQ)', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1310, 'en', '41f9fbc5194961b1f5e1fca6d3f9488d67c4cd57', 'Giải đáp nhanh mọi thắc mắc khi đặt sân', 'Quick answers to all questions when booking a court', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1311, 'en', '49d82c2df9c5a0e1cbe184fd0fd62125185e5bfd', 'Nhóm người chơi thể thao trên sân bóng tại Buôn Ma Thuột', 'Sports player group for football pitches in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1312, 'en', 'b16c82454bc48c6b02cb03f3545a56924e21c07c', 'Giới thiệu - Đặt Sân BMT 24H', 'About us - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:51:24', '2026-12-05 16:51:24'),
(1313, 'en', '3ec23633732a1b72563a7a2b78c7ee034895cee6', 'Website phụ', 'Sub-website', 'ai', 1, '2026-12-05 16:51:27', '2026-12-05 16:51:27'),
(1314, 'en', '779a34c1140f4a42da6ff3e30001812f41228b0d', 'Bản đồ văn phòng Đặt Sân BMT 24H tại Buôn Ma Thuột', 'Map of Dat San BMT 24H office in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:51:27', '2026-12-05 16:51:27'),
(1315, 'en', '010eea4d57a7206d92ce522bfd38a29b4946dcb9', 'Liên hệ - Đặt Sân BMT 24H', 'Contact - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:51:27', '2026-12-05 16:51:27'),
(1316, 'en', '9b4c9c1f7a5f37d9c9f3037717cdabd5304f1255', '{{0}}. Tạo tài khoản', '{{0}}. Create account', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1317, 'en', '176cdb28e2866012db8a9e730d03cc1414d4ce56', '{{0}}. Thêm sân & giá', '{{0}}. Add court & pricing', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1318, 'en', '4a0bc01c30ef86be2a2dadf9cd2fd8d0dae8599c', '{{0}}. Nhận đơn online', '{{0}}. Receive online bookings', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1319, 'en', '09e14f56396c8453c4c489c0e895f76582895d70', 'Sau khi gửi, quản trị viên sẽ xem xét và duyệt trong {{0}} giờ. Khi được duyệt, tài khoản của bạn sẽ mở kênh chủ sân.', 'After submitting, the admin will review and approve within {{0}} hours. Once approved, your account will open the court owner channel.', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1320, 'en', '8a9786d83f8858fbf2a8e695930577107fc87602', 'Đăng ký chủ sân - Đặt Sân BMT 24H', 'Register as court owner - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1321, 'en', '4b83877d83d2fc7c8ec9dbbd5d281530850c5f2a', 'Đưa sân lên hệ thống, quản lý lịch và doanh thu.', 'List your court on the system, manage schedule and revenue.', 'ai', 1, '2026-12-05 16:51:48', '2026-12-05 16:51:48'),
(1322, 'en', '93750f1a4d3ee8e19650f28cc9ff94f9c48b9103', 'Nhập email đã đăng ký để nhận mã xác thực OTP gồm {{0}} chữ số.', 'Enter your registered email to receive the {{0}}-digit OTP verification code.', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1323, 'en', '5c2c4453e20c5dcde15f90fa9e75eff466a5abed', '{{0}}. Nhập Email', '{{0}}. Enter Email', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1324, 'en', 'c41fb346978da6bc33ac89e862e616d299474196', '{{0}}. Nhập mã OTP', '{{0}}. Enter OTP code', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1325, 'en', '3d2debd036079e5a99ed2792e9069c5344c655d9', '{{0}}. Mật khẩu mới', '{{0}}. New password', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1326, 'en', '8249f16299b61e8f5749361d9de0e4fae9d39858', 'Gửi mã OTP', 'Send OTP', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1327, 'en', '0fc73a0b66efb27d82fb60efd554225315ed079d', 'Nếu không nhận được mã OTP sau vài phút, hãy kiểm tra thư mục Spam/Quảng cáo hoặc gọi hotline', 'If you don\'t receive the OTP after a few minutes, please check your Spam/Promotions folder or call the hotline', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1328, 'en', '98deb38331094a2fb2ed0bb99b29c0c18fd35489', 'Mã OTP {{0}} chữ số đã được gửi tới', 'The {{0}}-digit OTP code has been sent to', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1329, 'en', '59a28ac081c19343478e5d77b6d9432c84c12a29', '. Mã có hiệu lực trong', '. The code is valid for', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1330, 'en', '032f27a571de595e1977a6bf6885c23fe30247a2', 'Nhập mã OTP ({{0}} số)', 'Enter OTP code ({{0}} digits)', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1331, 'en', 'c9b7c8648bbdc969128a910a84c351e2a773cd14', 'Gồm {{0}} chữ số', 'Must be {{0}} digits', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1332, 'en', 'aa56005b5f5895fb0bf5700a54fb10040bfbee10', 'Xác nhận mã OTP', 'Verify OTP', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1333, 'en', 'ee6c8c6d1ba455b9e55ca5934c53169443b54638', 'Gửi lại mã OTP', 'Resend OTP', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1334, 'en', '10cde2b79061bb4f2a4ace051f7776c460c6e6bf', 'Đổi email khác', 'Change email', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1335, 'en', 'b01a8b7411ae8820298333fb78f4334cb011d870', 'Đã xác thực OTP cho', 'OTP verified for', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1336, 'en', '50f0ef6c8ba62233ead29227a11d6e4267dbf69f', '. Hãy nhập mật khẩu mới.', '. Please enter a new password.', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1337, 'en', '4267a600ceea3e437e47d941631a87bd7918ee6b', 'Mật khẩu mới', 'New password', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1338, 'en', 'd595b9c48bd617c1c28a069c8d893ec30dca31a2', 'Lưu mật khẩu mới', 'Save new password', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1339, 'en', 'd807c5fbf2f7d1af6d5f70e75e79d397aa0fa7d9', 'Chữ số OTP thứ {{0}}', 'OTP digit {{0}}', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1340, 'en', '2766fdd4ce7dcca99002a3df683766b9148b9837', 'Nhập lại mật khẩu mới', 'Confirm new password', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1341, 'en', '821829aafa3099f01a571f49d5a8b71e5f3eab08', 'Quên mật khẩu - Đặt Sân BMT 24H', 'Forgot Password - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:51:55', '2026-12-05 16:51:55'),
(1342, 'en', '4c3105f52243100e47bad6ecebca626f66f00861', 'Đặt lại mật khẩu', 'Reset password', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1343, 'en', '61b3e02e495cdc1cf57a6cc31a1e9cc52a67fe84', 'Liên kết đặt lại mật khẩu không còn hợp lệ.', 'The password reset link is no longer valid.', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1344, 'en', '55fec837aa767d8e7e8266a43e2016304a64b63e', 'Liên kết không hợp lệ hoặc đã hết hạn', 'Invalid or expired link', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1345, 'en', '77178ca5160c03a66cf90f885ce172134673560e', 'Liên kết đặt lại mật khẩu chỉ có hiệu lực trong {{0}} phút hoặc đã được sử dụng trước đó. Bạn vui lòng yêu cầu gửi lại liên kết mới.', 'The password reset link is only valid for {{0}} minutes or has been used previously. Please request a new link.', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1346, 'en', 'e515a38e609742df05fb7479f96fe2cd66aff246', 'Yêu cầu liên kết mới', 'Request new link', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1347, 'en', '3b0dd95537f0a4386e97c550852aa3b8be01b6d0', 'Đặt lại mật khẩu - Đặt Sân BMT 24H', 'Reset Password - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:52:03', '2026-12-05 16:52:03'),
(1348, 'en', '948fdcf6968599277fcded5b4be78e4d749754d9', 'Không tìm thấy trang - Đặt Sân BMT 24H', 'Page not found - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:52:11', '2026-12-05 16:52:11'),
(1349, 'en', 'b33f31eef6bb9830151f0313ff7a5f95ddcd9d0f', 'Ảnh {{0}} / {{1}}', 'Photo {{0}} / {{1}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1350, 'en', '56a815f7aee3d1511ab03a7d5b96af29f78f79cf', '({{0}} đánh giá)', '({{0}} reviews)', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1351, 'en', '70e7e172c7a593c870687cdc4162a566b01c8e99', 'Hằng ngày', 'Daily', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1352, 'en', 'e040afb0704689a2eabee5607615f1a901ef2580', 'Giá thấp nhất trong ngày', 'Lowest price of the day', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1353, 'en', 'a34c03bafbc0f70163f1bdfaaf4135be727d0dfb', 'Sân mở cửa hằng ngày, bạn có thể đặt sân trực tuyến bất cứ lúc nào.', 'Courts are open daily, you can book a court online anytime.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1354, 'en', 'b48bc4d9f3eb111bcba2d924931f3eb4c01857a1', 'Thứ {{0}} - Thứ {{1}}', 'Mon {{0}} - Mon {{1}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1355, 'en', 'fcf01293da37e0dd4cb956fe62e20ded61a2ac84', 'Thứ {{0}} - Chủ nhật', 'Mon {{0}} - Sunday', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1356, 'en', '4c98c522e3b126230f577206c4a123b1f40fdcc3', 'Lượt chơi cuối', 'Last time slot', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1357, 'en', '3c2a0b5bde34e1370aca14e054db0c872f16bb72', 'Kết thúc trước {{0}}', 'Ends before {{0}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1358, 'en', 'deea835e87f70e30d6fd97ea83cfd7dca05075e2', 'Mở cửa tất cả các ngày trong tuần, kể cả ngày lễ · Khung giờ tối là giờ cao điểm nên giá cao hơn khung sáng.', 'Open every day of the week, including holidays · Evening time slots are peak hours so prices are higher than morning slots.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1359, 'en', 'b7a609f7e9f7871d970ebe84709e70ba0a05eec5', 'Bảng giá theo khung giờ', 'Time slot pricing table', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1360, 'en', 'ef01eb60e5bcc1ac69529e269ee8484b68130b3f', 'Sáng – chiều', 'Morning – afternoon', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1361, 'en', '0d70826e1584a7c7e1b38d2f01b790af5901e96b', 'Khung tối ({{0}} - {{1}}) là giờ cao điểm, cao hơn khung sáng – chiều {{2}}/giờ. Lượt chơi kéo dài qua nhiều khung giờ sẽ được tính theo từng giờ tương ứng.', 'Evening slots ({{0}} - {{1}}) are peak hours, higher than morning – afternoon slots by {{2}}/hour. Bookings spanning multiple time slots will be calculated per respective hour.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1362, 'en', '71ce8357e3b50816cb709d851cbea092e9c12c31', 'Buổi sáng và chiều', 'Morning and afternoon', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1363, 'en', '6f4a12552202bb4fc480032abe2c4986de81c34b', 'Cao điểm', 'Peak hours', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1364, 'en', 'a233556a509ea363ce14b948dccf5ae4df656d5b', 'Mở cửa hằng ngày', 'Open daily', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1365, 'en', 'c369df53b0e48feff10818a66ca9b0a6e94a7eda', 'Sân bóng đá lân cận', 'Nearby football pitches', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1366, 'en', '4b445dbaa371217a3d9582dbf3b6af088c92f079', 'Sân bóng BMT Arena tại Buôn Ma Thuột', 'BMT Arena football pitch in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1367, 'en', 'a8e3eebffc86b416f2d0852496dddf5172b221d0', 'Sân bóng BMT Arena - ảnh {{0}}', 'BMT Arena football pitch - photo {{0}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1368, 'en', '5e4866fa670a4f0e87bb72653a62089ffb258033', 'Xem ảnh {{0}}', 'View photo {{0}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1369, 'en', 'c3135be0872341d339cc481b969ef07658004e67', 'Sân bóng BMT Arena - ảnh thu nhỏ {{0}}', 'BMT Arena football pitch - thumbnail {{0}}', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1370, 'en', 'd5662b2c381abcc6eedf58770f27766a48cbe30c', 'Sân bóng BMT Arena - Đặt Sân BMT 24H', 'BMT Arena football pitch - Đặt Sân BMT 24H', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1371, 'en', '265e9fbcf125691d74095afeae5f3d9d1bc104be', 'Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi tại Sân bóng BMT Arena mới có thể gửi đánh giá. Mọi người đều có thể xem toàn bộ nhận xét thực tế bên dưới.', 'Only customers who have booked a court and completed their session at BMT Arena football pitch can submit a review. Everyone can view all authentic feedback below.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1372, 'en', 'd1e24afa667507cc873d8cb81dc21032a8fbc5dc', 'Đang tải đánh giá của khách...', 'Loading guest reviews...', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1373, 'en', '294948e3439c07c0a1dabf7284e2c9e9cf128592', 'Chỉ khách hàng đã hoàn thành lượt chơi tại Sân bóng BMT Arena mới có quyền gửi đánh giá. Nhãn “Đã chơi” xác nhận đánh giá đến từ một đơn đặt sân thực tế.', 'Only customers who have completed their session at BMT Arena football pitch are eligible to submit a review. The \"Played\" badge confirms the review comes from an actual booking.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1374, 'en', '9940fe5bb2bc91b20de980b433fac9eb814528b8', 'Sân đăng ký bởi Nguyễn Văn A', 'Court registered by Nguyen Van A', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1375, 'en', '27e352f1186bdf1ebbe4ff5913deb81617cdd5c6', 'Cơ sở Sân bóng đá Điện Biên tại Buôn Ma Thuột.', 'Dien Bien football pitch facility in Buon Ma Thuot.', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1376, 'en', '5eb6bad516d7792105830c06990487b31f8b2cc0', 'Sân bóng đá Điện Biên - sân bóng đá tại Buôn Ma Thuột', 'Dien Bien football pitch - football pitch in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:52:26', '2026-12-05 16:52:26'),
(1377, 'en', '526968e60a9b7473df35d24c8e55435e4de2f729', 'Cần trải nghiệm sân để đánh giá', 'Need to experience the court to review', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1378, 'en', 'd67b23e33588768a466928b370c0e4772023ac4f', 'Bạn chưa trải nghiệm sân này nên chỉ có thể xem đánh giá. Đã từng đặt sân?', 'You haven\'t experienced this court yet so you can only view reviews. Have you booked a court?', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1379, 'en', '5ae0c5289c5dc26243df19cbf7110e51291fef89', 'để mở quyền đánh giá, hoặc', 'to unlock reviewing privileges, or', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1380, 'en', '10b5fdc2f4b2b7141509f4b4e5e347b0514c19dc', 'đặt sân ngay', 'book a court now', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1381, 'en', 'f94c7723ff5c2116c905a8c49e4797379b328953', '{{0}} đánh giá từ khách hàng', '{{0}} customer reviews', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1382, 'en', '20db48c23ef2b9efda796b103302e43b90571c65', '{{0}} khách muốn quay lại', '{{0}} guests want to return', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1383, 'en', 'f7ed77653a050e7e2dd811977459872b6f92055c', '{{0}} lượt · {{1}}', '{{0}} turns · {{1}}', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1384, 'en', 'ad0d8993b2207509b78ca63791f93a2647185140', 'Lọc theo sao', 'Filter by rating', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1385, 'en', 'd73fe45805ff465da8b7e4ac4566c517bd52fba5', 'Lọc theo tiêu chí', 'Filter by criteria', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1386, 'en', '1689b15d93c691125b79e5bcfed5b818cdf85177', 'Bãi xe rộng', 'Spacious parking', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1387, 'en', 'df13628884ef0cd0aa2f3b1e2b7f65de11d4a125', 'Đang hiển thị {{0}} mới nhất trong {{1}} đánh giá', 'Showing {{0}} latest out of {{1}} reviews', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1388, 'en', '3d9298727aae6a4f5b8038c1bb1b54060a02dec3', 'Khách ghé sân · {{0}}', 'Court visitor · {{0}}', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1389, 'en', '20975fc7686842f6bc3c7bb1011b763c33391f13', 'Đá tối thứ {{0}} rất thích, mặt cỏ êm chân, bãi xe rộng rãi.', 'Playing on {{0}} evening is great, soft turf, spacious parking.', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1390, 'en', 'de0a90d57a2f789f6e7fb3be01bced32e8e7b4fd', 'Phản hồi từ chủ sân', 'Response from court owner', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1391, 'en', 'ae5f39e40252eaaf4203ad7c0b77f763200f4120', 'Cảm ơn anh Tùng đã ủng hộ BMT Arena!', 'Thank you Mr. Tùng for supporting BMT Arena!', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1392, 'en', '55a1608b4efbb428c88dd805e95071588f5c185b', 'Giá hợp lý, chỉ mong căng tin có thêm nước điện giải.', 'Reasonable price, just hope the canteen has more electrolyte drinks.', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1393, 'en', '74661fe7207e26221756cb4c0f6be0f980e6ba19', 'Báo cáo đánh giá vi phạm', 'Report violating review', 'ai', 1, '2026-12-05 16:52:29', '2026-12-05 16:52:29'),
(1394, 'en', 'e4b2660fb8fac990560a761e42b4700d16df0978', 'Tùy chọn loại sân & Gói đặt', 'Select court type & Booking package', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1395, 'en', 'abbce894021ce41ef3f5a3bd098045158fa11ffd', 'Tùy biến đa thuộc tính', 'Multi-attribute customization', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1396, 'en', '63afa2c9230feb49c6a67731972ca72c54c81b67', 'Kích thước:', 'Size:', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1397, 'en', '641fc570daff9daf7c1af585fca69b9bf4b80495', 'Sân {{0}} vs Sân {{1}}', 'Court {{0}} vs Court {{1}}', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1398, 'en', '2743bf9c1f42848375a94342dde7b3f0e0609acf', 'Sân {{0}} người (+{{1}}/h)', '{{0}}-player court (+{{1}}/h)', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1399, 'en', '50263079414e318713ad7a0bf0dcd09b2557f0d2', 'Không gian sân:', 'Court space:', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1400, 'en', 'b48d4415ade9260a85650162da0a9c596aedcb79', 'Tránh mưa dông', 'Rain protection', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1401, 'en', '7044fec86a75597960c5b6d4db90449c1b662cd5', 'Ngoài trời (Tiêu chuẩn)', 'Outdoor (Standard)', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1402, 'en', 'bb1422e038922f81248ef4082ba9911c929da073', 'Có mái che (+30k/h)', 'Covered (+30k/h)', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1403, 'en', '9b92e9aa7688697af0046f912b72663d41b0019d', 'Hình thức đặt:', 'Booking type:', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1404, 'en', 'caa13846d5cef2fb731f7d9c1d9e6fcd1c0c46b6', 'Ưu đãi cố định', 'Fixed promotion', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1405, 'en', '32f61f1633b4812768c05c10e570ace58a7ee8b4', 'Lịch cố định (Giảm {{0}})', 'Fixed schedule (Discount {{0}})', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1406, 'en', '845e931b0ab37dc3212d4c1cf7c99a061d6f6083', '{{0}} phút ({{1}} giờ)', '{{0}} minutes ({{1}} hours)', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1407, 'en', '78bf689402e30bcfcef3926d5df359f046433cde', 'Kích thước sân', 'Court size', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1408, 'en', 'fdae63fd2767c9fa060f93ff63bc094adf8c632f', 'Chưa chọn giờ', 'No time slot selected', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1409, 'en', '30266ea298a4a6b83b4f2921faf0ebe1aecdfe22', 'VietQR – Cọc {{0}}', 'VietQR – Deposit {{0}}', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1410, 'en', '5215fa437306e7f6ca69fd88434516c42f38507f', 'Chọn khung giờ để xem chi tiết tiền sân và tiền cọc.', 'Select a time slot to view court fee and deposit details.', 'ai', 1, '2026-12-05 16:52:37', '2026-12-05 16:52:37'),
(1411, 'en', 'f6c8a6684eddd89dce14e72116e06fc166921a8c', 'Sáng – chiều ({{0}}:00-16:{{1}}):', 'Morning – afternoon ({{0}}:00-16:{{1}}):', 'ai', 1, '2026-12-05 16:52:41', '2026-12-05 16:52:41'),
(1412, 'en', 'f93d08679bb938b3ed46c25f0cebe75c96d6ef27', 'Tối ({{0}}:00-23:{{1}}):', 'Evening ({{0}}:00-23:{{1}}):', 'ai', 1, '2026-12-05 16:52:41', '2026-12-05 16:52:41'),
(1413, 'en', '40c1b35e5ace61b9a752c40e53fb8c1f9dbf53ca', 'Mở cửa tất cả các ngày trong tuần · Khung giờ tối là giờ cao điểm nên giá cao hơn khung sáng.', 'Open all days of the week · Evening time slots are peak hours so prices are higher than morning hours.', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1414, 'en', '1547f96fcfeae19d0881f0c8e9a06e2c173f8695', 'Sân {{0}} người, Sân {{1}} người', '{{0}}-a-side pitch, {{1}}-a-side pitch', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1415, 'en', 'b8efbb57f7b249f94555bd84b4f1e23a6d2a14fe', 'Sân bóng FC Đắk Lắk tại Buôn Ma Thuột', 'Dak Lak FC football pitch in Buon Ma Thuot', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1416, 'en', 'da6ac6d319722b7d8b68787999c8286d7d70eebc', 'Sân bóng FC Đắk Lắk - ảnh {{0}}', 'Dak Lak FC football pitch - photo {{0}}', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1417, 'en', '625f04e091102b37f9bf50297b58379a076fc26b', 'Sân bóng FC Đắk Lắk - ảnh thu nhỏ {{0}}', 'Dak Lak FC football pitch - thumbnail {{0}}', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1418, 'en', '374801b1f1eb8dd8734097d753b39fd81c5ebb77', 'Bản đồ vị trí Sân bóng FC Đắk Lắk', 'Location map of Dak Lak FC football pitch', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1419, 'en', '3af86353458429b6f827147547a0657d7061935b', 'Sân bóng FC Đắk Lắk - Đặt Sân BMT 24H', 'Dak Lak FC football pitch - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(1420, 'en', 'a7e317bd80a433fcc1fab40b0863fc8f5a8b87ee', 'Chỉ khách hàng đã đặt sân và hoàn thành lượt chơi tại Sân bóng FC Đắk Lắk mới có thể gửi đánh giá. Mọi người đều có thể xem toàn bộ nhận xét thực tế bên dưới.', 'Only customers who have booked a court and completed their session at Dak Lak FC football pitch can submit a review. Everyone can view all real reviews below.', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1421, 'en', 'e46d608a1fb7e4a819f58db2f714398d0bd2ba7d', 'Chỉ khách hàng đã hoàn thành lượt chơi tại Sân bóng FC Đắk Lắk mới có quyền gửi đánh giá. Nhãn “Đã chơi” xác nhận đánh giá đến từ một đơn đặt sân thực tế.', 'Only customers who have completed their session at Dak Lak FC football pitch are eligible to submit a review. The “Played” badge confirms the review comes from an actual booking.', 'ai', 1, '2026-12-05 16:52:48', '2026-12-05 16:52:48'),
(1422, 'en', '73eb703851c25e00dfdf737b2b41933ee6d1e6a2', 'Đỗ Quang Huy', 'Do Quang Huy', 'ai', 1, '2026-12-05 16:52:51', '2026-12-05 16:52:51'),
(1423, 'en', 'db1bafae5047ace80e981c15c14823a670513f32', 'Mặt sân ổn nhưng hôm mình đá đèn một trụ bị yếu.', 'The court surface is fine, but the lights on one pole were a bit weak when we played.', 'ai', 1, '2026-12-05 16:52:51', '2026-12-05 16:52:51'),
(1424, 'en', '1c0fd0900444c74486bac6018b610da0b7e8b518', 'Tối ({{0}}:00-22:{{1}}):', 'Evening ({{0}}:00-22:{{1}}):', 'ai', 1, '2026-12-05 16:52:58', '2026-12-05 16:52:58'),
(1425, 'en', '334a6bb3f18ab512501b67b426b2932169b99ffb', 'Đóng {{0}}', 'Close {{0}}', 'ai', 1, '2026-12-05 16:52:58', '2026-12-05 16:52:58'),
(1426, 'en', 'bf184224d9b87207a8a614f36edfc1282e544eb1', 'Không đủ {{0}} phút vì sân đóng cửa lúc {{1}}', 'Not enough {{0}} minutes because the court closes at {{1}}', 'ai', 1, '2026-12-05 16:52:58', '2026-12-05 16:52:58'),
(1427, 'en', 'ad3f1117e23bed8242ca89abcc07b3a4c62c37f6', 'Mật khẩu mới cần ít nhất {{0}} ký tự. Nên thay đổi định kỳ để bảo vệ tài khoản.', 'The new password must be at least {{0}} characters. It should be changed periodically to protect your account.', 'ai', 1, '2026-12-05 16:53:33', '2026-12-05 16:53:33'),
(1428, 'en', '9a3c6341b168320eca9cbcb3b10b4da42f461ea3', 'Mật khẩu hiện tại', 'Current password', 'ai', 1, '2026-12-05 16:53:33', '2026-12-05 16:53:33'),
(1429, 'en', '790b8a6b072738e8d4896c7cd1d8da96b27247a4', 'Cập nhật mật khẩu', 'Update password', 'ai', 1, '2026-12-05 16:53:33', '2026-12-05 16:53:33'),
(1430, 'en', '12b39771d8fd2b5d8c2d0d4cc05632451fdc2968', 'Đang tải lịch cố định...', 'Loading fixed schedule...', 'ai', 1, '2026-12-05 16:53:46', '2026-12-05 16:53:46'),
(1431, 'en', 'ab1756c26de0c28e5605404d02c33e7378f44ed8', 'Đặt cố định theo các thứ trong tuần để giữ đúng khung giờ đẹp cho đội bóng / nhóm cầu lông.', 'Book a fixed schedule by days of the week to keep the best time slots for your football team / badminton group.', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1432, 'en', 'e2e1c4804eb540b76659bfa68f2198a31ef214e6', 'Đăng ký lịch cố định', 'Register fixed schedule', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1433, 'en', 'dfbe5e7778b33408a49a3772f64c8ada819dd63c', 'Đang giữ lịch', 'Holding schedule', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1434, 'en', 'a330cbad4fdbf5bac9c035af184e6b02d371a26d', 'T3, T6', 'Tue, Fri', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1435, 'en', 'b1fc7aa589ee0d78a0e04e3dd4a575ba36184e16', '· Khung', '· Slot', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1436, 'en', 'f95f31908ce9a79a8b1d0806d074ee4373a58b69', '({{0}} phút)', '({{0}} mins)', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1437, 'en', '743a677c4bb86fdd9cbcc8208735f12be78b031f', 'Hiệu lực: {{0}} – {{1}} · Dự kiến {{2}}/buổi', 'Valid: {{0}} – {{1}} · Est. {{2}}/session', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1438, 'en', '52059f2b05acfb8ad5f9d53c899754c26e03b13a', 'Hủy lịch', 'Cancel schedule', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1439, 'en', '84b336dcf39c16713a20532354f08f19db8d7e60', 'T4, T7', 'Wed, Sat', 'ai', 1, '2026-12-05 16:53:50', '2026-12-05 16:53:50'),
(1441, 'en', 'b7a54d7432559c84e2fcbfe01b84e9e110b9b3b1', 'Sân bóng BMT Arena - Sân bóng đá', 'BMT Arena Football Pitch - Football pitch', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1442, 'en', '5f22705d87760cd226dfb5e1f3d9773584b52cd2', 'Sân bóng FC Đắk Lắk - Sân bóng đá', 'Dak Lak FC Football Pitch - Football pitch', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1443, 'en', 'e7bf257d9d1b8c42062710cf4b5898afeac3b062', 'Sân bóng Tân Thành - Sân bóng đá', 'Tan Thanh Football Pitch - Football pitch', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1444, 'en', 'f09e51bc1a6c5b2c1d8248f74f1cef90a66dc927', 'Sân bóng Thắng Lợi - Sân bóng đá', 'Thang Loi Football Pitch - Football pitch', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1445, 'en', '3d053eb182480bb4609bdf5149c8fd2c07fc4c0a', 'Nhà thi đấu Cầu lông Buôn Ma Thuột - Sân cầu lông', 'Buon Ma Thuot Badminton Arena - Badminton court', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1446, 'en', '3523554a26c3686084d95e672b29d58b23e3c592', 'Cầu lông Victory BMT - Sân cầu lông', 'Victory BMT Badminton - Badminton court', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1447, 'en', '162a38bae085b81af2443430087ba58ff190b672', 'Cầu lông Hòa Thắng Arena - Sân cầu lông', 'Hoa Thang Arena Badminton - Badminton court', 'ai', 1, '2026-12-05 16:57:38', '2026-12-05 16:57:38'),
(1448, 'en', 'bfd5f6d59a92cbdbbbf72399529970ed8a82542e', 'Mở rộng Sân bóng đá', 'Expand Football pitch', 'ai', 1, '2026-12-05 16:57:54', '2026-12-05 16:57:54'),
(1449, 'en', '4ec2691b591418469d023d738bb605edeb8ebb0d', 'Mở rộng Sân cầu lông', 'Expand Badminton court', 'ai', 1, '2026-12-05 16:57:54', '2026-12-05 16:57:54'),
(1450, 'en', '70fa152c1295e1bf8a3986e2ae9a6b1c6f144e20', 'Voucher NUOCFREE sắp hết hạn!', 'NUOCFREE voucher is expiring soon!', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1451, 'en', '2c556dd0bd3782c02e7030b901112ef3aefa842d', 'Tặng {{0}} chai nước suối sẽ hết hiệu lực lúc {{1}} {{2}}. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'A gift of {{0}} bottled water will expire at {{1}} {{2}}. Use it now before missing out on the promotion.', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1452, 'en', '615e2b5117b72afba772729ee014ee2972989ee4', '{{0}} phút trước ({{1}} {{2}})', '{{0}} minutes ago ({{1}} {{2}})', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1453, 'en', 'd478d915f699cdc81a0ff9ce6d098e72a7f8bcd2', 'Đánh giá sân sau lượt chơi #BMT20261124-3893', 'Review the court after booking #BMT20261124-3893', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1454, 'en', 'b536ce926f7128baa8ea691536b46a1b01f70f2a', 'Lượt chơi tại Sân bóng đá Điện Biên đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'Your session at Dien Bien football pitch has ended. Please leave a star rating to help the community!', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1455, 'en', '5a0a95652f828c63c6f0621c597f9102be7dc617', '{{0}} ngày trước ({{1}} {{2}})', '{{0}} days ago ({{1}} {{2}})', 'ai', 1, '2026-12-05 16:58:49', '2026-12-05 16:58:49'),
(1456, 'en', 'cf9422b0d55a60340375f8f507a2cc4ae6304c69', 'Đang tải ví voucher...', 'Loading voucher wallet...', 'ai', 1, '2026-12-05 16:58:58', '2026-12-05 16:58:58'),
(1457, 'en', 'bcf9272080dc342851ad37399b08fee0be272e0c', 'Các mã ưu đãi đã lưu hoặc quay trúng. Sao chép và áp dụng ngay khi đặt sân.', 'Saved or won promotion codes. Copy and apply them immediately when booking a court.', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1458, 'en', '48b846ebdc7ec2d4e4fb5383b2be1249135c6219', 'Quay thêm voucher', 'Spin for more vouchers', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1459, 'en', '9816d0b3452049c1517de2fcfa4290f0fa6bd1c7', 'Săn ưu đãi', 'Hunt for promotions', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1460, 'en', 'e1e91d153e0c8864d8f42fd1ebd6797fcbdeb6cb', 'Khả dụng ({{0}})', 'Available ({{0}})', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1461, 'en', '4a0a35862345cd137e431ecb390db9d9b80db6fb', 'Đã được sử dụng ({{0}})', 'Used ({{0}})', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1462, 'en', 'ee91aa5c39f965357e870b625dfb0a39263590cb', 'Đang đếm ngược:', 'Countdown:', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1463, 'en', '126f4922a50ee7cefbb8ef531e2167da054f0869', 'HSD: NaN/NaN/NaN', 'Expiry date: NaN/NaN/NaN', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1464, 'en', '43931dfbaae4936f4fed7fa04a85ad3d21de73da', 'Dùng ngay', 'Use now', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1465, 'en', '87f3feb05e41d00cba38109d2337eaf048095947', 'Trang ưu đãi', 'Promotions page', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1466, 'en', 'a1d2d65022231e196ef1c54af97fd9a64b5f3bde', 'HSD: NaN/NaN/NaN · Đơn từ {{0}}', 'Expiry date: NaN/NaN/NaN · Orders from {{0}}', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1467, 'en', '2f895c56b949f2ab19cb385ee1ce4d10f1451b83', 'Giảm {{0}} khung giờ sáng – chiều', 'Discount {{0}} for morning and afternoon time slots', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1468, 'en', 'b8d34d65f4e4ca1fb7e7d2613ead197918184f1c', 'Áp dụng cho đơn đặt sân từ {{0}} trên toàn hệ thống.', 'Applicable to court bookings from {{0}} across the system.', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1469, 'en', 'd63bcaf4494c52e4d664a461b08dac37246087fa', 'Voucher {{0}} từ Vòng quay ưu đãi', 'Voucher {{0}} from Lucky Wheel promotion', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1470, 'en', '1427a8bb82fb70d2c14054fb6c2d876c6736c0d8', 'Quà tặng thành viên Đặt Sân BMT 24H, dùng cho mọi sân.', 'Member gift from Dat San BMT 24H, applicable to all courts.', 'ai', 1, '2026-12-05 16:59:01', '2026-12-05 16:59:01'),
(1471, 'en', '7e0287b73403c1eea5a11619272bef3d804dc67a', 'Hôm nay, Thứ bảy, {{0}}', 'Today, Saturday, {{0}}', 'ai', 1, '2026-12-05 16:59:12', '2026-12-05 16:59:12'),
(1472, 'en', 'b9e2a50e3875062f3ea966afc62194d62685af09', 'Sân bóng đá Điện Biên - Sân bóng đá', 'Dien Bien football pitch - Football pitch', 'ai', 1, '2026-12-05 16:59:12', '2026-12-05 16:59:12'),
(1473, 'en', '3b34c5cd0eb021c448fdfdf25f78b9147502f507', 'Viết đánh giá', 'Write a review', 'ai', 1, '2026-12-05 16:59:15', '2026-12-05 16:59:15'),
(1474, 'en', 'fd95bef2d43893f0751c16f0ef6610051f7dacf5', 'Trần Thanh Tùng', 'Tran Thanh Tung', 'ai', 1, '2026-12-05 16:59:15', '2026-12-05 16:59:15'),
(1475, 'en', '08e2f04e3ccab00ef14bcb0394e533f44268b143', 'Lê Hoàng Phúc', 'Le Hoang Phuc', 'ai', 1, '2026-12-05 16:59:15', '2026-12-05 16:59:15'),
(1476, 'en', '20e40a6f801561dd0191cc32a3151ef5f7b74230', 'Vận hành', 'Operations', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1477, 'en', 'b7429b9fd7c6a56571e70718a78103bf506dbcc8', 'Kinh doanh', 'Business', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1478, 'en', '2c50939960ada1631985a6d42c0e442e9a39cbb3', 'Dịch vụ', 'Services', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1479, 'en', '02c4809a315d916f53d80ce3e37936ff2b07b9d6', 'Khuyến mãi', 'Promotions', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1480, 'en', '5717adae2f61d8ae49caf4e6a5b2ce9122ab736a', 'Khách hàng & đánh giá', 'Customers & reviews', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1481, 'en', '79bf799f8c7e377acf978d0d6b8103407283586b', 'Hệ thống cơ sở', 'Venue system', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1482, 'en', '8efdb0fb1b86abe1d784da1e054bef8160c946b4', 'Quản lý nhân viên', 'Staff management', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1483, 'en', '01f3f39ff24087570be7be62874df32b50ff4891', 'Cài đặt', 'Settings', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1484, 'en', '2dfb19a1fe7b749ece0e580210cdceec0e5dd0a1', 'Về trang khách hàng', 'Go to customer page', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1485, 'en', '4a772a76a0f252fb818765f4286bcfa5d452b7c9', 'Xin chào, Trần Quốc Hưng', 'Hello, Tran Quoc Hung', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1486, 'en', 'c0058cb980a09465da82e5266df6531353c5071a', 'Đang cập nhật theo thời gian thực', 'Updating in real time', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1487, 'en', '034e29f3221b05948ba7ce01a428d53a49a54841', 'Không có thông báo mới.', 'No new notifications.', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1488, 'en', '1be64839de856cebb94b7cd3045ba33d59ee6466', 'Xem đơn đặt sân →', 'View court bookings →', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1489, 'en', '43bd54b50a799dc46502684b8b8061a799243485', 'Đơn hôm nay, doanh thu, yêu cầu chờ xử lý, thống kê khung giờ và thống kê doanh thu.', 'Today\'s bookings, revenue, pending requests, time slot statistics, and revenue statistics.', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1490, 'en', '1ee1b4490d204ded67145c144815cc65a6c052dc', 'Điều hướng chủ sân', 'Court owner navigation', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1491, 'en', '6387d2f575b3b14f13dc1f4fd86704041c135e35', 'Thông báo đơn đặt sân', 'Booking notifications', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1492, 'en', 'fce786b5acc2e7223befaf5ccd79b88d33312aaa', 'Tổng quan · Kênh chủ sân - Đặt Sân BMT 24H', 'Overview · Court owner channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:59:23', '2026-12-05 16:59:23'),
(1493, 'en', 'a2cdd1271b305cd3fe162fa7c635e84d0ff021f4', 'Đang tải dữ liệu kênh chủ sân...', 'Loading court owner channel data...', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1494, 'en', '30128976f0d55bb86bdcae5514305fd5ac82accc', 'Có đơn đặt sân mới cần duyệt', 'New booking needs approval', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1495, 'en', '8deb981ca38e74c050f9203cc7710e75c7c696c5', 'Kiểm tra danh sách đơn đặt sân hôm nay để xác nhận lịch sớm cho khách.', 'Check today\'s booking list to confirm schedule early for guests.', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1496, 'en', '13ecff2cc6a6dedce4ee68fcf4bc96ea630da734', 'Khóa bảo trì', 'Maintenance lock', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1497, 'en', '79445b88c8fd2bc5f5593b946498491af71bd100', 'Đơn hôm nay & Chờ xử lý', 'Today\'s bookings & Pending', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1498, 'en', '9de42596ad27cb9bfc0699a9672ccb4bc5ff110f', 'Thống kê khung giờ', 'Time slot statistics', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1499, 'en', 'ec085ad7c66e8a85e5e1ec0c1d89cb8b17920bb5', 'Thống kê doanh thu', 'Revenue statistics', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1500, 'en', '6050a9b940a116bcb7d65a3c31ccd89a7ff63ef3', 'Thao tác nhanh:', 'Quick actions:', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1501, 'en', '21d60814a9be5243f4fd7bd3ec78746e57d611e0', 'Khóa sân bảo trì', 'Lock court for maintenance', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1502, 'en', 'd848fcb4e75b7e3b91ca6f716c3082a3f18ef29c', 'Lịch sân trực quan', 'Visual court schedule', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1503, 'en', 'dc5ef51596983f27643d9b6415bd1f7275be3b00', 'Bảng giá & Khung giờ', 'Pricing & Time slots', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1504, 'en', '6369f194fd7988851a6f2229659ce4e488dc96f5', 'Khung giờ bị khóa ({{0}})', 'Locked time slot ({{0}})', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1505, 'en', 'c767db0a69a9b62064d996957a6c1d531c8c18f6', 'Trạng thái sân trực tiếp lúc này ({{0}})', 'Current live court status ({{0}})', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1506, 'en', '101eec0b5c7f42f0ad74261b4491cf3ff780e939', 'Theo dõi trực quan sân nào đang có khách, sân nào đang trống hoặc bảo trì', 'Visually track which courts are occupied, empty, or under maintenance', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1507, 'en', '72031f96d5c7e08386e5e569452c43939c41398f', 'Có khách ({{0}})', 'Occupied ({{0}})', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1508, 'en', '80d738bad8ed07c3f061dba6865e349d95fe8a91', 'Trống ({{0}})', 'Empty ({{0}})', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1509, 'en', 'defb8374e20db668843d9e7d04a3fc83d76a939f', 'Khóa ({{0}})', 'Locked ({{0}})', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1510, 'en', '73bf34360b5cbc79a3ba0337c1937defdd75fba1', 'Đang trống', 'Available', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1511, 'en', 'a6dd3d64a0c9a468338dc279dccf17eb6c4b7951', 'Khung {{0}} sẵn sàng nhận khách', 'Slot {{0}} ready for guests', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1512, 'en', '83baf43af823ed636bbc3023f6f5cc68c4d3191d', 'Đặt tại quầy ngay', 'Walk-in booking now', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1513, 'en', '8d39070d3f0f5be42e006b032ce7d2a98f39e39b', 'Đơn hôm nay', 'Today\'s bookings', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1514, 'en', '23affe541c7d76da9323ded2a157c7862ef597d9', 'Tất cả đã nhận sân', 'All checked in', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1515, 'en', '72989a5c966884288a3ac55f95aef6d94b68c71c', 'Chờ bạn duyệt', 'Pending your approval', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1516, 'en', '606138c0f4209e727aa7ba17f17a59b91f15b5bd', 'Không có đơn tồn', 'No pending orders', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1517, 'en', '20b85a5850134b8867be1bfd6fbda10d013d22d0', 'Doanh thu hôm nay', 'Today\'s revenue', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1518, 'en', '9c472a66f31d4483558c657016078096501a5825', 'Tháng này: {{0}}', 'This month: {{0}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1519, 'en', 'b38b25f96fc25a38ab7c5001421e3bdb99506161', 'Sân đang mở', 'Court open', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1520, 'en', 'bd00a5e577b789f06ba0892dd6e82f05938b6f6a', 'Sân hiển thị trên trang tìm sân', 'Court displayed on court search page', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1521, 'en', 'c1a896629131b6ddc28504f34200180ae41081aa', 'Không có đơn nào chờ duyệt.', 'No bookings waiting for approval.', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1522, 'en', '41b64ce187a92a16792ebad7026bce7c23e7ea21', 'Chưa có lịch sắp tới.', 'No upcoming schedule.', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1523, 'en', '4891c6582133f881379529b5ca350865f74f282c', 'Sân bóng Thắng Lợi · {{0}} · {{1}} - {{2}}', 'Thang Loi football pitch · {{0}} · {{1}} - {{2}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1524, 'en', '29e591139d919f62df59fbe97637c1890e6fb3dd', 'Cầu lông Victory BMT · {{0}} · {{1}} - {{2}}', 'Victory BMT badminton court · {{0}} · {{1}} - {{2}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1525, 'en', '1f51864765e9f632e074f8888d8b6701a357cec5', 'svdv', 'svdv', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1526, 'en', '7388465b1718ccf3e57eb8266c52ff1c51393946', 'Nguyễn Văn A', 'Nguyen Van A', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1527, 'en', 'b701e445d6d6f5fe9dac7361f5f0bae2e2387314', 'Đỗ Thị Mai', 'Do Thi Mai', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1528, 'en', '3a53cbe03b55dabe15616f8e1daef31534c527b4', 'Sân bóng Ea Tam Sport · {{0}} · {{1}} - {{2}}', 'Ea Tam Sport football pitch · {{0}} · {{1}} - {{2}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1529, 'en', '1927feec5e15a18408f0d78d0e8cbfa0e3111d11', 'Sân bóng đá · {{0}} - {{1}}', 'Football pitch · {{0}} - {{1}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1530, 'en', '4d18f696a6d5ce570df93340b1185aea56460430', 'Sân cầu lông · {{0}} - {{1}}', 'Badminton court · {{0}} - {{1}}', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1531, 'en', '822e91c2db15d12a084b685675672d52ce1c4560', '({{0}} giờ)', '({{0}} hours)', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1532, 'en', '0e5e233a612fa8bfe09024d21cf3e0a0e1628c99', '• Duyệt đơn trong {{0}} phút giúp khách yên tâm và quay lại.', '• Approve bookings within {{0}} minutes to give guests peace of mind to return.', 'ai', 1, '2026-12-05 16:59:26', '2026-12-05 16:59:26'),
(1533, 'en', 'd60e9ea6b6f3d9541949eb1c1b80fa7469f60aa3', '• Tạo mã giảm giá cho khung giờ vắng (sáng, đầu giờ chiều).', '• Create discount codes for off-peak time slots (morning, early afternoon).', 'ai', 1, '2026-12-05 16:59:28', '2026-12-05 16:59:28'),
(1534, 'en', 'b6caa6c5da7eb0c000498ec8fe1aaf1a9ce6579c', '• Cập nhật ảnh sân rõ nét và phản hồi đánh giá của khách.', '• Update clear court photos and reply to guest reviews.', 'ai', 1, '2026-12-05 16:59:28', '2026-12-05 16:59:28'),
(1535, 'en', 'cc203dc88971169be3105f6dbe4e48f01d8a41b7', 'Danh sách sân, chi tiết sân, thêm sân mới, bảng giá & khung giờ và khóa sân bảo trì.', 'Court list, court details, add new court, pricing & time slots, and lock court for maintenance.', 'ai', 1, '2026-12-05 16:59:33', '2026-12-05 16:59:33'),
(1536, 'en', '9a157c71f79015eace044453783452aa90490048', 'Quản lý sân · Kênh chủ sân - Đặt Sân BMT 24H', 'Court management · Court owner channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:59:33', '2026-12-05 16:59:33'),
(1537, 'en', '9a27376e7cdf7126a75e641bcbe1a716c27a7f2b', 'Thêm sân', 'Add court', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1538, 'en', '5bded7892d8358d550d649a2982661d5da2935f3', 'Danh sách sân & Giờ mở cửa', 'Court list & Opening hours', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1539, 'en', 'ecb135405d4456b7fe4c567f19f5e430047b2e3a', 'Lịch theo ngày & Bảng giá', 'Daily schedule & Pricing', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1540, 'en', 'ad571b6e5fe34b0105d2f7f4c8d642953308ee69', 'Khung giờ bị khóa & Bảo trì', 'Locked time slots & Maintenance', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1541, 'en', '151a183544303a7de45b236fc0447662a2b48948', 'Đang hoạt động ({{0}})', 'Active ({{0}})', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1542, 'en', '7da40683436a08fa92a574ef0007265b8b521ba3', 'Bảo trì / Dừng ({{0}})', 'Maintenance / Stopped ({{0}})', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1543, 'en', 'b27f473652a756f11380c9764e9bb017bd057c3b', 'Danh sách', 'List', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1544, 'en', 'b71d58376c059e57020cf369305bb93f8000dc35', 'Dạng thẻ', 'Card view', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1545, 'en', '3b0b2a9a7f8eacccfcadc2d766b00f310172926c', 'Danh sách sân ({{0}})', 'Court list ({{0}})', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1546, 'en', '6db6b304fe56a04eaff86c70b4738c5d34e9446f', 'Hiển thị gọn giúp tra cứu nhanh nhiều sân', 'Compact view for quick lookup of multiple courts', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1547, 'en', 'e1e1662d976ade6e4b4f6ee5a82af8ddd2d9b0cb', 'Sân thể thao & Địa chỉ', 'Sports court & Address', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1548, 'en', 'ff1308797c02d5565acb72a75f2d0c66666199de', 'Môn', 'Sport', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1549, 'en', '76e0e773bfa872db32d667fc356791059a69b8b2', 'Đánh giá · Đơn', 'Reviews · Bookings', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1550, 'en', '030f955bbb28339af314079b2f7ebfc14ab9f1ba', 'Có khung giờ vàng', 'Has peak hours', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1551, 'en', '71df3f4c4bb2f472924717ffc276dc16b260cfa8', 'Bảo trì', 'Maintenance', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1552, 'en', '0963749f2cd9a44c06f8fa56c9631da7969f7df7', 'Sửa', 'Edit', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1553, 'en', '26d789e0ae49d551c6136f78db04096363f539dd', 'Thùng rác ({{0}})', 'Trash ({{0}})', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1554, 'en', '0f41a8aa05518e052426badaed20f4492c3ffaa2', 'Thùng rác trống. Sân bị xóa sẽ nằm ở đây để bạn khôi phục khi cần.', 'Trash is empty. Deleted courts will be stored here for you to restore when needed.', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1555, 'en', 'a24bf4cba64d3a1d25b327415fba50c906eec19c', 'Lọc theo môn', 'Filter by sport', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1556, 'en', 'd434cfc2da6f388f99df21a13c89327753e4b53c', 'Tìm tên sân, khu vực...', 'Search court name, area...', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1557, 'en', '24b844ed6d6bffc67139a969a7dff9dd18c3f15e', 'Kiểu hiển thị', 'Display style', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1558, 'en', 'dd9106f88f441c96bdd09bbafebc138f85eb7288', 'Trạng thái Sân bóng BMT Arena', 'BMTArena Football Pitch Status', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1559, 'en', 'df36b410ed84f7e5a3cf4094e3b8168677b884a3', 'Sửa thông tin sân & bảng giá', 'Edit court info & pricing', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1560, 'en', '4fcc5097f9418abfd62831dbac26d6945920f9ca', 'Mở trang công khai', 'Open public page', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1561, 'en', '6f9937cd0b8848ef599adee8cdce93b45892ca8c', 'Chuyển vào thùng rác', 'Move to trash', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1562, 'en', '0ed74c297506fe01b243079fff4d063a9ae01cf3', 'Trạng thái Sân bóng Ea Tam Sport', 'Ea Tam Sport Football Pitch Status', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1563, 'en', '20803fe24f48beb378f4c80a06022dad9c737e10', 'Trạng thái Sân bóng Thắng Lợi', 'Thang Loi Football Pitch Status', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1564, 'en', 'd6895c45252ae14f9c2c83433df0405d14e40633', 'Trạng thái Cầu lông Victory BMT', 'Victory BMT Badminton Court Status', 'ai', 1, '2026-12-05 16:59:35', '2026-12-05 16:59:35'),
(1565, 'en', '2b9a987112635f44eeb1535c67463735cebe788b', 'Lịch sân trực quan, danh sách đơn đặt, lịch cố định hằng tuần và tạo đơn tại quầy.', 'Intuitive court schedule, booking list, weekly fixed schedules, and counter booking creation.', 'ai', 1, '2026-12-05 16:59:42', '2026-12-05 16:59:42'),
(1566, 'en', 'ac712ad3d74e16d7f1b3e746b11eb16e9c830a2e', 'Đơn đặt sân · Kênh chủ sân - Đặt Sân BMT 24H', 'Court booking · Court owner channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:59:42', '2026-12-05 16:59:42'),
(1567, 'en', '1c0d4166275e1872c606985cbb0a815501858c66', 'Danh sách đơn', 'Booking list', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1568, 'en', 'f66f94c31c8a0d88d90adfc479f2d01581a38aec', 'Lịch sân', 'Court schedule', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1569, 'en', 'fc1fdfd2891103dc452c0603119c878fd3d9e31f', 'Lịch cố định', 'Fixed schedule', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1570, 'en', '4be31c6a21fd6951152f31485d57bf407bcb959b', 'Check-in nhanh bằng mã vé', 'Quick check-in by ticket code', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1571, 'en', '323cb7c29e276cab0e2f77db87ce79ac932d3068', 'Nhận sân', 'Check-in', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1572, 'en', 'f6cdbacf37687b5bc41ccc311ab55b43d198e902', 'Quét QR Camera', 'Scan QR Camera', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1573, 'en', 'df1e848eee43be3218b296d2c9d61db4126180b8', 'Đơn hôm nay chưa nhận sân:', 'Today\'s bookings not checked in:', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1574, 'en', '0bc2cb5ddfc6318a66e6c456cb3df357ce18c78f', 'Chỉ hôm nay', 'Today only', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1575, 'en', '0df913f309c8d41dbee58d1a06e22af1ba8f1446', 'Đơn', 'Booking', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1576, 'en', '31ed6914afc6de9b607c96204c681eac20fa1ce0', 'Sân & giờ', 'Court & time', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1577, 'en', 'c25fdfb41689db191ea6261b463fa331abad6d55', 'Tiền', 'Amount', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1578, 'en', 'c3e839df608469149df1ef34a1c9bb26b62b5452', 'Online', 'Online', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1579, 'en', '40c692cf6b963f1dee1766848d422d02966338e5', 'Đã hoàn cọc', 'Deposit refunded', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1580, 'en', 'd8acb7e017b3b72a15ef050be558df6594edd76a', 'Hệ thống hủy (quá hạn cọc 15p)', 'System cancelled (deposit overdue 15m)', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1581, 'en', '1b86e3f2c81fbc33854c77c71672abe77857098f', 'Tại quầy', 'At counter', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1582, 'en', 'be0a29c06c9a9f4e1e3085a9f1682181215bc87b', 'Vũ Đức Thành', 'Vu Duc Thanh', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1583, 'en', 'd217909ca6730627a7fee895ad2387a380e9db14', 'Đã thu đủ · Chuyển khoản', 'Fully collected · Bank transfer', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1584, 'en', 'e53e3c3ef2350f7fe5c0ac870d10b36980fbd428', 'Phạm Anh Tuấn', 'Pham Anh Tuan', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1585, 'en', '5ab655e401e6500d50123dbfd665171501f421ba', 'Lê Hoàng Nam', 'Le Hoang Nam', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1586, 'en', 'a66678faf300106ea2a543ceb211eed01bee4165', 'Chờ hoàn tiền cọc', 'Pending deposit refund', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1587, 'en', 'fa56bc17022994b9d247965fafd03951c223c9db', 'Hoàn cọc tay', 'Manual refund', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1588, 'en', 'd3253785be62dd2fa0d2d4a5a4355bf05280de5e', 'Trịnh Bảo Châu', 'Trinh Bao Chau', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1589, 'en', 'a73bd1d47568945bd4af769720ed04cefeec2355', 'Chủ sân từ chối', 'Court owner declined', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1590, 'en', 'bd008aa4af9e3003529d3a33cbc3b7f027a6f293', 'Bùi Văn Khoa', 'Bui Van Khoa', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1591, 'en', '62d16873af34e1160f819ca7a07809899b368b30', 'Đã thu đủ · Tiền mặt', 'Fully collected · Cash', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1592, 'en', 'afd86e52168c9e333da31535d603f2c5d5da4cdb', 'Hoàng Nhật Minh', 'Hoang Nhat Minh', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1593, 'en', 'ef40f0e645a655a86baf652dd6204b9f0da5c3a3', 'Lý Thanh Tùng', 'Ly Thanh Tung', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1594, 'en', 'fdeed795be5f35455984f8925b0129be3637f1c8', 'Ngô Quốc Việt', 'Ngo Quoc Viet', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1595, 'en', 'c2a0f8e0b1563bb97b7f8e4b339e4a431a2e268b', 'Nhập mã vé, {{0}} số cuối hoặc dán QR (VD: {{1}} hoặc BMT20261109-1234)', 'Enter ticket code, {{0}} last digits or paste QR (e.g., {{1}} or BMT20261109-1234)', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1596, 'en', '800ff513c8573ad15c2e098ad6de22925429be5a', 'Tìm theo mã đơn, tên khách, số điện thoại...', 'Search by booking code, guest name, phone number...', 'ai', 1, '2026-12-05 16:59:47', '2026-12-05 16:59:47'),
(1597, 'en', 'ea0e746489a418149ebd3f28948ebb3ee73a28ca', 'Hóa đơn & chi tiết hóa đơn, lịch sử thanh toán tiền cọc và quản lý yêu cầu hoàn tiền.', 'Invoice & invoice details, deposit payment history and refund request management.', 'ai', 1, '2026-12-05 16:59:49', '2026-12-05 16:59:49'),
(1598, 'en', 'a4ea83b24fc1aee3738ba7345e406fae076d3df4', 'Thanh toán · Kênh chủ sân - Đặt Sân BMT 24H', 'Payment · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 16:59:49', '2026-12-05 16:59:49'),
(1599, 'en', '253b78a025cfab40eea3f2dab5101bd4da7cbcc7', 'Đang tải hóa đơn...', 'Loading invoice...', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1600, 'en', 'e5b9d4039bd09cba38ea88de2f8e58ea84fd44eb', 'Xem hóa đơn mẫu (Sandbox)', 'View sample invoice (Sandbox)', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1601, 'en', '10bb7100c7cb3bc4d285478ad01e619c49356593', 'Xuất Excel (CSV)', 'Export Excel (CSV)', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1602, 'en', '53d02486b05c7cf86e2f41ec6b3f331d2541243a', 'Hóa đơn & Chi tiết hóa đơn', 'Invoices & Invoice Details', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1603, 'en', '60fd57bdb9f6f4c618dcc7d57f18d48fb6b8b00d', 'Lịch sử thanh toán & Yêu cầu hoàn tiền', 'Payment History & Refund Requests', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1604, 'en', 'b1d1231960613ac7f340fe9edada62c04c66d460', 'Chế độ thu ngân & hóa đơn điện tử thử nghiệm (Sandbox)', 'Cashier mode & electronic invoice testing (Sandbox)', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1605, 'en', '809f23450a9b02bfad586ee4f9de7ba014174cf5', 'Thử nghiệm', 'Testing', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1606, 'en', 'd64d2fb63412b0fafea078f2a959fba814184c25', 'Chức năng cổng thanh toán trực tuyến của nền tảng hiện đang chạy thử nghiệm sandbox. Danh sách bên dưới hiển thị hóa đơn từ các đơn đặt sân thuộc cơ sở của bạn và hỗ trợ xem hóa đơn mẫu mô phỏng. Khi chức năng thanh toán hoàn thiện, toàn bộ hóa đơn sẽ được đồng bộ và cập nhật chính xác từ giao dịch thực tế.', 'The platform\'s online payment gateway function is currently running in sandbox mode. The list below shows invoices from bookings at your facility and supports viewing simulated sample invoices. When the payment function is finalized, all invoices will be synchronized and updated accurately from actual transactions.', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1607, 'en', 'd4ced838e6b2a7866fa4b502999cb0991eef2b17', 'Số hóa đơn', 'Invoice number', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1608, 'en', '805af3986101212edb04b95886d9e8ad41f5bfb6', 'Đã thu', 'Collected', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1609, 'en', '9d4368c47171205a089d62c202384df2c680bd53', 'Còn phải thu', 'Remaining receivable', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1610, 'en', 'f8cbc23b1e723b4468fb02dcf4c21377d40035de', '{{0}} hóa đơn', '{{0}} invoices', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1611, 'en', '83230affd7d8b4a58a90ec546823ad5f42a70ae0', 'Đã thanh toán', 'Paid', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1612, 'en', 'ac8d767c17e4929f3bbba36270c4e8455593a625', 'Còn nợ', 'Debt', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1613, 'en', '4d3ab1688afcfc87bee10147b920d7342fbd24c2', 'Chưa thu', 'Uncollected', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1614, 'en', 'd1dfd33e631299c4c925e4be9d7d058f88830ec6', 'Hóa đơn', 'Invoice', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1615, 'en', '8c19417f7b96d8fda6fb6589748acf8b929833b0', 'Khách', 'Guest', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1616, 'en', '578f786ad30710a446c4d7d25575149e32ab4381', 'Sân · ngày', 'Court · date', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1617, 'en', 'de995d836765e8435f91346e01d6663d03c0c4a9', 'Tổng', 'Total', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1618, 'en', '3fdc780ab24b881a06edd6ebf10e68f536dd46eb', 'Còn thu', 'Remaining', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1619, 'en', 'afe7afc9c776e3abecbce23919150310df576c94', 'Khách đặt online', 'Online booking guest', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1620, 'en', '514122de63389c71d06e0130440abd3a89c10a0f', 'Chủ sân nhập', 'Court owner entered', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1621, 'en', '72606befd99d67a426344c8e9c3d5c5612d1c64f', 'Tìm mã hóa đơn, khách, sân...', 'Search invoice code, guest, court...', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1622, 'en', 'ea7c92c61e957593493796cef7692955b9436743', 'Từ ngày', 'From date', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1623, 'en', 'fe67ba88ffb94b8422fe821288020ccb0549f297', 'Đến ngày', 'To date', 'ai', 1, '2026-12-05 16:59:54', '2026-12-05 16:59:54'),
(1624, 'en', '7a431dcf8608058145663cdbcd4487464ced065e', 'Quản lý dịch vụ bán kèm, nhập kho và theo dõi tồn kho nước uống, dụng cụ.', 'Manage add-on services, import inventory, and track stock of drinks and equipment.', 'ai', 1, '2026-12-05 17:00:00', '2026-12-05 17:00:00'),
(1625, 'en', 'ad4185aa0cde66b368f6c4e35684cced18101111', 'Dịch vụ · Kênh chủ sân - Đặt Sân BMT 24H', 'Services · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:00:00', '2026-12-05 17:00:00'),
(1626, 'en', 'b622ce7ae34aff41a082e20c6bbf26b24731d85b', 'Thêm dịch vụ', 'Add service', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1627, 'en', 'de68491680042f5e01e32166806ccd4f58b8230d', 'Đang tải dữ liệu...', 'Loading data...', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1628, 'en', '104e5ffa51f4516beedc24f0795fae66bc62dc14', 'Quản lý dịch vụ', 'Service management', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1629, 'en', '9b79b16010d8cce443cae5ca31c22ee91574b3c6', 'Nhập kho', 'Import stock', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1630, 'en', 'e35dd0ac9e406e2e910a6dd8d2a1a355a866bba0', 'Tồn kho', 'Inventory', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1631, 'en', 'a3606c376ef9f58f460ba07cce8ba6f1ba333a74', 'Cài đặt hiển thị dịch vụ & đa thuộc tính cho khách đặt sân', 'Configure service display & multi-attributes for guests booking a court', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1632, 'en', '2dd70c84b8dfa26b3a501943f86c57a54ba01ef4', 'Áp dụng riêng cho toàn bộ các sân thuộc cơ sở của bạn ở bước thanh toán/đặt sân online.', 'Apply exclusively to all courts at your facility during online checkout/booking.', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1633, 'en', '3633ceb693a7e8c9926128e6dd95d86871cc6678', 'Lưu cấu hình', 'Save configuration', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1634, 'en', '8e0e258c52cea739ed1ee708a4037db0eecd9071', 'Hiện dịch vụ lúc đặt sân', 'Show services during booking', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1635, 'en', '2487891c39f4ccf219e421dd9f49dc704419a204', 'Cho khách chọn nước, đồ thuê trên trang thanh toán.', 'Allow guests to select drinks and rental gear on the checkout page.', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1636, 'en', '5ad8bbc6e8adf4a3f1e800039f003de45bae7c80', 'Bật chọn Đa thuộc tính', 'Enable multi-attribute selection', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1637, 'en', '41aaa59cd2a3cacc3a0c102b5cc36a6ef9df7c94', 'Hiển thị phân loại màu sắc, size, nhiệt độ cho khách.', 'Display color, size, and temperature classifications for guests.', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1638, 'en', '63a3c6e34766c3219250e93b168c8966340d84df', 'Dùng thêm mẫu hệ thống', 'Use additional system templates', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1639, 'en', 'f509260ae046345642af0fbb191c6e697e87d286', 'Tắt nếu bạn chỉ muốn bán sản phẩm do cơ sở tự tạo.', 'Turn off if you only want to sell products created by your facility.', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1640, 'en', 'bb1f2a5526fb91dd01b686efa4fb6ba3dc0ad4dd', 'Mặt hàng', 'Items', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1641, 'en', '1a3132c72bb577f7409218dde272a95f1f6f7067', '{{0}} đang bán', '{{0}} selling', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1642, 'en', '6a4533e58771d61ed910f32fd4585724747e4119', 'Sắp hết hàng', 'Low stock', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1643, 'en', '86514c300f075b7984719f3e6a12b33e75287914', 'Tồn ≤ {{0}}', 'Stock ≤ {{0}}', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1644, 'en', '5ab78e00e385f2ab2b541bcd7c61121fb8be2db5', 'Tổng tồn kho', 'Total inventory', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1645, 'en', '18e02cd361206698656b7c23943f4387e928dccc', 'đơn vị', 'unit', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1646, 'en', '07dad40c15859d41946f72b0d85fe33c1f16e00e', 'Giá trị tồn kho', 'Inventory value', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1647, 'en', '07fc82f865157822c8f69da6fd12901c7d0f2f0d', 'Theo giá bán', 'By retail price', 'ai', 1, '2026-12-05 17:00:50', '2026-12-05 17:00:50'),
(1648, 'en', '6166e898c3fc2b9cd355b235e2fbfbeb0772aedd', 'Cho thuê dụng cụ', 'Equipment rental', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1649, 'en', '957f5fb47d41e5a826afce95e3eaa21ecc206839', 'Đồ ăn nhẹ', 'Snacks', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1650, 'en', '7c088968cf01ede2137bea3035fc1727f8514a22', 'Dịch vụ · Phạm vi sân', 'Service · Court scope', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1651, 'en', '33232e6c6ded4e8fd4460c2923db3ea961d5a56b', 'Nhóm · Thanh toán', 'Group · Payment', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1652, 'en', 'd3e77ea0e8ffc66e2c5ec7138eb162b08cfe35df', 'Giá bán', 'Selling price', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1653, 'en', 'a20017e4907753ce979d9e9e06a5e8bff2001c9c', 'Riêng cơ sở', 'Facility specific', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1654, 'en', 'e845aebfc371fad5443fd2d53fc6f29641b6aaf0', 'Tất cả sân cơ sở', 'All facility courts', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1655, 'en', '89c66f9264c5fc7d98d38e165beddc7ce4b5ec41', 'Cho thuê dụng cụ · Bóng đá', 'Equipment rental · Football', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1656, 'en', 'eb8c826cab6cf533cc6b3d5194c828edfc57215a', 'Hiện đặt sân', 'Show booking', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1657, 'en', 'c826c3782dcc680673f5b886a7dba98c7703c0e7', 'từ', 'from', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1658, 'en', '03475c5d43318b0d356c0fade88c6083f92fa1ca', '({{0}} loại)', '({{0}} types)', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1659, 'en', '56208bbd1532b57e3920f623dc79f3a75d916bbc', 'Đang bán', 'Selling', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1660, 'en', '8c1dc0cdc54a60edc208f01b058642229e563a29', 'Nước suối Aquafina 500ml', 'Aquafina bottled water 500ml', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1661, 'en', '39bf261887332c590b38015cbc7348e2d5c9fe32', 'Nước uống · Mọi môn', 'Beverages · All sports', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1662, 'en', 'cf78f829359a79c547b13a45b0bb10e7dbaf6e73', 'Thuê áo bib', 'Bib rental', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1663, 'en', '0286eeafeb1a1636f4d02ed1a0f7086538b8c7e0', 'Cho thuê dụng cụ · Cầu lông', 'Equipment rental · Badminton', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1664, 'en', 'b3731388e4cc4c49e13f81e4393beab35dcf2903', 'Khác · Cầu lông', 'Other · Badminton', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1665, 'en', '05242adf100d769bd61af8f2d1a0e3e46d0250b9', 'Bấm để bật/tắt hiển thị lúc khách đặt sân', 'Tap to toggle display during guest booking', 'ai', 1, '2026-12-05 17:00:51', '2026-12-05 17:00:51'),
(1666, 'en', 'b452a3b45d8487cd6c2e2882169d9fb89c5bd17a', 'Xem chi tiết dịch vụ & phân loại', 'View service details & classification', 'ai', 1, '2026-12-05 17:00:52', '2026-12-05 17:00:52'),
(1667, 'en', '98382bb846c69bda229f7ff1da14af5a3c1ea020', 'Chính sách đặt sân, tiền cọc, hủy sân và cấu hình nhận thông báo.', 'Court booking, deposit, cancellation policies and notification settings.', 'ai', 1, '2026-12-05 17:01:01', '2026-12-05 17:01:01'),
(1668, 'en', 'f784756049ea38a6515978d3c1c7ac471d163c22', 'Cài đặt · Kênh chủ sân - Đặt Sân BMT 24H', 'Settings · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:01:01', '2026-12-05 17:01:01'),
(1669, 'en', 'b8773f480b7dc0b4c0ad7e178f5b57eaf0cdda51', 'Đang tải cài đặt cơ sở...', 'Loading facility settings...', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1670, 'en', 'e81aa12ddb4323c3dabab5872ba89c8b60bb4cc2', 'Chính sách đặt, cọc, hủy', 'Booking, deposit & cancellation policy', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1671, 'en', '448dc39559485d7c1c1ac733efc5a727fc12b025', 'Cấu hình thông báo', 'Notification configuration', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1672, 'en', '19121db6e04b5cdf5f5f2f7b7acd18b64a0da14a', 'Chính sách đặt sân, tiền cọc & hủy sân', 'Court booking, deposit & cancellation policy', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1673, 'en', 'af476238361de4f0d2b37c9c0b7e27bd7d2d6e5b', 'Tỷ lệ cọc mặc định (%)', 'Default deposit rate (%)', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1674, 'en', 'e691bca1d74f775aa4c98ca287244bdc86a81b4d', 'Mốc hủy miễn phí (giờ)', 'Free cancellation threshold (hours)', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1675, 'en', 'cf1bfcc3a4ec646956f9ad391b8a5084c974dc36', 'Giữ chỗ chờ cọc (phút)', 'Hold reservation pending deposit (minutes)', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1676, 'en', '2a59983df1c707acc207a34bdb2de4cb0bf80e3f', 'Tự động duyệt đơn khi khung giờ còn trống', 'Auto-approve bookings when time slot is available', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1677, 'en', '973de3f9f1692d001ea4b6b752cc0dda68fc6e02', 'Ghi chú chính sách riêng hiển thị cho khách', 'Custom policy notes displayed to guests', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1678, 'en', '32ccece336e3610ff79703ce50a58cebe64872d9', 'Lưu chính sách', 'Save policy', 'ai', 1, '2026-12-05 17:01:02', '2026-12-05 17:01:02'),
(1679, 'en', '7a7f2908df914abbfba439e81bb90f4e00439590', 'Tạo mã giảm giá và thiết lập chương trình ưu đãi giờ vàng thu hút khách.', 'Create discount codes and set up peak hours promotion programs to attract guests.', 'ai', 1, '2026-12-05 17:01:15', '2026-12-05 17:01:15'),
(1680, 'en', 'e59835bfd0b184af3e92768bc2f982159a532ee5', 'Khuyến mãi · Kênh chủ sân - Đặt Sân BMT 24H', 'Promotion · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:01:15', '2026-12-05 17:01:15'),
(1681, 'en', 'fa716af2a0a55846ef6a845964bcd7578f0735c8', 'Tạo mã mới', 'Create new code', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1682, 'en', 'a077e84137f97630da21b767de58c04dae0de808', 'Mã đang chạy', 'Active codes', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1683, 'en', '9fbcbe8261e22a61f18a38b60fe8db466fa66cbd', '{{0}} mã đã tạo', '{{0}} codes created', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1684, 'en', '9c474255db45b549868d8856687a6e6ccc666c64', 'Lượt sử dụng', 'Usage count', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1685, 'en', '9a8ded2dc05f9d7f025334ce0629675ae8bde8c5', 'Tổng tiền đã giảm', 'Total discount given', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1686, 'en', '6692007b763bb59030be0b422005bf739dc6b230', 'Doanh thu từ mã', 'Revenue from code', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1687, 'en', 'b091a3002a716834d9b0ddaa6e008a99e5f6f74f', 'Đang chạy', 'Active', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1688, 'en', '4c26ce5d14caa0449ae39ef18c1792be1b0ac2db', 'Sắp diễn ra', 'Upcoming', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1689, 'en', '2fec540596ed8e3304773e7c4ae4c8cae9a0efb3', 'Hết hạn', 'Expired', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1690, 'en', '38122500312f1f7105b9e0993e2c2621085a8fef', 'Đã được sử dụng', 'Used', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1691, 'en', '0188b7645feca278a1d72f0b13dbeaf8b255b274', 'Test Quantity Countdown', 'Test Quantity Countdown', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1692, 'en', 'c1897936b7bc39a3f70696f8b166a9d4831d629c', 'Đã hết hạn', 'Expired', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1693, 'en', 'c10d74f1e934982988beeb84bebd57450e61d50a', 'Giảm {{0}} · đơn từ {{1}}', 'Discount {{0}} · orders from {{1}}', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1694, 'en', 'ac3d8341237b8fb65d53338ee315dd1384dc983b', 'Từ {{0}} đến {{1}} • đơn từ {{2}} • tối đa {{3}} lượt', 'From {{0}} to {{1}} • orders from {{2}} • max {{3}} uses', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1695, 'en', '1aefc61e7902469718f0f2094fa42f6f1a7b0dd5', 'Đang đếm ngược số lượng:', 'Quantity countdown:', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1696, 'en', '7c97410cde41e0ea805637571ca72d59b29fda97', 'Đã nhận:', 'Claimed:', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1697, 'en', '006fb02c593826d1676349e6eaf21a21ee90af95', 'Khách đã lưu ví:', 'Saved to wallet:', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1698, 'en', 'f798c36dda2427a822992bdbb666ab74c99a3229', 'Đã được sử dụng:', 'Used:', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1699, 'en', 'c46785ebaa5f96ebd62167c0464d2dd519a06b72', 'Số lượng còn lại', 'Remaining quantity', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1700, 'en', 'a432772873b79179f0b58784c01f076386e3bc33', '{{0}} lượt', '{{0}} uses', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1701, 'en', 'ffcea2139ee357ce889fe268704224be8a041b86', 'Đã giảm', 'Discounted', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1702, 'en', 'd1d60262c8e9f367f7acfbe32db06556cc9ab1a7', 'Doanh thu', 'Revenue', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1703, 'en', 'aa1d94fc1675dd7fd1efbd0cfd964a481b15764e', 'Xóa', 'Delete', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1704, 'en', 'a712c16b96d0425e8eca72c1e933f6fd2fde6b4b', 'Từ {{0}} đến {{1}} • T7, CN • đơn từ {{2}} • tối đa {{3}} lượt', 'From {{0}} to {{1}} • Sat, Sun • orders from {{2}} • max {{3}} uses', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1705, 'en', 'd0ff68f5041dbea9e2f38edbfa6fc442bad83a98', 'Giảm {{0}}, tối đa {{1}} · đơn từ {{2}}', 'Discount {{0}}, max {{1}} · orders from {{2}}', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(1706, 'en', '1384fda5db3de3cd9b5c61ba715673354d173ce9', 'Từ {{0}} đến {{1}} • T2, T3, T4, T5, T6 • {{2}} – {{3}} • đơn từ {{4}} • tối đa {{5}} lượt', 'From {{0}} to {{1}} • Mon, Tue, Wed, Thu, Fri • {{2}} – {{3}} • orders from {{4}} • max {{5}} uses', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1707, 'en', '784541894057728c7e82f0a72eeb4c505fce44e3', 'Mục mã đã được sử dụng gần đây', 'Recently used code items', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1708, 'en', 'bebd07b6bccc86755cc53a7e359360e109a9ee93', 'Chưa có khách nào dùng mã của bạn.', 'No guests have used your code yet.', 'ai', 1, '2026-12-05 17:01:18', '2026-12-05 17:01:18'),
(1709, 'en', '88f7689aff8b01742ee56404c417a34719bebec0', 'Danh sách khách hàng, phản hồi đánh giá công khai và tiếp nhận khiếu nại.', 'Customer list, public reviews and complaint handling.', 'ai', 1, '2026-12-05 17:01:20', '2026-12-05 17:01:20'),
(1710, 'en', '3b516db76ebeb9118a9510c54a82353c47070320', 'Khách hàng & đánh giá · Kênh chủ sân - Đặt Sân BMT 24H', 'Customers & reviews · Court owner channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:01:20', '2026-12-05 17:01:20'),
(1711, 'en', 'f42d013c78f615a4f0e413fc9bc899bcd3f53b41', 'Xuất danh sách', 'Export list', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1712, 'en', 'c4395362768ac34cfbbd9eec2d6d7679113d3d93', 'Danh sách khách hàng', 'Customer list', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1713, 'en', 'cf657a054c0ee26ad03fa07e348b2d7278e7a8ef', 'Đánh giá của khách', 'Customer reviews', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1714, 'en', '8d3d8f9d9ebe8da18fbc96aecf944edeab9ddc2f', 'Tổng khách', 'Total guests', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1715, 'en', '0135360b6de3236b5b245e884d2bd9c319c11f0c', 'Khách quen (≥{{0}} lượt)', 'Regular guests (≥{{0}} bookings)', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1716, 'en', '6fc4d3d9ffc4dcd902fc6f288eb8bed0b4872586', 'Khách mới {{0}} lượt', 'New guests {{0}} bookings', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1717, 'en', 'b32650b46ff6ec70d90238b3d39f50a72976c5eb', 'Chi tiêu TB / khách', 'Avg spend / guest', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1718, 'en', 'db32a0c8f0d6e0822c80e0f05a520bcd09d9ac26', 'Khách quen', 'Regular guest', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1719, 'en', '112a06ca08809c1e49f3eb8a951166c7c3c9cc5d', 'Mới {{0}} lượt', 'New {{0}} bookings', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1720, 'en', '0eb5c1271c1cce327f633b7cb30cad386dd766ac', 'Từng huỷ', 'Cancelled before', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1721, 'en', 'f04db066c118426f255fc82c3657b66a17e5a85c', 'Chi tiêu nhiều nhất', 'Highest spend', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1722, 'en', 'ff1ecfac66769ce8d13d3adf33939cd779f904ec', 'Chơi nhiều nhất', 'Most played', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1723, 'en', '1e4a4df1324fbf8295a6284a2a90f68e8cda8df7', 'Mới chơi gần đây', 'Recently played', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1724, 'en', '8c9c1ef221429217984118bd649cec847eeb00e2', 'Tên A → Z', 'Name A → Z', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1725, 'en', '3d5a7c3c5ef2e52bb2252f1346bb75a04055824b', 'Lượt chơi', 'Bookings', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1726, 'en', '60c96376c1a4e860f164ed3a0957ffc238fdb403', 'Chi tiêu', 'Spend', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1727, 'en', 'ee86dd61379524a303a83a477a05089536da7892', 'Gần nhất', 'Most recent', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1728, 'en', '506c20fadc9b4d1da42a4049801665612351f18b', 'Gọi', 'Call', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1729, 'en', 'd9ef0a7efbf7a76de1d17f1e96df801c628c3179', 'Tìm tên hoặc số điện thoại...', 'Search name or phone number...', 'ai', 1, '2026-12-05 17:01:24', '2026-12-05 17:01:24'),
(1730, 'en', '9238bfb16ba5195f276e64101b268b2956692b52', 'Thống kê & Báo cáo', 'Statistics & Reports', 'ai', 1, '2026-12-05 17:01:33', '2026-12-05 17:01:33'),
(1731, 'en', 'cfb00f0f7bffe9988c102355ef27254369e0abec', 'Tổng quan hiệu quả kinh doanh', 'Business Performance Overview', 'ai', 1, '2026-12-05 17:01:33', '2026-12-05 17:01:33'),
(1732, 'en', '465a2b7fbe5a03137234a663996273f306bcf9dc', 'Đang tổng hợp dữ liệu thống kê...', 'Aggregating statistical data...', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1733, 'en', '6c050d945abfe44d4de30177f7bc7d5d3c7cfa64', '{{0}} ngày qua', 'Past {{0}} days', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1734, 'en', 'b58c3ed389ab8c400de206300dc52284cd1ef18f', 'Tháng này', 'This month', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1735, 'en', 'c30f21dcb9121ea25e00de1c038a95165941d3f0', 'Năm nay', 'This year', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1736, 'en', '66c5f1a28bcb2696786fe12ee4e2678db25e30a9', 'Tùy chỉnh', 'Custom', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1737, 'en', '76d0c7a3021583a88ff0c874ce531412269b2b87', 'Cơ sở / Sân:', 'Facility / Court:', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1738, 'en', '26835884135ec64f7c2272d1ca81b8ac32886e4f', 'Môn thể thao:', 'Sport:', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1739, 'en', '5792e319194a92205e804d6949eeef188ea9fb1c', 'Xuất báo cáo', 'Export report', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1740, 'en', 'afd8cd46a2231c910034733b5af311c2238d345e', 'Xuất PDF', 'Export PDF', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1741, 'en', '1721265dcbc2cd518aeeb154e397e5dee252acaf', 'Xuất Excel', 'Export Excel', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1742, 'en', '452ad94601ab0e828e0dd47136b4ad9d0fac5c7d', 'Xuất CSV', 'Export CSV', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1743, 'en', 'd00863d53d5a8c4d685efbe588b4359d10432d23', 'Ảnh biểu đồ PNG', 'PNG chart image', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1744, 'en', '8f657145b89d464ac3bf2faa01be64f7f76d55f6', 'so với kỳ trước', 'vs previous period', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1745, 'en', '2e1afeabb8bf70af869ed530065ba7b2f9c44168', 'Tổng đơn đặt', 'Total bookings', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1746, 'en', '5035a659273a48cfe2afffe4cc887974b6a09085', 'Tỷ lệ lấp đầy sân', 'Court occupancy rate', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1747, 'en', '9fc4ba73f1d02b69f603baca65f5647b9d4c07fd', '{{0}} khách', '{{0}} guests', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1748, 'en', '06527eb47091c8bf46230e8337f79bce84d08b0b', 'khách mới', 'new guests', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1749, 'en', 'e54f3f6990169ad63459ceea69b007325da746c1', 'Doanh thu theo thời gian (Bóng đá & Cầu lông)', 'Revenue by time (Football & Badminton)', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1750, 'en', 'cd184368abf1cf89d6695e41cc58fe4a11f4338d', 'Tách riêng {{0}} bộ môn · Di chuột lên điểm dữ liệu để xem chi tiết', 'Separate {{0}} sports · Hover over data points for details', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1751, 'en', '84ec8e0d235badc7ee4da7d089a9e70a596694c4', 'Tuần', 'Week', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1752, 'en', '0e2b309955fecb9d42394f2644e21a6244a8d4d0', 'Tháng', 'Month', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1753, 'en', '98926c7e765dd057b9fb21b406a9f2ff67ccf326', 'Năm', 'Year', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1754, 'en', '7e6163dee6c467a77ce2b7248a3aeb34736ac6b8', '215k', '215k', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1755, 'en', 'a1f13e439861107961338d9a9c2bfc987378c579', '430k', '430k', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1756, 'en', '4b164905014f04719885b0c4d2e70905974437bc', '645k', '645k', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1757, 'en', '1d1bfdc54efa92889515cb1173625d4ff10e12c2', '860k', '860k', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1758, 'en', '0c9584b987f772c1314982768837814fe9fed67d', 'Trạng thái đơn đặt', 'Booking status', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1759, 'en', 'ae639c37b2946da2e5689fbadbe8bf0d8623ceb0', 'Đã hoàn thành', 'Completed', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1760, 'en', 'ac409850be0f4a03abf089784a8a4dcb37d21e6b', 'Chờ thanh toán', 'Pending payment', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1761, 'en', 'e6a74b76234e6bbbb105747a7af0b752f8d6fa3d', 'Tỷ lệ sử dụng sân', 'Court utilization rate', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1762, 'en', 'ae2c796e5c535e5205416b8f711f0c6c8d2473b6', 'Tổng: {{0}}', 'Total: {{0}}', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1763, 'en', 'c069d8a248b3de45bf392e7a3ed79a0b9c06a7b1', '{{0}} đơn · {{1}}.3M', '{{0}} bookings · {{1}}.3M', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1764, 'en', '92efacfb29d8746c06c88968888a7848804197bc', '{{0}} đơn · 650k', '{{0}} bookings · 650k', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1765, 'en', 'ef5a3e3bbfeb4d2a78229c3807afd9082cc264b3', 'Giờ đã đặt', 'Booked hours', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1766, 'en', '4f0edac1fdd43e4592a8f7174e8e43e33883c40f', '16h', '16:00', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1767, 'en', '3bb895f39555e2c8596fef367eab198df8eeca31', 'Giờ trống', 'Available hours', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1768, 'en', '10b46de245f1ddb83851b20112b5e4c1d6b3d38a', '2140h', '2140h', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1769, 'en', '27d44dbb8e2d990825bec34b4e0b0ed8a1e7d1b0', 'Khung giờ đông khách', 'Peak time slots', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1770, 'en', '041e268184ca3f7e11f1ee68dd697d63f44d190e', 'Top sân hoạt động tốt', 'Top performing courts', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1771, 'en', '07e65e0d615c5b62dfb1876562fc0fccab22dae7', 'Lấp đầy', 'Occupied', 'ai', 1, '2026-12-05 17:01:36', '2026-12-05 17:01:36'),
(1772, 'en', '167730001ce72432c4afa633687d7277fc678951', 'Số đơn', 'Number of bookings', 'ai', 1, '2026-12-05 17:01:39', '2026-12-05 17:01:39'),
(1773, 'en', 'e3119a09314f54e38ccb6bf203120244036e2a75', '{{0}}. Sân bóng BMT Arena', '{{0}}. BMT Arena football pitch', 'ai', 1, '2026-12-05 17:01:39', '2026-12-05 17:01:39'),
(1774, 'en', '29a10a7a3ed69eea31f33ed93aa3e7b7928635ee', '{{0}}. Sân bóng Thắng Lợi', '{{0}}. Thang Loi football pitch', 'ai', 1, '2026-12-05 17:01:39', '2026-12-05 17:01:39'),
(1775, 'en', 'f94ed2b7661439fe221a835cf0eba4aaa19560b5', '{{0}}. Cầu lông Victory BMT', '{{0}}. Victory BMT badminton court', 'ai', 1, '2026-12-05 17:01:39', '2026-12-05 17:01:39'),
(1776, 'en', '9e308f62c2c4540ab14e75604107e4b2cfc4e336', '{{0}}. Sân bóng Ea Tam Sport', '{{0}}. Ea Tam Sport football pitch', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1777, 'en', '0a5af7958dac8d1cd73d7d2048215d0afc13467e', 'Tiền cọc & Thanh toán', 'Deposit & Payment', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1778, 'en', '553978867a9c0e975b01008de567bad84e702f29', 'Đã thu đủ', 'Fully collected', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1779, 'en', 'de5ccc6814d5502971cb4bfb0e38df96bf77922d', 'Cọc đã nhận', 'Deposit received', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1780, 'en', '5b0717d80f5dccddbdedc778e4e65d6190473f1d', 'Cọc chờ duyệt', 'Deposit pending approval', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1781, 'en', 'e415519453feb2dd6f9104a76f606f40b701e29d', 'Hoàn cọc ({{0}})', 'Refund deposit ({{0}})', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1782, 'en', '525897d89e74ad1016afc4150a8982e0e28f8add', 'Giao dịch', 'Transaction', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1783, 'en', '135bb95ac38c76a8b58b3b0a27732d4b18cf68cd', 'Khách hàng nổi bật ({{0}} mới / {{1}} quay lại)', 'Featured customers ({{0}} new / {{1}} returning)', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1784, 'en', '43b22532ef567268a9840e31d28e979faa866071', '{{0}}. Vũ Đức Thành', '{{0}}. Vu Duc Thanh', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1785, 'en', '4c2b9518c47ee8881e0d068e16a7d2ce3e8c9de5', '({{0}} lượt)', '({{0}} turns)', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1786, 'en', '6348d4f50211ca84814e5ad5813dc768190df5c5', '{{0}}. Nguyễn Minh Quân', '{{0}}. Nguyen Minh Quan', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1787, 'en', '12536df0e4d41d5f7f3bcfc2199a55177f07a687', '{{0}}. Phạm Anh Tuấn', '{{0}}. Pham Anh Tuan', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1788, 'en', '3f44c6163e3211834907c5392ee05a6be2e1bc75', 'Đơn hủy & Dịch vụ', 'Cancellations & Services', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1789, 'en', 'de2ebb4e523630d7270bba903926eea8550fdd12', 'Hủy {{0}} ({{1}})', 'Cancel {{0}} ({{1}})', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1790, 'en', '65ed280ec6953b2b4f66baca8de5667aea1f916c', '• Hết thời gian giữ chỗ ({{0}} phút) do chưa thanh toán tiền cọc. (', '• Reservation expired ({{0}} minutes) due to unpaid deposit. (', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1791, 'en', '0515845ef4a5063708e5432e0f40cd0439092686', '• Khách chủ động hủy trước {{0}} giờ, đã mở lại khung giờ. (', '• Customer actively cancelled before {{0}} hours, time slot reopened. (', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1792, 'en', '04638f41a9d7390841e62c1fc8658ab24a61a32c', 'Chưa có dịch vụ bán kèm phát sinh.', 'No additional incidental services.', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1793, 'en', '4d8c1be6092a16756a887b9689cbca2109b07132', 'Doanh thu tăng {{0}} so với kỳ trước.', 'Revenue increased by {{0}} compared to the previous period.', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1794, 'en', '5fa984a198664fd75fcd9acda8dbdbef0bec3b38', 'Sân lấp đầy cao nhất: Sân bóng BMT Arena ({{0}}).', 'Highest occupancy court: BMT Arena football pitch ({{0}}).', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1795, 'en', '8abd102b58612871f4abf0f8d5149b28d63d0931', 'Khung giờ đông nhất: {{0}}–{{1}} ({{2}} lượt); ít khách nhất: {{3}}–{{4}} ({{5}} lượt).', 'Busiest time slot: {{0}}–{{1}} ({{2}} bookings); least busy: {{3}}–{{4}} ({{5}} bookings).', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1796, 'en', '59bc6db42ae42c37efb62eb30a59f1f4efe8a8e3', 'Môn Bóng đá dẫn đầu doanh thu trong kỳ.', 'Football leads in revenue for the period.', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1797, 'en', '698ea72e9bb37b5b1753879eb1c7aa6589cd3e86', 'Làm mới số liệu', 'Refresh data', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1798, 'en', '891f1eb4e8d58dde4deb3cefbc43731ee0f173b3', 'Tổng giá trị các đơn đã xác nhận & hoàn thành', 'Total value of confirmed & completed bookings', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1799, 'en', 'a4cc45b83ed0b2738e404ea1353ecd94f6008eca', 'Tổng giờ đã đặt / Tổng giờ mở cửa khả dụng', 'Total booked hours / Total available opening hours', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1800, 'en', '80b479266e2551a76ff9a17342236c712ab98a59', '{{0}}–{{1}}: {{2}} lượt', '{{0}}–{{1}}: {{2}} bookings', 'ai', 1, '2026-12-05 17:02:08', '2026-12-05 17:02:08'),
(1801, 'en', '8b8d22dae393dfd2ad16f64204a55239692d7aa0', 'Danh sách nhân viên cơ sở, tài khoản đăng nhập, phân quyền thao tác và kiểm soát thu ngân.', 'List of facility staff, login accounts, operational permissions, and cash control.', 'ai', 1, '2026-12-05 17:02:18', '2026-12-05 17:02:18'),
(1802, 'en', 'f302698b73f05d7eaa2a9cbb7cbfb00ef5c3f660', 'Quản lý nhân viên · Kênh chủ sân - Đặt Sân BMT 24H', 'Staff Management · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:02:18', '2026-12-05 17:02:18'),
(1803, 'en', 'e528ea19daee832dd7fc8008dcad66d69ea00536', 'Thêm nhân viên', 'Add staff', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1804, 'en', '7c3dad083e187da52bff8a5a4b9da148c7f8944c', 'Đang tải danh sách nhân viên...', 'Loading staff list...', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1805, 'en', 'caf604257a24b86b73318b76c3a54a55001aad8d', 'Tổng số nhân sự', 'Total staff', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1806, 'en', 'c29303845d4d5d649b6a756c7db2e74751a54123', 'Tài khoản nhân viên cơ sở', 'Facility staff account', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1807, 'en', 'a3efad5dad7209ded620690b3479af25c0d68ffb', 'Đang làm việc', 'Working', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1808, 'en', '7711b73c51531f2d7a36a6d737e2ea34396e8b68', 'Được phép đăng nhập', 'Allowed to log in', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1809, 'en', '8d9538eafc32e6b4fcc88c974353ff192f624614', 'Tạm khóa / Nghỉ', 'Suspended / Off', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1810, 'en', '93d51a0d946aed13e9ddf0f5f9f16eaaadabbf8e', 'Đang bị khóa quyền', 'Access revoked', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1811, 'en', 'fc61d5dc8011f46de1a92e52914b2da724a528c7', 'Đã cấp mật khẩu', 'Password issued', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1812, 'en', 'a2290937da7d89bb714dc87b5fef051dd01a7a9d', 'Có thể vào kênh làm việc', 'Can access work channel', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1813, 'en', 'afa1ce840818210ebfeea06a1bff337c10574f9e', 'Đang làm việc ({{0}})', 'Working ({{0}})', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1814, 'en', 'c26109410724d1cecbe482c7a4fe2a17196c847c', 'Tạm khóa ({{0}})', 'Suspended ({{0}})', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1815, 'en', '0abc6260ffe9f2ac5ae70ea958be7fbcc327e6b1', 'Danh sách nhân viên cơ sở ({{0}})', 'Facility staff list ({{0}})', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1816, 'en', 'b25e8a3b203e1e88f010401916e7573a827979fd', 'Nguyễn Văn Tài', 'Nguyen Van Tai', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1817, 'en', '6788203dd9e59d59d71f2337cbfdd4893dd37184', 'Quản lý ca tối', 'Night shift manager', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1818, 'en', '809f91208c2f60813c477601352aacbf19196211', 'Tất cả các sân của cơ sở', 'All facility courts', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1819, 'en', '4bc87e9264c95439b3fa11f7acdc0609e0885b57', 'Đơn đặt & Check-in', 'Bookings & Check-in', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1820, 'en', '3eb8d93c70b69eb563db4858746bfc41a19f11ac', 'Dịch vụ & kho nước', 'Services & inventory', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1821, 'en', 'fb8439aa31ad14441ac4b78be42dc54fbf61a2e9', 'Thu ngân & hóa đơn', 'Cashier & invoices', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1822, 'en', '17c21a87089b0082bb40c160f7d9ab02bdc90c5c', 'Đổi pass', 'Change password', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1823, 'en', '08f750339cb811cd47e76afccd1acf20ac9103b8', 'Khóa', 'Lock', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1824, 'en', '250901803ffe0e4b5e2352aae0fadbb590841290', 'Lê Thị Ngọc', 'Le Thi Ngoc', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1825, 'en', 'aa72bc8f5950cccefc8ae81f6a98489c064a5b6e', 'Lễ tân & thu ngân', 'Reception & cashier', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1826, 'en', '143c844e5f90b2e785e2b422f6daf8a7067f8842', 'Tìm theo tên, email, SĐT...', 'Search by name, email, phone...', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1827, 'en', '8662a2f12c693a1b3b44a939f007fbf6b3f986df', 'Xem chi tiết nhân viên', 'View staff details', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1828, 'en', '691463821eab67e502a923ac73adce7c69bf1086', 'Sân phụ trách', 'Assigned courts', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1829, 'en', 'c3d22427e5f31716e0a547385ac7b5c2db0f3b03', 'Xem hồ sơ, sân phụ trách & nhật ký thao tác', 'View profile, assigned courts & activity log', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1830, 'en', '35343a17e8cbb3775fe46a4fc645fbd2c4810f0c', 'Chỉnh sửa thông tin & phân quyền', 'Edit info & permissions', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1831, 'en', '882aeebb0572d9b37634ccdfd576789f62fb79cb', 'Đổi hoặc cấp mật khẩu mới', 'Change or issue new password', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1832, 'en', 'b58fa1912b1fb02132fee0f27a3408980710869b', 'Tạm khóa quyền đăng nhập', 'Temporarily lock login access', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1833, 'en', '377a5cee09e67e7082000b5063064df5f8cb6c85', 'Xóa nhân viên', 'Delete staff', 'ai', 1, '2026-12-05 17:02:21', '2026-12-05 17:02:21'),
(1834, 'en', '8c590ce1ceffb13570704289a0473f12b406c59f', 'Hồ sơ chủ sân, tài khoản ngân hàng nhận tiền VietQR, đổi mật khẩu và đăng xuất.', 'Court owner profile, VietQR receiving bank account, change password and log out.', 'ai', 1, '2026-12-05 17:02:27', '2026-12-05 17:02:27'),
(1835, 'en', 'cc6cfa6fa56dd1b735dba2f3f4c47a6c3ca4aee6', 'Tài khoản · Kênh chủ sân - Đặt Sân BMT 24H', 'Account · Court Owner Channel - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:02:27', '2026-12-05 17:02:27'),
(1836, 'en', 'ffc0044f61f5578d3e9392cbe5d167db3facd27a', 'Hồ sơ chủ sân', 'Court owner profile', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1837, 'en', '959a8b4ecd4d4518f6d3616a6181b45c4e398f91', 'Tài khoản nhận tiền', 'Payout account', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1838, 'en', '3c2d36dbfa0a34a8e9d3e8da4c841df7cf13970a', 'Tên cơ sở / cụm sân', 'Facility / court complex name', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1839, 'en', 'cc27bbeb6b44336ed086a2adf7fec9b6a122150d', 'Họ tên chủ sân', 'Court owner\'s full name', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1840, 'en', '7dd691eca243c20e3072055a85fdd8f244b15470', 'Địa chỉ cơ sở', 'Facility address', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1841, 'en', '176be361e30374fa9cc4cd1cf15a33f7a85a018b', 'Lưu hồ sơ', 'Save profile', 'ai', 1, '2026-12-05 17:02:32', '2026-12-05 17:02:32'),
(1842, 'en', '2eef6c262fd9df2b592d86796453fed5815db16f', 'Trang quản trị', 'Admin page', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1843, 'en', '2027f94c1fed4e7c74600d2e2d4ae5738f14d501', 'Quản lý đơn đặt sân', 'Booking management', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1844, 'en', 'b57c72c25add88d6793beda0c7eadc623289d6fa', 'Thanh toán & đối soát', 'Payment & reconciliation', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1845, 'en', 'adfd46a901f066bc23a218536e33b1c858866cd7', 'Kiểm duyệt & nội dung', 'Moderation & content', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1846, 'en', 'ad08b43dc42d19c023f5ef9a4668c8f8144d6e5e', 'Đánh giá & khiếu nại', 'Reviews & complaints', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1847, 'en', 'f2b02f360536ad45a41aa0afc37d4ee394284499', 'Nội dung & khuyến mãi', 'Content & promotions', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1848, 'en', '5599cee4871165dee56e340447f7f5e1b681decc', 'Hệ thống & báo cáo', 'System & reports', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1849, 'en', '7013ca8bfd154c1528366199f7045152dad7acb4', 'Báo cáo', 'Reports', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1850, 'en', '7ef6e1d657ea7f5dee2cd43bcac96b326df4d7f0', 'Quản lý AI', 'AI management', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1851, 'en', 'a5bf65f0891ad8077da65c55fa8c25c1e8cf33ca', 'Cấu hình hệ thống', 'System configuration', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1852, 'en', '035bfe546ac4eec063c8ce1ebca449a0af8550d4', 'Quản trị viên BMT', 'BMT Admin', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1853, 'en', '1321a9471cac30ccf3107faec7fa8d27f4ff85e9', 'Xin chào, Quản trị viên BMT', 'Hello, BMT Admin', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1854, 'en', '13803d6e13371dac0a57a5c39bfe2ea31b659ca3', 'Đang cập nhật hệ thống', 'System updating', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1855, 'en', '9847031816d53a726429cc47d967fb999fb52428', 'Chưa có thông báo mới.', 'No new notifications.', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1856, 'en', '1feb63a0aeeffe67e96b3c6c50069b87c16b804a', 'Tổng quan vận hành →', 'Operational overview →', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1857, 'en', '854185e6e57ea038ca87cad1574a51b54deed1d9', 'Xem website', 'View website', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1858, 'en', '98c186c10af9685d09b55dbfb572846fff7bb0f2', 'Toàn cảnh số người dùng, số sân, số đơn, doanh thu và các yêu cầu chờ duyệt.', 'Overview of users, courts, bookings, revenue, and pending requests.', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1859, 'en', '6cf5c8885c96cbe89ad119b2aa61b2b8ed65cbb9', 'Điều hướng quản trị', 'Admin navigation', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1860, 'en', 'e3bd7f77e5c2f26d411e4165a590275c9984cd7f', 'Tổng quan hệ thống · Quản trị - Đặt Sân BMT 24H', 'System overview · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:02:41', '2026-12-05 17:02:41'),
(1861, 'en', '40077bca3a0b120e523a35828416564ecf2dedc7', 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-1412', 'Reservation expired 15m · Booking #BMT20261205-1412', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1862, 'en', '0bd5b839cbd655665adff3b2274a79994b5f6bdd', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'Deposit payment overdue at Tan An Smash Badminton (Standard court - Indoor - By session).', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1863, 'en', 'fca8c55684da5f6fd4d6ab81c76b9c82925441dd', 'Đơn đặt sân mới #BMT20261205-1412', 'New court booking #BMT20261205-1412', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1864, 'en', 'f59c5cd8535eb8d23a9766e3c5c9d336bac111f5', 'an vừa đặt Cầu lông Tân An Smash lúc {{0}} ngày {{1}} ({{2}}).', 'an just booked Tan An Smash Badminton at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1865, 'en', 'd53d762d6bcf642318fb36556f67ee449aef6ca7', 'Khách hủy giữ sân #BMT20261205-7276', 'Guest canceled court reservation #BMT20261205-7276', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1866, 'en', 'a73358b791290520ec0b9b3e9ea0bedf5aa86074', 'an đã hủy yêu cầu đặt tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'an canceled the booking request at Tan An Smash Badminton (Standard court - Indoor - By session).', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1867, 'en', 'a411834c5de4f2a5def997254f4d58b79c308939', 'Đơn đặt sân mới #BMT20261205-7276', 'New court booking #BMT20261205-7276', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1868, 'en', 'c843df001b6f0fda5a1785b52d20b280a84906dc', 'Đơn đặt sân mới #BMT20261204-9222', 'New court booking #BMT20261204-9222', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1869, 'en', '1ffaa0e63172bccb391beff682b506f55758f406', 'Nguyễn Minh Quân vừa đặt Sân bóng FC Đắk Lắk lúc {{0}} ngày {{1}} ({{2}}).', 'Nguyen Minh Quan just booked Dak Lak FC Football Pitch at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1870, 'en', '2ee0b04925c02cde1349ea8f430bc0340112b556', '{{0}} việc ưu tiên quản trị', '{{0}} admin priority tasks', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1871, 'en', 'a67219857c1c5310aa3f67a3fa0e5ab3ea3c1310', 'Cần xử lý ({{0}})', 'Needs processing ({{0}})', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1872, 'en', '26a151322fd002b9ba3ad7d85131891978d1a235', '{{0}} khiếu nại & đánh giá chờ kiểm duyệt', '{{0}} complaints & reviews pending moderation', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1873, 'en', '1459be22fb5d3a758e86e9ea8d0c07610effd149', '{{0}} khiếu nại đang mở · {{1}} đánh giá mới.', '{{0}} open complaints · {{1}} new reviews.', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1874, 'en', '45e4fcf93ec1cd7681d602d3325981daafaa217c', '{{0}} đơn đặt sân toàn hệ thống chờ duyệt', '{{0}} system-wide bookings pending approval', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1875, 'en', 'a12418f0225f0b44e4de19b366d7d44cfe45f6e2', 'Theo dõi các đơn quá lâu chưa được chủ sân phản hồi.', 'Track bookings waiting for court owner response for too long.', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1876, 'en', '1bb73a869a58a785c74052fc3c7dbddb95b182fa', 'Đường xu hướng', 'Trend line', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1877, 'en', '729326ed74774fc4076b99c591eab58a277d09f1', 'Kết hợp', 'Combined', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1878, 'en', '148c452962120b865abd41e1ec9e384f7a9cca2f', 'Biểu đồ cột', 'Bar chart', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1879, 'en', '8358c599e2b6d9c199fcdfb611530bfea24e6d3d', 'Doanh thu {{0}} ngày', '{{0}}-day revenue', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1880, 'en', '8d67187b12ae71073af6440bdda4c2a4fea54782', 'Tháng: 500k', 'Month: 500k', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1881, 'en', '0911b3ca8aac5e6c1ea5b760c8e84c7f8f005c81', 'Tổng đơn hợp lệ', 'Total valid bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1882, 'en', 'aab5a23433cbfc6dfb1b29bfc96eb2110e6b3a54', '{{0}} chờ duyệt · Tổng {{1}}', '{{0}} pending approval · Total {{1}}', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1883, 'en', 'c0d0736fc77487d428930e863b59847999f8d0b4', 'Trung bình / đơn', 'Average / booking', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1884, 'en', '48beaf2d478d396ec512661dfb425d10aa8782cb', 'Hoàn thành {{0}} · {{1}}★', 'Completed {{0}} · {{1}}★', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1885, 'en', '29242b99a0b313c132cdf2bb50146367928ca785', 'Bóng đá / Cầu lông', 'Football / Badminton', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1886, 'en', '174b7dbdf4c358f7a7c16129bf174ba88a9a4f4b', '{{0}}.4tr · 790k ({{1}} sân)', '{{0}}.4tr · 790k ({{1}} courts)', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1887, 'en', '924d2752dfe93099c0ce3d062f67d68eb6507851', 'Biểu đồ doanh thu Bóng đá & Cầu lông ({{0}} ngày)', 'Football & Badminton revenue chart ({{0}} days)', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1888, 'en', 'b91799cc6f51ec58d29ef65395c6e4d9273eabce', 'Tách riêng {{0}} bộ môn · Di chuột lên điểm dữ liệu hoặc cột để xem chi tiết', 'Separate {{0}} sports · Hover over data points or bars to view details', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1889, 'en', 'afb9d91da736bb92b33047ba4327ac8cbb55aa0a', 'Cơ cấu doanh thu theo bộ môn', 'Revenue breakdown by sport', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1890, 'en', '28d79e340f22a528139e954c32144caf4ad1ab99', 'Sân bóng đá ({{0}} đơn)', 'Football pitch ({{0}} bookings)', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1891, 'en', 'd37e3b561241d18c41ba033615035d674f115f46', 'Sân cầu lông ({{0}} đơn)', 'Badminton court ({{0}} bookings)', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1892, 'en', '19ce04f1d9fe691032e9d49a010f236611bfb4b4', 'Top sân doanh thu cao nhất', 'Top highest revenue courts', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1893, 'en', 'ea192f8f1eec8fd908c64a5db8e44b4331178ce7', 'Chi tiết →', 'Details →', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1894, 'en', '2bf41a51522c06366ae51ce2bb69666aef7628af', 'Tân An · {{0}} đơn', 'Tan An · {{0}} bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1895, 'en', '6a0eb498e3ad9879ebc427f9bed2a25d3c133951', 'Tân Lợi · {{0}} đơn', 'Tan Loi · {{0}} bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1896, 'en', 'bb9cb2dcf8d7256f5af41713952558af2f1574b5', 'Thắng Lợi · {{0}} đơn', 'Thang Loi · {{0}} bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1897, 'en', 'e2b661b36d7a3a9168abb1ba6469c082777e5d65', 'Thành Công · {{0}} đơn', 'Thanh Cong · {{0}} bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1898, 'en', '27bea5e334ca9986d49ea2691f15c966169e4338', 'Hòa Thắng · {{0}} đơn', 'Hoa Thang · {{0}} bookings', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1899, 'en', '416a3535ff8e9843eeba33520bab28327396356c', 'Chủ sân chờ duyệt · Tài khoản ({{0}})', 'Court owners pending approval · Account ({{0}})', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1900, 'en', '1a65c10bd0e1ba53de91c3af074021e0359070ff', '{{0}} yêu cầu mới', '{{0}} new requests', 'ai', 1, '2026-12-05 17:02:45', '2026-12-05 17:02:45'),
(1901, 'en', 'b969f43fe07001cd7602546c5f59687638977d9d', 'Báo cáo & đánh giá chờ duyệt', 'Reports & reviews pending approval', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1902, 'en', '2b4cde6b35edb5c62db749e12f4f1a0ef13b4258', '{{0}} mục ({{1}} khiếu nại · {{2}} đánh giá)', '{{0}} items ({{1}} complaints · {{2}} reviews)', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1903, 'en', 'bac037f31d67364f4940b240e349ae83fc5adb97', 'Thao tác quản trị gần đây', 'Recent admin actions', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1904, 'en', '2f49f484689c373c2e106bb56390bf96fb0ff5c2', 'Xem nhật ký', 'View logs', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1905, 'en', 'd033e22ae348aeb5660fc2140aec35850c4da997', 'admin', 'admin', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1906, 'en', 'e20a7049e8ad410725b65d134891d4ed8213e690', '· Duyệt đơn đặt sân', '· Approve court booking', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1907, 'en', 'ee04c1f81e183960cebf8d601ff4d0869c9233f5', 'BMT20261205-1412 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'BMT20261205-1412 · Tan An Smash Badminton (Standard court - Indoor - By session)', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1908, 'en', '4c809e1a75b923c8f6cdf6636fab25ba9f10d565', 'BMT20261205-7276 · Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'BMT20261205-7276 · Tan An Smash Badminton (Standard court - Indoor - By session)', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1909, 'en', 'c9c05ce643510544fdac5a4897b8b4aeba573e3e', '· Thoát Ghost Login', '· Exit Ghost Login', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1910, 'en', '8c6c57f914ea57f0f1b1af86e911f6694c87cac9', '· Ghost Login (Đăng nhập danh nghĩa)', '· Ghost Login (Impersonation login)', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1911, 'en', 'c6ae3471f134b0ec61d53f4239d4ba0a9bae2956', 'Đơn đặt sân & Giao dịch gần đây', 'Recent bookings & transactions', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1912, 'en', 'cc90229224776e365d6dcd27efd7fd84cf087360', 'Xem tất cả →', 'View all →', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1913, 'en', '8d9c5ce25860f5eec20650517694f19c65186d70', 'Khách hàng · Sân', 'Customer · Court', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1914, 'en', 'de73eac0c305038f0437bc6a1f994a5a4379ed28', 'an', 'an', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1915, 'en', 'cae19970be2e746c440ef503a875e1df40aa1b43', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'Tan An Smash Badminton (Standard court - Indoor - By session)', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1916, 'en', 'e90fa4eefd440795812e6a6c3f9438fd31b9e07e', 'Làm mới dữ liệu', 'Refresh data', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1917, 'en', '486fce2a543a70a662602e481a6cec9b52126907', 'Biểu đồ doanh thu Bóng đá và Cầu lông', 'Football and Badminton revenue chart', 'ai', 1, '2026-12-05 17:02:49', '2026-12-05 17:02:49'),
(1918, 'en', '52d350c4cdb6c71e90fc1453df051aa299de5e22', 'Tài khoản khách hàng, tài khoản chủ sân, duyệt đăng ký chủ sân và quản trị viên & phân quyền.', 'Customer account, court owner account, court owner registration approval and administrator & permission management.', 'ai', 1, '2026-12-05 17:02:52', '2026-12-05 17:02:52'),
(1919, 'en', 'ad1c661fb3b46178ce93caeefe4b07619532794e', 'Quản lý tài khoản · Quản trị - Đặt Sân BMT 24H', 'Account management · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:02:52', '2026-12-05 17:02:52'),
(1920, 'en', '346ff0121c9ea3d0ab2f9848f6229663dfef8a11', 'Thêm tài khoản', 'Add account', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1921, 'en', '70ef0ad247f4f0f2b8230a711b4d75cc55df2a5a', 'Tất cả & Duyệt chủ sân', 'All & Approve court owners', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1922, 'en', 'bf18c99d30badf673d79849180730357b9bb71c4', 'Tài khoản khách hàng', 'Customer accounts', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1923, 'en', 'f31cf58d8da726809e0b6504665e810030c64c9e', 'Tài khoản chủ sân', 'Court owner accounts', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1924, 'en', '6f77b27ea4c94f1e26ed3a2fab496f7fc48f3fdc', 'Quản trị viên & phân quyền', 'Admin & Permissions', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1925, 'en', '4a7e507891248655ed2cb31954bf87d0d8db504f', 'Xem cả đã xử lý ({{0}})', 'View processed as well ({{0}})', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1926, 'en', '8871982e17e77d059d21eb55547608658133d866', 'Không có yêu cầu nào đang chờ duyệt.', 'No pending requests.', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1927, 'en', 'e4d8a81a0cfa223fa63623a65fb25c2b95bea158', 'Đang bị khóa', 'Locked', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1928, 'en', 'ad939f04503d32a38d545a5c6ae7daf1de1abf8b', 'Hoạt động', 'Active', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1929, 'en', '6edb9a777dfb6f94a09213efc80f9b1129b2d4fe', 'Bộ quyền quản trị', 'Admin permission set', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1930, 'en', '6bba9e5bcfbf73fbee81ed2e2228d684d39c419d', 'ntda27107@gmail.com · {{0}}', 'ntda27107@gmail.com · {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1931, 'en', '862b405cfb6ecba9b0b557fb54c5c0d04a160cd2', 'Từ {{0}}', 'From {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1932, 'en', '3c668113a7da0553e51d36245e618e48d7623e5b', 'Giả lập', 'Simulate', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1933, 'en', '0d21791f77b4d807a99b47f2dbfd7af24bf9246d', 'ashjbfshja@nsgej.v · {{0}}', 'ashjbfshja@nsgej.v · {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1934, 'en', '38ed54420ebea0060b05e7f28f672f8b2ec7e2ee', 'Nguyễn Trần Định An', 'Nguyen Tran Dinh An', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1935, 'en', 'a86fdffa83f11a3d041228785580c715dc549ca9', 'An Nguyễn', 'An Nguyen', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1936, 'en', '81cf01fc6ef6fcdaed320dffa52ac814806dd72e', 'admin@gmail.com · {{0}}', 'admin@gmail.com · {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1937, 'en', 'e746fdcede36a0d951600575dd7380584a834f1b', 'Toàn quyền (mặc định)', 'Full access (default)', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1938, 'en', 'ff56d46ab16c265d22e4abdc6038bf254460c5d5', 'Quản trị cấp cao', 'Super admin', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1939, 'en', 'bb5538056f574aba9897b5f76c9462f48c5e298d', 'Biên tập nội dung', 'Content editor', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1940, 'en', '216ff9be2756c04572e94de6d04ad6404dc8495a', 'Hỗ trợ khách hàng', 'Customer support', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1941, 'en', 'b1ef51cb6f5666aef7a080dde4facf7d321e30fe', 'Kiểm duyệt viên', 'Moderator', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1942, 'en', 'c832394a223ca52c5d16e7ed817911c56959e299', 'abc@gmail.com · {{0}}', 'abc@gmail.com · {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1943, 'en', '438b416dd35ed00086425eb88498b8e2767b228c', 'vunamphi1202@gmail.com · {{0}}', 'vunamphi1202@gmail.com · {{0}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1944, 'en', '5be286df7adc712df2314efcf9a334841764573e', 'Lê Thu Hà', 'Le Thu Ha', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1945, 'en', '7ac4c6fece04154af36b4e6b30996189c4efe9e8', 'kiemduyet@bmt24h.vn · {{0}} {{1}} {{2}}', 'kiemduyet@bmt24h.vn · {{0}} {{1}} {{2}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1946, 'en', '8fe9890ff6da564a0b63da98cbb57eb1c12abd43', 'Phạm Văn Lộc', 'Pham Van Loc', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1947, 'en', 'fa168a33683488f43c0c43ba04508b0d6bc1395e', 'chusan2@bmt24h.vn · {{0}} {{1}} {{2}}', 'chusan2@bmt24h.vn · {{0}} {{1}} {{2}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1948, 'en', '5f4df52f6ae5132cde3246b4df100518d31bb2b2', 'khach@bmt24h.vn · {{0}} {{1}} {{2}}', 'khach@bmt24h.vn · {{0}} {{1}} {{2}}', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1949, 'en', '2a48ea973ecf620b917b97cfd65211214c52c7cc', 'Hiển thị', 'Show', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1950, 'en', '8d53c654fbab8142df7165adac0cc634af21cc9f', 'trên tổng số', 'out of', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1951, 'en', '4ff280dd6e5874dfb6f365799c9cf19d756515a1', 'tài khoản', 'accounts', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1952, 'en', '8742587ca265b2d2234d01272391bbcd917613b6', 'Tạo bộ quyền', 'Create permission set', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1953, 'en', '7d3ba8c91793d1456859373a64ebe5a50af1f6c8', 'Toàn quyền trên mọi module.', 'Full access to all modules.', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1954, 'en', '804bbf76f173b5dafd0b72ebd879912fb878e251', 'Quản lý banner, tin tức, FAQ, danh mục và khuyến mãi.', 'Manage banners, news, FAQ, categories and promotions.', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1955, 'en', '0e7d8d8c539aafe036610c95a5a83b21a6e4d26f', 'promotions', 'promotions', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1956, 'en', '24674793be5b234404312c67e37deaf9180564d3', 'Tra cứu tài khoản, đơn đặt sân và hóa đơn.', 'Look up accounts, bookings and invoices.', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1957, 'en', 'c3e815afba60f37e89b0cc4c598d141d636285d4', 'invoices', 'invoices', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1958, 'en', '9515db29243564b10f5e99408413c26c75123a82', 'Kiểm duyệt đánh giá, xử lý báo cáo và đơn đặt sân.', 'Moderate reviews, handle reports and bookings.', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1959, 'en', '7876153ada8274a24c48647e87674701755f9d09', 'audit', 'audit', 'ai', 1, '2026-12-05 17:02:58', '2026-12-05 17:02:58'),
(1960, 'en', '9f0e9ed5ba43b7d79eb8729cb7141a7107b913ca', 'Tìm theo tên, email, số điện thoại, tên cơ sở...', 'Search by name, email, phone number, venue name...', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1961, 'en', '5d5b1e23fdb3f5a81fd10009f148e9fd3a14f5b7', 'Xem chi tiết & lịch sử', 'View details & history', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1962, 'en', '4838e71d9ff49f22dc1309509dd6b2d8f5978e07', 'Chỉnh sửa tài khoản', 'Edit account', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1963, 'en', '2903fecd9ccab79bf7952d641287ff931caa971e', 'Đăng nhập danh nghĩa (Ghost Login)', 'Ghost Login', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1964, 'en', '59c3403a73e5c787611c6a4d810c517ad81caea1', 'Tạm khóa tài khoản', 'Temporarily lock account', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1965, 'en', 'e4a1c1cae5f5e28c0da70b0b7e5f00ab8374c288', 'Xóa vĩnh viễn tài khoản', 'Permanently delete account', 'ai', 1, '2026-12-05 17:03:01', '2026-12-05 17:03:01'),
(1966, 'en', '852e39b9460986de0b114e4e295cf38f2613938a', 'Danh sách sân, chi tiết sân, duyệt sân mới và tạm ngưng sân vi phạm.', 'Court list, court details, approve new courts and temporarily suspend violating courts.', 'ai', 1, '2026-12-05 17:03:03', '2026-12-05 17:03:03'),
(1967, 'en', '648b8c1dc79ae6945a62b9090800efbe1c6e8f0a', 'Quản lý sân · Quản trị - Đặt Sân BMT 24H', 'Court Management · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:03:03', '2026-12-05 17:03:03'),
(1968, 'en', 'a753d635becc8ec2bd1e43d8bbcb4a89ff2aa1a1', 'Danh sách sân & Chi tiết', 'Court list & Details', 'ai', 1, '2026-12-05 17:03:07', '2026-12-05 17:03:07'),
(1969, 'en', '195a13f9d657636eac3ac2789fa17cbcdde972e6', 'Duyệt sân mới ({{0}})', 'Browse new courts ({{0}})', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1970, 'en', '5fb51a95939b41664e4eb6d1c2ad52e94bcd7e49', 'Tạm ngưng sân vi phạm', 'Suspend violating court', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1971, 'en', '26b686f9157a0a334c3b14f5b33080a49bc021a5', 'Tổng sân', 'Total courts', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1972, 'en', '42061ac6968fc4838678549740ac558b6dd2e169', 'Tạm dừng / bảo trì', 'Pause / Maintenance', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1973, 'en', '924b19b8249a511e9b6541873c2151ea0f035049', 'Mọi môn', 'All sports', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1974, 'en', '6eac373fb04a874dc157646e16efa3689d63c643', 'Đơn · doanh thu', 'Bookings · Revenue', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1975, 'en', 'ab0891a7e79d82db6d676225dc9e01c35f9c9da8', 'Sân bóng đá · Tân Lợi', 'Football pitch · Tan Loi', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1976, 'en', '880b672ba77fb7cd7fc072c80dee77ab4ced6e00', 'Sân bóng đá · Tân An', 'Football pitch · Tan An', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1977, 'en', 'efb09660a214cfc683acb90da8b37ed3b100cdbd', 'Sân bóng đá · Hòa Thắng', 'Football pitch · Hoa Thang', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1978, 'en', 'a79725b9f5c0faf6a4b5ed4da5e37a884f73a79f', 'Sân bóng đá · Tân Thành', 'Football pitch · Tan Thanh', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1979, 'en', '4482925d7e39174ae6427690e1be54a0a75c4077', 'Sân bóng đá · Ea Tam', 'Football pitch · Ea Tam', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1980, 'en', '3682ccf198901eb0262d96e62b1f763c4f6cfabd', 'Sân bóng đá · Thắng Lợi', 'Football pitch · Thang Loi', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1981, 'en', '85b15aa219ccdf179b09042a3425b0c91a7b38ed', 'Sân cầu lông · Tân Lợi', 'Badminton court · Tan Loi', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1982, 'en', '8205d3c6eae77cf31080ddab086c3fb98ca2d436', 'Sân cầu lông · Tân An', 'Badminton court · Tan An', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1983, 'en', '3dd117bc21e90f2220979936dee8175b7a573da7', 'Sân cầu lông · Khánh Xuân', 'Badminton court · Khanh Xuan', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1984, 'en', '6e730b188591010731c326e12388e42b7a08aeaf', 'Sân cầu lông · Thành Công', 'Badminton court · Thanh Cong', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1985, 'en', '69626a2d98b73fb4930893511c80852eb0d88d1e', 'Sân cầu lông · Thống Nhất', 'Badminton court · Thong Nhat', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1986, 'en', '3fbc58576e0650df0dc63e0c352d0cd9ff529511', 'Sân cầu lông · Hòa Thắng', 'Badminton court · Hoa Thang', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1987, 'en', '2db40f7cc6a9aa419fd254b0e4d42f370efd8b57', 'Tìm tên sân, địa chỉ, chủ sân...', 'Search court name, address, owner...', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1988, 'en', 'a1ac80082f60423ad3610453e360dd0d33a1146d', 'Nổi bật', 'Featured', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1989, 'en', '2ee80f62463e96b4d631b44d330eb89356d431e5', 'Chỉnh sửa sân', 'Edit court', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1990, 'en', '0359ad38c6282162d7908fb388e8a80fd7b010a0', 'Gỡ sân khỏi hệ thống', 'Remove court from system', 'ai', 1, '2026-12-05 17:03:08', '2026-12-05 17:03:08'),
(1991, 'en', '3db199aa125db727d7a0e55f317c20fb9f6b1983', 'Theo dõi toàn bộ đơn đặt sân của khách, duyệt hoặc từ chối đơn còn chờ xử lý.', 'Track all customer court bookings, approve or reject pending bookings.', 'ai', 1, '2026-12-05 17:03:16', '2026-12-05 17:03:16'),
(1992, 'en', 'a215aae6585ebf059acb1eaee660343b5bfb6069', 'Biên tập banner, tin tức, FAQ, chính sách và quản lý mã giảm giá toàn hệ thống.', 'Edit banners, news, FAQs, policies, and manage system-wide discount codes.', 'ai', 1, '2026-12-05 17:03:40', '2026-12-05 17:03:40'),
(1993, 'en', 'afed0c5486bc7371b2462a9ce8ed0917a391e504', 'Nội dung & khuyến mãi · Quản trị - Đặt Sân BMT 24H', 'Content & Promotions · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:03:41', '2026-12-05 17:03:41'),
(1994, 'en', '39ef1bc3bccc379d94c2b8ff91bafc61e45c89b9', 'Thêm nội dung', 'Add content', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(1995, 'en', '3461c1c5297c5e17a69795567f8c50e6776ca19f', 'Banner, Tin tức, FAQ & Chính sách', 'Banner, News, FAQ & Policy', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(1996, 'en', 'c8af83fb4c1ea103238bcdedb758767604d9423c', 'Banner', 'Banner', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(1997, 'en', '93140ca7f8bfd698db3e590d9296aff02cce0bce', 'Tin tức', 'News', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(1998, 'en', 'e9ba7dd5854c34d70bd4cf8367adf9f6ffaf3432', 'Chính sách', 'Policy', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(1999, 'en', '8cf42e28fb5489e133500d0c8da956fa42af55ff', 'Đang hiển thị', 'Showing', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2000, 'en', '89a05665e3479fccf3d0299c94fef1ce5da57d5a', 'Giờ vàng giảm {{0}} buổi sáng', 'Peak hours {{0}} morning discount', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(2001, 'en', '2fd36a64d465959b60d3816ec3ee4f0ba6d8192f', 'Nhập mã GIOVANG khi đặt sân từ {{0}} đến {{1}} các ngày trong tuần.', 'Enter code GIOVANG when booking a court from {{0}} to {{1}} on weekdays.', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2002, 'en', '76164f87c811460c22ddccca686a334623135f17', 'Khai trương cụm sân cầu lông Hòa Thắng Arena', 'Grand opening of Hoa Thang Arena badminton court complex', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2003, 'en', '1b241e11eddf7b25948beb8f3c92f785934c02fd', '{{0}} sân thảm tiêu chuẩn BWF, có điều hòa, mở cửa từ {{1}} đến {{2}}.', '{{0}} BWF standard mat courts, air-conditioned, open from {{1}} to {{2}}.', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2004, 'en', '6971cc744283b0ab04bde75d1de58c0036a15ab8', 'Bản nháp', 'Draft', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2005, 'en', '010c7bebc1873981edd2dcf5d1ec830af95fee1b', 'Giải bóng đá phong trào BMT Cup {{0}}', 'BMT Cup grassroots football tournament {{0}}', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2006, 'en', 'ae65bca3b310494173719ecc372e80b405f1b999', 'Bản nháp thông báo giải đấu cuối năm.', 'Draft notification for the year-end tournament.', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2007, 'en', '12f2a2bf9b301cd2fc035c53f0e379931d1f0eb2', 'Sân bóng đá từ {{0}}/giờ (sân {{1}}) đến {{2}}/giờ (sân {{3}}). Sân cầu lông từ {{4}}/giờ đến {{5}}/giờ với sân VIP. Giá được niêm yết theo từng sân và từng loại sân, khung {{6}} - {{7}} có thể ph', 'Football pitch from {{0}}/hour (pitch {{1}}) to {{2}}/hour (pitch {{3}}). Badminton court from {{4}}/hour to {{5}}/hour with VIP court. Prices are listed by court and court type, {{6}} - {{7}} slots may vary', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2008, 'en', '0e0c93b8987fe6e0a9abec3b068a6c769905b1df', 'Bạn chỉ có thể hủy và được hoàn {{0}} tiền cọc khi còn cách giờ chơi từ {{1}} giờ trở lên. Trong {{2}} giờ cuối, nút hủy sẽ khóa để chủ sân không mất khung giờ đã giữ, bạn gọi hotline {{3}} {{4}} {{5}} để được xử', 'You can only cancel and get a {{0}} deposit refund when it is {{1}} hours or more before play time. In the last {{2}} hours, the cancel button will be locked so the court owner does not lose the held time slot, please call hotline {{3}} {{4}} {{5}} for assistance', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2009, 'en', 'f1766e863c6f9756a427158a3a661ac1eeb15b7b', 'Chính sách hủy sân & hoàn cọc', 'Court cancellation & deposit refund policy', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2010, 'en', 'e45cb0f4924a73e805b700af6c388031fc47f1b7', 'Hủy trước {{0}} giờ hoàn {{1}} cọc; lỗi từ sân hoàn {{2}}.', 'Cancel {{0}} hours in advance for {{1}} deposit refund; court\'s fault for {{2}} refund.', 'ai', 1, '2026-12-05 17:03:45', '2026-12-05 17:03:45'),
(2011, 'en', '872e9298d37bfe45db66630775f35a9a1338f721', 'Quản lý loại sân (môn thể thao), tiện ích sân và khu vực hiển thị.', 'Manage court types (sports), court amenities, and display areas.', 'ai', 1, '2026-12-05 17:03:48', '2026-12-05 17:03:48'),
(2012, 'en', '03305f4ab868ca4b2d73d6968a50b05ab884e6f4', 'Danh mục · Quản trị - Đặt Sân BMT 24H', 'Catalog · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:03:48', '2026-12-05 17:03:48'),
(2013, 'en', '3a4eb4d4aafa319a42e80d29b2b0ac83771a58f7', 'Thêm danh mục', 'Add category', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2014, 'en', 'cc88682f1848b53b96a442b926362f6699270f03', 'Thêm', 'Add', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2015, 'en', 'b56f431f2f6a7bd8cce090fb408b844eebbd55e7', 'Sân {{0}}, sân {{1}} và sân {{2}} người · {{3}} sân', '{{0}}-a-side, {{1}}-a-side and {{2}}-a-side courts · {{3}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2016, 'en', 'f4ea7c30712065962122694f4aebf8d2f54eb07f', 'Ẩn', 'Hide', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2017, 'en', '2119a052ad08919d4c449038e8f373fd991e2035', 'Sân thảm tiêu chuẩn và sân VIP · {{0}} sân', 'Standard carpet courts and VIP courts · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2018, 'en', 'f33307512a7d2e273d3e2998342049773d55e1cc', 'Khu vực để xe máy và ô tô có bảo vệ · {{0}} sân', 'Motorcycle and car parking area with security · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2019, 'en', '21edf4364282211072106a3e1940bcaef5bfdd5e', 'Đèn LED chiếu sáng', 'LED lighting', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2020, 'en', 'e105a948fe0fd0f4d78e1824a740c3ab5cc550e4', 'Hệ thống chiếu sáng tiêu chuẩn thi đấu buổi tối · {{0}} sân', 'Standard lighting system for evening matches · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2021, 'en', '7d189fb134c866c310006e19c4088fcf5b39e3fb', 'Phòng thay đồ & tắm', 'Changing room & shower', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2022, 'en', 'f15548ebb9f7e6f4595967f87efa5d453139bfc8', 'Khu vệ sinh, thay đồ sạch sẽ riêng biệt · {{0}} sân', 'Clean, separate restrooms and changing rooms · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2023, 'en', '9f45336cfbd7b6de5ac013016d254c3165715c87', 'Phục vụ nước suối, nước tăng lực, khăn lạnh · {{0}} sân', 'Serving bottled water, energy drinks, cold towels · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2024, 'en', '797cdf6f77dbb66d19b417f5b82a42279ffd5837', 'Phủ sóng wifi tốc độ cao tại khu chờ · {{0}} sân', 'High-speed Wi-Fi coverage in the waiting area · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2025, 'en', '415982f32a8defd8c777fadc2ba5205bdd888a6e', 'Cho thuê bóng / vợt', 'Ball / racket rental', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2026, 'en', '56d8ea83750f26880e484626d514c3c8ae91adab', 'Hỗ trợ thuê bóng thi đấu, áo bib, vợt cầu lông · {{0}} sân', 'Rental support for match balls, bibs, badminton rackets · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2027, 'en', '37ee6a6bbfc650f54e1f3bf51ca613ffefc5907d', 'Phường Tân Lợi, TP. Buôn Ma Thuột · {{0}} sân', 'Tan Loi Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2028, 'en', '56e7ea635caa167fa48d58081e66f94602de571a', 'Phường Tân An, TP. Buôn Ma Thuột · {{0}} sân', 'Tan An Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2029, 'en', '53fe4d36074e80974c3dd5a0718f7ce4d93c208c', 'Phường Thắng Lợi, TP. Buôn Ma Thuột · {{0}} sân', 'Thang Loi Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2030, 'en', 'c24e73e3b0f8866e719c3a566cb7c2a88400124b', 'Phường Tân Thành, TP. Buôn Ma Thuột · {{0}} sân', 'Tan Thanh Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2031, 'en', 'f80f532f67a9f40e10ebab2bd271e2c62a451265', 'Phường Hòa Thắng, TP. Buôn Ma Thuột · {{0}} sân', 'Hoa Thang Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2032, 'en', '3c5de1176ae6f6adad30d8fab3d8c46aaf303c06', 'Phường Ea Tam, TP. Buôn Ma Thuột · {{0}} sân', 'Ea Tam Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2033, 'en', 'abc8c0c028c32ad8e95abccc49faf887e0fb94c0', 'Phường Khánh Xuân, TP. Buôn Ma Thuột · {{0}} sân', 'Khanh Xuan Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2034, 'en', '976c72717daac12c530d32c2854d7cbbad0a9964', 'Phường Thành Công, TP. Buôn Ma Thuột · {{0}} sân', 'Thanh Cong Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2035, 'en', 'd6bd623ad6f1bfdd18cd05deba03550a279944e3', 'Phường Thống Nhất, TP. Buôn Ma Thuột · {{0}} sân', 'Thong Nhat Ward, Buon Ma Thuot City · {{0}} courts', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2036, 'en', '6089053a2e2f8a3c20cdc96f14842767eeef15e1', 'Thuộc tính & Dịch vụ dùng chung (Chủ sân & Quản trị)', 'Shared Attributes & Services (Court Owner & Admin)', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2037, 'en', 'a59e7ff9934dc21136ddb47f90b7adf81d7fbf5f', 'Thêm dịch vụ chung', 'Add shared service', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2038, 'en', '5403e2c9d3e808f38546e089159a0698227788c9', 'Nước uống · {{0}}/chai · Tồn {{1}}', 'Drinking water · {{0}}/bottle · Stock {{1}}', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2039, 'en', '6622e7fabd4e058134867801d5ab3c096281e5ff', 'Chai 500ml · Ướp lạnh ({{0}})', '500ml bottle · Chilled ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2040, 'en', '9c473bffec03d7630ad9195444daebec4539e785', 'Chai 500ml · Nhiệt độ phòng ({{0}})', '500ml bottle · Room temperature ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2041, 'en', '0708e9f677a2ad290018bb0e410437a21a973fa9', 'Chai lớn {{0}}.5L · Ướp lạnh ({{1}})', 'Large {{0}}.5L bottle · Chilled ({{1}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2042, 'en', '0f8aea69f6b5f4ea67c8e4b535bc8010db37a9a7', 'Lốc {{0}} chai · Ướp lạnh ({{1}})', 'Pack of {{0}} bottles · Chilled ({{1}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2043, 'en', 'e61bb06bb426602ee2ec95a7552928beb92d79ec', 'Cho thuê dụng cụ · {{0}}/bộ · Tồn {{1}}', 'Equipment rental · {{0}}/set · Stock {{1}}', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2044, 'en', '6d2b81a2f3780911a3e5cbe46bea36d6d0932383', 'Màu Cam · Size L ({{0}})', 'Orange · Size L ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2045, 'en', '4f94665112cf7839e8852a6b112ce3dc055e7ccd', 'Màu Cam · Size XL ({{0}})', 'Orange · Size XL ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2046, 'en', '192b8eb92999df0ee450706c17ce48d56d0864ca', 'Màu Xanh neon · Size L ({{0}})', 'Neon Green · Size L ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2047, 'en', '7d610c18b0c2b92555f775fa294d9c2b799d507b', 'Màu Xanh neon · Size XL ({{0}})', 'Neon Green · Size XL ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2048, 'en', 'ff2e189d412141bb15ee99acf9b224fc9f2c9237', 'Màu Đỏ · Size L ({{0}})', 'Red · Size L ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2049, 'en', '2ff4fd2165681e9499768f4fd7fc8d07346000d9', 'Màu Đỏ · Size XL ({{0}})', 'Red · Size XL ({{0}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2050, 'en', '64cdf6e8695f901cbd45d73b6505c4a542e12da0', 'Cho thuê dụng cụ · {{0}}/cây · Tồn {{1}}', 'Equipment rental · {{0}}/racket · Stock {{1}}', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2051, 'en', 'a07785924f04702a24092c893759c3f6accd11b3', 'Yonex Nanoray · {{0}} kg ({{1}})', 'Yonex Nanoray · {{0}} kg ({{1}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2052, 'en', '899a843c085d39d07818d01e513d22d7cc8c03f1', 'Lining Windstorm · {{0}} kg ({{1}})', 'Lining Windstorm · {{0}} kg ({{1}})', 'ai', 1, '2026-12-05 17:03:55', '2026-12-05 17:03:55'),
(2053, 'en', '53f7a48b20e5811601e12dd30c246fe3866875a8', 'Khác · {{0}}/hộp · Tồn {{1}}', 'Other · {{0}}/box · Stock {{1}}', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2054, 'en', '8275dcd1a80aabd86d77264ad9cb772df771d8c6', 'Ẩn danh mục', 'Hide category', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2055, 'en', '0d75a5901d7a7ea8f661a83a09e568d70d5324af', 'Sửa danh mục', 'Edit category', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2056, 'en', 'ec08f223f45b986cb1d2a7f100042524358928fe', 'Xóa danh mục', 'Delete category', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2057, 'en', '548bbc3c5f549191885f0caa1b65b349b11100ab', 'Sửa dịch vụ chung', 'Edit general service', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2058, 'en', '86d409c61c6b02fc530f4bed2e80e4edde3b4802', 'Xóa dịch vụ chung', 'Delete general service', 'ai', 1, '2026-12-05 17:03:58', '2026-12-05 17:03:58'),
(2059, 'en', 'a76297f8e83406095facdd3586f7d1fb165bff81', 'Báo cáo doanh thu', 'Revenue report', 'ai', 1, '2026-12-05 17:04:02', '2026-12-05 17:04:02'),
(2060, 'en', 'a6009f3fbfd77c0b699b4cb94e9c0e8f82eca49f', 'Thống kê doanh thu toàn hệ thống theo thời gian, chủ sân, sân và bộ môn; xuất Excel.', 'System-wide revenue statistics by time, court owner, court, and sport; export to Excel.', 'ai', 1, '2026-12-05 17:04:02', '2026-12-05 17:04:02'),
(2061, 'en', '567940954d161faf8a8397f0c2a9d8559ebfafc7', 'Báo cáo doanh thu · Quản trị - Đặt Sân BMT 24H', 'Revenue report · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:04:02', '2026-12-05 17:04:02'),
(2062, 'en', '4a8ae8d9dc99564e4163dfbe612cac8a1e20c5b1', 'Cơ sở:', 'Facility:', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2063, 'en', 'daa832f500d4f95ba5881d0a5ae9ed8a9e0150e6', 'Tất cả cơ sở', 'All facilities', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2064, 'en', '034133f4417d161b4fdcdd1c7814922667544020', '{{0}} đơn · {{1}}.4M', '{{0}} bookings · {{1}}.4M', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2065, 'en', 'b3a4ce011cf4ddc37b877a9bc0d8ff31d9691b62', '{{0}} đơn · 790k', '{{0}} bookings · 790k', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2066, 'en', '049fc1112f0ea0e3bd3d036105fd1f46c0db7baf', '27h', '27h', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2067, 'en', '310561d655cd69ca47fd538215f9ea138f9afc5b', '6734h', '6734h', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2068, 'en', '505dce494094519d8f0f15a1fa66ec17ecc425ce', '{{0}}. Sân bóng FC Đắk Lắk', '{{0}}. Dak Lak FC football pitch', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2069, 'en', '4548913aa43cef276309e74b85bbe82955d44206', '{{0}}. Sân bóng đá Điện Biên', '{{0}}. Dien Bien football pitch', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2070, 'en', '3c9d203f3fe5959eb93978cdc96effd00732e315', '{{0}}. Quản trị viên BMT', '{{0}}. BMT Administrator', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2071, 'en', 'c15eda24f0f7b262c4e89204c0a1d7e1def2ef38', 'Đang có {{0}} đơn chờ xử lý/đặt cọc.', 'There are {{0}} pending bookings/deposits.', 'ai', 1, '2026-12-05 17:04:03', '2026-12-05 17:04:03'),
(2072, 'en', '94ce77aa3339e49543f598cfe595d774b40f1450', 'Quản lý AI · Cấu hình chatbot', 'AI Management · Chatbot Configuration', 'ai', 1, '2026-12-05 17:04:12', '2026-12-05 17:04:12'),
(2073, 'en', '1ff9814333b139c39349b90902aaf352b9c7f094', 'Thiết lập trợ lý AI tư vấn khách hàng, lời chào, gợi ý nhanh và kịch bản hỏi – đáp tự động.', 'Set up AI customer support assistant, greetings, quick suggestions, and automated Q&A scripts.', 'ai', 1, '2026-12-05 17:04:12', '2026-12-05 17:04:12'),
(2074, 'en', 'aa581565617e0762ab0127135774f6dcca02ccf8', 'Quản lý AI · Cấu hình chatbot · Quản trị - Đặt Sân BMT 24H', 'AI Management · Chatbot Configuration · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:04:12', '2026-12-05 17:04:12'),
(2075, 'en', 'e49c0fe6baa8a5d51b2b81deab02e9d5c18c9e9e', 'Trạng thái Nhà cung cấp AI', 'AI Provider Status', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2076, 'en', '27c3fceafd96c3dfdee022c9d4f9f80700b38ba8', 'Đã cấu hình API Key', 'API Key Configured', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2077, 'en', '92fc2594ef4fd874055261fd5439228bd2c3cb6c', 'Nhà cung cấp:', 'Provider:', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2078, 'en', '2f9610fee8e32616be8df70c6c3d47203bb840a6', 'Google Gemini', 'Google Gemini', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2079, 'en', '7cdf00d757144af58386c855ef7b164fff6bf4ca', '• Model:', '• Model:', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2080, 'en', '9a3159b1e1a0a1b9b01e1601427a73b4b536d551', 'Kiểm tra kết nối AI', 'Test AI Connection', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2081, 'en', '3b7e3c159edb58067aa5f0ec06c4e87275dff182', 'Cấu hình Chatbot Trợ lý AI', 'AI Assistant Chatbot Configuration', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2082, 'en', '62aaba96568cfe79c03562f66e940c76427dd1bb', 'Bật Chatbot trên website', 'Enable Chatbot on Website', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2083, 'en', '130e3aefc543b9cd84f35c687110f49b2ec37f1f', 'Nhà cung cấp LLM', 'LLM Provider', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2084, 'en', '73e58e394352c6a15388caacbb23911c00d83f88', 'Nhà cung cấp (Provider)', 'Provider', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2085, 'en', '8acae73792465a95a4f3dcf92f8bcfc0928ee379', 'Google Gemini (Khuyên dùng)', 'Google Gemini (Recommended)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2086, 'en', '8b4b12c42ae7badb6ae92ae02c21bd96551f7fb1', 'OpenAI (ChatGPT)', 'OpenAI (ChatGPT)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2087, 'en', '27e4ecdf08a6db9dccec0b614af01bb69ab61fce', 'DeepSeek AI (deepseek-chat / deepseek-reasoner)', 'DeepSeek AI (deepseek-chat / deepseek-reasoner)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2088, 'en', 'ee0a717bfcc2a8c8feaa100e82a2e69ef6f21aa9', 'Tên Model (Tùy chọn)', 'Model Name (Optional)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2089, 'en', 'ee181307d1982639de7c6629a4a59d8ee92505d5', 'Base URL (Tùy chọn)', 'Base URL (Optional)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2090, 'en', '47acd2028cf81b5da88ddeedb2aea4eca4b71fbd', 'API Key', 'API Key', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2091, 'en', 'c9b7d2f23446e7c550277c7eddb347dc7bdfeb7b', '(Đã cấu hình trong hệ thống)', '(Configured in system)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2092, 'en', 'ca83d889203c0f08d61e65567a6b252b1b396041', 'Để trống nếu giữ nguyên khóa hiện tại. Hoặc cấu hình qua biến môi trường', 'Leave blank to keep current key. Or configure via environment variables', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2093, 'en', '9e9103c7c69a47da883994f914051e19b4e54ba0', 'trong', 'in', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2094, 'en', '9e3bffddb7fd9a6e9c57972f7cb5b3a798f9608e', 'Tên hiển thị của Trợ lý AI', 'AI Assistant Display Name', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2095, 'en', 'e280c481cc6b0da1ec30d992241ab6f184f6cc70', 'Lời chào mở đầu', 'Welcome Greeting', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2096, 'en', 'd0a0e8b7e1f692ed0ed02291938eec4b8628b1cf', 'Các nút gợi ý nhanh (mỗi dòng {{0}} câu)', 'Quick suggestion buttons ({{0}} sentence per line)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2097, 'en', '402675c592f69681ae6f97db8c52f3ac5b86287a', 'Câu trả lời mặc định (khi AI chưa hiểu câu hỏi)', 'Default response (when AI doesn\'t understand the question)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2098, 'en', 'e5288e7b49c067bded5d1e008363d2c0176f67d0', 'Lưu cấu hình Chatbot AI', 'Save AI Chatbot Configuration', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2099, 'en', '9c3f21cc5cc2d2bec988f0a30314a2013a540b55', 'Kịch bản Hỏi – Đáp tùy chỉnh ({{0}})', 'Custom Q&A Script ({{0}})', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2100, 'en', 'fb72f8aa625e11e3006ccd9d30a019ce95bf03be', 'Thêm kịch bản', 'Add Script', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2101, 'en', '21256a65d07b7e9093b2653653d17068b48564ed', 'Khi khách gõ bất kỳ từ khóa nào khớp, Trợ lý AI sẽ ưu tiên trả lời đúng nội dung này ngay lập tức.', 'When a guest types any matching keyword, the AI Assistant will prioritize answering with this exact content immediately.', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2102, 'en', '54382a4d8f55b36ae829bb3ad10be15707f9931c', 'lich co dinh, dat thang, co dinh', 'fixed schedule, monthly booking, fixed', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2103, 'en', 'ad7cf4785b19820db0ab928449d54eea8b860fca', 'voucher, vi voucher, ma giam', 'voucher, voucher wallet, discount code', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2104, 'en', 'e20519f9bd0a2dbec3ffb2a1a7e348864ff156a5', 'Bạn hãy mở trang Ưu đãi để lưu mã giảm giá hoặc tham gia Vòng quay ưu đãi. Mọi mã nhận được sẽ lưu tự động trong Tài khoản → Ví voucher.', 'Please open the Promotions page to save discount codes or join the Lucky Wheel. All received codes will be automatically saved in Account → Voucher Wallet.', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2105, 'en', 'ca84fa0e6b49dc165140e1ead27011a22bb9ae3c', 'Mặc định: gemini-flash-lite-latest', 'Default: gemini-flash-lite-latest', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2106, 'en', '6046ea293b87875a9e9dfad993ea956f9ed73d08', 'VD: https://xai247.xyz/v1 (để trống dùng endpoint mặc định)', 'Ex: https://xai247.xyz/v1 (leave blank to use default endpoint)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2107, 'en', '1e4ad9bda1b2f6ccba24e4edf822595d2ad10eaf', '•••••••••••••••••••••••••••••••• (Nhập để thay đổi)', '•••••••••••••••••••••••••••••••• (Enter to change)', 'ai', 1, '2026-12-05 17:04:16', '2026-12-05 17:04:16'),
(2108, 'en', 'b29cbb2b83ed40e68e1e9ffdfc12d79c096ab2c0', 'Thông tin website, cổng thanh toán VietQR, chính sách chung và nhật ký thao tác quản trị.', 'Website information, VietQR payment gateway, general policies, and admin activity logs.', 'ai', 1, '2026-12-05 17:04:24', '2026-12-05 17:04:24'),
(2109, 'en', '2f7c2a215b05752a04202d13f5c768459c8a94f8', 'Cấu hình hệ thống · Quản trị - Đặt Sân BMT 24H', 'System configuration · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:04:24', '2026-12-05 17:04:24'),
(2110, 'en', '6bc0c68056a19e8f2aefd1e7c49deacaf796ec31', 'Thông tin website', 'Website information', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2111, 'en', '13b2dabba13a410aebc4651a701d62a9cde83a27', 'Cổng thanh toán', 'Payment gateway', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2112, 'en', '73ea46835cbc8a2339a096860e3a168bbd8143ba', 'Chính sách chung', 'General policy', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2113, 'en', '102e794ba42ab3e9a03d3cf3d505668e9e4272bd', 'Nhật ký thao tác', 'Activity log', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2114, 'en', 'fe72cfca5d8cb8564bca46fdfe01f97297f94ab6', 'Tên website', 'Website name', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2115, 'en', 'b32d53ab05a20952bb789505e9c6fc679322cf71', 'Hotline hỗ trợ', 'Support hotline', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2116, 'en', 'cf15e3c6a431c304504525debb766656ad063ffa', 'Email hỗ trợ', 'Support email', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2117, 'en', '1c5d1efc9056f130a5b40791122a1f8b3e75c6e9', 'Địa chỉ trụ sở', 'Headquarters address', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2118, 'en', '6ecf84859b9047b208127ff8aef8b30c05c77874', 'Lưu thông tin website', 'Save website information', 'ai', 1, '2026-12-05 17:04:25', '2026-12-05 17:04:25'),
(2119, 'en', '27592c9a3c38e1ae226b32edf44c97a069812812', 'Quản lý đơn đặt sân · Quản trị - Đặt Sân BMT 24H', 'Court booking management · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:05:02', '2026-12-05 17:05:02'),
(2120, 'en', '3006b8c77c9e204908def65ecfaf149e51ea852d', 'Mọi nguồn', 'All sources', 'ai', 1, '2026-12-05 17:05:04', '2026-12-05 17:05:04'),
(2121, 'en', '77d1d5366771edc922bb0d54b76e16db2d9d80b7', 'Sân · giờ', 'Court · hour', 'ai', 1, '2026-12-05 17:05:04', '2026-12-05 17:05:04'),
(2122, 'en', 'aa0f4a7cdcbbe8a53fecf88341cdced5650dab1f', 'Tìm mã đơn, khách, sân...', 'Search booking ID, guest, court...', 'ai', 1, '2026-12-05 17:05:04', '2026-12-05 17:05:04'),
(2123, 'en', '9fb075e0527318f039abc960c576ec2a6db17874', 'Giao dịch toàn hệ thống, đối soát & chuyển tiền chủ sân và xử lý yêu cầu hoàn tiền.', 'System-wide transactions, reconciliation & court owner payouts, and refund request processing.', 'ai', 1, '2026-12-05 17:05:13', '2026-12-05 17:05:13'),
(2124, 'en', 'e344548370499fcd302a3699983115c059ce8885', 'Thanh toán & đối soát · Quản trị - Đặt Sân BMT 24H', 'Payments & Reconciliation · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:05:13', '2026-12-05 17:05:13'),
(2125, 'en', '06748261e5eef5bfd3b9868e48fa2d4efb352463', 'Giao dịch toàn hệ thống', 'System-wide transactions', 'ai', 1, '2026-12-05 17:05:14', '2026-12-05 17:05:14'),
(2126, 'en', 'cc29c1627240bc0c51a054bc0456d735a9af2042', 'Đối soát & chuyển tiền chủ sân', 'Reconciliation & court owner payouts', 'ai', 1, '2026-12-05 17:05:14', '2026-12-05 17:05:14'),
(2127, 'en', '04941c61ed28fa582a61a741b834f13ca4aa7e99', 'Yêu cầu hoàn tiền', 'Refund requests', 'ai', 1, '2026-12-05 17:05:14', '2026-12-05 17:05:14'),
(2128, 'en', 'e23177ab4c6766b2fcf4bb034b20e5fbc27b4a1d', 'Công nợ', 'Outstanding debt', 'ai', 1, '2026-12-05 17:05:14', '2026-12-05 17:05:14'),
(2129, 'en', '8c673224f4db4225ce86b376903facd69256bfbb', 'Kiểm duyệt đánh giá công khai và tiếp nhận, xử lý khiếu nại vi phạm.', 'Moderate public reviews and receive and handle violation complaints.', 'ai', 1, '2026-12-05 17:05:23', '2026-12-05 17:05:23'),
(2130, 'en', '62c14c75e6da2172bc36d0a1a0bea70f31487d25', 'Đánh giá & khiếu nại · Quản trị - Đặt Sân BMT 24H', 'Reviews & Complaints · Admin - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:05:23', '2026-12-05 17:05:23'),
(2131, 'en', '5d23c0b088bf8de5b698db86a6dc0492539020dc', 'Đánh giá chờ duyệt', 'Pending reviews', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2132, 'en', '5f384db2cd7d8542ceb537d360be2f4d10499a3e', 'Đánh giá đã ẩn', 'Hidden reviews', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2133, 'en', '930fc6fabf87a89aba23f36bb73f684e16260dd9', 'Báo cáo mới', 'New reports', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2134, 'en', '1bff85c57304dd9cfb9cab479da3fe18439772b3', 'Báo cáo đã xử lý', 'Resolved reports', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2135, 'en', '10b701db25118086c561700f3fe6b8bbf6828eb1', 'Báo cáo vi phạm', 'Violation reports', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2136, 'en', 'c7e627a984f267be9206d19af71923aff42848ae', 'Đã ẩn', 'Hidden', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2137, 'en', 'b8f994746f159f6053be1d52fa06d553c18b0627', 'Phan Gia Bảo', 'Phan Gia Bao', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2138, 'en', 'f40974ec322bbe16e693d2a8c90016caf9ae683f', 'Cầu lông Hòa Thắng Arena · {{0}}', 'Hoa Thang Arena badminton court · {{0}}', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2139, 'en', 'b7394d957baea73f6b2168f8803aa82857d591d8', 'Spam quảng cáo bán giày tại zalo 09xx...', 'Spam advertising shoe sales via Zalo 09xx...', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2140, 'en', 'bf281b3b1b087616b1a922f1f0b079159ec704d5', 'Nội dung quảng cáo, vi phạm quy định', 'Advertising content, rule violation', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2141, 'en', '50ff46565128d51fda16212d63cb1e218ef43ead', 'Cho hiển thị', 'Show', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2142, 'en', '2195264c038e7d471e7cca4a00c7cd29c88e509a', 'Sân bóng BMT Arena · {{0}}', 'BMT Arena football pitch · {{0}}', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2143, 'en', '4a4a1d6d9fab90ceed20917481d51e6f412fd51b', 'Ẩn đánh giá', 'Hide review', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2144, 'en', '5ebf4d55049ac68c69df5d9edcad893db0aa9b47', 'Võ Ngọc Anh', 'Vo Ngoc Anh', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2145, 'en', '62d83cb3de59c2b5b722d0117b7bf74fe759661d', 'Cầu lông Victory BMT · {{0}}', 'Victory BMT badminton court · {{0}}', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2146, 'en', '4477e47835adfb4518c7a73ec685ccab530a6071', 'Sân VIP có điều hòa, trần cao, đánh rất đã. Đặt online nhanh gọn.', 'VIP court with AC, high ceiling, great to play. Fast and easy online booking.', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2147, 'en', '085884b7ad0d292036ae7a6939dedf18edc4318a', 'Sân bóng Thắng Lợi · {{0}} · Đã chơi', 'Thang Loi football pitch · {{0}} · Played', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2148, 'en', 'b82db9f105185b938d2042a0727b1eecf31b3aac', 'Sân cỏ mới, đèn sáng đều, chủ sân hỗ trợ nhiệt tình. Sẽ quay lại cùng đội!', 'New turf, even lighting, very helpful court owner. Will come back with the team!', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2149, 'en', '96dd0e2145c1e3eb9cc92625462435e1a05742bc', 'Sân bóng FC Đắk Lắk · {{0}}', 'Dak Lak FC football pitch · {{0}}', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2150, 'en', '87fefa0745cd970f8e672b6e359144170151398d', 'Nhà thi đấu Cầu lông Buôn Ma Thuột · {{0}} · Đã chơi', 'Buon Ma Thuot Badminton Arena · {{0}} · Played', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2151, 'en', '640fe31e4b64d1e67c8dec676b16d1c6a2daac50', 'Nhà thi đấu rộng, thảm tốt, giờ cao điểm hơi đông nhưng vẫn ổn.', 'Spacious arena, good mats, a bit crowded during peak hours but still fine.', 'ai', 1, '2026-12-05 17:05:25', '2026-12-05 17:05:25'),
(2153, 'en', '297e7a010cb128906abcf42d1256c33f1c69bdd5', 'Bạn có thể đăng ký Lịch cố định theo tuần (ví dụ Thứ 3 – Thứ 5 hằng tuần) ngay trong mục Tài khoản của tôi → Lịch cố định để chủ sân giữ sân dài hạn với giá ưu đãi.', 'You can register for a weekly Fixed Schedule (e.g., every Tuesday – Thursday) right in the My Account → Fixed Schedule section for the court owner to hold the court long-term at a promotional price.', 'ai', 1, '2026-12-05 17:09:11', '2026-12-05 17:09:11'),
(2154, 'en', '59b2b4cf1c33684c5a19449e14a9598808099d7d', 'Đội FC Ea Tam đá cố định tối Thứ 3 & Thứ 6 hằng tuần.', 'FC Ea Tam team plays regularly on Tuesday & Friday evenings every week.', 'ai', 1, '2026-12-05 17:09:23', '2026-12-05 17:09:23'),
(2155, 'en', '92d5f543144cac0507395a2ecbbdd5912066e1b2', 'Nhóm cầu lông Phố Núi đánh tối Thứ 4 & Thứ 7.', 'Pho Nui badminton group plays on Wednesday & Saturday evenings.', 'ai', 1, '2026-12-05 17:09:23', '2026-12-05 17:09:23'),
(2156, 'en', 'f43e7c3812b37d0875d61b21b7182a572f4436d7', 'Cầu lông Tân An Smash - Sân cầu lông', 'Tan An Smash Badminton - Badminton court', 'ai', 1, '2026-12-05 17:16:09', '2026-12-05 17:16:09'),
(2157, 'en', '424be08a8d1384e132ab3d981f5f6a8852a17758', 'Cầu lông Khánh Xuân - Sân cầu lông', 'Khanh Xuan Badminton - Badminton court', 'ai', 1, '2026-12-05 17:16:09', '2026-12-05 17:16:09'),
(2158, 'en', '2ccc044636e44022d79385dbb7840274081afd08', 'Đang quay...', 'Spinning...', 'ai', 1, '2026-12-05 17:16:28', '2026-12-05 17:16:28'),
(2159, 'en', 'e1f7638db19cdb9e2b4de922bbfb87c73b5d9760', 'Thông báo mới', 'New notification', 'ai', 1, '2026-12-05 17:16:32', '2026-12-05 17:16:32'),
(2160, 'en', 'd5bd371f6a39390a99a3344751cd9b81c172fe93', 'Chúc mừng trúng Giảm {{0}} giờ vàng (QUAY15)!', 'Congratulations on winning {{0}} off peak hours discount (QUAY15)!', 'ai', 1, '2026-12-05 17:16:32', '2026-12-05 17:16:32'),
(2161, 'en', '8ff3b57b279e321c6054e9639e67d3436168e092', 'Chúc mừng bạn trúng thưởng!', 'Congratulations on winning!', 'ai', 1, '2026-12-05 17:16:35', '2026-12-05 17:16:35'),
(2162, 'en', 'f944a0eb9637ca0d59e4b6e09182342486e28ae4', 'Áp dụng khung sáng – chiều {{0}} - {{1}} ·', 'Apply morning - afternoon time slot {{0}} - {{1}} ·', 'ai', 1, '2026-12-05 17:16:35', '2026-12-05 17:16:35'),
(2163, 'en', '243bf90b8950abe6724d97aa902104b03920a8e9', 'Đã tự động lưu vào Tài khoản → Ví voucher!', 'Automatically saved to Account → Voucher wallet!', 'ai', 1, '2026-12-05 17:16:35', '2026-12-05 17:16:35'),
(2164, 'en', '68b9b0123de52f6c47af3cee0c414f7ed843f9b1', 'Chúc mừng! Đã lưu mã QUAY15 vào Ví voucher.', 'Congratulations! Saved code QUAY15 to Voucher wallet.', 'ai', 1, '2026-12-05 17:16:35', '2026-12-05 17:16:35'),
(2165, 'en', '36628d244925b6441ba90fa3ec613240addc9134', 'Sân bóng Hòa Thắng - Sân bóng đá', 'Hoa Thang football pitch - Football pitch', 'ai', 1, '2026-12-05 17:18:03', '2026-12-05 17:18:03'),
(2166, 'en', '3d481b850349076273eac4eefd8cab04ff35f751', 'Sân bóng Ea Tam Sport - Sân bóng đá', 'Ea Tam Sport football pitch - Football pitch', 'ai', 1, '2026-12-05 17:18:03', '2026-12-05 17:18:03'),
(2167, 'en', '9c333c7e9b70a2d7d389b2c09fa21e816b4d818c', 'Đơn #BMT20261205-1412 đã hủy do hết hạn giữ chỗ {{0}} phút', 'Booking #BMT20261205-1412 was cancelled due to expiration of the {{0}} minute hold time', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2168, 'en', 'd84402ce72c306f659e089c11e914196f3c22c3c', 'Lịch tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'The schedule at Cau long Tan An Smash (Standard court - Indoor - By session) has been reopened for other players because the deposit was not transferred on time.', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2169, 'en', 'fd91a8a03f54811f9fea9bdc3c6710ac93d2b3e2', 'Còn {{0}} phút chuyển cọc đơn #BMT20261205-1412!', '{{0}} minutes left to transfer deposit for booking #BMT20261205-1412!', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2170, 'en', '318ca727dd280c965316fe91d31a66501f8b4a39', 'Đơn đặt sân tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã được duyệt. Vui lòng chuyển {{0}} trước {{1}} để giữ chỗ.', 'Court booking at Cau long Tan An Smash (Standard court - Indoor - By session) has been approved. Please transfer {{0}} before {{1}} to hold the court.', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2171, 'en', '6ee6d83711297e839ea87d1e6ba9e92559b4085c', 'Đã gửi yêu cầu đặt sân #BMT20261205-1412', 'Court booking request #BMT20261205-1412 has been sent', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2172, 'en', '701c5ffa88d1800cf47eaf4cf53d016bce090d83', 'Đơn tại Cầu lông Tân An Smash ngày {{0}} ({{1}}) đang chờ chủ sân xác nhận.', 'Booking at Cau long Tan An Smash on {{0}} ({{1}}) is waiting for court owner confirmation.', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2173, 'en', '15789fad01b7857550f1c4c65df3261b9e2f5c2e', 'Còn {{0}} phút chuyển cọc đơn #BMT20261205-7276!', '{{0}} minutes left to transfer deposit for booking #BMT20261205-7276!', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2174, 'en', '28e7c1b68e2b1eb5df488fc65192fb02df8661a0', 'Đã gửi yêu cầu đặt sân #BMT20261205-7276', 'Court booking request #BMT20261205-7276 has been sent', 'ai', 1, '2026-12-05 17:18:08', '2026-12-05 17:18:08'),
(2175, 'en', '9c98213e830fc84767a707ae4fd1f6291a45e56a', 'Đăng ký sân đối tác', 'Register partner court', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2176, 'en', '8d2508c59ec79e65a177a923c0797490783eb82b', 'Giới thiệu lợi ích hợp tác cùng Đặt Sân BMT 24H và gửi biểu mẫu đăng ký mở kênh quản lý sân chuyên nghiệp.', 'Introduction to partnership benefits with Dat San BMT 24H and submission form to open a professional court management channel.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2177, 'en', '52be1f8f0cf36e321d4519e2e599e08f8181bed3', 'Giới thiệu lợi ích đối tác', 'Partner benefits introduction', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2178, 'en', '5537b0ad80ee24cbfe2b37abae6aabe9b8aea19c', 'Vì sao hơn {{0}} chủ sân tại BMT chọn đồng hành cùng chúng tôi?', 'Why do over {{0}} court owners in BMT choose to partner with us?', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2179, 'en', 'a6012c9262d478e3080653a04980cb7bb43e31c7', 'Lấp đầy khung giờ trống', 'Fill empty time slots', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2180, 'en', '54653224ae66c53780090e92eacd5df3fb57dd5d', 'Tiếp cận hàng nghìn người chơi tại Buôn Ma Thuột, đẩy mạnh đặt sân khung sáng – chiều bằng ưu đãi giờ vàng.', 'Reach thousands of players in Buon Ma Thuot, boost morning and afternoon court bookings with peak hours promotions.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2181, 'en', '82817583b5c09207b1991b6f78223d1c0fe07419', 'Chống trùng lịch & bùng kèo', 'Prevent overlapping schedules & no-shows', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2182, 'en', '9c495dbddef6c88b4b146a7ab26663991ec195e6', 'Hệ thống khóa giờ tự động, yêu cầu đặt cọc {{0}} qua VietQR ngay sau khi chủ sân duyệt đơn.', 'Automatic time locking system, requires a {{0}} deposit via VietQR immediately after the court owner approves the booking.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2183, 'en', '6a4a59c6b087f6638ba1ea600c1eab09c1a08bb2', 'Quản lý doanh thu & kho dịch vụ', 'Revenue & service inventory management', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2184, 'en', 'f74840d43a08d34ddc849d631b91725bdf7626c0', 'Theo dõi hóa đơn, tồn kho nước uống/dụng cụ, lịch cố định và báo cáo doanh thu xuất Excel chỉ trong {{0}} màn hình.', 'Track invoices, beverage/equipment inventory, fixed schedules, and export revenue reports to Excel in just {{0}} screen.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2185, 'en', '095875928e40c23d565bbb16cdb190728c60c071', 'Miễn phí khởi tạo kênh sân', 'Free court channel setup', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2186, 'en', 'a986fc3383423ff0d641b76b43ef5e8e195fca33', 'Hỗ trợ thiết lập bảng giá, hình ảnh sân và đào tạo nhân viên vận hành hoàn toàn miễn phí.', 'Free support for pricing setup, court images, and operating staff training completely free.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2187, 'en', '78a505068b65b1173e61ce35f265aa97c561d7c7', 'Thông tin sân của bạn', 'Your court information', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2188, 'en', 'fcdca1499cc8aebaf361008a31fd7430474604ce', 'Tài khoản gửi yêu cầu:', 'Request submitting account:', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2189, 'en', 'a5c53d03fc2ce7762d0c0861ec0319c9846f7174', 'Số điện thoại liên hệ', 'Contact phone number', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2190, 'en', 'dc3cf86fc479a468edd1dac8512f6c069184fa70', 'Tôi xác nhận thông tin trên là chính xác và đồng ý với', 'I confirm the above information is accurate and agree to the', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2191, 'en', '8bfaf6e45a5fa964bd9a9cb673973b4895ea730e', 'của Đặt Sân BMT 24H.', 'of Dat San BMT 24H.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2192, 'en', '89d9effbf2c83d85cb7b7678d3401f198a9b4319', 'Gửi thông tin sân', 'Submit court information', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2193, 'en', '730180a923b900f17e5ad2faedea1d6225aca75d', 'Điền form bên cạnh, chỉ mất khoảng {{0}} phút.', 'Fill out the form on the side, it only takes about {{0}} minutes.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2194, 'en', '57aaec9b9b25b53f0f9a4874e227d498cf618891', 'Quản trị viên xem xét', 'Admin review', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2195, 'en', '8f6a56b8a26ead228b950ea28aef10828dd44d01', 'Kiểm tra thông tin và liên hệ lại nếu cần, trong {{0}} giờ.', 'Check information and contact back if needed, within {{0}} hours.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2196, 'en', 'd0e59364e93c75ea8bc0f5d1e96c2427f65a0c5a', 'Thêm sân, bảng giá và bắt đầu nhận đơn đặt sân online.', 'Add court, pricing, and start receiving online court bookings.', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2197, 'en', '29e9a9298d92aef7ee4923ef08cd9e2938fa1d74', 'Cần hỗ trợ đăng ký?', 'Need registration support?', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2198, 'en', '90e3b49f61e1f21e576f1e100411e0021ee04bea', 'Đăng ký sân đối tác - Đặt Sân BMT 24H', 'Register partner court - Dat San BMT 24H', 'ai', 1, '2026-12-05 17:18:41', '2026-12-05 17:18:41'),
(2199, 'en', '358dc9b92c4ad68cff0e64b1b7f5c9ba12ba25a2', 'Đang tìm đối thủ...', 'Searching for an opponent...', 'ai', 1, '2026-12-05 17:19:55', '2026-12-05 17:19:55'),
(2200, 'en', '0d3b0e93cc83f07196eb208f8573455f69f5d9a5', 'Đang quét tìm kiếm đối thủ phù hợp...', 'Scanning for a matching opponent...', 'ai', 1, '2026-12-05 17:19:55', '2026-12-05 17:19:55'),
(2201, 'en', 'ef1cc0116048ed68b65a06e7956122bb98457555', 'Hệ thống đang đối chiếu môn thi đấu, số người ({{0}} người) và khu vực Buôn Ma Thuột.', 'System is matching the sport, number of players ({{0}} players) and Buon Ma Thuot area.', 'ai', 1, '2026-12-05 17:19:55', '2026-12-05 17:19:55'),
(2202, 'en', '4f781c2d2253e8d835aab09b1a82ef15181321c7', 'Bắt cặp thành công (Match Found!)', 'Match Found! (Match Found!)', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2203, 'en', '5e47e0cde2eca6edb6b8112a79d22d649b720d66', 'Kèo giao lưu ngẫu nhiên', 'Casual friendly match', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2204, 'en', '1acd7b38eaffe747ee76f0b8515e000ca705d44f', 'Đội của bạn', 'Your team', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2205, 'en', 'efdef9766d01321a32b7be9b6d6dba1495721d5a', 'Bóng đá • Trung bình khá, có chút kèo nước', 'Football • Intermediate-good, friendly bet for drinks', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2206, 'en', '53bcb5a1488c2f5866bd22ab5a2b28bc3a985f46', 'Sẵn sàng ra sân', 'Ready to play', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2207, 'en', '0dcdf91847f761d5a8c6eb060783681b7d68ea58', 'Đối đầu', 'Head-to-head', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2208, 'en', 'c6f76e0b50974c52bf28a10cebab1978e7713d59', 'Đối thủ được ghép', 'Matched opponent', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2209, 'en', '0a63a9dd3e9d70d0e2b91cd854cfd6958732321a', 'Khu vực: P. Thống Nhất • Bán chuyên, chạy nhiều, đá chắc', 'Area: Thong Nhat Ward • Semi-pro, high stamina, solid play', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2210, 'en', 'fde0b05d7b017cabe2610428eccbb4185748aa33', 'Gọi ngay', 'Call now', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2211, 'en', '40b0bcc3c218aaf1cac9d472346cc2dc8ccf2962', 'Gợi ý {{0}} sân trung gian lý tưởng', 'Suggesting {{0}} ideal intermediate courts', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2212, 'en', '56b1bdb8b58ae667473592da2a33b99236dfa6e6', 'Chọn {{0}} sân phù hợp để đặt ngay cho trận đấu', 'Select {{0}} suitable courts to book instantly for the match', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2213, 'en', '775646a9fc157349316bf231bfcfa0be921557c3', 'Phù hợp nhất', 'Best match', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2214, 'en', '41c08e65239023d8f21b37b7d0eb8f177dfa7330', 'Đề xuất #2', 'Suggestion #2', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2215, 'en', '85a4e5ce355aa2a81539052fd9c555c2b3308a20', 'Đề xuất #3', 'Suggestion #3', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2216, 'en', '391830d2e565ae62ff8d3def58bac6d76f20b90c', 'Hai đội có thể gọi điện hoặc chat Zalo để thống nhất giờ đá & chia tiền sân.', 'Both teams can call or chat via Zalo to agree on kick-off time & split court fees.', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2217, 'en', '84d33ca14cce56bc33402a3bd831da2acfc77ea3', 'Ghép đối thủ khác', 'Match with another opponent', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2218, 'en', '6eddc6862e6e89accbe1f42dbec4564abda4cdd1', 'Đề xuất nhóm sân khác', 'Suggest another cluster of courts', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2219, 'en', '5554239f15153db4f905bafd25370e391cbfe6da', 'Đề xuất {{0}} sân còn trống lúc {{1}}', 'Suggesting {{0}} available courts at {{1}}', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2220, 'en', '90501618927e74f1b636394a14f2636c474a4bff', 'Còn {{0}} sân khác phù hợp — bấm nút trên để đổi gợi ý', '{{0}} other suitable courts left — tap the button above to change suggestions', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2221, 'en', 'a76d5e25456d4f6f4854f39c14b2fcabc66b10af', 'Đề xuất nổi bật', 'Featured suggestion', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2222, 'en', '99e466f918095ecb9c96a4f5f588ac691bc15474', 'Gợi ý #2', 'Suggestion #2', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2223, 'en', '2e2806d6e9a425b469e8f3cfc311c5a53af89373', 'Gợi ý #3', 'Suggestion #3', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2224, 'en', '8cc8e2ca3f82791248cd6807b4f7f14281d3791a', 'Sân bóng Thắng Lợi được đề xuất', 'Thang Loi football pitch is suggested', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2225, 'en', '75c5d76b59cdc4b921bdd91338cce5b6851229e4', 'Sân bóng BMT Arena được đề xuất', 'BMT Arena football pitch is suggested', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2226, 'en', '999c454c5eff34e964d93bde1b7330fb64b3ed19', 'Sân bóng Tân Thành được đề xuất', 'Tan Thanh football pitch is suggested', 'ai', 1, '2026-12-05 17:19:59', '2026-12-05 17:19:59'),
(2227, 'en', '830d74e19ff467080557ce17eb676667166fbe74', 'Thêm dịch vụ mới', 'Add new service', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2228, 'en', 'ab4ff5bc3b74094bc81f7bfb7b0622176156fd66', 'Tên dịch vụ / sản phẩm', 'Service / product name', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2229, 'en', 'ce7eab0a1e8578bbb773dcfad093f58ab2cdc383', 'Nhóm', 'Group', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2230, 'en', 'b25c74aa8f6738308356a9376e871f05c2e14662', 'Môn áp dụng', 'Applicable sport', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2231, 'en', '07389519a86dafce5bb50c69b981e08c93da482c', 'Tất cả môn (Dùng chung)', 'All sports (Shared)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2232, 'en', 'a6a790dbe535a1e15db6f73bdb0ca3f1e42bff2b', 'Chỉ sân bóng đá', 'Football pitch only', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2233, 'en', 'bf0cb8ddc716cd80056d6c860eceed276dd2845b', 'Chỉ sân cầu lông', 'Badminton court only', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2234, 'en', '041fa5570dd37235c73687ecac3138f277bac296', 'Đơn vị tính', 'Unit', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2235, 'en', '9f593cf9a46114f8dbd78e02cc85e14cf7eb3643', 'Hiện trên trang đặt sân khách hàng', 'Show on customer booking page', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2236, 'en', '4fbf92d3d18d317b45366e6c5e9b8b855e8d423d', 'Phạm vi sân hiển thị sản phẩm này:', 'Courts where this product is displayed:', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2237, 'en', '26a478a5e8633a38954878b632893d6884fb6ac8', 'Tất cả sân ({{0}})', 'All courts ({{0}})', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2238, 'en', 'f304de9a037a2df5c5aec9a92e6fd749381939c4', 'Chọn từng sân', 'Select individual courts', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2239, 'en', 'a997c3cfdf63a83178ede0152aa123650a01317c', 'Sản phẩm có Đa thuộc tính (biến thể)', 'Product with Multi-attributes (variants)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2240, 'en', 'fb148684dd31950a815d954367ca2eabc3c62285', 'Tự cấu hình thuộc tính riêng (Màu sắc, Size, Dung tích, Độ căng...) với giá và tồn kho từng phân loại.', 'Customize separate attributes (Color, Size, Volume, Tension...) with price and inventory for each classification.', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2241, 'en', 'f365886fbd76634c67bb3628421883fcfe1ca88d', 'Tạo nhanh ma trận thuộc tính (ngăn cách bằng dấu phẩy):', 'Quickly create attribute matrix (separated by commas):', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2242, 'en', 'ed22000838f2f5ffa3ce0e75dfe9bdd0be628419', 'Sẽ dùng', 'Will use', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2243, 'en', '84f24cf966ad9f8878281988547dcdb83b85dfa5', 'Giá & Tồn kho chuẩn', 'Standard Price & Inventory', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2244, 'en', 'c3a88d2c4741dcf8dd52e029db370af593e25d29', 'bên dưới cho các dòng tạo mới.', 'below for newly created rows.', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2245, 'en', '73d557076de4d567efb8dc3cf377ee067e12377b', 'Tạo tổ hợp phân loại', 'Generate classification combinations', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2246, 'en', '270cb0f1a56fcdce12790ce618dea021bbeddafd', 'Danh sách phân loại hiện có:', 'Existing classifications list:', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2247, 'en', 'ce6c6425d941f199aaae119d0044e95ca0216cff', 'Thêm dòng', 'Add row', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2248, 'en', '27263898190c23cbc8228603fd5d63558c61ef1a', 'Chưa có biến thể nào. Nhập trục thuộc tính phía trên để tạo tự động, bấm \"+ Thêm dòng\" hoặc chọn mẫu nhanh.', 'No variants yet. Enter the attribute axis above to auto-generate, click \"+ Add row\" or select a quick template.', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2249, 'en', 'ac86e72e7a5810899c304525e984ea33c7afd6ba', 'Mẫu nhanh:', 'Quick template:', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2250, 'en', '787b241e3433a6eb672ac594c87baa83556815ae', 'Áo bib (Cam, Xanh · L, XL)', 'Bib (Orange, Blue · L, XL)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2251, 'en', '89a319c650ac6d46ffdde07d56b1ce497bdab224', 'Vợt (Yonex, Lining)', 'Racket (Yonex, Lining)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2252, 'en', 'abeefa62d06a23366d69c3d45d6d0e55fb337eaa', 'Nước (Lạnh, Thường, {{0}}.5L)', 'Water (Cold, Normal, {{0}}.5L)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2253, 'en', '1f066a5f6b3ea5537b45e2aad073f78cf2d80ff1', 'Giá bán / thuê chuẩn (đ)', 'Standard selling / rental price (VND)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2254, 'en', 'b663623854c34c31d904a042d9df1ec76e912147', 'Tồn kho ban đầu', 'Initial inventory', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2255, 'en', '350f095b0919e178eac9517e836910da5668b690', 'Lưu sản phẩm', 'Save product', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2256, 'en', 'd5321678d545ba554c73a9ef382677894d56949b', 'Nước suối Aquafina, Áo bib thi đấu...', 'Aquafina bottled water, match bib...', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25');
INSERT INTO `i18n_translations` (`id`, `lang`, `source_hash`, `source_text`, `target_text`, `origin`, `hits`, `created_at`, `updated_at`) VALUES
(2257, 'en', '5b5939e956048e4738c02089ad94a040d63ba0ce', 'chai, bộ, cây, hộp...', 'bottle, set, piece, box...', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2258, 'en', '40af51ffbaeb113b9fc9fdcd79e4acc6be2ab3d9', 'Trục {{0}} (vd: Màu sắc)', 'Axis {{0}} (e.g.: Color)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2259, 'en', '4804f576cc113614b6e47b390ea9f88a903e684b', 'Cam, Xanh, Đỏ', 'Orange, Blue, Red', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2260, 'en', 'bb49f23b1c56ad882deb6d355f87d1a5be9588d6', 'Trục {{0}} (vd: Size)', 'Axis {{0}} (e.g.: Size)', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2261, 'en', '42a2b0ad8e17517fd31458e4486f0bcdb9204442', 'L, XL', 'L, XL', 'ai', 1, '2026-12-05 17:20:25', '2026-12-05 17:20:25'),
(2262, 'en', '79dbac4eaae52e9a5079f55c03fecf06ab0864e9', 'Màu sắc', 'Color', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2263, 'en', 'de6393a2fd077862a1860059935f1350a917d88d', 'Cam, Xanh neon', 'Orange, Neon green', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2264, 'en', '15ed2370c268570ec6a241878fc05f030e29566a', 'Kích cỡ', 'Size', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2265, 'en', 'ffa00bbef9e6cce32cc2739b4ff1c16ac49d1061', 'Màu Cam · Size L', 'Orange · Size L', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2266, 'en', '1f7927030c306b9db5466b0351570e23efd2c51c', 'Tên phân loại (vd: Cam · Size L)', 'Variant name (e.g., Orange · Size L)', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2267, 'en', '3186a1a5ddadb2d4fc3fe83030a56c6d531b1bf4', 'Mã SKU', 'SKU code', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2268, 'en', '2565425a8d61fb75143809481d05626d6421433f', 'Tồn', 'Stock', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2269, 'en', '46b6decb7f3fe88492dbc946ffba735fcba02097', 'Xóa phân loại', 'Delete variant', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2270, 'en', 'dbeb94a538e449d09784d8286303938698435b2d', 'Màu Cam · Size XL', 'Orange · Size XL', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2271, 'en', 'f00778d1e3c48c93f4ad9dbaaf16358792d559fb', 'Màu Xanh neon · Size L', 'Neon green · Size L', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2272, 'en', '3f8b99d56805fd6c510db87f7ab3099afbd3746e', 'Màu Xanh neon · Size XL', 'Neon green · Size XL', 'ai', 1, '2026-12-05 17:20:28', '2026-12-05 17:20:28'),
(2273, 'en', 'c14478af5ed1cdc7eb90a5ef3c54f946b51331d3', 'Chủ sân đã duyệt — Chuyển khoản cọc', 'Court owner approved — Transfer deposit', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2274, 'en', '06004e5ef1c3b71ae02ee65c61164f12d9ea30f5', 'Vui lòng chuyển cọc trong vòng', 'Please transfer deposit within', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2275, 'en', 'aac501056bdb1e62a3c61aaa55164f6289ad95ee', 'để hoàn tất giữ sân. Quá {{0}} phút chưa cọc, hệ thống sẽ tự động hủy sân.', 'to complete court reservation. If not deposited within {{0}} minutes, the system will automatically cancel the booking.', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2276, 'en', '44b08ec8858a4524bfd89d4d94d0b72cbb1f9e23', 'Thời gian cọc còn lại: {{0}}', 'Remaining deposit time: {{0}}', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2277, 'en', 'e4a0f6d50953f98dad699cb051eaeb16379a2dab', '{{0}} - {{1}} ({{2}} phút)', '{{0}} - {{1}} ({{2}} mins)', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2278, 'en', 'c5b114f35fa68287b95a3e9cbfb52f168f5e22ae', 'Tiền cọc cần chuyển ngay ({{0}})', 'Deposit required immediately ({{0}})', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2279, 'en', '758b07b07ee45e06317d576cf69a93f030c6a51c', 'Chủ sân đã duyệt đơn. Chuyển cọc để hoàn tất giữ sân.', 'Court owner approved the booking. Transfer deposit to complete court reservation.', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2280, 'en', 'e71dce05e8a8370cbd20cc28448b4e7b45f4b0bf', 'Còn lại thanh toán tại sân', 'Remaining payable at the court', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2281, 'en', 'f6badb2d74091c17f8a57a9da7ea48172c22bda8', '(trả khi nhận sân)', '(paid upon arrival)', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2282, 'en', 'ffd8ef3a95e3b2ecfa19640f8bd216ea8d4fa73a', 'Phương thức thanh toán cọc', 'Deposit payment method', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2283, 'en', 'dac73a26d36f032f18227ad2fdf64994f5599829', 'Còn lại', 'Remaining', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2284, 'en', 'cb0e0c6265e959ef735530143c35ae8183696078', 'trả tại sân', 'pay at court', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2285, 'en', '18d2f5c92cfa6ac56684933d46a50d077b767163', 'Trả đủ {{0}}', 'Pay in full {{0}}', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2286, 'en', 'f09d3785b04d3b638ad4ec13d6bc06e12aa41748', 'Thanh toán đủ, không cần trả thêm khi ra sân', 'Fully paid, no extra payment needed at the court', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2287, 'en', '644c699d55620f786a853f5ec06fd3b52e359c03', 'Chủ sân đã duyệt', 'Court owner approved', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2288, 'en', '7830540d0ed950de84ea39908fc95c5251ea7449', 'Số tiền cần chuyển:', 'Amount to transfer:', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2289, 'en', '1d54cde25ca7ca2b383b134d84c2d27301a0c982', 'MA MINH HOAN', 'MA MINH HOAN', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2290, 'en', '40de86b287827cf2bc5136393b2117fd239aaace', 'Nội dung CK', 'Transfer content', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2291, 'en', '97af1347fc418535f7dd84caa593805c7b406fae', 'Sau khi chuyển khoản, bạn bấm', 'After transferring, click', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2292, 'en', '8799694a78a926c31bdcbeffcab2efcd5d545060', '“Tôi đã chuyển khoản”', '\"I have transferred\"', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2293, 'en', '0e4e02a620612be7f4fe3a61fc8a08f4b6a3831b', '. Hệ thống tự động xác nhận và mở vé QR check-in ngay.', '. The system will automatically confirm and open the QR check-in ticket immediately.', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2294, 'en', 'fa445de7f4788545f5fc1138ae5ed2ca359fb494', 'Chờ chủ sân duyệt', 'Waiting for court owner approval', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2295, 'en', '3da3c8c2738b5d1f0d537bd79ad4e9ffcdaa87a8', 'Họ tên', 'Full name', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2296, 'en', '2eed15c944c962b719b86b75f3f6b95a025aa938', 'Tiền sân gốc ({{0}} giờ):', 'Original court fee ({{0}} hours):', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2297, 'en', 'bdffadcdfe5c515ee3b8931fdfac68229edb05c7', 'Mã VietQR thanh toán {{0}} cho đơn BMT20261205-3168', 'VietQR payment code {{0}} for booking BMT20261205-3168', 'ai', 1, '2026-12-05 17:33:08', '2026-12-05 17:33:08'),
(2298, 'en', '6abb611ddd3809401c97612f9bc867b7721d8be9', 'Trợ lý đang suy nghĩ...', 'Assistant is thinking...', 'ai', 1, '2026-12-05 17:33:59', '2026-12-05 17:33:59'),
(2299, 'en', '2c731c38b7076975cf786e0a5b763d3a2b094aac', 'Dạ, bảng giá các sân thể thao tại TP. Buôn Ma Thuột trên hệ thống Đặt Sân BMT 24H cụ thể như sau: •', 'Yes, the price list for sports courts in Buon Ma Thuot city on the Dat San BMT 24H system is as follows: •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2300, 'en', '98514bcf61c57115d51ca90d3622d592910c4336', 'Sân bóng đá (Dao động từ {{0}} - {{1}}/h):', 'Football pitch (Ranges from {{0}} - {{1}}/h):', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2301, 'en', '82f05a5af222230ff6a8730f34278c7e675ab496', '{{0}} Trường Chinh, P. Hòa Thắng | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Truong Chinh, Hoa Thang Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2302, 'en', '0b224846e883852a3739905e278adf533a1a0444', 'Sân bóng Ea Tam Sport:', 'Ea Tam Sport football pitch:', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2303, 'en', 'f77ff2bce95a3a50a29608c7990b9da8b08045fd', '{{0}} Nguyễn Văn Cừ, P. Ea Tam | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Nguyen Van Cu, Ea Tam Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2304, 'en', '67d38c20242a8c78c4c62504e9d796c262f46d99', '{{0}} Lê Duẩn, P. Tân Lợi | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Le Duan, Tan Loi Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2305, 'en', '6c2ed256662fb8656fc1b43eacc42fdb6a3e6345', 'Sân bóng đá Điện Biên:', 'Dien Bien football pitch:', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2306, 'en', '6fce3fd5193dbc839640f9af63188c223ba03f72', '{{0}} Hà Huy Tập | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Ha Huy Tap | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2307, 'en', 'b958f3f490466188fd05236079f9f9f7e77cb619', '{{0}} Mai Hắc Đế, P. Thắng Lợi | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Mai Hac De, Thang Loi Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2308, 'en', 'df979b85dfa5616e9fdb1eadb82f4457a7a153cc', 'Sân cầu lông (Dao động từ {{0}} - {{1}}/h):', 'Badminton court (Ranges from {{0}} - {{1}}/h):', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2309, 'en', '70ef70d7529dd6256bb90f3f69efefcff3f19fc0', '{{0}} Nguyễn Công Trứ, P. Tân An | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Nguyen Cong Tru, Tan An Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2310, 'en', 'f8530997de87c3ec6c28dafe553b391db45d6450', '{{0}} Lý Thường Kiệt, P. Hòa Thắng | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Ly Thuong Kiet, Hoa Thang Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2311, 'en', 'd6aa69739cd784b9b10e0d30302f0a0395fc09d9', '{{0}} Đinh Tiên Hoàng, P. Khánh Xuân | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Dinh Tien Hoang, Khanh Xuan Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2312, 'en', '0f3c3e0cc3e8967f9bc7ab8bd4fc778b38414ec8', '{{0}} Y Moan, P. Tân Lợi | Giá: {{1}}/h (Cao điểm: {{2}}/h) •', '{{0}} Y Moan, Tan Loi Ward | Price: {{1}}/h (Peak hours: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2313, 'en', '260bfc15152e300c9248f564746bee493a46b4db', '{{0}} Tôn Đức Thắng, P. Thành Công | Giá: {{1}}/h (Cao điểm: {{2}}/h) Các sân trên đều đang có khung giờ trống tối nay ({{3}}, {{4}}, {{5}}, {{6}}). Bạn có thể vào mục Tìm sân hoặc Bản đồ sân để xem chi tiết. Mời bạn chọn sân và liên hệ Hotline', '{{0}} Ton Duc Thang, Thanh Cong Ward | Price: {{1}}/h (Peak hours: {{2}}/h) All of the above courts have available time slots tonight ({{3}}, {{4}}, {{5}}, {{6}}). You can go to the Find court or Court map section to view details. Please choose a court and contact Hotline', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2314, 'en', '37553cde8978a3db9abaa4d27e90de6337eef1ba', 'hoặc đặt trực tiếp trên website để giữ chỗ nhé!', 'or book directly on the website to secure your spot!', 'ai', 1, '2026-12-05 17:34:09', '2026-12-05 17:34:09'),
(2315, 'en', 'efb4a5940932e351243f949749e7737242e7c4e2', 'Dạ, danh sách các sân thể thao đang còn khung giờ trống tối nay ({{0}}, {{1}}, {{2}}, {{3}}) trên hệ thống như sau: •', 'Yes, the list of sports courts with available time slots tonight ({{0}}, {{1}}, {{2}}, {{3}}) on the system is as follows: •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2316, 'en', '018ee9a4d12c4ce0c0095c7151206ce7e65cb5e5', '({{0}} Trường Chinh, P. Hòa Thắng): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Truong Chinh St, Hoa Thang Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2317, 'en', '4ffc1edfda937635492c00bb3f95b0742fe7e821', '({{0}} Nguyễn Văn Cừ, P. Ea Tam): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Nguyen Van Cu St, Ea Tam Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2318, 'en', '64afd089344141f4607208e7278f6ddedf453e8f', '({{0}} Lê Duẩn, P. Tân Lợi): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Le Duan St, Tan Loi Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2319, 'en', 'd3acb35ab4d9caca9498c201f59225f85beb60c1', '({{0}} Hà Huy Tập): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Ha Huy Tap St): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2320, 'en', 'b7d708081a1da306070825af6bf2c5118298d414', '({{0}} Nguyễn Công Trứ, P. Tân An): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Nguyen Cong Tru St, Tan An Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2321, 'en', '374757163c6dece69b4743b0c4b87dbe90125ee6', '({{0}} Lý Thường Kiệt, P. Hòa Thắng): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Ly Thuong Kiet St, Hoa Thang Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2322, 'en', 'e6c14b5aab9596b9c1137ee7e18b53a82255f973', '({{0}} Đinh Tiên Hoàng, P. Khánh Xuân): {{1}}/h (Cao điểm: {{2}}/h) •', '({{0}} Dinh Tien Hoang St, Khanh Xuan Ward): {{1}}/h (Peak: {{2}}/h) •', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2323, 'en', 'b5480c4285bb56115778cb1ebffc51047c11e749', '({{0}} Y Moan, P. Tân Lợi): {{1}}/h (Cao điểm: {{2}}/h) Chính sách cọc giữ chỗ là {{3}} qua VietQR trong vòng {{4}} phút. Bạn có thể ghé mục Săn mã giảm giá hoặc Vòng quay ưu đãi để lấy mã giảm trước khi đặt. Mời bạn chọn sân ưng ý và liên hệ Hotline', '({{0}} Y Moan St, Tan Loi Ward): {{1}}/h (Peak: {{2}}/h) The reservation deposit policy is {{3}} via VietQR within {{4}} minutes. You can visit the Discount code hunting or Lucky wheel promotions section to grab a discount code before booking. Please select your preferred court and contact the Hotline', 'ai', 1, '2026-12-05 17:34:26', '2026-12-05 17:34:26'),
(2326, 'en', 'd4fdea3a627c5dd75a2ba0edcb55c0bd3a7ec6f9', 'Xem & in hóa đơn', 'View & print invoice', 'ai', 1, '2026-12-05 17:40:38', '2026-12-05 17:40:38'),
(2328, 'en', '9492bae992fe1198187f38b84c7029ad39808102', 'Xin chào, Phạm Văn Lộc', 'Hello, Pham Van Loc', 'ai', 1, '2026-12-05 17:46:50', '2026-12-05 17:46:50'),
(2329, 'en', 'f75b95c2205b91f276af5e38ffa06951fb03b3f2', 'Đơn đặt sân mới #BMT20261205-5372 chờ duyệt', 'New booking #BMT20261205-5372 pending approval', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2330, 'en', '5b97ecb61470eabda58115b9060d8aa7222cbfbe', 'an đặt Cầu lông Tân An Smash lúc {{0}} ngày {{1}} ({{2}}).', 'an booked Tan An Smash badminton court at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2331, 'en', '9df9c2508d2cbd4556f0876d0cae5421fc080a45', 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-3168', 'Hold expired in 15m · Booking #BMT20261205-3168', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2332, 'en', '34173ae8da2eae4234527110cf85d94507577a7a', 'an chưa chuyển cọc kịp thời. Khung giờ {{0}} ngày {{1}} đã được mở lại.', 'an did not transfer the deposit in time. Time slot {{0}} on {{1}} has been reopened.', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2333, 'en', '60b074515fe05881638b5ccc35ce453123f447f6', 'Quản trị đã duyệt đơn #BMT20261205-3168', 'Admin approved booking #BMT20261205-3168', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2334, 'en', '466aae0e3517af2fbd6b590ec3303f765941eefc', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) · {{0}}', 'Tan An Smash badminton court (Standard court - Indoor - By session) · {{0}}', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2335, 'en', '15ba122130dd1a361d30a30603f9f1008e05eee0', 'Đơn đặt sân mới #BMT20261205-3168 chờ duyệt', 'New booking #BMT20261205-3168 pending approval', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2336, 'en', '73d8c3a8ac2cbee8e151670ea9bfdd484f1c49e1', 'Quản trị đã duyệt đơn #BMT20261205-1412', 'Admin approved booking #BMT20261205-1412', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2337, 'en', 'df8aa330c0a0a1dced7172a995806a838f1cf922', 'Đơn đặt sân mới #BMT20261205-1412 chờ duyệt', 'New booking #BMT20261205-1412 pending approval', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2338, 'en', 'b56c1e856d1c9dd8da0de47250417ab3909ae14d', 'Khách đã hủy đơn #BMT20261205-7276', 'Guest cancelled booking #BMT20261205-7276', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2339, 'en', 'f4ef3c811387e6c4fe544d33ed1492503ab43365', 'an vừa hủy yêu cầu đặt sân Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'an just cancelled the booking request for Tan An Smash badminton court (Standard court - Indoor - By session).', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2340, 'en', 'fb6ec2c583c778b92366ccba0ec5d1ab6135345f', 'Quản trị đã duyệt đơn #BMT20261205-7276', 'Admin approved booking #BMT20261205-7276', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2341, 'en', '4b4088e3ce2b18b8ace269e95b2025052b584f31', 'Đơn đặt sân mới #BMT20261205-7276 chờ duyệt', 'New booking #BMT20261205-7276 pending approval', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2342, 'en', 'bdc1338f77908af7f777ac14daedc7f606444e41', 'Đơn đặt sân mới #BMT20261204-9222 chờ duyệt', 'New booking #BMT20261204-9222 pending approval', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2343, 'en', '763e11564692d3e08f41e1958a0deed6b26a1b67', 'Nguyễn Minh Quân đặt Sân bóng FC Đắk Lắk lúc {{0}} ngày {{1}} ({{2}}).', 'Nguyen Minh Quan booked Dak Lak FC football pitch at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2344, 'en', 'b54e33602034572596a67711da704407b8fdc128', '{{0}} đơn chờ duyệt · {{1}} đơn chờ cọc', '{{0}} bookings pending approval · {{1}} bookings pending deposit', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2345, 'en', '773336a6c6744db06f1262bace5087c659add12d', '#BMT20261205-5372 · an', '#BMT20261205-5372 · an', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2346, 'en', '6236d28c9740a5371f94fc0a3ee29cc472eba7a8', '#BMT20261204-9222 · Nguyễn Minh Quân', '#BMT20261204-9222 · Nguyen Minh Quan', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2347, 'en', 'e8d8af94fc6641e0567de4d7814b85864354b01a', 'Khách hủy sân', 'Guest cancelled the court', 'ai', 1, '2026-12-05 17:46:53', '2026-12-05 17:46:53'),
(2348, 'en', 'dede4fe8dfd5ed310113c7a3775a3144f6ed26e9', 'Đơn đặt sân mới #BMT20261205-5372', 'New booking #BMT20261205-5372', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2349, 'en', '3b9e001368abfd0d14b1d47eb293e87e0fdec39d', 'Đơn đặt sân mới #BMT20261205-8177', 'New booking #BMT20261205-8177', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2350, 'en', 'eb6f8fac27f502534c4c8ca239101b1674bcbdfa', 'an vừa đặt Nhà thi đấu Cầu lông Buôn Ma Thuột lúc {{0}} ngày {{1}} ({{2}}).', 'an just booked Buon Ma Thuot Badminton Arena at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2351, 'en', '927c0d75d76b75ba5f1257993cf51c649d9cc79e', 'Đơn đặt sân mới #BMT20261205-5234', 'New booking #BMT20261205-5234', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2352, 'en', '4fb1746296647f3d7cf09dbe8a5bd6997ae2332b', 'an vừa đặt Cầu lông Victory BMT lúc {{0}} ngày {{1}} ({{2}}).', 'an just booked Victory BMT Badminton at {{0}} on {{1}} ({{2}}).', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2353, 'en', 'deb5b2923692743fb9b192eda94333426762f87d', 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'New contact: I need help booking a court', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2354, 'en', '6540d38bf6b4eb5287f765b39c3572ea844d2d96', 'Nguyễn Trần Định An (dinhan27107@gmail.com): adfsv', 'Nguyen Tran Dinh An (dinhan27107@gmail.com): adfsv', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2355, 'en', 'fee09a99aa7383230b3617d5de338f617cb468b8', 'Đơn đặt sân mới #BMT20261205-3168', 'New booking #BMT20261205-3168', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2356, 'en', '8c401658f07e41be69adb3a0879271236081ee91', 'Cầu lông Victory BMT (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'Victory BMT Badminton (Standard Court - Indoor - By Session)', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2357, 'en', '4c61b06cdda9d5a58d0c78e3734f3de5b62e7604', 'Nhà thi đấu Cầu lông Buôn Ma Thuột (Sân tiêu chuẩn - Trong nhà - Theo buổi)', 'Buon Ma Thuot Badminton Arena (Standard Court - Indoor - By Session)', 'ai', 1, '2026-12-05 17:47:06', '2026-12-05 17:47:06'),
(2358, 'en', 'daf821714d8a1fd68cb232db28e5bbe7e12aa7f7', 'Chúc mừng bạn! Yêu cầu đăng ký cơ sở \"Sân bóng đá An Định\" đã được phê duyệt. Kênh chủ sân đã sẵn sàng hoạt động.', 'Congratulations! Your registration request for \"An Dinh football pitch\" venue has been approved. The court owner channel is ready to operate.', 'ai', 1, '2026-12-07 16:32:47', '2026-12-07 16:32:47');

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
('inv-01', 2, 'sv-ball', 'Thuê bóng thi đấu', 'import', 48, 6000, 'Nhập kho đầu tuần từ đại lý BMT', '2026-11-18 19:53:53'),
('inv-261211144805-2ef033', 2, 'sv-261211144805-62e01d', 'QA24H Ao Tap', 'import', 5, 15000, 'QA24H Nhap them', '2026-12-11 14:48:05');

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
('nt-01', 3, 'Chào mừng bạn đến với Đặt Sân BMT 24H!', 'Bạn đang có 2 voucher ưu đãi trong Ví voucher. Đặt sân ngay để áp dụng nhé.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, NULL, NULL, '2026-11-18 19:53:53'),
('nt-02', 3, 'Lịch cố định đang hoạt động', 'Lịch cố định Sân bóng BMT Arena (Thứ 3 & Thứ 6, 18:00) đã được chủ sân xác nhận.', 'booking', 'customer', '/tai-khoan?tab=recurring', 1, NULL, NULL, '2026-11-18 19:53:53'),
('nt-03', 2, 'Có đơn đặt sân mới cần duyệt', 'Kiểm tra danh sách đơn đặt sân hôm nay để xác nhận lịch sớm cho khách.', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, NULL, '2026-11-18 19:53:53'),
('nt-261122203828-375a7a', 3, 'Đăng ký chủ sân đã được duyệt!', 'Chúc mừng bạn! Yêu cầu đăng ký cơ sở \"Sân bóng đá Điện Biên\" đã được phê duyệt. Kênh chủ sân đã sẵn sàng hoạt động.', 'system', 'owner', '/chu-san', 1, NULL, NULL, '2026-11-22 20:38:28'),
('nt-261122203828-bc93e9', 3, 'Đơn đặt sân #BMT20261116-6119 đã được duyệt!', 'Chủ sân đã xác nhận đơn đặt sân tại Sân bóng Thắng Lợi ngày 28/11/2026. Vui lòng kiểm tra vé và giờ chơi.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-22 20:38:28'),
('nt-261122203828-d2fc1d', 3, 'Xác nhận thanh toán đơn #BMT20261116-6119 thành công!', 'Hệ thống đã nhận tiền cọc 114.000đ cho đơn đặt sân tại Sân bóng Thắng Lợi. Vé đặt sân của bạn đã chính thức được kích hoạt!', 'payment', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-22 20:38:28'),
('nt-261124220541-6427ed', 3, 'Đơn đặt sân #BMT20261124-3893 đã được duyệt!', 'Chủ sân đã xác nhận đơn đặt sân tại Sân bóng đá Điện Biên ngày 05/12/2026. Vui lòng kiểm tra vé và giờ chơi.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-24 22:05:41'),
('nt-261125162902-2b9c88', 3, 'Đơn đặt sân #BMT20261116-6119 đã bị từ chối / hủy', 'Lý do: afffffffffa.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 16:29:02'),
('nt-261125162932-828a4c', 3, 'Hoàn tiền cọc đơn #BMT20261116-6119', 'Chủ sân đã hoàn số tiền 60.000đ cho bạn.', 'payment', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 16:29:32'),
('nt-261125163922-4f756a', 1, 'Đơn đặt sân #BMT20261125-5492 đã được duyệt!', 'Đơn đặt sân tại Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi) ngày 26/11/2026 đã được duyệt thành công.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 16:39:22'),
('nt-261125164159-9c71e5', 1, 'Đơn đặt sân #BMT20261125-3650 đã được duyệt!', 'Đơn đặt sân tại Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi) ngày 03/12/2026 đã được duyệt thành công.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 16:41:59'),
('nt-261125171854-ca9c4d', 1, 'Đơn đặt sân #BMT20261125-5087 đã được duyệt!', 'Đơn đặt sân tại Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi) ngày 26/11/2026 đã được duyệt thành công.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 17:18:54'),
('nt-261125174818-b64d86', 1, 'Đơn đặt sân #BMT20261125-8839 đã được duyệt!', 'Đơn đặt sân tại Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi) ngày 04/12/2026 đã được duyệt thành công.', 'booking', 'customer', '/tai-khoan?tab=history', 1, NULL, NULL, '2026-11-25 17:48:18'),
('nt-261204143849-39620c', 6, 'Đánh giá sân sau lượt chơi #BMT20261111-6553', 'Bạn vừa hoàn thành trận tại Sân bóng FC Đắk Lắk ngày 20/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261111-6553', 0, 'review_invite:BMT20261111-6553', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261111175022-6a2e73\",\"bookingCode\":\"BMT20261111-6553\",\"courtId\":\"c02\",\"courtName\":\"Sân bóng FC Đắk Lắk\"}', '2026-12-04 14:38:49'),
('nt-261204143849-989b84', 1, 'Đánh giá sân sau lượt chơi #BMT20261125-8839', 'Lượt chơi tại Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi) đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261125-8839', 1, 'review_invite:BMT20261125-8839', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261125174813-9d7d0f\",\"bookingCode\":\"BMT20261125-8839\",\"courtId\":\"c09\",\"courtName\":\"Cầu lông Khánh Xuân (Sân tiêu chuẩn - Ngoài trời - Theo buổi)\"}', '2026-12-04 14:38:49'),
('nt-261204143849-f7b42c', 1, 'Đánh giá sân sau lượt chơi #BMT20261125-3650', 'Lượt chơi tại Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi) đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261125-3650', 1, 'review_invite:BMT20261125-3650', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261125164139-5c67ad\",\"bookingCode\":\"BMT20261125-3650\",\"courtId\":\"oc-c6a828f1\",\"courtName\":\"Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)\"}', '2026-12-04 14:38:49'),
('nt-261204144224-25a58a', 3, 'Đánh giá sân sau lượt chơi #BMT20261120-7887', 'Bạn vừa hoàn thành trận tại Sân bóng Hòa Thắng ngày 21/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261120-7887', 1, 'review_invite:BMT20261120-7887', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261120131543-53c73d\",\"bookingCode\":\"BMT20261120-7887\",\"courtId\":\"c03\",\"courtName\":\"Sân bóng Hòa Thắng\"}', '2026-12-04 14:42:24'),
('nt-261204144224-c61054', 3, 'Đánh giá sân sau lượt chơi #BMT20261122-2985', 'Bạn vừa hoàn thành trận tại Sân bóng FC Đắk Lắk ngày 24/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261122-2985', 1, 'review_invite:BMT20261122-2985', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261122191525-fb489e\",\"bookingCode\":\"BMT20261122-2985\",\"courtId\":\"c02\",\"courtName\":\"Sân bóng FC Đắk Lắk\"}', '2026-12-04 14:42:24'),
('nt-261204144722-3b8cfd', 3, 'Chúc mừng trúng Tặng 2 chai nước suối (NUOCFREE)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, NULL, '{\"voucherCode\":\"NUOCFREE\"}', '2026-12-04 14:47:22'),
('nt-261204164734-28dfc9', 3, 'Đã gửi yêu cầu đặt sân #BMT20261204-9222', 'Đơn tại Sân bóng FC Đắk Lắk ngày 04/12/2026 (19:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261204-9222', 1, 'cust_new:BMT20261204-9222', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261204164733-b4fbea\",\"bookingCode\":\"BMT20261204-9222\"}', '2026-12-04 16:47:34'),
('nt-261204164734-311c57', 1, 'Đơn đặt sân mới #BMT20261204-9222', 'Nguyễn Minh Quân vừa đặt Sân bóng FC Đắk Lắk lúc 19:00 ngày 04/12/2026 (670.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261204-9222', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164733-b4fbea\",\"bookingCode\":\"BMT20261204-9222\"}', '2026-12-04 16:47:34'),
('nt-261204164734-4156e9', 8, 'Đơn đặt sân mới #BMT20261204-9222', 'Nguyễn Minh Quân vừa đặt Sân bóng FC Đắk Lắk lúc 19:00 ngày 04/12/2026 (670.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-9222', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164733-b4fbea\",\"bookingCode\":\"BMT20261204-9222\"}', '2026-12-04 16:47:34'),
('nt-261204164734-6fabfb', 4, 'Đơn đặt sân mới #BMT20261204-9222', 'Nguyễn Minh Quân vừa đặt Sân bóng FC Đắk Lắk lúc 19:00 ngày 04/12/2026 (670.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261204-9222', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164733-b4fbea\",\"bookingCode\":\"BMT20261204-9222\"}', '2026-12-04 16:47:34'),
('nt-261204164734-e5fd29', 5, 'Đơn đặt sân mới #BMT20261204-9222 chờ duyệt', 'Nguyễn Minh Quân đặt Sân bóng FC Đắk Lắk lúc 19:00 ngày 04/12/2026 (670.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261204-9222', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261204164733-b4fbea\",\"bookingCode\":\"BMT20261204-9222\"}', '2026-12-04 16:47:34'),
('nt-261205163422-c07247', 3, 'Đánh giá sân sau lượt chơi #BMT20261124-3893', 'Lượt chơi tại Sân bóng đá Điện Biên đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261124-3893', 1, 'review_invite:BMT20261124-3893', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261124220531-0d583e\",\"bookingCode\":\"BMT20261124-3893\",\"courtId\":\"oc-c6a828f1\",\"courtName\":\"Sân bóng đá Điện Biên\"}', '2026-12-05 16:34:22'),
('nt-261205163449-8471ff', 3, 'Voucher NUOCFREE sắp hết hạn!', 'Tặng 2 chai nước suối sẽ hết hiệu lực lúc 14:47 06/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, 'voucher_exp:uv-261120124322-49e0a4', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"NUOCFREE\",\"expiresAt\":\"2026-12-06T14:47:22+07:00\"}', '2026-12-05 16:34:49'),
('nt-261205163922-1bacd2', 8, 'Đơn đặt sân mới #BMT20261205-7276', 'an vừa đặt Cầu lông Tân An Smash lúc 06:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-7276', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:22'),
('nt-261205163922-34f7a5', 4, 'Đơn đặt sân mới #BMT20261205-7276', 'an vừa đặt Cầu lông Tân An Smash lúc 06:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-7276', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:22'),
('nt-261205163922-67847c', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-7276', 'Đơn tại Cầu lông Tân An Smash ngày 07/12/2026 (06:30) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-7276', 0, 'cust_new:BMT20261205-7276', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:22'),
('nt-261205163922-c60f47', 5, 'Đơn đặt sân mới #BMT20261205-7276 chờ duyệt', 'an đặt Cầu lông Tân An Smash lúc 06:30 ngày 07/12/2026 (60.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261205-7276', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:22'),
('nt-261205163922-fa2872', 1, 'Đơn đặt sân mới #BMT20261205-7276', 'an vừa đặt Cầu lông Tân An Smash lúc 06:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-7276', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:22'),
('nt-261205163933-24180e', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-7276!', 'Đơn đặt sân tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã được duyệt. Vui lòng chuyển 18.000đ trước 16:54:33 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-7276', 0, 'hold_active:BMT20261205-7276:2026-12-05 16:54:33', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\",\"holdExpiresAt\":\"2026-12-05T16:54:33+07:00\",\"depositAmount\":18000}', '2026-12-05 16:39:33'),
('nt-261205163933-7a2dee', 5, 'Quản trị đã duyệt đơn #BMT20261205-7276', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) · 07/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, '{\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:39:33'),
('nt-261205164140-7a7729', 4, 'Khách hủy giữ sân #BMT20261205-7276', 'an đã hủy yêu cầu đặt tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261205-7276', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:41:40'),
('nt-261205164140-ac9d81', 5, 'Khách đã hủy đơn #BMT20261205-7276', 'an vừa hủy yêu cầu đặt sân Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261205-7276', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:41:40'),
('nt-261205164140-c4327b', 1, 'Khách hủy giữ sân #BMT20261205-7276', 'an đã hủy yêu cầu đặt tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_cancel:BMT20261205-7276', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:41:40'),
('nt-261205164140-fcf990', 8, 'Khách hủy giữ sân #BMT20261205-7276', 'an đã hủy yêu cầu đặt tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261205-7276', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261205163922-fd18ab\",\"bookingCode\":\"BMT20261205-7276\"}', '2026-12-05 16:41:40'),
('nt-261205164237-a1adea', 5, 'Đơn đặt sân mới #BMT20261205-1412 chờ duyệt', 'an đặt Cầu lông Tân An Smash lúc 13:30 ngày 08/12/2026 (70.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261205-1412', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:37'),
('nt-261205164237-b83229', 4, 'Đơn đặt sân mới #BMT20261205-1412', 'an vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 08/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-1412', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:37'),
('nt-261205164237-baf2c8', 1, 'Đơn đặt sân mới #BMT20261205-1412', 'an vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 08/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-1412', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:37'),
('nt-261205164237-c6516e', 8, 'Đơn đặt sân mới #BMT20261205-1412', 'an vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 08/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-1412', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:37'),
('nt-261205164237-e3af06', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-1412', 'Đơn tại Cầu lông Tân An Smash ngày 08/12/2026 (13:30) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-1412', 0, 'cust_new:BMT20261205-1412', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:37'),
('nt-261205164248-946368', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-1412!', 'Đơn đặt sân tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã được duyệt. Vui lòng chuyển 21.000đ trước 16:57:48 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-1412', 0, 'hold_active:BMT20261205-1412:2026-12-05 16:57:48', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\",\"holdExpiresAt\":\"2026-12-05T16:57:48+07:00\",\"depositAmount\":21000}', '2026-12-05 16:42:48'),
('nt-261205164248-f0fec1', 5, 'Quản trị đã duyệt đơn #BMT20261205-1412', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) · 08/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, '{\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:42:48'),
('nt-261205164353-ddc7b3', 8, 'Còn 14 phút chuyển cọc đơn #BMT20261205-1412!', 'Chủ sân đã duyệt lịch tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi). Vui lòng chuyển 21.000đ trước 16:57:48 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-1412', 0, 'hold_active:BMT20261205-1412:2026-12-05 16:57:48', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\",\"courtName\":\"Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)\",\"depositAmount\":21000,\"holdExpiresAt\":\"2026-12-05T16:57:48+07:00\"}', '2026-12-05 16:43:53'),
('nt-261205165749-62bf6a', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-1412', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-1412', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:57:49'),
('nt-261205165749-7b0818', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-1412', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-1412', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:57:49'),
('nt-261205165749-ac10f3', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-1412', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261205-1412', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:57:49'),
('nt-261205165749-c79821', 20, 'Đơn #BMT20261205-1412 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 0, 'hold_expired_cust:BMT20261205-1412', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:57:49'),
('nt-261205165749-de2cb7', 5, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-1412', 'an chưa chuyển cọc kịp thời. Khung giờ 13:30 ngày 08/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261205-1412', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205164233-e23e7f\",\"bookingCode\":\"BMT20261205-1412\"}', '2026-12-05 16:57:49'),
('nt-261205170237-00ee23', 1, 'Đánh giá sân sau lượt chơi #BMT20261125-5492', 'Bạn vừa hoàn thành trận tại Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi) ngày 26/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261125-5492', 1, 'review_invite:BMT20261125-5492', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261125163910-a8ef0a\",\"bookingCode\":\"BMT20261125-5492\",\"courtId\":\"c02\",\"courtName\":\"Sân bóng FC Đắk Lắk (Sân 7 người - Ngoài trời - Theo buổi)\"}', '2026-12-05 17:02:37'),
('nt-261205170237-3e12d2', 1, 'Đánh giá sân sau lượt chơi #BMT20261125-5087', 'Bạn vừa hoàn thành trận tại Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi) ngày 26/11/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261125-5087', 1, 'review_invite:BMT20261125-5087', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261125171846-449421\",\"bookingCode\":\"BMT20261125-5087\",\"courtId\":\"oc-c6a828f1\",\"courtName\":\"Sân bóng đá Điện Biên (Sân 5 người - Ngoài trời - Theo buổi)\"}', '2026-12-05 17:02:37'),
('nt-261205171626-93e282', 20, 'Chúc mừng trúng Giảm 15% giờ vàng (QUAY15)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, NULL, '{\"voucherCode\":\"QUAY15\"}', '2026-12-05 17:16:26'),
('nt-261205172820-098f80', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-3168', 'Đơn tại Cầu lông Tân An Smash ngày 16/12/2026 (19:30) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-3168', 0, 'cust_new:BMT20261205-3168', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:28:20'),
('nt-261205172820-5aa506', 4, 'Đơn đặt sân mới #BMT20261205-3168', 'an vừa đặt Cầu lông Tân An Smash lúc 19:30 ngày 16/12/2026 (90.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-3168', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:28:20'),
('nt-261205172820-9b34ad', 5, 'Đơn đặt sân mới #BMT20261205-3168 chờ duyệt', 'an đặt Cầu lông Tân An Smash lúc 19:30 ngày 16/12/2026 (90.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261205-3168', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:28:20'),
('nt-261205172820-ac42fb', 1, 'Đơn đặt sân mới #BMT20261205-3168', 'an vừa đặt Cầu lông Tân An Smash lúc 19:30 ngày 16/12/2026 (90.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-3168', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:28:20'),
('nt-261205172820-fea143', 8, 'Đơn đặt sân mới #BMT20261205-3168', 'an vừa đặt Cầu lông Tân An Smash lúc 19:30 ngày 16/12/2026 (90.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-3168', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:28:20'),
('nt-261205172916-6e5166', 5, 'Quản trị đã duyệt đơn #BMT20261205-3168', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) · 16/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, '{\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:29:16'),
('nt-261205172916-b9d41a', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-3168!', 'Đơn đặt sân tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã được duyệt. Vui lòng chuyển 27.000đ trước 17:44:16 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-3168', 0, 'hold_active:BMT20261205-3168:2026-12-05 17:44:16', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\",\"holdExpiresAt\":\"2026-12-05T17:44:16+07:00\",\"depositAmount\":27000}', '2026-12-05 17:29:16'),
('nt-261205173511-0d9fd7', 8, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): adfsv', 'system', 'admin', '/quan-tri?tab=moderation', 0, NULL, '{\"kind\":\"contact\"}', '2026-12-05 17:35:11'),
('nt-261205173511-c94123', 1, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): adfsv', 'system', 'admin', '/quan-tri?tab=moderation', 1, NULL, '{\"kind\":\"contact\"}', '2026-12-05 17:35:11'),
('nt-261205173511-f87385', 4, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): adfsv', 'system', 'admin', '/quan-tri?tab=moderation', 0, NULL, '{\"kind\":\"contact\"}', '2026-12-05 17:35:11'),
('nt-261205173942-de2e0b', 6, 'Còn 5 phút chuyển cọc đơn #BMT20261205-3168!', 'Chủ sân đã duyệt lịch tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi). Vui lòng chuyển 27.000đ trước 17:44:16 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-3168', 0, 'hold_active:BMT20261205-3168:2026-12-05 17:44:16', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\",\"courtName\":\"Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)\",\"depositAmount\":27000,\"holdExpiresAt\":\"2026-12-05T17:44:16+07:00\"}', '2026-12-05 17:39:42'),
('nt-261205174324-0dc047', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-5234', 'Đơn tại Cầu lông Victory BMT ngày 16/12/2026 (14:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-5234', 0, 'cust_new:BMT20261205-5234', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205174316-7d675b\",\"bookingCode\":\"BMT20261205-5234\"}', '2026-12-05 17:43:24'),
('nt-261205174324-0f32ea', 1, 'Đơn đặt sân mới #BMT20261205-5234', 'an vừa đặt Cầu lông Victory BMT lúc 14:00 ngày 16/12/2026 (100.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-5234', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174316-7d675b\",\"bookingCode\":\"BMT20261205-5234\"}', '2026-12-05 17:43:24'),
('nt-261205174324-13e935', 2, 'Đơn đặt sân mới #BMT20261205-5234 chờ duyệt', 'an đặt Cầu lông Victory BMT lúc 14:00 ngày 16/12/2026 (100.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261205-5234', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174316-7d675b\",\"bookingCode\":\"BMT20261205-5234\"}', '2026-12-05 17:43:24'),
('nt-261205174324-74aa21', 8, 'Đơn đặt sân mới #BMT20261205-5234', 'an vừa đặt Cầu lông Victory BMT lúc 14:00 ngày 16/12/2026 (100.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-5234', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174316-7d675b\",\"bookingCode\":\"BMT20261205-5234\"}', '2026-12-05 17:43:24'),
('nt-261205174324-9095bd', 4, 'Đơn đặt sân mới #BMT20261205-5234', 'an vừa đặt Cầu lông Victory BMT lúc 14:00 ngày 16/12/2026 (100.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-5234', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174316-7d675b\",\"bookingCode\":\"BMT20261205-5234\"}', '2026-12-05 17:43:24'),
('nt-261205174411-953f8c', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-8177', 'Đơn tại Nhà thi đấu Cầu lông Buôn Ma Thuột ngày 05/12/2026 (20:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-8177', 0, 'cust_new:BMT20261205-8177', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205174407-70c157\",\"bookingCode\":\"BMT20261205-8177\"}', '2026-12-05 17:44:11'),
('nt-261205174411-a7e206', 1, 'Đơn đặt sân mới #BMT20261205-8177', 'an vừa đặt Nhà thi đấu Cầu lông Buôn Ma Thuột lúc 20:00 ngày 05/12/2026 (110.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-8177', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174407-70c157\",\"bookingCode\":\"BMT20261205-8177\"}', '2026-12-05 17:44:11'),
('nt-261205174411-cd35f4', 4, 'Đơn đặt sân mới #BMT20261205-8177', 'an vừa đặt Nhà thi đấu Cầu lông Buôn Ma Thuột lúc 20:00 ngày 05/12/2026 (110.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-8177', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174407-70c157\",\"bookingCode\":\"BMT20261205-8177\"}', '2026-12-05 17:44:11'),
('nt-261205174411-e0c535', 8, 'Đơn đặt sân mới #BMT20261205-8177', 'an vừa đặt Nhà thi đấu Cầu lông Buôn Ma Thuột lúc 20:00 ngày 05/12/2026 (110.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-8177', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174407-70c157\",\"bookingCode\":\"BMT20261205-8177\"}', '2026-12-05 17:44:11'),
('nt-261205174417-29a8ae', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-3168', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-3168', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:44:17'),
('nt-261205174417-313bc3', 5, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-3168', 'an chưa chuyển cọc kịp thời. Khung giờ 19:30 ngày 16/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261205-3168', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:44:17'),
('nt-261205174417-39020d', 20, 'Đơn #BMT20261205-3168 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 1, 'hold_expired_cust:BMT20261205-3168', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:44:17'),
('nt-261205174417-76733f', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-3168', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261205-3168', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:44:17'),
('nt-261205174417-92fd83', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-3168', 'an quá hạn thanh toán cọc tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-3168', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205172815-dc1436\",\"bookingCode\":\"BMT20261205-3168\"}', '2026-12-05 17:44:17'),
('nt-261205174514-021ccb', 4, 'Đơn đặt sân mới #BMT20261205-5372', 'an vừa đặt Cầu lông Tân An Smash lúc 07:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-5372', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:45:14'),
('nt-261205174514-09f48b', 8, 'Đơn đặt sân mới #BMT20261205-5372', 'an vừa đặt Cầu lông Tân An Smash lúc 07:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-5372', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:45:14'),
('nt-261205174514-489513', 5, 'Đơn đặt sân mới #BMT20261205-5372 chờ duyệt', 'an đặt Cầu lông Tân An Smash lúc 07:30 ngày 07/12/2026 (60.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261205-5372', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:45:14'),
('nt-261205174514-9f549f', 1, 'Đơn đặt sân mới #BMT20261205-5372', 'an vừa đặt Cầu lông Tân An Smash lúc 07:30 ngày 07/12/2026 (60.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-5372', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:45:14'),
('nt-261205174514-e56264', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-5372', 'Đơn tại Cầu lông Tân An Smash ngày 07/12/2026 (07:30) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-5372', 0, 'cust_new:BMT20261205-5372', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:45:14'),
('nt-261205174703-06d5a9', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-5372!', 'Đơn đặt sân tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã được duyệt. Vui lòng chuyển 18.000đ trước 18:02:03 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-5372', 1, 'hold_active:BMT20261205-5372:2026-12-05 18:02:03', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\",\"holdExpiresAt\":\"2026-12-05T18:02:03+07:00\",\"depositAmount\":18000}', '2026-12-05 17:47:03'),
('nt-261205174703-b98b35', 5, 'Quản trị đã duyệt đơn #BMT20261205-5372', 'Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) · 07/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 0, NULL, '{\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:47:03'),
('nt-261205175313-08a3fa', 1, 'Khách báo chuyển cọc #BMT20261205-5372', 'an báo đã chuyển khoản đơn tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 1, 'adm_claim:BMT20261205-5372', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:53:13'),
('nt-261205175313-1c3079', 8, 'Khách báo chuyển cọc #BMT20261205-5372', 'an báo đã chuyển khoản đơn tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 0, 'adm_claim:BMT20261205-5372', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:53:13'),
('nt-261205175313-8e6a4e', 5, 'Khách báo đã chuyển cọc #BMT20261205-5372', 'an vừa xác nhận đã chuyển khoản cho Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi). Vui lòng đối chiếu tài khoản.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'ow_claim:BMT20261205-5372', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\"}', '2026-12-05 17:53:13'),
('nt-261205180328-141853', 4, 'Đơn đặt sân mới #BMT20261205-2658', 'an vừa đặt Sân bóng Tân Thành lúc 09:00 ngày 09/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-2658', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-05 18:03:28'),
('nt-261205180328-169b49', 8, 'Đơn đặt sân mới #BMT20261205-2658', 'an vừa đặt Sân bóng Tân Thành lúc 09:00 ngày 09/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261205-2658', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-05 18:03:28'),
('nt-261205180328-ab8c8b', 20, 'Đã gửi yêu cầu đặt sân #BMT20261205-2658', 'Đơn tại Sân bóng Tân Thành ngày 09/12/2026 (09:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261205-2658', 0, 'cust_new:BMT20261205-2658', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-05 18:03:28'),
('nt-261205180328-adbadd', 1, 'Đơn đặt sân mới #BMT20261205-2658', 'an vừa đặt Sân bóng Tân Thành lúc 09:00 ngày 09/12/2026 (250.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261205-2658', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-05 18:03:28'),
('nt-261205180335-c9cb8e', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-2658!', 'Đơn đặt sân tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 75.000đ trước 18:18:35 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-2658', 0, 'hold_active:BMT20261205-2658:2026-12-05 18:18:35', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\",\"holdExpiresAt\":\"2026-12-05T18:18:35+07:00\",\"depositAmount\":75000}', '2026-12-05 18:03:35'),
('nt-261205180339-a8f35a', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261205-2658!', 'Đơn đặt sân tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 75.000đ trước 18:18:39 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261205-2658', 0, 'hold_active:BMT20261205-2658:2026-12-05 18:18:39', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\",\"holdExpiresAt\":\"2026-12-05T18:18:39+07:00\",\"depositAmount\":75000}', '2026-12-05 18:03:39'),
('nt-261207140745-0f4c67', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-2658', 'an quá hạn thanh toán cọc tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261205-2658', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-07 14:07:45'),
('nt-261207140745-507e7e', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-2658', 'an quá hạn thanh toán cọc tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-2658', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-07 14:07:45'),
('nt-261207140745-d18dda', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261205-2658', 'an quá hạn thanh toán cọc tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261205-2658', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-07 14:07:45'),
('nt-261207140745-df9632', 20, 'Đơn #BMT20261205-2658 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Sân bóng Tân Thành (Sân 7 người - Ngoài trời - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 0, 'hold_expired_cust:BMT20261205-2658', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261205180322-0fe9b1\",\"bookingCode\":\"BMT20261205-2658\"}', '2026-12-07 14:07:45'),
('nt-261207140808-068e3e', 20, 'Đánh giá sân sau lượt chơi #BMT20261205-5372', 'Lượt chơi tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) đã kết thúc. Hãy để lại đánh giá sao giúp cộng đồng nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261205-5372', 0, 'review_invite:BMT20261205-5372', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\",\"courtId\":\"c08\",\"courtName\":\"Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)\"}', '2026-12-07 14:08:08'),
('nt-261207140850-551e81', 1, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): sgbfzvx', 'system', 'admin', '/quan-tri?tab=moderation', 1, NULL, '{\"kind\":\"contact\"}', '2026-12-07 14:08:50'),
('nt-261207140850-bb8a75', 4, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): sgbfzvx', 'system', 'admin', '/quan-tri?tab=moderation', 0, NULL, '{\"kind\":\"contact\"}', '2026-12-07 14:08:50'),
('nt-261207140850-cccf7d', 8, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'Nguyễn Trần Định An (dinhan27107@gmail.com): sgbfzvx', 'system', 'admin', '/quan-tri?tab=moderation', 0, NULL, '{\"kind\":\"contact\"}', '2026-12-07 14:08:50'),
('nt-261207143716-541d7d', 8, 'Hồ sơ đăng ký chủ sân mới: Sân bóng đá An Định', 'Nguyễn Trần Định An đăng ký cơ sở (1 sân) tại 9 Lý Tự Trọng.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261207143716-23bbba', '{\"kind\":\"owner_request\",\"requestId\":\"or-261207143716-23bbba\"}', '2026-12-07 14:37:16'),
('nt-261207143716-c83f49', 1, 'Hồ sơ đăng ký chủ sân mới: Sân bóng đá An Định', 'Nguyễn Trần Định An đăng ký cơ sở (1 sân) tại 9 Lý Tự Trọng.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 1, 'adm_or:or-261207143716-23bbba', '{\"kind\":\"owner_request\",\"requestId\":\"or-261207143716-23bbba\"}', '2026-12-07 14:37:16'),
('nt-261207143752-2adfcd', 14, 'Đăng ký chủ sân đã được duyệt!', 'Chúc mừng bạn! Yêu cầu đăng ký cơ sở \"Sân bóng đá An Định\" đã được phê duyệt. Kênh chủ sân đã sẵn sàng hoạt động.', 'system', 'owner', '/chu-san', 1, 'or_approved:or-261207143716-23bbba', NULL, '2026-12-07 14:37:52'),
('nt-261207143900-db4a8a', 20, 'Voucher QUAY15 sắp hết hạn!', 'Giảm 15% giờ vàng sẽ hết hiệu lực lúc 17:16 07/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'voucher_exp:uv-261205171626-2edd2f', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"QUAY15\",\"expiresAt\":\"2026-12-07T17:16:26+07:00\"}', '2026-12-07 14:39:00'),
('nt-261207144000-cf40ca', 8, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'an (ntda27107@gmail.com): abcđdfc', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":3}', '2026-12-07 14:40:00'),
('nt-261207144000-f119c9', 4, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'an (ntda27107@gmail.com): abcđdfc', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":3}', '2026-12-07 14:40:00'),
('nt-261207144000-f28b05', 1, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'an (ntda27107@gmail.com): abcđdfc', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 1, NULL, '{\"kind\":\"contact\",\"contactId\":3}', '2026-12-07 14:40:00'),
('nt-261207165333-3bffba', 1, 'Đơn đặt sân mới #BMT20261207-3974', 'Nguyễn Trần Định An vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 18/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261207-3974', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207165328-4f0cbb\",\"bookingCode\":\"BMT20261207-3974\"}', '2026-12-07 16:53:33'),
('nt-261207165333-3d72de', 8, 'Đơn đặt sân mới #BMT20261207-3974', 'Nguyễn Trần Định An vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 18/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-3974', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207165328-4f0cbb\",\"bookingCode\":\"BMT20261207-3974\"}', '2026-12-07 16:53:33'),
('nt-261207165333-bec2d9', 5, 'Đơn đặt sân mới #BMT20261207-3974 chờ duyệt', 'Nguyễn Trần Định An đặt Cầu lông Tân An Smash lúc 13:30 ngày 18/12/2026 (70.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261207-3974', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261207165328-4f0cbb\",\"bookingCode\":\"BMT20261207-3974\"}', '2026-12-07 16:53:33'),
('nt-261207165333-c747f2', 4, 'Đơn đặt sân mới #BMT20261207-3974', 'Nguyễn Trần Định An vừa đặt Cầu lông Tân An Smash lúc 13:30 ngày 18/12/2026 (70.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-3974', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207165328-4f0cbb\",\"bookingCode\":\"BMT20261207-3974\"}', '2026-12-07 16:53:33'),
('nt-261207165333-ebf3c5', 14, 'Đã gửi yêu cầu đặt sân #BMT20261207-3974', 'Đơn tại Cầu lông Tân An Smash ngày 18/12/2026 (13:30) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261207-3974', 1, 'cust_new:BMT20261207-3974', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261207165328-4f0cbb\",\"bookingCode\":\"BMT20261207-3974\"}', '2026-12-07 16:53:33'),
('nt-261207171627-010219', 1, 'Đơn đặt sân mới #BMT20261207-6613', 'Nguyễn Minh Quân vừa đặt Sân bóng đá An Định lúc 20:00 ngày 10/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261207-6613', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:16:27'),
('nt-261207171627-27d7dc', 3, 'Đã gửi yêu cầu đặt sân #BMT20261207-6613', 'Đơn tại Sân bóng đá An Định ngày 10/12/2026 (20:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261207-6613', 0, 'cust_new:BMT20261207-6613', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:16:27'),
('nt-261207171627-640c92', 8, 'Đơn đặt sân mới #BMT20261207-6613', 'Nguyễn Minh Quân vừa đặt Sân bóng đá An Định lúc 20:00 ngày 10/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-6613', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:16:27'),
('nt-261207171627-64902a', 4, 'Đơn đặt sân mới #BMT20261207-6613', 'Nguyễn Minh Quân vừa đặt Sân bóng đá An Định lúc 20:00 ngày 10/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-6613', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:16:27'),
('nt-261207171627-8f6d95', 14, 'Đơn đặt sân mới #BMT20261207-6613 chờ duyệt', 'Nguyễn Minh Quân đặt Sân bóng đá An Định lúc 20:00 ngày 10/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261207-6613', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:16:27'),
('nt-261207171809-43a057', 14, 'Quản trị đã duyệt đơn #BMT20261207-6613', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) · 10/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, '{\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:18:09'),
('nt-261207171809-7d636d', 3, 'Còn 15 phút chuyển cọc đơn #BMT20261207-6613!', 'Đơn đặt sân tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 72.000đ trước 17:33:09 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261207-6613', 0, 'hold_active:BMT20261207-6613:2026-12-07 17:33:09', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\",\"holdExpiresAt\":\"2026-12-07T17:33:09+07:00\",\"depositAmount\":72000}', '2026-12-07 17:18:09'),
('nt-261207171813-5f4826', 3, 'Còn 15 phút chuyển cọc đơn #BMT20261207-6613!', 'Đơn đặt sân tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 72.000đ trước 17:33:13 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261207-6613', 0, 'hold_active:BMT20261207-6613:2026-12-07 17:33:13', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\",\"holdExpiresAt\":\"2026-12-07T17:33:13+07:00\",\"depositAmount\":72000}', '2026-12-07 17:18:13'),
('nt-261207171813-a4f3bc', 14, 'Quản trị đã duyệt đơn #BMT20261207-6613', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) · 10/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, '{\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:18:13'),
('nt-261207171954-3a8b40', 20, 'Đã gửi yêu cầu đặt sân #BMT20261207-4057', 'Đơn tại Sân bóng đá An Định ngày 17/12/2026 (20:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261207-4057', 0, 'cust_new:BMT20261207-4057', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:19:54'),
('nt-261207171954-805413', 4, 'Đơn đặt sân mới #BMT20261207-4057', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-4057', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:19:54'),
('nt-261207171954-a1365f', 1, 'Đơn đặt sân mới #BMT20261207-4057', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261207-4057', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:19:54'),
('nt-261207171954-d20613', 14, 'Đơn đặt sân mới #BMT20261207-4057 chờ duyệt', 'an đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261207-4057', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:19:54'),
('nt-261207171954-fa9f97', 8, 'Đơn đặt sân mới #BMT20261207-4057', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-4057', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:19:54'),
('nt-261207172043-cc56b9', 14, 'Quản trị đã duyệt đơn #BMT20261207-4057', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) · 17/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, '{\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:20:43'),
('nt-261207172043-ea86a9', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261207-4057!', 'Đơn đặt sân tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 72.000đ trước 17:35:43 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261207-4057', 0, 'hold_active:BMT20261207-4057:2026-12-07 17:35:43', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\",\"holdExpiresAt\":\"2026-12-07T17:35:43+07:00\",\"depositAmount\":72000}', '2026-12-07 17:20:43'),
('nt-261207173313-1b8692', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-6613', 'Nguyễn Minh Quân quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-6613', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:33:13'),
('nt-261207173313-2260a0', 3, 'Đơn #BMT20261207-6613 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 0, 'hold_expired_cust:BMT20261207-6613', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:33:13'),
('nt-261207173313-35d33c', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-6613', 'Nguyễn Minh Quân quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-6613', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:33:13');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `body`, `type`, `role_scope`, `link`, `is_read`, `dedup_key`, `meta`, `created_at`) VALUES
('nt-261207173313-a961e0', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-6613', 'Nguyễn Minh Quân quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261207-6613', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:33:13'),
('nt-261207173313-aa7172', 14, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-6613', 'Nguyễn Minh Quân chưa chuyển cọc kịp thời. Khung giờ 20:00 ngày 10/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'hold_expired_owner:BMT20261207-6613', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171615-1fd3f7\",\"bookingCode\":\"BMT20261207-6613\"}', '2026-12-07 17:33:13'),
('nt-261207173543-0141f4', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-4057', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261207-4057', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:35:43'),
('nt-261207173543-33d3a8', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-4057', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-4057', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:35:43'),
('nt-261207173543-552f7d', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-4057', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-4057', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:35:43'),
('nt-261207173543-5d3a7e', 14, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-4057', 'an chưa chuyển cọc kịp thời. Khung giờ 20:00 ngày 17/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'hold_expired_owner:BMT20261207-4057', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:35:43'),
('nt-261207173543-606da1', 20, 'Đơn #BMT20261207-4057 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 0, 'hold_expired_cust:BMT20261207-4057', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207171939-27311b\",\"bookingCode\":\"BMT20261207-4057\"}', '2026-12-07 17:35:43'),
('nt-261207180319-019da1', 14, 'Đơn đặt sân mới #BMT20261207-7286 chờ duyệt', 'an đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261207-7286', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:19'),
('nt-261207180319-45b8a4', 20, 'Đã gửi yêu cầu đặt sân #BMT20261207-7286', 'Đơn tại Sân bóng đá An Định ngày 17/12/2026 (20:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261207-7286', 0, 'cust_new:BMT20261207-7286', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:19'),
('nt-261207180319-70f2bc', 8, 'Đơn đặt sân mới #BMT20261207-7286', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-7286', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:19'),
('nt-261207180319-a94590', 4, 'Đơn đặt sân mới #BMT20261207-7286', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-7286', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:19'),
('nt-261207180319-be0ff1', 1, 'Đơn đặt sân mới #BMT20261207-7286', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 17/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261207-7286', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:19'),
('nt-261207180327-118567', 14, 'Quản trị đã duyệt đơn #BMT20261207-7286', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) · 17/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, '{\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:03:27'),
('nt-261207180327-c4287b', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261207-7286!', 'Đơn đặt sân tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 72.000đ trước 18:18:27 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261207-7286', 0, 'hold_active:BMT20261207-7286:2026-12-07 18:18:27', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\",\"holdExpiresAt\":\"2026-12-07T18:18:27+07:00\",\"depositAmount\":72000}', '2026-12-07 18:03:27'),
('nt-261207180909-65f3f9', 4, 'Khách hủy giữ sân #BMT20261207-7286', 'an đã hủy yêu cầu đặt tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261207-7286', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:09:09'),
('nt-261207180909-709fc8', 8, 'Khách hủy giữ sân #BMT20261207-7286', 'an đã hủy yêu cầu đặt tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261207-7286', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:09:09'),
('nt-261207180909-72215c', 1, 'Khách hủy giữ sân #BMT20261207-7286', 'an đã hủy yêu cầu đặt tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_cancel:BMT20261207-7286', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:09:09'),
('nt-261207180909-ec8e74', 14, 'Khách đã hủy đơn #BMT20261207-7286', 'an vừa hủy yêu cầu đặt sân Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_cancel:BMT20261207-7286', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261207180259-4ad6a3\",\"bookingCode\":\"BMT20261207-7286\"}', '2026-12-07 18:09:09'),
('nt-261207181046-793889', 4, 'Đơn đặt sân mới #BMT20261207-1214', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 18/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-1214', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:10:46'),
('nt-261207181046-817c15', 14, 'Đơn đặt sân mới #BMT20261207-1214 chờ duyệt', 'an đặt Sân bóng đá An Định lúc 20:00 ngày 18/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'ow_new:BMT20261207-1214', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:10:46'),
('nt-261207181046-9478dd', 1, 'Đơn đặt sân mới #BMT20261207-1214', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 18/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_new:BMT20261207-1214', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:10:46'),
('nt-261207181046-a53d02', 20, 'Đã gửi yêu cầu đặt sân #BMT20261207-1214', 'Đơn tại Sân bóng đá An Định ngày 18/12/2026 (20:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261207-1214', 0, 'cust_new:BMT20261207-1214', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:10:46'),
('nt-261207181046-f6b694', 8, 'Đơn đặt sân mới #BMT20261207-1214', 'an vừa đặt Sân bóng đá An Định lúc 20:00 ngày 18/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261207-1214', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:10:46'),
('nt-261207181122-a38f10', 14, 'Quản trị đã duyệt đơn #BMT20261207-1214', 'Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) · 18/12/2026', 'booking', 'owner', '/chu-san?tab=bookings', 1, NULL, '{\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-07 18:11:22'),
('nt-261207181122-ceba6d', 20, 'Còn 15 phút chuyển cọc đơn #BMT20261207-1214!', 'Đơn đặt sân tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã được duyệt. Vui lòng chuyển 72.000đ trước 18:26:22 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261207-1214', 0, 'hold_active:BMT20261207-1214:2026-12-07 18:26:22', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\",\"holdExpiresAt\":\"2026-12-07T18:26:22+07:00\",\"depositAmount\":72000}', '2026-12-07 18:11:22'),
('nt-261207181714-505ba6', 1, 'Chúc mừng trúng Tặng 2 chai nước suối (NUOCFREE)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, 'wheel_spin:ws-261207181710-6fbced', '{\"voucherCode\":\"NUOCFREE\"}', '2026-12-07 18:17:14'),
('nt-261208145515-5197dc', 8, 'Đánh giá sân sau lượt chơi #BMT20261205-5372', 'Bạn vừa hoàn thành trận tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) ngày 07/12/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261205-5372', 0, 'review_invite:BMT20261205-5372', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\",\"courtId\":\"c08\",\"courtName\":\"Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)\"}', '2026-12-08 14:55:15'),
('nt-261208145515-55a476', 20, 'Đơn #BMT20261207-1214 đã hủy do hết hạn giữ chỗ 15 phút', 'Lịch tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi) đã mở lại cho người chơi khác vì chưa chuyển cọc đúng hạn.', 'booking', 'customer', '/dat-san', 0, 'hold_expired_cust:BMT20261207-1214', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-08 14:55:15'),
('nt-261208145515-7c6997', 14, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-1214', 'an chưa chuyển cọc kịp thời. Khung giờ 20:00 ngày 18/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 1, 'hold_expired_owner:BMT20261207-1214', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-08 14:55:15'),
('nt-261208145515-96d601', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-1214', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-1214', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-08 14:55:15'),
('nt-261208145515-c9bd96', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-1214', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 1, 'adm_hold_exp:BMT20261207-1214', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-08 14:55:15'),
('nt-261208145515-f91fd2', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261207-1214', 'an quá hạn thanh toán cọc tại Sân bóng đá An Định (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261207-1214', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261207181030-4b3682\",\"bookingCode\":\"BMT20261207-1214\"}', '2026-12-08 14:55:15'),
('nt-261208194219-a9c5bf', 1, 'Voucher NUOCFREE sắp hết hạn!', 'Tặng 2 chai nước suối sẽ hết hiệu lực lúc 18:17 09/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, 'voucher_exp:uv-261207181710-65b6ac', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"NUOCFREE\",\"expiresAt\":\"2026-12-09T18:17:10+07:00\"}', '2026-12-08 19:42:19'),
('nt-261209162907-bc837e', 24, 'Chúc mừng trúng Giảm 15% giờ vàng (QUAY15)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'wheel_spin:ws-261209162903-2be0c6', '{\"voucherCode\":\"QUAY15\"}', '2026-12-09 16:29:07'),
('nt-261209163055-957539', 14, 'Chúc mừng trúng Voucher VIP 50.000đ (QUAY50K)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, 'wheel_spin:ws-261209163051-10f3f3', '{\"voucherCode\":\"QUAY50K\"}', '2026-12-09 16:30:55'),
('nt-261209163609-2d31c0', 25, 'Chúc mừng trúng Giảm 15% giờ vàng (QUAY15)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 1, 'wheel_spin:ws-261209163604-b048a8', '{\"voucherCode\":\"QUAY15\"}', '2026-12-09 16:36:09'),
('nt-261209164356-be7fba', 14, 'Voucher GIOVANG sắp hết hạn!', 'Giờ vàng buổi sáng sẽ hết hiệu lực lúc 16:43 10/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'voucher_exp:uv-261209164349-b94d94', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"GIOVANG\",\"expiresAt\":\"2026-12-10T16:43:49+07:00\"}', '2026-12-09 16:43:56'),
('nt-261209164837-977061', 14, 'Voucher TANG20K sắp hết hạn!', 'Giảm giá cuối tuần sẽ hết hiệu lực lúc 16:48 10/12. Dùng ngay trước khi bỏ lỡ ưu đãi.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'voucher_exp:uv-261209164815-6577d8', '{\"kind\":\"voucher_exp\",\"voucherCode\":\"TANG20K\",\"expiresAt\":\"2026-12-10T16:48:16+07:00\"}', '2026-12-09 16:48:37'),
('nt-261211144132-e41451', 6, 'Đánh giá sân sau lượt chơi #BMT20261205-5372', 'Bạn vừa hoàn thành trận tại Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi) ngày 07/12/2026. Chia sẻ cảm nhận để giúp người chơi khác nhé!', 'review', 'customer', '/tai-khoan?tab=history&review=BMT20261205-5372', 0, 'review_invite:BMT20261205-5372', '{\"kind\":\"review_invite\",\"action\":\"review\",\"bookingId\":\"cb-261205174506-7946e2\",\"bookingCode\":\"BMT20261205-5372\",\"courtId\":\"c08\",\"courtName\":\"Cầu lông Tân An Smash (Sân tiêu chuẩn - Trong nhà - Theo buổi)\"}', '2026-12-11 14:41:32'),
('nt-261211144531-86c17a', 8, 'Hồ sơ đăng ký chủ sân mới: QA24H San Bong Cao Nguyen', 'QA24H Chu San Moi đăng ký cơ sở (1 sân) tại 99 Le Thanh Tong, P. Tan Loi, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144531-bba6ee', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144531-bba6ee\"}', '2026-12-11 14:45:31'),
('nt-261211144531-9664b2', 1, 'Hồ sơ đăng ký chủ sân mới: QA24H San Bong Cao Nguyen', 'QA24H Chu San Moi đăng ký cơ sở (1 sân) tại 99 Le Thanh Tong, P. Tan Loi, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144531-bba6ee', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144531-bba6ee\"}', '2026-12-11 14:45:31'),
('nt-261211144540-0267fe', 1, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":4}', '2026-12-11 14:45:40'),
('nt-261211144540-abeeae', 8, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":4}', '2026-12-11 14:45:40'),
('nt-261211144540-eff50b', 4, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":4}', '2026-12-11 14:45:40'),
('nt-261211144541-0a75f7', 4, 'Đơn đặt sân mới #BMT20261211-6305', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6305', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:41'),
('nt-261211144541-321edb', 2, 'Đơn đặt sân mới #BMT20261211-3904 chờ duyệt', 'QA24H Hybrid Price đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3904', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-160799\",\"bookingCode\":\"BMT20261211-3904\"}', '2026-12-11 14:45:41'),
('nt-261211144541-3a6492', 2, 'Đơn đặt sân mới #BMT20261211-6305 chờ duyệt', 'QA24H Khach Hang đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-6305', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:41'),
('nt-261211144541-9570ed', 1, 'Đơn đặt sân mới #BMT20261211-6305', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6305', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:41'),
('nt-261211144541-a124d0', 8, 'Đơn đặt sân mới #BMT20261211-6305', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6305', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:41'),
('nt-261211144541-c274db', 1, 'Đơn đặt sân mới #BMT20261211-3904', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3904', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-160799\",\"bookingCode\":\"BMT20261211-3904\"}', '2026-12-11 14:45:41'),
('nt-261211144541-ea008c', 4, 'Đơn đặt sân mới #BMT20261211-3904', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3904', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-160799\",\"bookingCode\":\"BMT20261211-3904\"}', '2026-12-11 14:45:41'),
('nt-261211144541-f95534', 8, 'Đơn đặt sân mới #BMT20261211-3904', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3904', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144541-160799\",\"bookingCode\":\"BMT20261211-3904\"}', '2026-12-11 14:45:41'),
('nt-261211144542-160ce9', 8, 'Đơn đặt sân mới #BMT20261211-2228', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2228', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:42'),
('nt-261211144542-5e9cae', 4, 'Đơn đặt sân mới #BMT20261211-2228', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2228', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:42'),
('nt-261211144542-aa8181', 1, 'Đơn đặt sân mới #BMT20261211-2228', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2228', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:42'),
('nt-261211144542-bd6e82', 2, 'Đơn đặt sân mới #BMT20261211-2228 chờ duyệt', 'QA24H Extras đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-2228', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:42'),
('nt-261211144543-404e7a', 1, 'Khách hủy giữ sân #BMT20261211-2228', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2228', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:43'),
('nt-261211144543-4240b0', 4, 'Đơn đặt sân mới #BMT20261211-7862', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7862', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-48b699\",\"bookingCode\":\"BMT20261211-7862\"}', '2026-12-11 14:45:43'),
('nt-261211144543-5706d2', 2, 'Khách đã hủy đơn #BMT20261211-2228', 'QA24H Extras vừa hủy yêu cầu đặt sân Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-2228', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:43'),
('nt-261211144543-67c5af', 8, 'Đơn đặt sân mới #BMT20261211-7862', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7862', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-48b699\",\"bookingCode\":\"BMT20261211-7862\"}', '2026-12-11 14:45:43'),
('nt-261211144543-6b80dd', 4, 'Khách hủy giữ sân #BMT20261211-2228', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2228', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:43'),
('nt-261211144543-ccb9a6', 8, 'Khách hủy giữ sân #BMT20261211-2228', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2228', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144542-b70d56\",\"bookingCode\":\"BMT20261211-2228\"}', '2026-12-11 14:45:43'),
('nt-261211144543-f1417a', 1, 'Đơn đặt sân mới #BMT20261211-7862', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7862', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-48b699\",\"bookingCode\":\"BMT20261211-7862\"}', '2026-12-11 14:45:43'),
('nt-261211144543-fa36aa', 2, 'Đơn đặt sân mới #BMT20261211-7862 chờ duyệt', 'QA24H AntiTamper đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-7862', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-48b699\",\"bookingCode\":\"BMT20261211-7862\"}', '2026-12-11 14:45:43'),
('nt-261211144544-1a3243', 4, 'Đơn đặt sân mới #BMT20261211-4447', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4447', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-e0325d\",\"bookingCode\":\"BMT20261211-4447\"}', '2026-12-11 14:45:44'),
('nt-261211144544-33f44a', 2, 'Đơn đặt sân mới #BMT20261211-4447 chờ duyệt', 'QA24H Recurring đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4447', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-e0325d\",\"bookingCode\":\"BMT20261211-4447\"}', '2026-12-11 14:45:44'),
('nt-261211144544-a2ffee', 8, 'Đơn đặt sân mới #BMT20261211-4447', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4447', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-e0325d\",\"bookingCode\":\"BMT20261211-4447\"}', '2026-12-11 14:45:44'),
('nt-261211144544-cfc353', 1, 'Đơn đặt sân mới #BMT20261211-4447', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4447', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144543-e0325d\",\"bookingCode\":\"BMT20261211-4447\"}', '2026-12-11 14:45:44'),
('nt-261211144546-271f54', 4, 'Đơn đặt sân mới #BMT20261211-4670', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4670', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144546-7c1e40\",\"bookingCode\":\"BMT20261211-4670\"}', '2026-12-11 14:45:46'),
('nt-261211144546-2ed441', 1, 'Đơn đặt sân mới #BMT20261211-4670', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4670', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144546-7c1e40\",\"bookingCode\":\"BMT20261211-4670\"}', '2026-12-11 14:45:46'),
('nt-261211144546-a317fa', 2, 'Đơn đặt sân mới #BMT20261211-4670 chờ duyệt', 'QA24H DiffType đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4670', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144546-7c1e40\",\"bookingCode\":\"BMT20261211-4670\"}', '2026-12-11 14:45:46'),
('nt-261211144546-d19341', 8, 'Đơn đặt sân mới #BMT20261211-4670', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4670', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144546-7c1e40\",\"bookingCode\":\"BMT20261211-4670\"}', '2026-12-11 14:45:46'),
('nt-261211144554-1f1799', 8, 'Đơn đặt sân mới #BMT20261211-4223', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4223', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:54'),
('nt-261211144554-8280cf', 1, 'Đơn đặt sân mới #BMT20261211-4223', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4223', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:54'),
('nt-261211144554-901ecb', 2, 'Đơn đặt sân mới #BMT20261211-4223 chờ duyệt', 'QA24H ExpireHold đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4223', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:54'),
('nt-261211144554-dd6007', 4, 'Đơn đặt sân mới #BMT20261211-4223', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4223', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:54'),
('nt-261211144555-052a15', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4223', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4223', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:55'),
('nt-261211144555-4dce32', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4223', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4223', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:55'),
('nt-261211144555-a9d044', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4223', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4223', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:55'),
('nt-261211144555-d723d9', 2, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4223', 'QA24H ExpireHold chưa chuyển cọc kịp thời. Khung giờ 13:00 ngày 22/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261211-4223', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144554-3412ac\",\"bookingCode\":\"BMT20261211-4223\"}', '2026-12-11 14:45:55'),
('nt-261211144556-050e76', 2, 'Đơn đặt sân mới #BMT20261211-4532 chờ duyệt', 'QA24H CancelHold đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4532', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-347228', 8, 'Đơn đặt sân mới #BMT20261211-4532', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4532', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-53085d', 1, 'Đơn đặt sân mới #BMT20261211-4532', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4532', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-ba1ee7', 4, 'Khách hủy giữ sân #BMT20261211-4532', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4532', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-d149aa', 2, 'Khách đã hủy đơn #BMT20261211-4532', 'QA24H CancelHold vừa hủy yêu cầu đặt sân Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-4532', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-d77053', 1, 'Khách hủy giữ sân #BMT20261211-4532', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4532', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-dc7de7', 4, 'Đơn đặt sân mới #BMT20261211-4532', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4532', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144556-e22c93', 8, 'Khách hủy giữ sân #BMT20261211-4532', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4532', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144556-dced35\",\"bookingCode\":\"BMT20261211-4532\"}', '2026-12-11 14:45:56'),
('nt-261211144557-0aedb1', 2, 'Yêu cầu lịch cố định mới', 'QA24H Khach Hang Updated đăng ký lịch cố định tại Sân bóng BMT Arena lúc 07:00', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_rec:rec-261211144557-7d575f', '{\"ownerPref\":\"new_booking\",\"recurringId\":\"rec-261211144557-7d575f\"}', '2026-12-11 14:45:57'),
('nt-261211144558-3d0474', 4, 'Đơn đặt sân mới #BMT20261211-8351', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8351', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:58'),
('nt-261211144558-3ef087', 1, 'Đơn đặt sân mới #BMT20261211-8351', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8351', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:58'),
('nt-261211144558-5e45e2', 8, 'Đơn đặt sân mới #BMT20261211-8351', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8351', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:58'),
('nt-261211144558-a7dea8', 2, 'Đơn đặt sân mới #BMT20261211-8351 chờ duyệt', 'QA24H ClaimUnapp đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-8351', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:58'),
('nt-261211144559-0c189f', 2, 'Khách báo đã chuyển cọc #BMT20261211-6305', 'QA24H Khach Hang vừa xác nhận đã chuyển khoản cho Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Vui lòng đối chiếu tài khoản.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'ow_claim:BMT20261211-6305', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:59'),
('nt-261211144559-1e5596', 2, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-8351', 'QA24H ClaimUnapp chưa chuyển cọc kịp thời. Khung giờ 20:00 ngày 22/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261211-8351', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:59'),
('nt-261211144559-34a075', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-8351', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-8351', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:59'),
('nt-261211144559-8a6b4b', 8, 'Khách báo chuyển cọc #BMT20261211-6305', 'QA24H Khach Hang báo đã chuyển khoản đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 0, 'adm_claim:BMT20261211-6305', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:59'),
('nt-261211144559-bc52c1', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-8351', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-8351', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:59'),
('nt-261211144559-ec70ec', 1, 'Khách báo chuyển cọc #BMT20261211-6305', 'QA24H Khach Hang báo đã chuyển khoản đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 0, 'adm_claim:BMT20261211-6305', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:45:59'),
('nt-261211144559-fedf90', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-8351', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-8351', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144558-63bff1\",\"bookingCode\":\"BMT20261211-8351\"}', '2026-12-11 14:45:59'),
('nt-261211144600-b579f7', 2, 'Đơn #BMT20261211-6305 đã cọc qua Ngân hàng', 'Khách QA24H Khach Hang đã chuyển khoản thành công cho lịch đặt 22/12/2026.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261211-6305', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261211144541-11e4b7\",\"bookingCode\":\"BMT20261211-6305\"}', '2026-12-11 14:46:00'),
('nt-261211144601-557fea', 8, 'Đơn đặt sân mới #BMT20261211-4416', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4416', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:01'),
('nt-261211144601-804bac', 4, 'Đơn đặt sân mới #BMT20261211-4416', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4416', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:01'),
('nt-261211144601-82c79b', 2, 'Đơn đặt sân mới #BMT20261211-4416 chờ duyệt', 'QA24H FullPay đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4416', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:01'),
('nt-261211144601-87d450', 1, 'Đơn đặt sân mới #BMT20261211-4416', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4416', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:01'),
('nt-261211144601-8db937', 2, 'Đơn #BMT20261211-4416 đã cọc qua Ngân hàng', 'Khách QA24H FullPay đã chuyển khoản thành công cho lịch đặt 22/12/2026.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261211-4416', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:01'),
('nt-261211144603-00a160', 2, 'Đơn đặt sân mới #BMT20261211-9610 chờ duyệt', 'QA24H Cancel4h đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9610', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-0a8961', 8, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-4416', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4416', '{\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:03'),
('nt-261211144603-0c95a1', 1, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-4416', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4416', '{\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:03'),
('nt-261211144603-4fec99', 1, 'Khách hủy đơn #BMT20261211-9610', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9610', '{\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-5ce1c0', 8, 'Khách hủy đơn #BMT20261211-9610', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9610', '{\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-688cd2', 4, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-4416', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-4416', '{\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\"}', '2026-12-11 14:46:03'),
('nt-261211144603-6acfcd', 2, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-4416', 'QA24H FullPay đã hủy đơn ngày 22/12/2026. Vui lòng hoàn cọc thủ công 240.000đ về MB Bank 0911223344 (QA24H KHACH HANG).', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-4416', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144601-c53dd5\",\"bookingCode\":\"BMT20261211-4416\",\"amount\":240000}', '2026-12-11 14:46:03'),
('nt-261211144603-7c8508', 2, 'Khách hủy đơn #BMT20261211-9610', 'QA24H Cancel4h đã hủy đơn ngày 26/12/2026. Lý do: QA24H Doi ban dot xuat', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-9610', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\",\"amount\":0}', '2026-12-11 14:46:03'),
('nt-261211144603-c0a812', 4, 'Khách hủy đơn #BMT20261211-9610', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9610', '{\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-c46140', 4, 'Đơn đặt sân mới #BMT20261211-9610', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9610', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-d5b45e', 8, 'Đơn đặt sân mới #BMT20261211-9610', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9610', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144603-f285f8', 1, 'Đơn đặt sân mới #BMT20261211-9610', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9610', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144603-f8787e\",\"bookingCode\":\"BMT20261211-9610\"}', '2026-12-11 14:46:03'),
('nt-261211144604-3e8f8e', 2, 'Đơn đặt sân mới #BMT20261211-1332 chờ duyệt', 'QA24H Cutoff4h đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-1332', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144604-98ae28\",\"bookingCode\":\"BMT20261211-1332\"}', '2026-12-11 14:46:04'),
('nt-261211144604-51de8a', 4, 'Đơn đặt sân mới #BMT20261211-1332', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1332', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144604-98ae28\",\"bookingCode\":\"BMT20261211-1332\"}', '2026-12-11 14:46:04'),
('nt-261211144604-99524f', 1, 'Đơn đặt sân mới #BMT20261211-1332', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1332', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144604-98ae28\",\"bookingCode\":\"BMT20261211-1332\"}', '2026-12-11 14:46:04'),
('nt-261211144604-acc093', 8, 'Đơn đặt sân mới #BMT20261211-1332', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1332', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144604-98ae28\",\"bookingCode\":\"BMT20261211-1332\"}', '2026-12-11 14:46:04'),
('nt-261211144608-34d793', 2, 'Đơn đặt sân mới #BMT20261211-5122 chờ duyệt', 'QA24H WheelUse đặt Sân bóng BMT Arena lúc 09:00 ngày 24/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-5122', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144608-77598c\",\"bookingCode\":\"BMT20261211-5122\"}', '2026-12-11 14:46:08'),
('nt-261211144608-7bc446', 4, 'Đơn đặt sân mới #BMT20261211-5122', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 24/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5122', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144608-77598c\",\"bookingCode\":\"BMT20261211-5122\"}', '2026-12-11 14:46:08'),
('nt-261211144608-c48b3a', 8, 'Đơn đặt sân mới #BMT20261211-5122', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 24/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5122', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144608-77598c\",\"bookingCode\":\"BMT20261211-5122\"}', '2026-12-11 14:46:08'),
('nt-261211144608-c57603', 1, 'Đơn đặt sân mới #BMT20261211-5122', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 24/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5122', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144608-77598c\",\"bookingCode\":\"BMT20261211-5122\"}', '2026-12-11 14:46:08'),
('nt-261211144706-1cc81a', 1, 'Hồ sơ đăng ký chủ sân mới: QA24H San Bong Cao Nguyen', 'QA24H Chu San Moi đăng ký cơ sở (1 sân) tại 99 Le Thanh Tong, P. Tan Loi, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144706-bc00e2', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144706-bc00e2\"}', '2026-12-11 14:47:06'),
('nt-261211144706-e5a158', 8, 'Hồ sơ đăng ký chủ sân mới: QA24H San Bong Cao Nguyen', 'QA24H Chu San Moi đăng ký cơ sở (1 sân) tại 99 Le Thanh Tong, P. Tan Loi, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144706-bc00e2', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144706-bc00e2\"}', '2026-12-11 14:47:06'),
('nt-261211144715-38d114', 8, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":5}', '2026-12-11 14:47:15'),
('nt-261211144715-47a018', 4, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":5}', '2026-12-11 14:47:15'),
('nt-261211144715-8de782', 1, 'Liên hệ mới: Tôi cần hỗ trợ đặt sân', 'QA24H Le Van Hung (qa24h_contact@example.com): QA24H can ho tro dat lich co dinh thu 6.', 'system', 'admin', '/quan-tri?tab=moderation&sub=contacts', 0, NULL, '{\"kind\":\"contact\",\"contactId\":5}', '2026-12-11 14:47:15'),
('nt-261211144717-0b8a0e', 1, 'Đơn đặt sân mới #BMT20261211-5954', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5954', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-bc3670\",\"bookingCode\":\"BMT20261211-5954\"}', '2026-12-11 14:47:17'),
('nt-261211144717-247ede', 4, 'Đơn đặt sân mới #BMT20261211-3661', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3661', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:17');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `body`, `type`, `role_scope`, `link`, `is_read`, `dedup_key`, `meta`, `created_at`) VALUES
('nt-261211144717-2490de', 8, 'Đơn đặt sân mới #BMT20261211-5954', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5954', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-bc3670\",\"bookingCode\":\"BMT20261211-5954\"}', '2026-12-11 14:47:17'),
('nt-261211144717-42fee5', 2, 'Đơn đặt sân mới #BMT20261211-5954 chờ duyệt', 'QA24H Hybrid Price đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-5954', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-bc3670\",\"bookingCode\":\"BMT20261211-5954\"}', '2026-12-11 14:47:17'),
('nt-261211144717-7fc2fe', 4, 'Đơn đặt sân mới #BMT20261211-5954', 'QA24H Hybrid Price vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 22/12/2026 (420.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5954', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-bc3670\",\"bookingCode\":\"BMT20261211-5954\"}', '2026-12-11 14:47:17'),
('nt-261211144717-c97332', 2, 'Đơn đặt sân mới #BMT20261211-3661 chờ duyệt', 'QA24H Khach Hang đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3661', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:17'),
('nt-261211144717-e9a29b', 1, 'Đơn đặt sân mới #BMT20261211-3661', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3661', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:17'),
('nt-261211144717-f4dd39', 8, 'Đơn đặt sân mới #BMT20261211-3661', 'QA24H Khach Hang vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3661', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:17'),
('nt-261211144718-0d70de', 2, 'Đơn đặt sân mới #BMT20261211-2129 chờ duyệt', 'QA24H Extras đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-2129', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:18'),
('nt-261211144718-c4ad8d', 1, 'Đơn đặt sân mới #BMT20261211-2129', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2129', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:18'),
('nt-261211144718-d6c25d', 8, 'Đơn đặt sân mới #BMT20261211-2129', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2129', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:18'),
('nt-261211144718-f4e80f', 4, 'Đơn đặt sân mới #BMT20261211-2129', 'QA24H Extras vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 22/12/2026 (220.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2129', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:18'),
('nt-261211144719-0764f1', 4, 'Đơn đặt sân mới #BMT20261211-4274', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4274', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-0dae63\",\"bookingCode\":\"BMT20261211-4274\"}', '2026-12-11 14:47:19'),
('nt-261211144719-159d97', 4, 'Khách hủy giữ sân #BMT20261211-2129', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2129', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:19'),
('nt-261211144719-22af9d', 2, 'Khách đã hủy đơn #BMT20261211-2129', 'QA24H Extras vừa hủy yêu cầu đặt sân Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-2129', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:19'),
('nt-261211144719-3ed762', 8, 'Đơn đặt sân mới #BMT20261211-9243', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9243', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-42d5b4\",\"bookingCode\":\"BMT20261211-9243\"}', '2026-12-11 14:47:19'),
('nt-261211144719-4d6c61', 1, 'Khách hủy giữ sân #BMT20261211-2129', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2129', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:19'),
('nt-261211144719-4ea0b2', 1, 'Đơn đặt sân mới #BMT20261211-4274', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4274', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-0dae63\",\"bookingCode\":\"BMT20261211-4274\"}', '2026-12-11 14:47:19'),
('nt-261211144719-8cd0f8', 8, 'Đơn đặt sân mới #BMT20261211-4274', 'QA24H Recurring vừa đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4274', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-0dae63\",\"bookingCode\":\"BMT20261211-4274\"}', '2026-12-11 14:47:19'),
('nt-261211144719-abe033', 2, 'Đơn đặt sân mới #BMT20261211-4274 chờ duyệt', 'QA24H Recurring đặt Sân bóng BMT Arena lúc 11:00 ngày 23/12/2026 (1.296.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4274', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-0dae63\",\"bookingCode\":\"BMT20261211-4274\"}', '2026-12-11 14:47:19'),
('nt-261211144719-b19ef2', 4, 'Đơn đặt sân mới #BMT20261211-9243', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9243', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-42d5b4\",\"bookingCode\":\"BMT20261211-9243\"}', '2026-12-11 14:47:19'),
('nt-261211144719-bf4124', 1, 'Đơn đặt sân mới #BMT20261211-9243', 'QA24H AntiTamper vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9243', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-42d5b4\",\"bookingCode\":\"BMT20261211-9243\"}', '2026-12-11 14:47:19'),
('nt-261211144719-d16283', 2, 'Đơn đặt sân mới #BMT20261211-9243 chờ duyệt', 'QA24H AntiTamper đặt Sân bóng BMT Arena lúc 10:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9243', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144719-42d5b4\",\"bookingCode\":\"BMT20261211-9243\"}', '2026-12-11 14:47:19'),
('nt-261211144719-dceb76', 8, 'Khách hủy giữ sân #BMT20261211-2129', 'QA24H Extras đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-2129', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144718-c8c977\",\"bookingCode\":\"BMT20261211-2129\"}', '2026-12-11 14:47:19'),
('nt-261211144722-148719', 4, 'Đơn đặt sân mới #BMT20261211-5203', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5203', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144722-df94fa\",\"bookingCode\":\"BMT20261211-5203\"}', '2026-12-11 14:47:22'),
('nt-261211144722-243e32', 2, 'Đơn đặt sân mới #BMT20261211-5203 chờ duyệt', 'QA24H DiffType đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-5203', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144722-df94fa\",\"bookingCode\":\"BMT20261211-5203\"}', '2026-12-11 14:47:22'),
('nt-261211144722-384acc', 1, 'Đơn đặt sân mới #BMT20261211-5203', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5203', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144722-df94fa\",\"bookingCode\":\"BMT20261211-5203\"}', '2026-12-11 14:47:22'),
('nt-261211144722-d5e637', 8, 'Đơn đặt sân mới #BMT20261211-5203', 'QA24H DiffType vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 22/12/2026 (320.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5203', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144722-df94fa\",\"bookingCode\":\"BMT20261211-5203\"}', '2026-12-11 14:47:22'),
('nt-261211144730-3090f5', 4, 'Đơn đặt sân mới #BMT20261211-4130', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4130', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:30'),
('nt-261211144730-4cea80', 8, 'Đơn đặt sân mới #BMT20261211-4130', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4130', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:30'),
('nt-261211144730-4dcc15', 2, 'Đơn đặt sân mới #BMT20261211-4130 chờ duyệt', 'QA24H ExpireHold đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4130', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:30'),
('nt-261211144730-77005a', 1, 'Đơn đặt sân mới #BMT20261211-4130', 'QA24H ExpireHold vừa đặt Sân bóng BMT Arena lúc 13:00 ngày 22/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4130', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:30'),
('nt-261211144731-7bd5e5', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4130', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4130', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:31'),
('nt-261211144731-85b70a', 2, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4130', 'QA24H ExpireHold chưa chuyển cọc kịp thời. Khung giờ 13:00 ngày 22/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261211-4130', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:31'),
('nt-261211144731-9d6501', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4130', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4130', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:31'),
('nt-261211144731-ff26c7', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-4130', 'QA24H ExpireHold quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-4130', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144730-6922c7\",\"bookingCode\":\"BMT20261211-4130\"}', '2026-12-11 14:47:31'),
('nt-261211144732-9bb93a', 4, 'Đơn đặt sân mới #BMT20261211-9432', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9432', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:32'),
('nt-261211144732-ad8ca8', 2, 'Đơn đặt sân mới #BMT20261211-9432 chờ duyệt', 'QA24H CancelHold đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9432', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:32'),
('nt-261211144732-eef7db', 1, 'Đơn đặt sân mới #BMT20261211-9432', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9432', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:32'),
('nt-261211144732-f732c6', 8, 'Đơn đặt sân mới #BMT20261211-9432', 'QA24H CancelHold vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 22/12/2026 (200.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9432', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:32'),
('nt-261211144733-8e998d', 2, 'Khách đã hủy đơn #BMT20261211-9432', 'QA24H CancelHold vừa hủy yêu cầu đặt sân Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-9432', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:33'),
('nt-261211144733-b4a139', 1, 'Khách hủy giữ sân #BMT20261211-9432', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9432', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:33'),
('nt-261211144733-cc307a', 8, 'Khách hủy giữ sân #BMT20261211-9432', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9432', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:33'),
('nt-261211144733-d484af', 4, 'Khách hủy giữ sân #BMT20261211-9432', 'QA24H CancelHold đã hủy yêu cầu đặt tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-9432', '{\"kind\":\"booking_cancelled\",\"bookingId\":\"cb-261211144732-65a8c8\",\"bookingCode\":\"BMT20261211-9432\"}', '2026-12-11 14:47:33'),
('nt-261211144734-29b1fd', 2, 'Yêu cầu lịch cố định mới', 'QA24H Khach Hang Updated đăng ký lịch cố định tại Sân bóng BMT Arena lúc 07:00', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_rec:rec-261211144734-b4aa45', '{\"ownerPref\":\"new_booking\",\"recurringId\":\"rec-261211144734-b4aa45\"}', '2026-12-11 14:47:34'),
('nt-261211144735-83b22f', 2, 'Đơn đặt sân mới #BMT20261211-3582 chờ duyệt', 'QA24H ClaimUnapp đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3582', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:35'),
('nt-261211144735-997d03', 8, 'Đơn đặt sân mới #BMT20261211-3582', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3582', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:35'),
('nt-261211144735-b007ff', 1, 'Đơn đặt sân mới #BMT20261211-3582', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3582', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:35'),
('nt-261211144735-f56898', 4, 'Đơn đặt sân mới #BMT20261211-3582', 'QA24H ClaimUnapp vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3582', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:35'),
('nt-261211144736-0c759e', 1, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-3582', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-3582', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:36'),
('nt-261211144736-137ec5', 8, 'Khách báo chuyển cọc #BMT20261211-3661', 'QA24H Khach Hang báo đã chuyển khoản đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 0, 'adm_claim:BMT20261211-3661', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:36'),
('nt-261211144736-399d19', 4, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-3582', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-3582', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:36'),
('nt-261211144736-600dbb', 1, 'Khách báo chuyển cọc #BMT20261211-3661', 'QA24H Khach Hang báo đã chuyển khoản đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'payment', 'admin', '/quan-tri?tab=bookings', 0, 'adm_claim:BMT20261211-3661', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:36'),
('nt-261211144736-65b3e5', 2, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-3582', 'QA24H ClaimUnapp chưa chuyển cọc kịp thời. Khung giờ 20:00 ngày 22/12/2026 đã được mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'hold_expired_owner:BMT20261211-3582', '{\"ownerPref\":\"cancel\",\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:36'),
('nt-261211144736-7e2723', 8, 'Hết hạn giữ chỗ 15p · Đơn #BMT20261211-3582', 'QA24H ClaimUnapp quá hạn thanh toán cọc tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_hold_exp:BMT20261211-3582', '{\"kind\":\"hold_expired\",\"bookingId\":\"cb-261211144735-e74ccc\",\"bookingCode\":\"BMT20261211-3582\"}', '2026-12-11 14:47:36'),
('nt-261211144736-93af16', 2, 'Khách báo đã chuyển cọc #BMT20261211-3661', 'QA24H Khach Hang vừa xác nhận đã chuyển khoản cho Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Vui lòng đối chiếu tài khoản.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'ow_claim:BMT20261211-3661', '{\"kind\":\"deposit_claimed\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:36'),
('nt-261211144737-6bb1dd', 1, 'Đơn đặt sân mới #BMT20261211-5405', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5405', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:37'),
('nt-261211144737-73afd3', 2, 'Đơn #BMT20261211-3661 đã cọc qua Ngân hàng', 'Khách QA24H Khach Hang đã chuyển khoản thành công cho lịch đặt 22/12/2026.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261211-3661', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261211144717-0d941a\",\"bookingCode\":\"BMT20261211-3661\"}', '2026-12-11 14:47:37'),
('nt-261211144737-878301', 4, 'Đơn đặt sân mới #BMT20261211-5405', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5405', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:37'),
('nt-261211144737-8d1163', 2, 'Đơn đặt sân mới #BMT20261211-5405 chờ duyệt', 'QA24H FullPay đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-5405', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:37'),
('nt-261211144737-bb3846', 8, 'Đơn đặt sân mới #BMT20261211-5405', 'QA24H FullPay vừa đặt Sân bóng BMT Arena lúc 21:00 ngày 22/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-5405', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:37'),
('nt-261211144738-a48dad', 2, 'Đơn #BMT20261211-5405 đã cọc qua Ngân hàng', 'Khách QA24H FullPay đã chuyển khoản thành công cho lịch đặt 22/12/2026.', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'paid_owner:BMT20261211-5405', '{\"kind\":\"deposit_paid\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:38'),
('nt-261211144739-11fb24', 4, 'Đơn đặt sân mới #BMT20261211-1298', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1298', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:39'),
('nt-261211144739-2fdff1', 2, 'Đơn đặt sân mới #BMT20261211-1298 chờ duyệt', 'QA24H Cancel4h đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-1298', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:39'),
('nt-261211144739-63b5f8', 1, 'Đơn đặt sân mới #BMT20261211-1298', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1298', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:39'),
('nt-261211144739-fcabda', 8, 'Đơn đặt sân mới #BMT20261211-1298', 'QA24H Cancel4h vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 26/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1298', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:39'),
('nt-261211144740-7de96a', 1, 'Khách hủy đơn #BMT20261211-1298', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-1298', '{\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:40'),
('nt-261211144740-86d35e', 2, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-5405', 'QA24H FullPay đã hủy đơn ngày 22/12/2026. Vui lòng hoàn cọc thủ công 240.000đ về MB Bank 0911223344 (QA24H KHACH HANG).', 'payment', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-5405', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\",\"amount\":240000}', '2026-12-11 14:47:40'),
('nt-261211144740-8f7517', 2, 'Khách hủy đơn #BMT20261211-1298', 'QA24H Cancel4h đã hủy đơn ngày 26/12/2026. Lý do: QA24H Doi ban dot xuat', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_cancel:BMT20261211-1298', '{\"ownerPref\":\"cancel\",\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\",\"amount\":0}', '2026-12-11 14:47:40'),
('nt-261211144740-b40728', 4, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-5405', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-5405', '{\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:40'),
('nt-261211144740-d8f28b', 8, 'Khách hủy đơn #BMT20261211-1298', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-1298', '{\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:40'),
('nt-261211144740-e6504e', 1, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-5405', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-5405', '{\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:40'),
('nt-261211144740-f8c4eb', 4, 'Khách hủy đơn #BMT20261211-1298', 'QA24H Cancel4h đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Doi ban dot xuat', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-1298', '{\"bookingId\":\"cb-261211144739-62e6c7\",\"bookingCode\":\"BMT20261211-1298\"}', '2026-12-11 14:47:40'),
('nt-261211144740-fa1b06', 8, 'Khách hủy sân — Chờ hoàn cọc #BMT20261211-5405', 'QA24H FullPay đã hủy đơn tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi). Lý do: QA24H Huy hoan coc (Chờ hoàn cọc 240.000đ)', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_cancel:BMT20261211-5405', '{\"bookingId\":\"cb-261211144737-23289f\",\"bookingCode\":\"BMT20261211-5405\"}', '2026-12-11 14:47:40'),
('nt-261211144741-7e27e6', 1, 'Đơn đặt sân mới #BMT20261211-1142', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1142', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144741-20d807\",\"bookingCode\":\"BMT20261211-1142\"}', '2026-12-11 14:47:41'),
('nt-261211144741-8188c9', 4, 'Đơn đặt sân mới #BMT20261211-1142', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1142', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144741-20d807\",\"bookingCode\":\"BMT20261211-1142\"}', '2026-12-11 14:47:41'),
('nt-261211144741-b25c7b', 2, 'Đơn đặt sân mới #BMT20261211-1142 chờ duyệt', 'QA24H Cutoff4h đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-1142', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144741-20d807\",\"bookingCode\":\"BMT20261211-1142\"}', '2026-12-11 14:47:41'),
('nt-261211144741-f87dfb', 8, 'Đơn đặt sân mới #BMT20261211-1142', 'QA24H Cutoff4h vừa đặt Sân bóng BMT Arena lúc 17:00 ngày 11/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-1142', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144741-20d807\",\"bookingCode\":\"BMT20261211-1142\"}', '2026-12-11 14:47:41'),
('nt-261211144746-1ff01e', 8, 'Đơn đặt sân mới #BMT20261211-3927', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 12/12/2026 (160.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3927', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144746-930e46\",\"bookingCode\":\"BMT20261211-3927\"}', '2026-12-11 14:47:46'),
('nt-261211144746-49916b', 1, 'Đơn đặt sân mới #BMT20261211-3927', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 12/12/2026 (160.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3927', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144746-930e46\",\"bookingCode\":\"BMT20261211-3927\"}', '2026-12-11 14:47:46'),
('nt-261211144746-660fbb', 4, 'Đơn đặt sân mới #BMT20261211-3927', 'QA24H WheelUse vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 12/12/2026 (160.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3927', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144746-930e46\",\"bookingCode\":\"BMT20261211-3927\"}', '2026-12-11 14:47:46'),
('nt-261211144746-c71c4f', 2, 'Đơn đặt sân mới #BMT20261211-3927 chờ duyệt', 'QA24H WheelUse đặt Sân bóng BMT Arena lúc 09:00 ngày 12/12/2026 (160.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3927', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144746-930e46\",\"bookingCode\":\"BMT20261211-3927\"}', '2026-12-11 14:47:46'),
('nt-261211144751-36f3d2', 4, 'Đánh giá mới 5★ cần kiểm duyệt', 'QA24H Khach Hang vừa đánh giá Sân bóng BMT Arena: \"QA24H Mat co rat em, den LED sang ro, nhan vien nhiet tinh!\"', 'review', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rev:rv-261211144751-422d04', '{\"reviewId\":\"rv-261211144751-422d04\",\"courtId\":\"c01\",\"rating\":5}', '2026-12-11 14:47:51'),
('nt-261211144751-43e4d7', 1, 'Đơn đặt sân mới #BMT20261211-4786', 'QA24H UpRev vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 28/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4786', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144751-4b70f1\",\"bookingCode\":\"BMT20261211-4786\"}', '2026-12-11 14:47:51'),
('nt-261211144751-526b4a', 1, 'Đánh giá mới 5★ cần kiểm duyệt', 'QA24H Khach Hang vừa đánh giá Sân bóng BMT Arena: \"QA24H Mat co rat em, den LED sang ro, nhan vien nhiet tinh!\"', 'review', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rev:rv-261211144751-422d04', '{\"reviewId\":\"rv-261211144751-422d04\",\"courtId\":\"c01\",\"rating\":5}', '2026-12-11 14:47:51'),
('nt-261211144751-52f3be', 4, 'Đơn đặt sân mới #BMT20261211-4786', 'QA24H UpRev vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 28/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4786', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144751-4b70f1\",\"bookingCode\":\"BMT20261211-4786\"}', '2026-12-11 14:47:51'),
('nt-261211144751-6d627e', 2, 'Đánh giá mới 5★ tại Sân bóng BMT Arena', 'QA24H Khach Hang: \"QA24H Mat co rat em, den LED sang ro, nhan vien nhiet tinh!\"', 'review', 'owner', '/chu-san?tab=customers&sub=reviews', 0, 'ow_rev:rv-261211144751-422d04', '{\"ownerPref\":\"review\",\"reviewId\":\"rv-261211144751-422d04\",\"courtId\":\"c01\",\"rating\":5}', '2026-12-11 14:47:51'),
('nt-261211144751-814992', 8, 'Đơn đặt sân mới #BMT20261211-4786', 'QA24H UpRev vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 28/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4786', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144751-4b70f1\",\"bookingCode\":\"BMT20261211-4786\"}', '2026-12-11 14:47:51'),
('nt-261211144751-95887e', 8, 'Đánh giá mới 5★ cần kiểm duyệt', 'QA24H Khach Hang vừa đánh giá Sân bóng BMT Arena: \"QA24H Mat co rat em, den LED sang ro, nhan vien nhiet tinh!\"', 'review', 'admin', '/quan-tri?tab=moderation', 0, 'adm_rev:rv-261211144751-422d04', '{\"reviewId\":\"rv-261211144751-422d04\",\"courtId\":\"c01\",\"rating\":5}', '2026-12-11 14:47:51'),
('nt-261211144751-9e2356', 2, 'Đơn đặt sân mới #BMT20261211-4786 chờ duyệt', 'QA24H UpRev đặt Sân bóng BMT Arena lúc 18:00 ngày 28/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4786', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144751-4b70f1\",\"bookingCode\":\"BMT20261211-4786\"}', '2026-12-11 14:47:51'),
('nt-261211144754-65c822', 2, 'Quản trị đã ẩn 1 đánh giá tại Sân bóng BMT Arena', 'Lý do: QA24H an danh gia', 'review', 'owner', '/chu-san?tab=customers&sub=reviews', 0, NULL, NULL, '2026-12-11 14:47:54'),
('nt-261211144756-37ccd2', 4, 'Đơn đặt sân mới #BMT20261211-9284', 'QA24H ApproveClash vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9284', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144756-15e2e9\",\"bookingCode\":\"BMT20261211-9284\"}', '2026-12-11 14:47:56'),
('nt-261211144756-711e04', 8, 'Đơn đặt sân mới #BMT20261211-9284', 'QA24H ApproveClash vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9284', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144756-15e2e9\",\"bookingCode\":\"BMT20261211-9284\"}', '2026-12-11 14:47:56'),
('nt-261211144756-d0079d', 1, 'Đơn đặt sân mới #BMT20261211-9284', 'QA24H ApproveClash vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9284', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144756-15e2e9\",\"bookingCode\":\"BMT20261211-9284\"}', '2026-12-11 14:47:56'),
('nt-261211144756-eb566e', 2, 'Đơn đặt sân mới #BMT20261211-9284 chờ duyệt', 'QA24H ApproveClash đặt Sân bóng BMT Arena lúc 08:00 ngày 27/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9284', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144756-15e2e9\",\"bookingCode\":\"BMT20261211-9284\"}', '2026-12-11 14:47:56'),
('nt-261211144757-41d0b5', 4, 'Đơn đặt sân mới #BMT20261211-8433', 'QA24H RfPend vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8433', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-432231\",\"bookingCode\":\"BMT20261211-8433\"}', '2026-12-11 14:47:57'),
('nt-261211144757-54e3e7', 1, 'Đơn đặt sân mới #BMT20261211-7623', 'QA24H RfNow vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7623', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-5cd5a7\",\"bookingCode\":\"BMT20261211-7623\"}', '2026-12-11 14:47:57'),
('nt-261211144757-6d2194', 1, 'Đơn đặt sân mới #BMT20261211-8433', 'QA24H RfPend vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8433', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-432231\",\"bookingCode\":\"BMT20261211-8433\"}', '2026-12-11 14:47:57'),
('nt-261211144757-915f62', 2, 'Đơn đặt sân mới #BMT20261211-7623 chờ duyệt', 'QA24H RfNow đặt Sân bóng BMT Arena lúc 09:00 ngày 27/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-7623', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-5cd5a7\",\"bookingCode\":\"BMT20261211-7623\"}', '2026-12-11 14:47:57'),
('nt-261211144757-9280af', 8, 'Đơn đặt sân mới #BMT20261211-7623', 'QA24H RfNow vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7623', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-5cd5a7\",\"bookingCode\":\"BMT20261211-7623\"}', '2026-12-11 14:47:57'),
('nt-261211144757-9c6ff5', 8, 'Đơn đặt sân mới #BMT20261211-8433', 'QA24H RfPend vừa đặt Sân bóng BMT Arena lúc 10:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-8433', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-432231\",\"bookingCode\":\"BMT20261211-8433\"}', '2026-12-11 14:47:57'),
('nt-261211144757-d93484', 4, 'Đơn đặt sân mới #BMT20261211-7623', 'QA24H RfNow vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 27/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7623', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-5cd5a7\",\"bookingCode\":\"BMT20261211-7623\"}', '2026-12-11 14:47:57'),
('nt-261211144757-f13108', 2, 'Đơn đặt sân mới #BMT20261211-8433 chờ duyệt', 'QA24H RfPend đặt Sân bóng BMT Arena lúc 10:00 ngày 27/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-8433', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144757-432231\",\"bookingCode\":\"BMT20261211-8433\"}', '2026-12-11 14:47:57'),
('nt-261211144759-0b4c5a', 4, 'Đơn đặt sân mới #BMT20261211-7097', 'QA24H CheckinOK vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 11/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7097', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144759-614fc4\",\"bookingCode\":\"BMT20261211-7097\"}', '2026-12-11 14:47:59'),
('nt-261211144759-10d16b', 8, 'Đơn đặt sân mới #BMT20261211-7097', 'QA24H CheckinOK vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 11/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7097', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144759-614fc4\",\"bookingCode\":\"BMT20261211-7097\"}', '2026-12-11 14:47:59'),
('nt-261211144759-4a6d7c', 2, 'Đơn đặt sân mới #BMT20261211-7097 chờ duyệt', 'QA24H CheckinOK đặt Sân bóng BMT Arena lúc 15:00 ngày 11/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-7097', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144759-614fc4\",\"bookingCode\":\"BMT20261211-7097\"}', '2026-12-11 14:47:59'),
('nt-261211144759-755d4c', 1, 'Đơn đặt sân mới #BMT20261211-7097', 'QA24H CheckinOK vừa đặt Sân bóng BMT Arena lúc 15:00 ngày 11/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-7097', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144759-614fc4\",\"bookingCode\":\"BMT20261211-7097\"}', '2026-12-11 14:47:59'),
('nt-261211144800-20e5fb', 4, 'Đơn đặt sân mới #BMT20261211-6257', 'QA24H CkEarly vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6257', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144800-8e1897\",\"bookingCode\":\"BMT20261211-6257\"}', '2026-12-11 14:48:00'),
('nt-261211144800-59372b', 1, 'Đơn đặt sân mới #BMT20261211-6257', 'QA24H CkEarly vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6257', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144800-8e1897\",\"bookingCode\":\"BMT20261211-6257\"}', '2026-12-11 14:48:00'),
('nt-261211144800-ec7f45', 2, 'Đơn đặt sân mới #BMT20261211-6257 chờ duyệt', 'QA24H CkEarly đặt Sân bóng BMT Arena lúc 18:00 ngày 27/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-6257', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144800-8e1897\",\"bookingCode\":\"BMT20261211-6257\"}', '2026-12-11 14:48:00'),
('nt-261211144800-ecbe4b', 8, 'Đơn đặt sân mới #BMT20261211-6257', 'QA24H CkEarly vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-6257', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144800-8e1897\",\"bookingCode\":\"BMT20261211-6257\"}', '2026-12-11 14:48:00'),
('nt-261211144801-0b9391', 1, 'Đơn đặt sân mới #BMT20261211-9327', 'QA24H CkLate vừa đặt Sân bóng BMT Arena lúc 19:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9327', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:01'),
('nt-261211144801-18c17d', 2, 'Đơn đặt sân mới #BMT20261211-9327 chờ duyệt', 'QA24H CkLate đặt Sân bóng BMT Arena lúc 19:00 ngày 27/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9327', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:01'),
('nt-261211144801-daab8a', 8, 'Đơn đặt sân mới #BMT20261211-9327', 'QA24H CkLate vừa đặt Sân bóng BMT Arena lúc 19:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9327', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:01'),
('nt-261211144801-df6c9d', 4, 'Đơn đặt sân mới #BMT20261211-9327', 'QA24H CkLate vừa đặt Sân bóng BMT Arena lúc 19:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9327', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:01'),
('nt-261211144802-194a8f', 8, 'Đơn đặt sân mới #BMT20261211-4554', 'QA24H CkPend vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4554', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144802-c83e4b\",\"bookingCode\":\"BMT20261211-4554\"}', '2026-12-11 14:48:02'),
('nt-261211144802-583f95', 2, 'Quá hạn check-in 30 phút · Đơn #BMT20261211-9327', 'QA24H CkLate không check-in trước 13:30 ngày 11/12/2026. Đơn đã tự động hủy và khung giờ 13:00 đã mở lại.', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'checkin_expired_owner:BMT20261211-9327', '{\"ownerPref\":\"cancel\",\"kind\":\"checkin_expired\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:02'),
('nt-261211144802-8e9b7a', 2, 'Đơn đặt sân mới #BMT20261211-4554 chờ duyệt', 'QA24H CkPend đặt Sân bóng BMT Arena lúc 20:00 ngày 27/12/2026 (240.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4554', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144802-c83e4b\",\"bookingCode\":\"BMT20261211-4554\"}', '2026-12-11 14:48:02'),
('nt-261211144802-931081', 4, 'Quá hạn check-in 30 phút · Đơn #BMT20261211-9327', 'QA24H CkLate quá hạn check-in tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi) (hạn cuối 13:30 ngày 11/12/2026). Đơn đã tự hủy.', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_checkin_exp:BMT20261211-9327', '{\"kind\":\"checkin_expired\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:02'),
('nt-261211144802-b11d6c', 1, 'Quá hạn check-in 30 phút · Đơn #BMT20261211-9327', 'QA24H CkLate quá hạn check-in tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi) (hạn cuối 13:30 ngày 11/12/2026). Đơn đã tự hủy.', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_checkin_exp:BMT20261211-9327', '{\"kind\":\"checkin_expired\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:02'),
('nt-261211144802-d3d367', 4, 'Đơn đặt sân mới #BMT20261211-4554', 'QA24H CkPend vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4554', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144802-c83e4b\",\"bookingCode\":\"BMT20261211-4554\"}', '2026-12-11 14:48:02'),
('nt-261211144802-e464e5', 8, 'Quá hạn check-in 30 phút · Đơn #BMT20261211-9327', 'QA24H CkLate quá hạn check-in tại Sân bóng BMT Arena (Sân 5 người - Ngoài trời - Theo buổi) (hạn cuối 13:30 ngày 11/12/2026). Đơn đã tự hủy.', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_checkin_exp:BMT20261211-9327', '{\"kind\":\"checkin_expired\",\"bookingId\":\"cb-261211144801-2f97d7\",\"bookingCode\":\"BMT20261211-9327\"}', '2026-12-11 14:48:02'),
('nt-261211144802-f9fa48', 1, 'Đơn đặt sân mới #BMT20261211-4554', 'QA24H CkPend vừa đặt Sân bóng BMT Arena lúc 20:00 ngày 27/12/2026 (240.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4554', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144802-c83e4b\",\"bookingCode\":\"BMT20261211-4554\"}', '2026-12-11 14:48:02'),
('nt-261211144803-41219f', 8, 'Đơn tại quầy mới #BMT20261211-1509', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Walkin tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-1509', '{\"bookingId\":\"ob-261211144803-cf145c\",\"bookingCode\":\"BMT20261211-1509\"}', '2026-12-11 14:48:03'),
('nt-261211144803-77b230', 1, 'Đơn tại quầy mới #BMT20261211-1509', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Walkin tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-1509', '{\"bookingId\":\"ob-261211144803-cf145c\",\"bookingCode\":\"BMT20261211-1509\"}', '2026-12-11 14:48:03'),
('nt-261211144803-ba0d41', 4, 'Đơn tại quầy mới #BMT20261211-1509', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Walkin tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-1509', '{\"bookingId\":\"ob-261211144803-cf145c\",\"bookingCode\":\"BMT20261211-1509\"}', '2026-12-11 14:48:03'),
('nt-261211144804-3e35ff', 8, 'Sân mới vừa được thêm: QA24H San Moi', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-7c51d575', '{\"kind\":\"court_new\",\"courtId\":\"oc-7c51d575\"}', '2026-12-11 14:48:04'),
('nt-261211144804-a05739', 1, 'Sân mới vừa được thêm: QA24H San Moi', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-7c51d575', '{\"kind\":\"court_new\",\"courtId\":\"oc-7c51d575\"}', '2026-12-11 14:48:04'),
('nt-261211144812-20d53f', 8, 'Hồ sơ đăng ký chủ sân mới: QA24H San Tu Choi', 'QA24H Reject đăng ký cơ sở (1 sân) tại 100 Le Duan, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144812-5fe083', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144812-5fe083\"}', '2026-12-11 14:48:12'),
('nt-261211144812-97321f', 1, 'Hồ sơ đăng ký chủ sân mới: QA24H San Tu Choi', 'QA24H Reject đăng ký cơ sở (1 sân) tại 100 Le Duan, BMT.', 'system', 'admin', '/quan-tri?tab=accounts&sub=owners', 0, 'adm_or:or-261211144812-5fe083', '{\"kind\":\"owner_request\",\"requestId\":\"or-261211144812-5fe083\"}', '2026-12-11 14:48:12'),
('nt-261211144850-653a57', 1, 'Đơn đặt sân mới #BMT20261211-9005', 'QA24H S7Probe vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 30/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9005', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144850-3a3721\",\"bookingCode\":\"BMT20261211-9005\"}', '2026-12-11 14:48:50'),
('nt-261211144850-d380c8', 4, 'Đơn đặt sân mới #BMT20261211-9005', 'QA24H S7Probe vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 30/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9005', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144850-3a3721\",\"bookingCode\":\"BMT20261211-9005\"}', '2026-12-11 14:48:50'),
('nt-261211144850-e65b60', 2, 'Đơn đặt sân mới #BMT20261211-9005 chờ duyệt', 'QA24H S7Probe đặt Sân bóng BMT Arena lúc 18:00 ngày 30/12/2026 (615.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-9005', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144850-3a3721\",\"bookingCode\":\"BMT20261211-9005\"}', '2026-12-11 14:48:50'),
('nt-261211144850-e8ee67', 8, 'Đơn đặt sân mới #BMT20261211-9005', 'QA24H S7Probe vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 30/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-9005', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144850-3a3721\",\"bookingCode\":\"BMT20261211-9005\"}', '2026-12-11 14:48:50'),
('nt-261211144929-167990', 4, 'Đơn đặt sân mới #BMT20261211-3136', 'QA24H Hold15 vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3136', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144929-27af8f\",\"bookingCode\":\"BMT20261211-3136\"}', '2026-12-11 14:49:29'),
('nt-261211144929-8012ff', 1, 'Đơn đặt sân mới #BMT20261211-3136', 'QA24H Hold15 vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3136', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144929-27af8f\",\"bookingCode\":\"BMT20261211-3136\"}', '2026-12-11 14:49:29'),
('nt-261211144929-8bc4b4', 8, 'Đơn đặt sân mới #BMT20261211-3136', 'QA24H Hold15 vừa đặt Sân bóng BMT Arena lúc 08:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3136', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144929-27af8f\",\"bookingCode\":\"BMT20261211-3136\"}', '2026-12-11 14:49:29');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `body`, `type`, `role_scope`, `link`, `is_read`, `dedup_key`, `meta`, `created_at`) VALUES
('nt-261211144929-b9267d', 2, 'Đơn đặt sân mới #BMT20261211-3136 chờ duyệt', 'QA24H Hold15 đặt Sân bóng BMT Arena lúc 08:00 ngày 30/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3136', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144929-27af8f\",\"bookingCode\":\"BMT20261211-3136\"}', '2026-12-11 14:49:29'),
('nt-261211144930-72c2ea', 8, 'Đơn đặt sân mới #BMT20261211-4597', 'QA24H ApClash vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4597', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144930-9504e1\",\"bookingCode\":\"BMT20261211-4597\"}', '2026-12-11 14:49:30'),
('nt-261211144930-a246b0', 2, 'Đơn đặt sân mới #BMT20261211-4597 chờ duyệt', 'QA24H ApClash đặt Sân bóng BMT Arena lúc 09:00 ngày 30/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-4597', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144930-9504e1\",\"bookingCode\":\"BMT20261211-4597\"}', '2026-12-11 14:49:30'),
('nt-261211144930-dcdce3', 1, 'Đơn đặt sân mới #BMT20261211-4597', 'QA24H ApClash vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4597', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144930-9504e1\",\"bookingCode\":\"BMT20261211-4597\"}', '2026-12-11 14:49:30'),
('nt-261211144930-ff0c47', 4, 'Đơn đặt sân mới #BMT20261211-4597', 'QA24H ApClash vừa đặt Sân bóng BMT Arena lúc 09:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-4597', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144930-9504e1\",\"bookingCode\":\"BMT20261211-4597\"}', '2026-12-11 14:49:30'),
('nt-261211144931-11213d', 1, 'Sân mới vừa được thêm: QA24H San Moi', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-31824971', '{\"kind\":\"court_new\",\"courtId\":\"oc-31824971\"}', '2026-12-11 14:49:31'),
('nt-261211144931-353f8a', 8, 'Đơn tại quầy mới #BMT20261211-5747', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Resch tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-5747', '{\"bookingId\":\"ob-261211144931-0fd366\",\"bookingCode\":\"BMT20261211-5747\"}', '2026-12-11 14:49:31'),
('nt-261211144931-3cb336', 8, 'Sân mới vừa được thêm: QA24H San Moi', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-31824971', '{\"kind\":\"court_new\",\"courtId\":\"oc-31824971\"}', '2026-12-11 14:49:31'),
('nt-261211144931-8fcb26', 1, 'Đơn tại quầy mới #BMT20261211-5747', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Resch tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-5747', '{\"bookingId\":\"ob-261211144931-0fd366\",\"bookingCode\":\"BMT20261211-5747\"}', '2026-12-11 14:49:31'),
('nt-261211144931-fe0b5e', 4, 'Đơn tại quầy mới #BMT20261211-5747', 'Trần Quốc Hưng vừa tạo đơn cho QA24H Resch tại Sân bóng BMT Arena (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_counter:BMT20261211-5747', '{\"bookingId\":\"ob-261211144931-0fd366\",\"bookingCode\":\"BMT20261211-5747\"}', '2026-12-11 14:49:31'),
('nt-261211144933-27bb4c', 8, 'Đơn đặt sân mới #BMT20261211-2480', 'QA24H RefundAdd vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2480', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144933-539b06\",\"bookingCode\":\"BMT20261211-2480\"}', '2026-12-11 14:49:33'),
('nt-261211144933-28b9b4', 2, 'Đơn đặt sân mới #BMT20261211-2480 chờ duyệt', 'QA24H RefundAdd đặt Sân bóng BMT Arena lúc 14:00 ngày 30/12/2026 (180.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-2480', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144933-539b06\",\"bookingCode\":\"BMT20261211-2480\"}', '2026-12-11 14:49:33'),
('nt-261211144933-7518f3', 4, 'Đơn đặt sân mới #BMT20261211-2480', 'QA24H RefundAdd vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2480', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144933-539b06\",\"bookingCode\":\"BMT20261211-2480\"}', '2026-12-11 14:49:33'),
('nt-261211144933-d22fd2', 1, 'Đơn đặt sân mới #BMT20261211-2480', 'QA24H RefundAdd vừa đặt Sân bóng BMT Arena lúc 14:00 ngày 30/12/2026 (180.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-2480', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144933-539b06\",\"bookingCode\":\"BMT20261211-2480\"}', '2026-12-11 14:49:33'),
('nt-261211144953-48fe6f', 2, 'Đã gửi yêu cầu đặt sân #BMT20261211-3110', 'Đơn tại Sân bóng BMT Arena ngày 31/12/2026 (18:00) đang chờ chủ sân xác nhận.', 'booking', 'customer', '/don-dat-san/BMT20261211-3110', 0, 'cust_new:BMT20261211-3110', '{\"kind\":\"booking_created\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:49:53'),
('nt-261211144953-55ca93', 4, 'Đơn đặt sân mới #BMT20261211-3110', 'QA24H S7Final vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 31/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3110', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:49:53'),
('nt-261211144953-982d41', 2, 'Đơn đặt sân mới #BMT20261211-3110 chờ duyệt', 'QA24H S7Final đặt Sân bóng BMT Arena lúc 18:00 ngày 31/12/2026 (615.000đ).', 'booking', 'owner', '/chu-san?tab=bookings', 0, 'ow_new:BMT20261211-3110', '{\"ownerPref\":\"new_booking\",\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:49:53'),
('nt-261211144953-a66c6f', 8, 'Đơn đặt sân mới #BMT20261211-3110', 'QA24H S7Final vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 31/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3110', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:49:53'),
('nt-261211144953-b328c5', 1, 'Sân mới vừa được thêm: QA24H San Final', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-3cc9ed79', '{\"kind\":\"court_new\",\"courtId\":\"oc-3cc9ed79\"}', '2026-12-11 14:49:53'),
('nt-261211144953-c535d2', 1, 'Đơn đặt sân mới #BMT20261211-3110', 'QA24H S7Final vừa đặt Sân bóng BMT Arena lúc 18:00 ngày 31/12/2026 (615.000đ).', 'booking', 'admin', '/quan-tri?tab=bookings', 0, 'adm_new:BMT20261211-3110', '{\"kind\":\"new_booking\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:49:53'),
('nt-261211144953-f4d677', 8, 'Sân mới vừa được thêm: QA24H San Final', 'Trần Quốc Hưng vừa đăng ký sân mới tại .', 'system', 'admin', '/quan-tri?tab=courts', 0, 'adm_court_new:oc-3cc9ed79', '{\"kind\":\"court_new\",\"courtId\":\"oc-3cc9ed79\"}', '2026-12-11 14:49:53'),
('nt-261211145010-871592', 2, 'Đơn #BMT20261211-3110 đã được đổi giờ chơi', 'Lịch mới: 31/12/2026 (19:00) tại Sân bóng BMT Arena.', 'booking', 'customer', '/don-dat-san/BMT20261211-3110', 0, NULL, '{\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\"}', '2026-12-11 14:50:10'),
('nt-261211145010-eda0eb', 2, 'Còn 15 phút chuyển cọc đơn #BMT20261211-3110!', 'Chủ sân đã duyệt đơn tại Sân bóng BMT Arena (Sân 7 người - Có mái che - Theo buổi). Vui lòng chuyển 185.000đ trước 15:05:10 để giữ chỗ.', 'payment', 'customer', '/don-dat-san/BMT20261211-3110', 0, 'hold_active:BMT20261211-3110:2026-12-11 15:05:10', '{\"kind\":\"hold_5m\",\"bookingId\":\"cb-261211144953-ba0100\",\"bookingCode\":\"BMT20261211-3110\",\"holdExpiresAt\":\"2026-12-11T15:05:10+07:00\",\"depositAmount\":185000}', '2026-12-11 14:50:10'),
('nt-261211174502-981712', 41, 'Chúc mừng trúng Tặng 30 phút chơi thêm (THEM30P)!', 'Phần thưởng từ Vòng quay ưu đãi đã được lưu vào Ví voucher và sẵn sàng áp dụng khi đặt sân.', 'promo', 'customer', '/tai-khoan?tab=vouchers', 0, 'wheel_spin:ws-261211174458-22599f', '{\"voucherCode\":\"THEM30P\"}', '2026-12-11 17:45:02');

-- --------------------------------------------------------

--
-- Table structure for table `owner_activity_logs`
--

CREATE TABLE `owner_activity_logs` (
  `id` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` int NOT NULL,
  `actor_type` enum('owner','staff','system','customer') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'owner',
  `actor_id` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `actor_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_role` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `module` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'bookings',
  `action` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_id` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `target_label` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `detail` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `level` enum('info','success','warning','danger') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'info',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `owner_activity_logs`
--

INSERT INTO `owner_activity_logs` (`id`, `owner_id`, `actor_type`, `actor_id`, `actor_name`, `actor_role`, `module`, `action`, `target_id`, `target_label`, `detail`, `level`, `ip_address`, `created_at`) VALUES
('log-261211144756-214dbd', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-27 · 08:00', 'info', '127.0.0.1', '2026-12-11 14:47:56'),
('log-261211144756-d63128', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-27 · 05:00, 06:00, 07:00, 08:00, 09:00, 10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00, 21:00, 22:00', 'info', '127.0.0.1', '2026-12-11 14:47:56'),
('log-261211144804-06f76a', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-25 · 16:00', 'info', '127.0.0.1', '2026-12-11 14:48:04'),
('log-261211144805-a860b6', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-25 · 05:00, 06:00, 07:00, 08:00, 09:00, 10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00, 21:00, 22:00', 'info', '127.0.0.1', '2026-12-11 14:48:05'),
('log-261211144806-136918', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'promotions', 'Tạm dừng khuyến mãi', NULL, '', '', 'warning', '127.0.0.1', '2026-12-11 14:48:06'),
('log-261211144806-7e1ba6', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'promotions', 'Xóa mã khuyến mãi', NULL, '', '', 'danger', '127.0.0.1', '2026-12-11 14:48:06'),
('log-261211144930-56d770', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-30 · 09:00', 'warning', '127.0.0.1', '2026-12-11 14:49:30'),
('log-261211144930-863d3a', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-30 · 09:00', 'info', '127.0.0.1', '2026-12-11 14:49:30'),
('log-261211144932-b6241a', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Mở khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-25 · 16:00', 'info', '127.0.0.1', '2026-12-11 14:49:32'),
('log-261211144932-d5d4ef', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'promotions', 'Tạm dừng khuyến mãi', NULL, '', '', 'warning', '127.0.0.1', '2026-12-11 14:49:32'),
('log-261211144932-f3ab55', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'courts', 'Khóa khung giờ sân', 'c01', 'Sân bóng BMT Arena', '2026-12-25 · 16:00', 'warning', '127.0.0.1', '2026-12-11 14:49:32'),
('log-261211144933-4794d4', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'promotions', 'Xóa mã khuyến mãi', NULL, '', '', 'danger', '127.0.0.1', '2026-12-11 14:49:33'),
('log-261211145026-d77b3b', 2, 'owner', '2', 'Trần Quốc Hưng', 'Chủ sân', 'promotions', 'Tạm dừng khuyến mãi', 'promo-261211144953-b8a7a7', 'promo-261211144953-b8a7a7', '', 'warning', '127.0.0.1', '2026-12-11 14:50:26');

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

--
-- Dumping data for table `owner_requests`
--

INSERT INTO `owner_requests` (`id`, `user_id`, `business_name`, `contact_name`, `phone`, `email`, `address`, `sports`, `court_count`, `note`, `images`, `status`, `admin_note`, `reviewed_by`, `reviewed_at`, `created_at`) VALUES
('or-261113162435-8d1b5a', 7, 'Sân bóng đá Điện Biên', 'Nguyễn Văn A', '0323456789', 'abc@gmail.com', '241 hà huy tập', 'football', 1, '', NULL, 'approved', '', 'Quản trị viên BMT', '2026-11-13 16:25:14', '2026-11-13 16:24:35'),
('or-261113162543-5310af', 3, 'Sân bóng đá Điện Biên', 'Nguyễn Minh Quân', '0912345678', 'khach@bmt24h.vn', '241 hà huy tập', 'football', 1, '', NULL, 'approved', '', 'Quản trị viên BMT', '2026-11-13 16:25:55', '2026-11-13 16:25:43'),
('or-261207143716-23bbba', 14, 'Sân bóng đá An Định', 'Nguyễn Trần Định An', '0326156044', 'dinhan27107@gmail.com', '9 Lý Tự Trọng', 'football', 1, '', NULL, 'approved', '', 'Quản trị viên BMT', '2026-12-07 14:37:52', '2026-12-07 14:37:16');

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
('sv-bib', 2, 'Thuê áo bib', 'rental', 'football', NULL, 'bộ', 30000, 39, 1, '[{\"name\":\"Màu sắc\",\"options\":[\"Cam\",\"Xanh neon\",\"Đỏ\"]},{\"name\":\"Kích cỡ\",\"options\":[\"L (Dưới 70kg)\",\"XL (Trên 70kg)\"]}]', 1, 1, 1, 4),
('sv-racket', 2, 'Thuê vợt cầu lông', 'rental', 'badminton', NULL, 'cây', 25000, 8, 1, '[{\"name\":\"Dòng vợt\",\"options\":[\"Yonex Nanoray\",\"Lining Windstorm\"]},{\"name\":\"Độ căng cước\",\"options\":[\"10.5 kg\",\"11.0 kg\"]}]', 1, 1, 1, 5),
('sv-revive', 2, 'Revive chanh muối', 'drink', 'all', NULL, 'chai', 15000, 96, 1, '[{\"name\":\"Quy cách & Nhiệt độ\",\"options\":[\"Chai 500ml (Ướp lạnh)\",\"Chai 500ml (Nhiệt độ phòng)\",\"Lốc 6 chai (Ướp lạnh)\"]}]', 1, 1, 1, 1),
('sv-shuttle', 2, 'Hộp cầu lông (12 quả)', 'other', 'badminton', NULL, 'hộp', 65000, 15, 0, NULL, 1, 1, 1, 6),
('sv-water', 2, 'Nước suối Aquafina 500ml', 'drink', 'all', NULL, 'chai', 10000, 118, 1, '[{\"name\":\"Quy cách & Nhiệt độ\",\"options\":[\"Chai 500ml (Ướp lạnh)\",\"Chai 500ml (Nhiệt độ phòng)\",\"Chai lớn 1.5L (Ướp lạnh)\"]}]', 1, 1, 1, 0);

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
(2, 30, 4, 15, 0, 'Khách đến trước 10 phút để nhận sân. Hủy trước 4 giờ hoàn 100% cọc.', 1, 1, 1, NULL, 1, 1, 1, 'Vietcombank', '0231000688999', 'TRAN QUOC HUNG', '2026-12-04 14:38:48');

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
('st-01', 2, NULL, 'Nguyễn Văn Tài', '0935 111 222', 'tai.nv@hungsport.vn', '$2y$10$WDOt.9ErHNHVUJMQHd/pc.h4kRjdDpU7L6vrHCWnOCrZV2A7Iz6SS', 'Quản lý ca tối', '[\"bookings\",\"services\",\"payments\"]', 'active', '2026-11-18 19:53:53'),
('st-02', 2, NULL, 'Lê Thị Ngọc', '0935 333 444', 'ngoc.lt@hungsport.vn', '$2y$10$WDOt.9ErHNHVUJMQHd/pc.h4kRjdDpU7L6vrHCWnOCrZV2A7Iz6SS', 'Lễ tân & thu ngân', '[\"bookings\",\"services\"]', 'active', '2026-11-18 19:53:53');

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
('po-01', 2, 'Hưng Sport BMT', 'Tháng 11/2026', 4850000, 5, 242500, 4607500, 'pending', 'Đối soát doanh thu đặt sân online kỳ hiện tại', NULL, '2026-11-18 19:53:53'),
('po-02', 5, 'Lộc Sport', 'Tháng 11/2026', 2100000, 5, 105000, 1995000, 'transferred', 'Đã chuyển khoản đợt 1 qua VietQR', NULL, '2026-11-18 19:53:53');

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
('pm-261124214315-ed6bcf', 2, '', 'LIMITCD126', 'Test Quantity Countdown', 'Mô tả test', 'amount', 20000, NULL, 100000, '2026-11-24', '2026-12-01', NULL, '', '', 2, 24, 'active', '2026-11-24 21:43:15', '2026-11-24 21:43:15'),
('promo-261124204346-4bec97', 2, 'Hưng Sport BMT', 'TANG20K', 'Giảm giá cuối tuần', 'Giảm 20k cho đơn đặt sân từ 100k', 'amount', 20000, NULL, 100000, '2026-11-24', '2026-12-24', '[6,7]', '', '', 50, 24, 'active', '2026-11-24 20:43:46', '2026-11-24 20:43:57'),
('promo-seed-1', 2, 'Hưng Sport BMT', 'GIOVANG', 'Giờ vàng buổi sáng', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00.', 'percent', 20, 60000, 100000, '2026-10-30', '2026-12-29', '[1,2,3,4,5]', '05:00', '15:00', 200, 24, 'active', '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('promo-seed-2', 2, 'Hưng Sport BMT', 'BMT30K', 'Giảm 30K cho đơn từ 300K', 'Áp dụng mọi khung giờ, mọi ngày trong tuần.', 'amount', 30000, NULL, 300000, '2026-11-04', '2026-12-04', '[]', '', '', 100, 24, 'active', '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('promo-seed-3', 5, 'Lộc Sport', 'CUOITUAN', 'Cuối tuần sôi động', 'Giảm 10% cho đơn đặt Thứ Bảy, Chủ Nhật.', 'percent', 10, 50000, 0, '2026-11-06', '2027-01-08', '[6,7]', '', '', NULL, 24, 'active', '2026-11-09 17:48:57', '2026-11-09 17:48:57'),
('promo-seed-4', NULL, 'Hệ thống BMT 24H', 'CHAOMUNG', 'Chào mừng thành viên mới', 'Giảm 15% cho lần đặt sân đầu tiên.', 'percent', 15, 40000, 0, '2026-11-14', '2027-02-07', '[]', '', '', 500, 24, 'active', '2026-11-09 17:48:57', '2026-11-09 17:48:57');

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
('rec-01', 'c01', 'Sân bóng BMT Arena', 2, 3, 'Nguyễn Minh Quân', '0912 345 678', '[2,5]', '18:00', 120, '2026-11-18', '2027-01-17', 440000, 'active', 'Đội FC Ea Tam đá cố định tối Thứ 3 & Thứ 6 hằng tuần.', '2026-11-18 19:53:53'),
('rec-02', 'c10', 'Cầu lông Victory BMT', 2, 3, 'Nguyễn Minh Quân', '0912 345 678', '[3,6]', '19:00', 60, '2026-11-18', '2027-01-17', 130000, 'active', 'Nhóm cầu lông Phố Núi đánh tối Thứ 4 & Thứ 7.', '2026-11-18 19:53:53');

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
  `qr_image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `refunds`
--

INSERT INTO `refunds` (`id`, `owner_id`, `booking_code`, `customer_name`, `court_name`, `amount`, `method`, `status`, `bank_bin`, `bank_name`, `bank_account`, `bank_holder`, `qr_image`, `note`, `completed_at`, `created_at`) VALUES
('rf-261125162932-87f55f', 2, 'BMT20261116-6119', 'Nguyễn Minh Quân', 'Sân bóng Thắng Lợi', 60000, 'vietqr', 'completed', NULL, NULL, NULL, NULL, NULL, '', NULL, '2026-11-25 16:29:32');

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
('rp-seed-1', 'review', 'rv-seed-07', 'Đánh giá của Phan Gia Bảo – Cầu lông Hòa Thắng Arena', 'Chủ sân Hòa Thắng Arena', '0905 000 111', 'Nội dung quảng cáo', 'Đánh giá chứa số điện thoại bán hàng, không liên quan tới sân.', 'high', 'resolved', '', NULL, '2026-11-07 17:48:57', '2026-11-09 17:48:57'),
('rp-seed-2', 'court', 'c02', 'Sân bóng FC Đắk Lắk', 'Đỗ Quang Huy', 'huy.do@gmail.com', 'Thông tin giá chưa đúng', 'Giá niêm yết sân 7 trên web thấp hơn giá thu thực tế 30.000đ.', 'medium', 'reviewing', '', NULL, '2026-11-08 17:48:57', '2026-11-22 20:17:07'),
('rp-seed-3', 'booking', 'BMT20261103-174', 'Đơn BMT20261103-174', 'Nguyễn Văn Tâm', '0977 123 456', 'Không được hoàn cọc', 'Đơn đã hủy trước 6 tiếng nhưng chưa nhận lại tiền cọc.', 'high', 'reviewing', '', NULL, '2026-11-09 12:48:57', '2026-11-09 17:48:57'),
('rp-seed-4', 'account', '5', 'Tài khoản Lộc Sport', 'Khách ẩn danh', 'Chưa cung cấp', 'Chủ sân phản hồi thiếu lịch sự', 'Nhắn tin hỏi giá nhưng bị trả lời cộc lốc.', 'low', 'reviewing', '', NULL, '2026-11-06 17:48:57', '2026-11-22 20:17:25');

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
('rv-seed-01', 'cb-b04', 'BMT20261030-204', 'c06', 'Nguyễn Minh Quân', 'Lượt chơi đã hoàn thành', 5, 'Sân cỏ mới, đèn sáng đều, chủ sân hỗ trợ nhiệt tình. Sẽ quay lại cùng đội!', '[\"Mặt sân tốt\", \"Đèn sáng\", \"Nhân viên thân thiện\"]', 'Cảm ơn anh Quân và cả đội, hẹn gặp lại các anh tuần sau nhé!', '2026-11-03 17:48:57', 'approved', '', '', '2026-11-02 17:48:57'),
('rv-seed-02', 'cb-b05', 'BMT20261022-119', 'c07', 'Nguyễn Minh Quân', 'Lượt chơi đã hoàn thành', 4, 'Nhà thi đấu rộng, thảm tốt, giờ cao điểm hơi đông nhưng vẫn ổn.', '[\"Sạch sẽ\", \"Thảm đẹp\"]', NULL, NULL, 'approved', '', '', '2026-10-25 17:48:57'),
('rv-seed-03', NULL, NULL, 'c01', 'Trần Thanh Tùng', 'Khách ghé sân', 5, 'Đá tối thứ 6 rất thích, mặt cỏ êm chân, bãi xe rộng rãi.', '[\"Mặt sân tốt\", \"Bãi xe rộng\"]', 'Cảm ơn anh Tùng đã ủng hộ BMT Arena!', '2026-11-07 17:48:57', 'approved', '', '', '2026-11-06 17:48:57'),
('rv-seed-04', NULL, NULL, 'c01', 'Lê Hoàng Phúc', 'Khách ghé sân', 4, 'Giá hợp lý, chỉ mong căng tin có thêm nước điện giải.', '[\"Giá hợp lý\"]', NULL, NULL, 'approved', '', '', '2026-10-31 17:48:57'),
('rv-seed-05', NULL, NULL, 'c10', 'Võ Ngọc Anh', 'Khách ghé sân', 5, 'Sân VIP có điều hòa, trần cao, đánh rất đã. Đặt online nhanh gọn.', '[\"Có điều hòa\", \"Đặt nhanh\"]', NULL, NULL, 'approved', '', '', '2026-11-05 17:48:57'),
('rv-seed-06', NULL, NULL, 'c02', 'Đỗ Quang Huy', 'Khách ghé sân', 3, 'Mặt sân ổn nhưng hôm mình đá đèn một trụ bị yếu.', '[\"Mặt sân tốt\"]', NULL, NULL, 'approved', '', '', '2026-10-28 17:48:57'),
('rv-seed-07', NULL, NULL, 'c12', 'Phan Gia Bảo', 'Khách ghé sân', 2, 'Spam quảng cáo bán giày tại zalo 09xx...', '[]', NULL, NULL, 'hidden', 'Nội dung quảng cáo, vi phạm quy định', '', '2026-11-07 17:48:57');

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
('sv-ball-v1', 'sv-ball', 2, 'BALL-S4', 'Bóng số 4 (Sân 5 người)', '{\"Loại bóng\":\"Bóng số 4 (Sân 5 người)\"}', 20000, 8, 1, 12, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-ball-v2', 'sv-ball', 2, 'BALL-S5', 'Bóng số 5 (Sân 7 & 11 người)', '{\"Loại bóng\":\"Bóng số 5 (Sân 7 & 11 người)\"}', 30000, 6, 1, 13, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-bib-v1', 'sv-bib', 2, 'BIB-CAM-L', 'Màu Cam · Size L', '{\"Màu sắc\":\"Cam\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 0, 1, 1, '2026-11-20 12:29:11', '2026-11-22 19:15:25'),
('sv-bib-v2', 'sv-bib', 2, 'BIB-CAM-XL', 'Màu Cam · Size XL', '{\"Màu sắc\":\"Cam\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 7, 1, 2, '2026-11-20 12:29:11', '2026-11-25 16:39:10'),
('sv-bib-v3', 'sv-bib', 2, 'BIB-XANH-L', 'Màu Xanh neon · Size L', '{\"Màu sắc\":\"Xanh neon\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 3, 1, 3, '2026-11-20 12:29:11', '2026-11-22 19:15:25'),
('sv-bib-v4', 'sv-bib', 2, 'BIB-XANH-XL', 'Màu Xanh neon · Size XL', '{\"Màu sắc\":\"Xanh neon\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 10, 1, 4, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-bib-v5', 'sv-bib', 2, 'BIB-DO-L', 'Màu Đỏ · Size L', '{\"Màu sắc\":\"Đỏ\",\"Kích cỡ\":\"L (Dưới 70kg)\"}', 30000, 10, 1, 5, '2026-11-20 13:06:32', '2026-11-20 13:06:32'),
('sv-bib-v6', 'sv-bib', 2, 'BIB-DO-XL', 'Màu Đỏ · Size XL', '{\"Màu sắc\":\"Đỏ\",\"Kích cỡ\":\"XL (Trên 70kg)\"}', 30000, 10, 1, 6, '2026-11-20 13:06:32', '2026-11-20 13:06:32'),
('sv-racket-v1', 'sv-racket', 2, 'VOT-YN-105', 'Yonex Nanoray · 10.5 kg', '{\"Dòng vợt\":\"Yonex Nanoray\",\"Độ căng cước\":\"10.5 kg\"}', 25000, 6, 1, 5, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-racket-v2', 'sv-racket', 2, 'VOT-YN-110', 'Yonex Nanoray · 11.0 kg', '{\"Dòng vợt\":\"Yonex Nanoray\",\"Độ căng cước\":\"11.0 kg\"}', 30000, 4, 1, 6, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-racket-v3', 'sv-racket', 2, 'VOT-LN-105', 'Lining Windstorm · 10.5 kg', '{\"Dòng vợt\":\"Lining Windstorm\",\"Độ căng cước\":\"10.5 kg\"}', 25000, 5, 1, 7, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-racket-v4', 'sv-racket', 2, 'VOT-LN-110', 'Lining Windstorm · 11.0 kg', '{\"Dòng vợt\":\"Lining Windstorm\",\"Độ căng cước\":\"11.0 kg\"}', 30000, 5, 1, 8, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-water-v1', 'sv-water', 2, 'AQ-500-COLD', 'Chai 500ml · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Ướp lạnh)\"}', 10000, 58, 1, 9, '2026-11-20 12:29:11', '2026-11-22 19:15:25'),
('sv-water-v2', 'sv-water', 2, 'AQ-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Nhiệt độ phòng)\"}', 10000, 40, 1, 10, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('sv-water-v3', 'sv-water', 2, 'AQ-1500-COLD', 'Chai lớn 1.5L · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai lớn 1.5L (Ướp lạnh)\"}', 20000, 20, 1, 11, '2026-11-20 12:29:11', '2026-11-20 12:29:11'),
('svvar-revive-cold', 'sv-revive', 2, 'REV-500-COLD', 'Chai 500ml · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Ướp lạnh)\"}', 15000, 50, 1, 1, '2026-12-05 14:15:42', '2026-12-05 14:15:42'),
('svvar-revive-pack', 'sv-revive', 2, 'REV-PACK-6', 'Lốc 6 chai · Ướp lạnh', '{\"Quy cách & Nhiệt độ\":\"Lốc 6 chai (Ướp lạnh)\"}', 80000, 10, 1, 3, '2026-12-05 14:15:42', '2026-12-05 14:15:42'),
('svvar-revive-room', 'sv-revive', 2, 'REV-500-ROOM', 'Chai 500ml · Nhiệt độ phòng', '{\"Quy cách & Nhiệt độ\":\"Chai 500ml (Nhiệt độ phòng)\"}', 15000, 36, 1, 2, '2026-12-05 14:15:42', '2026-12-05 14:15:42');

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
('ai_api_key', '', '2026-11-20 14:25:26'),
('ai_enabled', '1', '2026-11-20 14:25:02'),
('mail_admin_copy_all', '1', '2026-12-07 17:15:10'),
('mail_admin_notify', 'datsanbmt24h@gmail.com', '2026-12-07 17:15:10'),
('mail_enabled', '1', '2026-12-07 16:59:18'),
('migrated_hold_15m', '1', '2026-12-04 14:38:48'),
('site_name', 'Đặt Sân BMT 24H', '2026-12-11 14:48:49'),
('smtp_from_name', 'Đặt Sân BMT 24H', '2026-12-07 16:59:18'),
('smtp_host', 'smtp.gmail.com', '2026-12-07 16:59:18'),
('smtp_pass', 'icdqdkspiyqslhpp', '2026-12-07 16:59:18'),
('smtp_port', '587', '2026-12-07 16:59:18'),
('smtp_user', 'datsanbmt24h@gmail.com', '2026-12-07 16:59:18');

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
(1, 'admin@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Quản trị viên BMT', '0262 399 8888', 'TP. Buôn Ma Thuột', 'admin', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-01-01 08:00:00', '2026-12-05 18:02:15'),
(2, 'chusan@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Trần Quốc Hưng', '0935 771 246', '58 Nguyễn Tất Thành, P. Tân An, TP. Buôn Ma Thuột', 'owner', 'Hưng Sport BMT', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-01-12 09:00:00', '2026-12-05 18:02:15'),
(3, 'khach@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Nguyễn Minh Quân', '0912 345 678', '45 Lê Duẩn, P. Tân Lợi, TP. Buôn Ma Thuột', 'owner', 'Sân bóng đá Điện Biên', 'active', NULL, NULL, '', NULL, '[\"san-bong-bmt-arena\", \"cau-long-victory-bmt\"]', NULL, NULL, '2025-03-18 10:00:00', '2026-12-05 18:02:15'),
(4, 'kiemduyet@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Lê Thu Hà', '0905 112 233', 'TP. Buôn Ma Thuột', 'admin', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-06-02 10:00:00', '2026-12-05 18:02:15'),
(5, 'chusan2@bmt24h.vn', '$2y$10$a3MJzgR2ejrgmG2riBVNnuGQXDBMHKxEXoMGOguS2wgJHSnqjU3kW', 'Phạm Văn Lộc', '0918 556 778', 'P. Tân An, TP. Buôn Ma Thuột', 'owner', 'Lộc Sport', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2025-04-20 10:00:00', '2026-12-05 18:02:15'),
(6, 'vunamphi1202@gmail.com', '$2y$10$6uIgp5PmDkXNR.xryD9xwuZVHQDK2PUZ7kmZqoC.1I5H5VM65SgIK', 'Nguyễn Văn A', '0123456789', '', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-11-09 17:55:56', '2026-12-11 14:41:32'),
(7, 'abc@gmail.com', '$2y$10$t3xKFJgjXmX9pFgX25rpwuerdOZwxr6jfnDvJi4EaHQdAfQupTgNm', 'Nguyễn Văn A', '0323456789', '241 hà huy tập', 'owner', 'Sân bóng đá Điện Biên', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-11-13 16:24:35', '2026-12-05 18:02:15'),
(8, 'admin@gmail.com', '$2y$10$731HSt3el2BDhI1VYLdqPuj2SXFUmaqQHTF..S31KPoxMbYgXa1lG', 'admin', '0123456789', '', 'admin', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-11-30 16:30:32', '2026-12-05 18:02:15'),
(12, 'anntdpk04535@gmail.com', '$2y$10$a46m8pCPscyi48xgLT8uie1K2uCl/dM5o8D3gAO92Up8gZvBaGgIC', 'An Nguyễn', '', '', 'customer', '', 'active', 'google', '113804615063902846844', 'https://lh3.googleusercontent.com/a/ACg8ocIPNXSbbK5nUSTxHc6oJeUmJ0cocYTVWbw9BsMhoADojpyH5qA=s96-c', NULL, '[]', NULL, NULL, '2026-11-30 17:32:11', '2026-11-30 17:32:11'),
(14, 'dinhan27107@gmail.com', '$2y$10$D9uT0T5LwCF3W2GHiTcCMucoVV/BfVs79Ii8WEvhu.2VSDw2SWJwG', 'Nguyễn Trần Định An', '0326156044', '9 Lý Tự Trọng', 'owner', 'Sân bóng đá An Định', 'active', 'facebook', '994464123365378', 'https://platform-lookaside.fbsbx.com/platform/profilepic/?asid=994464123365378&height=200&width=200&ext=1798627170&hash=Afuk14WI2bbRIAe8UTWDmh0p', NULL, '[]', NULL, NULL, '2026-11-30 17:39:35', '2026-12-09 16:30:43'),
(19, 'ashjbfshja@nsgej.v', '$2y$10$onwaz3Swz8mTsfj29VXcdeKVOTyQjHPempdLSzH9XxkwJqRRnfsmW', 'Nguyễn Văn A', '0323456789', '', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-12-04 18:01:31', '2026-12-04 18:01:31'),
(20, 'ntda27107@gmail.com', '$2y$10$aqJJVOCzeM2uWxcASUiFQuOxyWlJBtb/TJ9SNwuuR4b9.K2xVoXUm', 'an', '0123456789', '', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-12-05 16:36:13', '2026-12-05 16:36:13'),
(24, 'fbgame27107@gmail.com', '$2y$10$QTpUeqzoHy0Shm9Npdx0IOKXpRR1SF5Lj/VGtFj.xzSIIvtlGG6lS', 'Tổ 2 12A2', '', '', 'customer', '', 'active', 'google', '117251273309361147960', 'https://lh3.googleusercontent.com/a/ACg8ocIlTYcKN-DuhEpnFzlQdY3dGDaM4xCm1y1Bl2bkEImpP4EZuf0=s96-c', NULL, '[]', NULL, NULL, '2026-12-09 16:28:59', '2026-12-09 16:28:59'),
(25, 'ntdaspcell@gmail.com', '$2y$10$xHGTM1CQNr1BA1Vzr5fI2OzlRvnGXVmESeeC..JJWo7HiS1DNQ.eG', 'Cường Super', '', '', 'customer', '', 'active', 'google', '117228737476119393120', 'https://lh3.googleusercontent.com/a/ACg8ocIjy3wkPAzyCZiO8-j435J5c9T68b7ouKYNgbQXj-vsv7bDlw=s96-c', NULL, '[]', NULL, NULL, '2026-12-09 16:36:00', '2026-12-09 16:36:00'),
(41, 'abcd@gmail.com', '$2y$10$YWcyB5CdldKNkQHhQaVItOT5bwTkyjUjTTMroibV.wWv.ba2EwOVy', 'bqewfabaedf', '0123456785', '', 'customer', '', 'active', NULL, NULL, '', NULL, '[]', NULL, NULL, '2026-12-11 17:44:52', '2026-12-11 17:44:52');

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
('uv-01', 3, 'BMT10', 'Giảm 10% khung giờ sáng – chiều', 'Áp dụng cho đơn đặt sân từ 150.000đ trên toàn hệ thống.', 'percent', 10, 150000, 'promo', 'available', '2026-12-18 00:00:00', '2026-11-18 19:53:53'),
('uv-02', 3, 'VONGQUAY20K', 'Voucher 20.000đ từ Vòng quay ưu đãi', 'Quà tặng thành viên Đặt Sân BMT 24H, dùng cho mọi sân.', 'amount', 20000, 100000, 'wheel', 'available', '2026-12-18 00:00:00', '2026-11-18 19:53:53'),
('uv-261118204543-e895a1', 2, 'BMT30K', 'Giảm 30K cho đơn từ 300K', 'Áp dụng mọi khung giờ, mọi ngày trong tuần.', 'amount', 30000, 300000, 'promo', 'available', '2026-12-04 00:00:00', '2026-11-18 20:45:43'),
('uv-261118204743-8251e6', 2, 'QUAY50K', 'Voucher VIP 50.000đ', 'Áp dụng cho đơn đặt từ 300.000đ', 'amount', 50000, 0, 'wheel', 'available', '2026-12-18 00:00:00', '2026-11-18 20:47:43'),
('uv-261118205153-ec80a1', 2, 'QUAY10', 'Giảm 10% tiền sân', 'Áp dụng cho mọi khung giờ từ 100.000đ', 'percent', 10, 0, 'wheel', 'available', '2026-12-18 00:00:00', '2026-11-18 20:51:53'),
('uv-261118210533-523095', 2, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', 'gift', 0, 0, 'wheel', 'available', '2026-12-18 00:00:00', '2026-11-18 21:05:33'),
('uv-261120124322-49e0a4', 3, 'NUOCFREE', 'Tặng 2 chai nước suối', 'Đưa mã cho nhân viên sân khi check-in', 'gift', 0, 0, 'wheel', 'available', '2026-12-06 14:47:22', '2026-11-20 12:43:22'),
('uv-261124183330-d7138c', 3, 'GIOVANG', 'Giờ vàng buổi sáng', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00.', 'percent', 20, 100000, 'promo', 'available', '2026-12-29 00:00:00', '2026-11-24 18:33:30'),
('uv-261124183425-a3ad83', 3, 'QUAY20K', 'Voucher 20.000đ', 'Trừ trực tiếp 20.000đ vào đơn đặt sân', 'amount', 20000, 0, 'wheel', 'available', '2026-12-24 00:00:00', '2026-11-24 18:34:25'),
('uv-261124204415-bf4f0d', 2, 'TANG20K', 'Giảm giá cuối tuần', 'Giảm 20k cho đơn đặt sân từ 100k', 'amount', 20000, 100000, 'promo', 'available', '2026-12-24 00:00:00', '2026-11-24 20:44:15'),
('uv-261124214315-7733ee', 6, 'LIMITCD126', 'Test', 'Test', 'amount', 20000, 100000, 'promo', 'available', NULL, '2026-11-24 21:43:15'),
('uv-261125165112-2394e6', 1, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'percent', 15, 0, 'wheel', 'available', '2026-11-27 16:51:12', '2026-11-25 16:51:12'),
('uv-261202180411-6c2f22', 8, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'percent', 15, 0, 'wheel', 'available', '2026-12-04 18:04:11', '2026-12-02 18:04:11'),
('uv-261205171626-2edd2f', 20, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'percent', 15, 0, 'wheel', 'available', '2026-12-07 17:16:26', '2026-12-05 17:16:26'),
('uv-261207181710-65b6ac', 1, 'NUOCFREE', 'Tặng 2 chai nước suối', 'Đưa mã cho nhân viên sân khi check-in', 'gift', 0, 0, 'wheel', 'available', '2026-12-09 18:17:10', '2026-12-07 18:17:10'),
('uv-261209162903-528e5f', 24, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'percent', 15, 0, 'wheel', 'available', '2026-12-11 16:29:03', '2026-12-09 16:29:03'),
('uv-261209163051-947cc3', 14, 'QUAY50K', 'Voucher VIP 50.000đ', 'Áp dụng cho đơn đặt từ 300.000đ', 'amount', 50000, 0, 'wheel', 'available', '2026-12-11 16:30:51', '2026-12-09 16:30:51'),
('uv-261209163604-812423', 25, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', 'percent', 15, 0, 'wheel', 'available', '2026-12-11 16:36:04', '2026-12-09 16:36:04'),
('uv-261209164349-b94d94', 14, 'GIOVANG', 'Giờ vàng buổi sáng', 'Giảm 20% cho các khung giờ sáng từ 05:00 đến 15:00.', 'percent', 20, 100000, 'promo', 'available', '2026-12-10 16:43:49', '2026-12-09 16:43:49'),
('uv-261209164815-6577d8', 14, 'TANG20K', 'Giảm giá cuối tuần', 'Giảm 20k cho đơn đặt sân từ 100k', 'amount', 20000, 100000, 'promo', 'available', '2026-12-10 16:48:16', '2026-12-09 16:48:15'),
('uv-261211174458-9b06ff', 41, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', 'gift', 0, 0, 'wheel', 'available', '2026-12-13 17:44:58', '2026-12-11 17:44:58');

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
('ws-261118210533-328ce9', 2, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', '2026-11-18 21:05:33'),
('ws-261120124322-38c7ec', 3, 'NUOCFREE', 'Tặng 2 chai nước suối', 'Đưa mã cho nhân viên sân khi check-in', '2026-11-20 12:43:22'),
('ws-261124183425-e10c9c', 3, 'QUAY20K', 'Voucher 20.000đ', 'Trừ trực tiếp 20.000đ vào đơn đặt sân', '2026-11-24 18:34:25'),
('ws-261125165112-77be05', 1, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', '2026-11-25 16:51:12'),
('ws-261202180411-f5299e', 8, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', '2026-12-02 18:04:11'),
('ws-261204144722-32e2cf', 3, 'NUOCFREE', 'Tặng 2 chai nước suối', 'Đưa mã cho nhân viên sân khi check-in', '2026-12-04 14:47:22'),
('ws-261205171626-2656bb', 20, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', '2026-12-05 17:16:26'),
('ws-261207181710-6fbced', 1, 'NUOCFREE', 'Tặng 2 chai nước suối', 'Đưa mã cho nhân viên sân khi check-in', '2026-12-07 18:17:10'),
('ws-261209162903-2be0c6', 24, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', '2026-12-09 16:29:03'),
('ws-261209163051-10f3f3', 14, 'QUAY50K', 'Voucher VIP 50.000đ', 'Áp dụng cho đơn đặt từ 300.000đ', '2026-12-09 16:30:51'),
('ws-261209163604-b048a8', 25, 'QUAY15', 'Giảm 15% giờ vàng', 'Áp dụng khung sáng – chiều 05:00 - 16:00', '2026-12-09 16:36:04'),
('ws-261211174458-22599f', 41, 'THEM30P', 'Tặng 30 phút chơi thêm', 'Áp dụng khi sân còn trống khung liền kề', '2026-12-11 17:44:58');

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
-- Indexes for table `i18n_translations`
--
ALTER TABLE `i18n_translations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_i18n_lang_hash` (`lang`,`source_hash`),
  ADD KEY `idx_i18n_lang_origin` (`lang`,`origin`);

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
-- Indexes for table `owner_activity_logs`
--
ALTER TABLE `owner_activity_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_oal_owner_time` (`owner_id`,`created_at`),
  ADD KEY `idx_oal_mod` (`owner_id`,`module`),
  ADD KEY `idx_oal_level` (`owner_id`,`level`);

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
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=109;

--
-- AUTO_INCREMENT for table `blocked_slots`
--
ALTER TABLE `blocked_slots`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `i18n_translations`
--
ALTER TABLE `i18n_translations`
  MODIFY `id` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2362;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=42;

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
