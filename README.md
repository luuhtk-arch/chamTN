# Chấm TN V.1.1.001

## Cập nhật giao diện và nhận diện ứng dụng

- Đổi tên ứng dụng thành **Chấm TN**.
- Mã phiên bản hiển thị: **V.1.1.001**.
- Thay logo tiêu đề, biểu tượng trình duyệt, biểu tượng PWA và Apple Touch Icon bằng hình dấu tích do người dùng cung cấp.
- Thanh quy trình gồm ba nút có số **1, 2, 3** và tên bước **Thiết lập – Chấm bài – Kết quả**.
- Bước hiện tại có nền xanh dương, chữ trắng; các bước đã hoàn thành có nền xanh lá, chữ trắng; các bước chưa đến có nền xám.
- Thanh ba bước vẫn cố định khi cuộn trang, và ẩn trong chế độ camera toàn màn hình.

## Bảo toàn xử lý và dữ liệu

- Không thay đổi `scanner.worker.js`.
- Không thay đổi thuật toán nhận dạng phiếu BGD-TVL/BGD-HTK, xử lý ảnh hoặc tính điểm.
- Không thay đổi khóa `localStorage`, IndexedDB, cấu trúc phiên, đáp án, kết quả và ảnh.
- Chỉ cập nhật tên hiển thị, phiên bản, tài nguyên logo, CSS điều hướng và thông báo cài ứng dụng.
- Service Worker chuyển sang cache release `v1.1.001` và dọn cache shell cũ để thiết bị tải giao diện/biểu tượng mới.

## Chạy ứng dụng

1. Giải nén thư mục `Cham-TN_V.1.1.001`.
2. Trên Windows, chạy `CHAY_APP_WINDOWS.bat`.
3. Mở `http://localhost:8000`.
4. Để dùng camera và cài PWA trên điện thoại, triển khai ứng dụng trên HTTPS.

## Kiểm tra

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js`, `sw.js`.
- Kiểm tra JSON manifest, đường dẫn icon và ID giao diện.
- Đối chiếu hash cho thấy `scanner.worker.js` được giữ nguyên so với bản V1.25.
- Camera cần được kiểm thử trên thiết bị thật sau khi triển khai HTTPS.
