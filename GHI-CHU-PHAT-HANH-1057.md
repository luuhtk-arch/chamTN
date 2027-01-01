# Chấm TN V.1.1.057 — Đại tu giao diện

## Mục tiêu
Làm mới giao diện theo phong cách của ứng dụng tham chiếu CV1239: header xanh navy chuyển sắc, nền slate sáng, thẻ trắng viền mảnh, nút indigo/emerald, bố cục hẹp tập trung và điều khiển thân thiện với điện thoại.

## Phạm vi thay đổi
- Thêm `theme-v1.1.057.css` và nạp sau `styles.css`.
- Chỉnh màu theme PWA, số phiên bản hiển thị và cache Service Worker.
- Không thay đổi `app.js`, `scanner.worker.js`, các hàm nhận dạng, công thức điểm, cấu trúc lưu trữ, thống kê hoặc ID điều khiển.

## Cài đặt
Tải toàn bộ nội dung thư mục ứng dụng lên hosting, thay thế bản cũ. Giữ nguyên `usage-stats-config.js` endpoint Cloudflare hiện tại nếu đã cấu hình. Sau khi triển khai, đóng PWA và mở lại để Service Worker nạp CSS mới.
