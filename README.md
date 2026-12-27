# TVL-OMR V1.21

## Nội dung nâng cấp

### 1. Thu gọn thông tin phiên đang mở

- Danh sách chọn **Phiên đang mở** chỉ hiển thị tên phiên, không còn hiển thị kèm môn thi và loại phiếu.
- Thêm nút **Xem chi tiết** ngay bên cạnh lựa chọn phiên. Nhấn nút để mở phần tóm tắt gồm tên phiên, môn thi, loại phiếu và số phiếu đã chấm; nhấn **Ẩn chi tiết** để thu gọn lại.
- Mặc định phần chi tiết được ẩn khi mở ứng dụng.
- Không thay đổi cấu trúc lưu phiên, dữ liệu đáp án, danh sách SBD, kết quả, thuật toán nhận dạng hoặc tính điểm.

### 2. Nền tảng kế thừa

V1.21 kế thừa đầy đủ các tính năng của V1.20, bao gồm hỗ trợ hai mẫu phiếu BGD-TVL/BGD-HTK, danh sách SBD, xuất điểm theo danh sách, ngân hàng đáp án thu gọn và cài đặt PWA.

### V1.21 – Thu gọn toàn bộ chi tiết phiên đang mở

- Nút **Xem chi tiết** điều khiển đồng thời phần tóm tắt phiên và khối cấu hình phiên trong mục Thiết lập.
- Mặc định ẩn hoàn toàn **Loại phiếu đang dùng cho phiên này**, **SỐ CÂU SỬ DỤNG · KHÓA THEO MÔN** và phần tóm tắt số câu liên quan.
- Nhấn **Xem chi tiết** để hiện; nhấn **Ẩn chi tiết** để thu gọn. Việc thu gọn chỉ thay đổi giao diện, không thay đổi cấu hình hoặc dữ liệu phiên.

## Lịch sử tính năng V1.19


V1.19 tập trung vào giao diện thiết lập và khả năng cài TVL-OMR lên màn hình chính điện thoại. Giữ nguyên bộ nhận dạng hình học BGD-TVL/BGD-HTK, camera, điều kiện chụp, scanner worker và thuật toán tính điểm từ V1.17.

### 1. Thu gọn ngân hàng đáp án

- Mặc định phần đáp án được ẩn trong mục Thiết lập.
- Người dùng nhấn **Xem/Sửa đáp án** để mở ngân hàng đáp án.
- Khi mở, vẫn có đầy đủ chức năng chọn mã đề, nhập tay Phần I/II/III, tải mẫu Excel, nạp Excel và lưu đáp án.
- Mã đề hiện tại và tiến độ nhập đáp án vẫn hiển thị ở trạng thái thu gọn.
- Khi đổi mã đề hoặc phiên, nội dung tóm tắt được cập nhật theo dữ liệu đang chọn.

### 2. Logo và cài đặt ra màn hình chính

Đã bổ sung:
- Logo TVL-OMR dạng SVG dùng trong thanh tiêu đề.
- Biểu tượng PNG 192x192, 512x512, maskable 512x512 và Apple Touch Icon 180x180.
- `manifest.webmanifest` với tên TVL-OMR, chế độ hiển thị standalone và biểu tượng ứng dụng.
- `sw.js` để đăng ký Service Worker, cache app shell và hỗ trợ mở ứng dụng khi mạng gián đoạn sau lần tải đầu.
- Nút **Cài app** xuất hiện trên điện thoại; nếu trình duyệt hỗ trợ lời nhắc PWA thì nút mở hộp thoại cài đặt, nếu không thì hướng dẫn thao tác thủ công trong menu trình duyệt.

### 3. Cách cài lên điện thoại Android / Xiaomi

**Yêu cầu:** ứng dụng phải được triển khai trên một địa chỉ **HTTPS**. Camera và PWA không hoạt động đầy đủ nếu mở từ địa chỉ HTTP LAN thông thường. `localhost` là ngoại lệ bảo mật dành cho máy đang chạy máy chủ.

1. Mở URL HTTPS của TVL-OMR bằng Chrome trên điện thoại.
2. Chờ trang tải hoàn tất, sau đó tải lại trang một lần để Service Worker được kích hoạt.
3. Nếu thấy nút **Cài app**, nhấn nút đó và xác nhận cài đặt.
4. Nếu chưa thấy nút, mở menu Chrome (⋮) → **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính** → xác nhận.
5. Biểu tượng TVL-OMR sẽ xuất hiện trên màn hình chính. Mở biểu tượng để chạy ở chế độ ứng dụng độc lập.

Trên một số phiên bản MIUI/HyperOS, tên mục có thể là **Add to Home screen / Thêm vào màn hình chính**. Nếu dùng trình duyệt khác Chrome, hãy mở menu trình duyệt và chọn mục cài/đưa ra màn hình chính tương đương.

### 4. Chạy trên Windows để thử nghiệm

- Giải nén toàn bộ thư mục `TVL-OMR_V1.21`.
- Chạy `CHAY_APP_WINDOWS.bat`.
- Mở `http://localhost:8000`.
- Camera trên máy tính có thể dùng qua localhost. Muốn điện thoại truy cập và cài PWA, cần triển khai thư mục trên HTTPS.

### 5. Dữ liệu và tương thích

- Giữ nguyên `localStorage` key `omr_teacher_app_v1` và IndexedDB `omr_teacher_images_v1`; dữ liệu phiên, đáp án, kết quả và ảnh cũ không bị đổi cấu trúc.
- Các đáp án vẫn được dựng trong DOM để mã xử lý hiện tại hoạt động, nhưng được ẩn bởi `<details>` khi mới vào trang.
- Service Worker cache được thay phiên bản `tvl-omr-shell-v1.21`; cập nhật mới tự dọn cache shell của phiên bản TVL-OMR cũ.
- Các thư viện XLSX/JSZip từ CDN được cache runtime sau lần tải online đầu tiên; tính năng cần thư viện vẫn cần có kết nối lần đầu để tải thư viện.

### 6. Kiểm tra kỹ thuật

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js` và `sw.js`.
- Kiểm tra JSON của manifest, các kích thước icon và sự tồn tại của toàn bộ tệp được precache.
- Kiểm tra ID giao diện duy nhất và các ID mà app.js truy cập.
- Kiểm tra mặc định `answerDetails` đóng, mở được bằng summary và `keyCompletenessSummary` cập nhật.
- Kiểm tra đường dẫn manifest, icon và service worker qua máy chủ HTTP cục bộ.

Lưu ý: cài đặt PWA thực tế phụ thuộc HTTPS và chính sách của Chrome/MIUI trên thiết bị. Chưa kiểm thử trực tiếp trên điện thoại Xiaomi của người dùng.


## V1.19 – Danh sách SBD và xuất điểm theo danh sách

- Đổi tên khu vực “Đối chiếu danh sách SBD” thành “Danh sách SBD”; vẫn là tính năng không bắt buộc.
- Bổ sung tải mẫu Excel gồm 6 cột: Số thứ tự, SBD, Họ tên, Lớp, Điểm, Ghi chú. Chỉ SBD là bắt buộc; các cột còn lại có thể để trống.
- Nạp Excel lưu đầy đủ họ tên, lớp, điểm tham chiếu và ghi chú theo từng phiên; vẫn đọc được danh sách cũ chỉ có SBD.
- Bước Kết quả có nút “Xuất theo SBD”, xuất theo thứ tự của danh sách đã nạp, ghép điểm của phiếu trong phạm vi kết quả đang chọn. Học sinh chưa có phiếu/điểm vẫn được giữ dòng và ghi chú.
- File Excel kết quả thông thường được bổ sung cột “Cảnh báo SBD”, đánh dấu “SBD không có trong danh sách” khi phiên có danh sách đối chiếu và SBD trên phiếu không thuộc danh sách.
- Không thay đổi bộ nhận dạng BGD-TVL/BGD-HTK, điều kiện camera hoặc thuật toán tính điểm.
