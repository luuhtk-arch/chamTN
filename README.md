# Chấm TN V.1.1.066

## Nâng cấp giao diện mục 2. Chấm bài

1. Trước khi mở camera, khung preview lớn được ẩn hoàn toàn, không còn vùng đen chiếm diện tích màn hình.
2. Khi người dùng mở camera và trình duyệt cấp stream, khung preview mới hiển thị. Khi đóng camera hoặc mở camera thất bại, khung được ẩn lại.
3. Thanh thông tin phiên và phòng/lớp khi camera đang hoạt động dùng bố cục flex đơn giản, tự co giãn chiều cao, không bị cắt nội dung; tăng tương phản và thứ tự lớp hiển thị để tránh bị video che trên Android.

## Bảo toàn chức năng

- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng, điều kiện chụp hoặc công thức tính điểm.
- Không thay đổi tùy chọn thời gian nghỉ giữa hai phiếu.
- Không thay đổi thao tác lưu, xem và xóa kết quả.
- Chỉ sửa cách hiển thị preview và thanh thông tin trong giao diện.

## Triển khai

Giải nén và tải toàn bộ nội dung thư mục `Cham-TN_V.1.1.066` lên hosting tĩnh. Nếu website đang dùng thống kê Cloudflare, giữ URL endpoint trong `usage-stats-config.js`. Đóng/mở lại PWA hoặc tải lại website để Service Worker lấy cache V.1.1.066.
