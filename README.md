# TVL-OMR V1.22

## Nội dung nâng cấp

### Thiết kế lại giao diện theo quy trình 3 bước, ưu tiên điện thoại

- Điều hướng chính có đúng ba bước: **Thiết lập phiên chấm & nạp đáp án**, **Chấm bài bằng Camera**, và **Xuất kết quả**.
- Mỗi bước có tiêu đề và mô tả rõ ràng; thanh quy trình hiển thị đầy đủ tên bước và trạng thái hiện tại.
- Tối ưu mobile-first: nội dung xếp theo một cột trên điện thoại, vùng chạm đủ lớn, các thẻ và bảng thích ứng màn hình nhỏ, điều hướng bước dễ thao tác.
- Giữ nguyên các ID giao diện mà mã xử lý sử dụng. Không thay đổi `app.js`, `scanner.worker.js`, thuật toán nhận dạng, điều kiện camera, cách tính điểm hoặc cấu trúc lưu dữ liệu.

### Chức năng được kế thừa

Giữ nguyên các tính năng của V1.21: quản lý phiên, hai mẫu phiếu BGD-TVL/BGD-HTK, thu gọn chi tiết phiên, ngân hàng đáp án, danh sách SBD, chấm camera/ảnh theo lô, rà soát và xuất Excel/bộ ảnh.

## Hướng dẫn chạy

1. Giải nén toàn bộ thư mục `TVL-OMR_V1.22`.
2. Trên Windows, chạy `CHAY_APP_WINDOWS.bat`.
3. Mở `http://localhost:8000` trong trình duyệt.
4. Để cài PWA và sử dụng camera trên điện thoại, triển khai ứng dụng trên HTTPS rồi mở bằng Chrome hoặc trình duyệt tương thích.

## Dữ liệu và tương thích

- Giữ nguyên `localStorage` key `omr_teacher_app_v1` và IndexedDB `omr_teacher_images_v1`; dữ liệu phiên, đáp án, kết quả và ảnh không đổi cấu trúc.
- Service Worker dùng cache shell `tvl-omr-shell-v1.22` và runtime `tvl-omr-runtime-v1.22` để trình duyệt nhận diện giao diện mới.
- Các thư viện XLSX/JSZip từ CDN được cache runtime sau lần tải online đầu tiên.

## Kiểm tra kỹ thuật

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js` và `sw.js`.
- Kiểm tra HTML, ID giao diện duy nhất, JSON manifest và sự tồn tại các tệp PWA.
- Đối chiếu checksum để xác nhận `app.js` và `scanner.worker.js` không bị thay đổi so với V1.21.
- Chưa kiểm thử thực tế trên mọi mẫu điện thoại/trình duyệt; camera và cài PWA cần kiểm tra trên thiết bị triển khai HTTPS.

## Ghi chú phiên bản

- **V1.22:** Thiết kế lại giao diện mobile-first theo quy trình 3 bước.
- **V1.21:** Ẩn toàn bộ khối chi tiết cấu hình phiên cho đến khi người dùng nhấn **Xem chi tiết**.
- **V1.20:** Bổ sung nút xem/ẩn thông tin chi tiết phiên.
