# Chấm TN V.1.1.065

## V.1.1.065 – Phát triển từ nền V.1.1.057

- Bổ sung tùy chọn thời gian chờ giữa hai lần quét phiếu bằng camera: 0, 1, 2, 3, 5, 8 hoặc 10 giây. Mặc định 5 giây để giữ hành vi quen thuộc của V.1.1.057. Tùy chọn lưu riêng trên thiết bị và chỉ hiển thị khi camera chưa mở.
- Bổ sung nút **Xóa** riêng từng phiếu cạnh nút **Xem** trong bảng Kết quả. Khi xóa, ứng dụng yêu cầu xác nhận và xóa kết quả cùng ảnh gốc/ảnh đã chấm của đúng phiếu đó; các phiếu khác, danh sách học sinh và cấu hình phiên được giữ nguyên.
- Không kế thừa các tính năng AI từ các nhánh V.1.1.058–V.1.1.064.
- Giữ nguyên các chức năng, thuật toán nhận dạng và công thức tính điểm của nền V.1.1.057.

## Triển khai

Giải nén và tải toàn bộ nội dung thư mục ứng dụng lên hosting tĩnh. Nếu website đang dùng Cloudflare thống kê, giữ lại URL endpoint trong `usage-stats-config.js` trước khi thay thế. Đóng/mở lại PWA để tải cache phiên bản mới.
