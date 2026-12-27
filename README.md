# TVL-OMR V1.25

## Nội dung nâng cấp

V1.25 tập trung vào điều hướng và khả năng thu gọn thông tin khi sử dụng trên điện thoại hoặc máy tính.

### 1. Thanh điều hướng ba bước

- Ba nút chỉ hiển thị **Thiết lập**, **Chấm bài**, **Kết quả**; bỏ số thứ tự và hình tròn/trang trí bên cạnh.
- Bước hiện tại được làm nổi bật bằng màu nền; các bước còn lại giữ nền trung tính.
- Thanh điều hướng luôn bám dưới thanh tiêu đề khi cuộn trang và ẩn khi vào chế độ camera chụp phiếu.
- Trạng thái bước hiện tại được cập nhật cả trong giao diện và thuộc tính hỗ trợ truy cập.

### 2. Bước Chấm bài

- Mặc định ẩn hai nhóm **TRẠNG THÁI QUÉT** và **KIỂM TRA CHẤT LƯỢNG ẢNH**.
- Nút **Hiện trạng thái quét & chất lượng ảnh** dùng để mở/thu gọn hai nhóm cùng lúc.
- Dữ liệu thống kê và chất lượng vẫn được cập nhật trong nền khi phần hiển thị đang thu gọn.

### 3. Bước Kết quả

- Mặc định ẩn các thẻ thống kê: tổng phiếu, điểm trung bình, đạt và cần rà soát.
- Nút **Hiện thống kê** dùng để mở/thu gọn khu vực này.
- Bảng điểm và các chức năng xuất dữ liệu vẫn hiển thị, hoạt động bình thường.

### 4. Bảo toàn chức năng và dữ liệu

- Không thay đổi `scanner.worker.js`; bộ nhận dạng hình học BGD-TVL/BGD-HTK và thuật toán chấm điểm được giữ nguyên.
- `app.js` chỉ bổ sung xử lý bật/tắt hai nhóm thông tin và cập nhật trạng thái điều hướng; không thay đổi phần xử lý ảnh hoặc tính điểm.
- Giữ nguyên các ID giao diện mà mã xử lý hiện có sử dụng, cấu trúc lưu phiên, đáp án, kết quả và ảnh.
- Service Worker dùng cache shell `tvl-omr-shell-v1.25` và runtime `tvl-omr-runtime-v1.25`.

## Chạy ứng dụng

1. Giải nén toàn bộ thư mục `TVL-OMR_V1.25`.
2. Trên Windows, chạy `CHAY_APP_WINDOWS.bat`.
3. Mở `http://localhost:8000` trong trình duyệt.
4. Để sử dụng camera và cài PWA trên điện thoại, triển khai ứng dụng trên HTTPS rồi mở bằng trình duyệt tương thích.

## Kiểm tra kỹ thuật

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js` và `sw.js`.
- Kiểm tra HTML, ID giao diện duy nhất, trạng thái ẩn mặc định của hai khu vực và cấu hình manifest.
- Kiểm tra đối chiếu cho thấy `scanner.worker.js` được giữ nguyên.
- Chưa kiểm thử camera trên thiết bị điện thoại thực tế.
