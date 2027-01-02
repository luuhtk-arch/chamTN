# Báo cáo kiểm thử kỹ thuật – Chấm TN V.1.1.066

## Đã kiểm tra

1. `node --check app.js`: đạt.
2. `node --check scanner.worker.js`: đạt.
3. `node --check usage-stats.js`: đạt.
4. `manifest.webmanifest`: JSON hợp lệ.
5. `#cameraStage` có trạng thái `hidden` trong HTML ban đầu.
6. `startCamera()` bỏ `hidden` sau khi nhận được camera stream; khi lỗi mở camera, dừng media tracks, ẩn stage và khôi phục trạng thái nút.
7. `stopCamera()` dừng tracks và ẩn stage.
8. CSS mới đặt sau các quy tắc cũ trong theme để ghi đè grid/height/overflow cũ đối với thanh phiên và phòng/lớp.
9. `scanner.worker.js` giữ nguyên SHA-256 so với V.1.1.065.
10. Hàm `scoreRecord()` giữ nguyên nội dung so với V.1.1.065.
11. Các file được tham chiếu trong danh sách precache của Service Worker tồn tại.
12. Mã phiên bản, cache PWA và cache-busting query được cập nhật sang V.1.1.066.

## Phạm vi chưa thể xác nhận

Chưa có thiết bị Android/iPad thật trong môi trường kiểm thử. Vì vậy, bố cục đã được sửa bằng quy tắc CSS tương thích và kiểm tra cấu trúc, nhưng cần xác nhận cuối trên điện thoại Android từng bị mất dòng phòng/lớp.
