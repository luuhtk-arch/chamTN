# TVL-OMR V1.24

## Đại tu giao diện theo mẫu “Chấm Phiếu THPT”

V1.24 tập trung làm mới giao diện, lấy bố cục điện thoại trong tài liệu mẫu làm chuẩn: thanh tiêu đề xanh, thanh tiến trình ba bước, các thẻ thông tin ngắn gọn, khung camera lớn, nút chụp/chấm nổi bật và vùng kết quả dễ đọc.

### Quy trình sử dụng

1. **Thiết lập phiên chấm & nạp đáp án** – chọn phiên đang mở hoặc tạo phiên mới, quản lý danh sách SBD, chọn mã đề và nhập đáp án. Ngân hàng đáp án được mở sẵn để thao tác trực tiếp.
2. **Chấm bài bằng Camera** – chọn phòng/lớp, mở camera, căn phiếu vào khung và chụp/chấm; vẫn có thể chọn ảnh hoặc chấm theo lô. Khi camera hoạt động trên điện thoại, thanh tiêu đề và tiến trình ba bước vẫn hiển thị giống mẫu.
3. **Xuất kết quả** – xem thống kê, tìm/lọc bài chấm, xuất Excel theo kết quả hoặc danh sách SBD, xuất ảnh và chấm lại từ ảnh gốc.

### Các thay đổi giao diện

- Thiết kế mobile-first: thẻ nội dung xếp dọc, nút thao tác lớn, trường nhập dễ chạm và bảng có thể cuộn ngang.
- Thu gọn thanh điều hướng thành ba mốc **Thiết lập – Chấm bài – Kết quả**; tiêu đề đầy đủ của từng bước vẫn được thể hiện trong nội dung.
- Gom chọn mã đề và thao tác nạp đáp án vào cùng một khu vực.
- Làm nổi bật khung camera, nút **Chụp và chấm**, lựa chọn ảnh và trạng thái phiếu.
- Làm nổi bật các chỉ số kết quả và nút xuất Excel; các chức năng phụ vẫn được giữ lại.
- Giữ nút **Xem chi tiết** cạnh mục **Phiên đang mở**; loại phiếu và cấu hình số câu vẫn chỉ hiển thị khi người dùng yêu cầu xem chi tiết.
- Trên máy tính, giao diện được căn giữa và giữ bố cục gọn.

### Bảo toàn xử lý và dữ liệu

- Không thay đổi `app.js` hoặc `scanner.worker.js` so với V1.22.
- Không thay đổi bộ nhận dạng hình học BGD-TVL/BGD-HTK, điều kiện camera, quy trình xử lý ảnh hay thuật toán tính điểm.
- Giữ nguyên các ID giao diện mà JavaScript sử dụng.
- Giữ nguyên `localStorage` key `omr_teacher_app_v1` và IndexedDB `omr_teacher_images_v1`; cấu trúc dữ liệu phiên, đáp án, kết quả và ảnh không đổi.
- Service Worker dùng cache shell `tvl-omr-shell-v1.24` và runtime `tvl-omr-runtime-v1.24`.

## Chạy ứng dụng

1. Giải nén toàn bộ thư mục `TVL-OMR_V1.24`.
2. Trên Windows, chạy `CHAY_APP_WINDOWS.bat`.
3. Mở `http://localhost:8000` trong trình duyệt.
4. Để sử dụng camera và cài PWA trên điện thoại, triển khai ứng dụng trên HTTPS rồi mở bằng Chrome hoặc trình duyệt tương thích.

## Kiểm tra kỹ thuật

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js` và `sw.js`.
- Kiểm tra HTML, ID giao diện duy nhất, JSON manifest và các tệp PWA.
- Đối chiếu để xác nhận `app.js` và `scanner.worker.js` giữ nguyên từng byte so với V1.22.
- Chưa kiểm thử trực tiếp trên mọi mẫu điện thoại/trình duyệt; cần kiểm tra camera và thao tác chạm trên thiết bị triển khai thực tế.


## V1.24 – Điều hướng gọn và quản lý phiên

- Ba nút quy trình chỉ còn nhãn “Thiết lập”, “Chấm bài”, “Kết quả”; tăng độ đậm và kích thước chữ.
- Bổ sung nút xóa phiên đang chọn. Thao tác xóa có xác nhận, đồng thời xóa kết quả và ảnh thuộc đúng phiên; các phiên khác được giữ nguyên. Nếu xóa phiên cuối cùng, ứng dụng tự tạo một phiên trống mới.
- Khi camera hoạt động trên điện thoại, giao diện chuyển về chế độ camera toàn màn hình, phóng lớn vùng xem phiếu và khóa cuộn trang. Chỉ nút “Đóng camera” mới kết thúc chế độ camera.
- Không chỉnh sửa `scanner.worker.js`, cấu hình nhận dạng hình học hoặc thuật toán chấm điểm.
