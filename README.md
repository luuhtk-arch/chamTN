# Chấm TN V.1.1.044

## Bộ lọc Kết quả tuần tự theo Phiên → Phòng/Lớp

- Bước 3 thay bộ lọc phạm vi độc lập bằng hai lựa chọn tuần tự: chọn phiên trước, sau đó chọn phòng hoặc lớp thuộc phiên đó.
- Lựa chọn `Tất cả phòng/lớp trong phiên` gom toàn bộ học sinh/phiếu của phiên vào một phạm vi xuất duy nhất.
- Danh sách phòng/lớp lấy hợp nhất từ dữ liệu phiếu đã chấm và danh sách học sinh đã nạp; có thêm nhóm chưa phân phòng/lớp khi tồn tại.
- Mẫu Excel Danh sách được mở rộng thành 5 cột: `STT, Họ và tên, SBD, Lớp, Phòng`. Trình nhập vẫn tương thích với mẫu cũ không có cột Phòng.
- Bổ sung lưu/đọc thuộc tính `room` trong từng học sinh của danh sách phiên; không thay đổi dữ liệu hoặc kết quả chấm cũ.
- Xuất Excel, xuất theo Họ tên/SBD, xuất bộ ảnh và PDF ảnh đã chấm dùng chung phạm vi phiên/phòng/lớp đang chọn. Khi xuất theo danh sách, học sinh chưa có phiếu vẫn xuất hiện đúng nhóm nếu danh sách có Lớp/Phòng.
- Khi chọn tất cả phòng/lớp, tất cả học sinh trong phiên được xuất thành một file duy nhất.
- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng, thuật toán chấm điểm, điều kiện camera, ảnh lưu hay cấu trúc kết quả chấm.

## Kiểm tra V.1.1.041

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm tra mẫu Excel 5 cột và khả năng nhập mẫu cũ không có cột Phòng.
- Kiểm tra hai bộ chọn tuần tự, tùy chọn tất cả phòng/lớp, từng phòng, từng lớp và chưa phân nhóm.
- Kiểm tra xuất bảng Excel theo SBD có các cột Lớp/Phòng; danh sách không có phiếu vẫn giữ dòng trong phạm vi được chọn.
- Kiểm tra xuất Excel thường, ZIP ảnh và PDF ảnh đã chấm đều đọc chung phạm vi được chọn.
- Kiểm tra vị trí nút Tải mẫu Excel nằm cạnh Nhập Excel, không còn trong hộp thoại nhập đáp án.
- Kiểm tra thêm, chọn, xóa gợi ý phòng/lớp; danh sách tách biệt theo phiên và lưu sau khi tải lại ứng dụng.
- Xác nhận `scanner.worker.js` không thay đổi so với V.1.1.038.

---



## Gỡ chức năng Bảng tổng hợp PDF

- Gỡ nút `Bảng tổng hợp PDF` khỏi thanh công cụ Kết quả.
- Loại bỏ hàm dựng và xuất PDF bảng tổng hợp cùng listener tương ứng.
- Giữ nguyên xuất Excel theo Họ và tên, SBD và chức năng `Xuất PDF ảnh đã chấm`.
- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng, thuật toán chấm điểm hoặc dữ liệu phiên.

## Điều chỉnh file Excel xuất theo Danh sách Họ và tên, SBD (nền V.1.1.036)

- Mẫu danh sách học sinh tiếp tục chỉ được tải dưới dạng Excel (`.xlsx`); không bổ sung PDF cho mẫu danh sách.
- Trong sheet `Bang tong hop diem`, bỏ hai dòng tiêu đề tên trường và tên bảng; giữ tên phiên và thông tin phạm vi.
- Tổng điểm chỉ xuất giá trị số, không gắn dấu `*`.
- Bỏ phần ghi chú rà soát khỏi sheet bảng điểm; các nội dung rà soát chỉ nằm trong sheet `Ghi chu`.
- Ở bản V.1.1.036, chức năng `Bảng tổng hợp PDF` vẫn còn; chức năng này được gỡ riêng trong V.1.1.037. PDF ảnh đã chấm tiếp tục được giữ.
- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng, thuật toán chấm điểm, dữ liệu phiên hay mẫu Excel đầu vào.

## Kiểm tra V.1.1.037

- Không còn ID, hàm xử lý hoặc listener cho chức năng Bảng tổng hợp PDF.
- Nút và hàm xuất PDF ảnh đã chấm vẫn được giữ nguyên.
- Kiểm tra cú pháp JavaScript, JSON manifest và tính duy nhất ID giao diện.

## Kiểm tra V.1.1.036

- Kiểm tra cú pháp `app.js` và `sw.js`.
- Kiểm tra cấu hình `manifest.webmanifest`.
- Kiểm thử workbook xuất theo danh sách: 8 cột dữ liệu, không có hai tiêu đề tên trường/bảng, tổng điểm không có dấu `*`, không có ghi chú rà soát trong sheet điểm và ghi chú vẫn có trong sheet `Ghi chu`.
- Mẫu danh sách `STT – Họ và tên – SBD` vẫn xuất Excel; không có luồng xuất PDF cho mẫu nhập danh sách.
- Chức năng PDF bảng tổng hợp và PDF ảnh đã chấm được giữ nguyên.
- `scanner.worker.js` không thay đổi so với V.1.1.035.

---


## Tinh gọn giao diện

- Gỡ dòng BƯỚC 1 / THIẾT LẬP, tiêu đề và mô tả giới thiệu của bước Thiết lập; giữ nhãn lưu tự động và toàn bộ trường nhập/nút thao tác.
- Gỡ dòng BƯỚC 2 / CAMERA, tiêu đề và mô tả giới thiệu của bước Camera; giữ trạng thái thiết bị, vùng camera và các nút.
- Gỡ câu hỏi và mô tả trong khu vực Chấm theo lô; giữ nhãn khu vực, nút chọn nhiều ảnh và chấm lại ảnh đã lưu.
- Gỡ dòng BƯỚC 3 / KẾT QUẢ, tiêu đề và mô tả giới thiệu của bước Kết quả; giữ số lượng phiếu, thống kê, bảng điểm và nút xuất.
- Gỡ tiêu đề và mô tả giới thiệu trong khu vực Lưu trữ & Đối soát; giữ nguyên các nút xuất ảnh và chấm lại từ ảnh gốc.
- Không thay đổi app.js, scanner.worker.js hoặc logic xử lý.
- Cập nhật cache PWA để tải giao diện mới.


## Nhận diện nhiều phiếu chồng lên nhau

Bản này bổ sung một lớp tiền xử lý để phát hiện và chọn vùng phiếu trước khi chuyển ảnh sang bộ căn chỉnh, đọc đáp án và tính điểm hiện tại.

- Phát hiện nhiều dấu vuông đen trong ảnh, sau đó tạo các nhóm bốn góc ứng viên; không ghép bốn dấu bất kỳ chỉ dựa trên khoảng cách.
- Mỗi ứng viên phải có đủ **4/4 góc**, tứ giác lồi, diện tích chiếm ít nhất 4% khung hình và hình học gần hình chữ nhật trong giới hạn phối cảnh: góc trong 38°–142°, cạnh đối diện không chênh quá mức và hướng cạnh đối diện không lệch quá 48°.
- Ngoài bốn góc, ứng viên phải khớp ít nhất hai mốc định vị phụ. Vị trí các mốc phụ được dự đoán bằng phép chiếu phối cảnh; các tổ hợp có sai số lớn bị loại để tránh trộn góc của hai phiếu.
- Xếp hạng ứng viên theo độ đồng nhất kích thước dấu, hình học tứ giác, mức độ khớp mốc phụ, độ đặc của dấu và sai số chiếu phối cảnh.
- Nếu chỉ có một ứng viên tốt nhất rõ ràng, ứng dụng tự chọn. Nếu hai hoặc nhiều ứng viên có điểm khớp gần nhau, camera hiển thị các khung **Phiếu 1, Phiếu 2…** để người dùng chạm chọn.
- Sau khi chọn, các ứng viên gần điểm nhất vẫn được giữ trên màn hình để người dùng có thể đổi lựa chọn mà không cần khởi động lại camera.
- Khi chụp, ứng dụng phát hiện lại trên ảnh chụp cuối cùng và xác nhận lựa chọn vẫn khớp. Nếu phiếu đã dịch chuyển, mất góc hoặc không còn khớp, ứng dụng từ chối chấm và yêu cầu căn lại.
- Không nội suy hoặc suy đoán góc bị che. Phiếu thiếu bất kỳ góc nào trong bốn góc sẽ không được chấm.
- Khi nạp ảnh tĩnh có nhiều ứng viên gần điểm nhau, ứng dụng báo ảnh mơ hồ và không tự chọn nhầm; hãy chụp/chọn riêng từng phiếu qua camera.

## Bảo toàn thuật toán chấm

- Lớp mới chỉ phụ trách phát hiện nhiều vùng phiếu, chọn bốn góc và chọn đúng tập mốc hình học cho một phiếu.
- Giữ nguyên cách đọc SBD, mã đề, các ô trả lời Phần I/II/III, đánh giá tô trắc nghiệm, tính điểm và tạo ảnh kết quả.
- Giữ nguyên cấu trúc dữ liệu localStorage, IndexedDB, phiên làm việc, đáp án, kết quả và ảnh.
- Không thay đổi tọa độ đọc đáp án hoặc công thức tính điểm của BGD-TVL/BGD-HTK.

## Nhận diện ứng dụng

- Tên ứng dụng: **Chấm TN**.
- Mã phiên bản: **V.1.1.011**.
- Logo dấu tích do người dùng cung cấp tiếp tục được dùng cho biểu tượng ứng dụng, favicon và PWA.
- Service Worker dùng cache release `v1.1.011`.

## Chạy ứng dụng

1. Giải nén thư mục `Cham-TN_V.1.1.011`.
2. Trên Windows, chạy `CHAY_APP_WINDOWS.bat`.
3. Mở `http://localhost:8000`.
4. Để dùng camera và cài PWA trên điện thoại, triển khai ứng dụng trên HTTPS.

## Kiểm tra đã thực hiện

- Kiểm tra cú pháp JavaScript của `app.js`, `scanner.worker.js`, `sw.js`.
- Kiểm tra JSON manifest, các đường dẫn icon và ID giao diện không trùng.
- Kiểm thử mô phỏng một, hai và ba phiếu: một phiếu rõ được tự chọn; nhiều phiếu có điểm khớp gần nhau được báo mơ hồ và có thể chọn thủ công.
- Kiểm thử ảnh thiếu góc và tổ hợp góc trộn từ hai phiếu: không tạo ứng viên đủ điều kiện để chấm.
- Đối chiếu mẫu PDF BGD-TVL và BGD-HTK trong thư viện với đúng bộ mẫu: nhận diện được một ứng viên phù hợp.
- Kiểm tra ảnh mô phỏng hai phiếu BGD-TVL chồng lệch: chỉ giữ ứng viên có đủ bốn góc và các mốc phụ khớp.
- Chưa kiểm thử camera trực tiếp trên điện thoại thực tế. Cần thử thêm với ảnh camera, ánh sáng và mức độ chồng lấp thực tế để tinh chỉnh ngưỡng nếu cần.


## V.1.1.003 – Khung nhận diện phiếu trên camera

- Hiển thị đường viền xanh lá nối đủ 4 góc của từng phiếu ứng viên được nhận diện.
- Bổ sung dấu X xanh lá tại chính xác 4 góc để người chụp quan sát căn chỉnh.
- Phiếu được chọn (tự động hoặc chạm chọn) có đường viền và dấu X nổi bật hơn các ứng viên còn lại.
- Tọa độ overlay lấy trực tiếp từ ứng viên của bộ nhận diện hiện tại và quy đổi theo vùng video `object-fit: contain`; không thay đổi ảnh đầu vào hay thuật toán chấm.
- Overlay chỉ mang tính trực quan; điều kiện đủ 4 góc và các cổng xác nhận hiện có vẫn quyết định có cho phép chấm hay không.


## V.1.1.005 – Tối ưu nhận diện camera

- Tiền xử lý nhận diện camera dùng ngưỡng tối thích nghi theo độ sáng cục bộ; bộ ngưỡng cố định trong detector gốc dùng cho xử lý căn chỉnh/chấm không bị thay đổi.
- Chia phát hiện thành phần thành bước phát hiện nhanh và bước xác nhận hình học/mốc phụ; tái sử dụng ảnh xám và danh sách thành phần trong một lượt kiểm tra chất lượng camera để tránh tính toán trùng lặp.
- BGD-HTK có ngưỡng mật độ và tỷ lệ vuông riêng cho tiền xử lý camera; thông số mẫu gốc dùng trong quy trình chấm không thay đổi.
- Cả BGD-TVL và BGD-HTK dùng cửa sổ 5 lần kiểm tra, cần tối thiểu 4 lần hợp lệ trong ít nhất 600 ms. Một khung hình nhiễu tạm thời được bỏ qua; hai lần mất ứng viên liên tiếp hoặc dịch chuyển vượt ngưỡng sẽ đặt lại trạng thái ổn định.
- Tốc độ lấy mẫu mục tiêu 220 ms, chỉ chạy kiểm tra tiếp khi lượt trước đã hoàn tất.
- Độ nét ảnh xem trước chỉ hiển thị để tham khảo, không còn chặn quá trình nhận diện hình học.
- Ngay trước khi chấm, ảnh chụp từ nguồn camera gốc được kiểm tra lại đủ 4 góc, mốc phụ và độ nét (ngưỡng chuẩn hóa 16). Ảnh không đạt sẽ không được chuyển sang bộ chấm.
- Giữ nguyên các hàm đọc SBD, mã đề, câu trả lời, công thức tính điểm và cấu trúc dữ liệu phiên.


## V.1.1.005 – Chụp chắc chắn hơn, chống chấm trùng và làm nhẹ khung camera

- Tăng điều kiện ổn định trước khi tự động chụp lên 6/7 lần kiểm tra, duy trì ít nhất 1,1 giây; cho phép một khung hình nhiễu nhẹ.
- Sau khi chấm thành công, khóa chụp tối thiểu 2 giây và tiếp tục khóa cho đến khi phiếu vừa chấm không còn xuất hiện trong 3 lần kiểm tra liên tiếp.
- Khi đang chờ lấy phiếu cũ ra, nút chụp bị khóa; trạng thái camera nhắc người dùng lấy phiếu cũ khỏi khung để tránh chấm trùng.
- Giữ nguyên việc kiểm tra đủ 4 góc và xác nhận chất lượng ảnh chụp cuối. Không thay đổi scanner.worker.js, thuật toán đọc SBD/mã đề/đáp án và tính điểm.
- Làm mảnh đường viền nhận diện, giảm độ phủ nền và giảm độ dày dấu X để quan sát nội dung phiếu rõ hơn.


## V.1.1.006 – Điều chỉnh nhịp xác nhận và thời gian khóa sau chấm

- Cửa sổ xác nhận camera còn 3 lần kiểm tra; tối thiểu 2 lần hợp lệ. Chu kỳ lấy mẫu 400 ms để cửa sổ 3 mẫu trải trên ít nhất 800 ms.
- Điều kiện chuyển động và xác nhận đủ 4 góc/mốc phụ vẫn được giữ; chỉ thay số lần và thời gian xác nhận.
- Sau khi chấm thành công, khóa thao tác chụp trong 5 giây. Hết thời gian tự mở lại nếu phiếu vẫn đạt điều kiện nhận diện.
- Đã bỏ theo dõi tọa độ phiếu vừa chấm và điều kiện chờ phiếu cũ biến mất trong 3 lần kiểm tra. Không còn cơ chế chặn lần chụp tiếp theo dựa trên nhận dạng phiếu cũ.
- Bỏ tạo dấu vân tay ảnh và chữ ký nội dung để cảnh báo/chặn phiếu trùng; không còn đánh dấu kết quả là “Trùng phiếu”. Trạng thái rà soát vẫn kiểm tra mã đề không hợp lệ/không có khóa.
- Không thay đổi scanner.worker.js, tọa độ đọc đáp án, cách đọc SBD/mã đề, thuật toán chấm và cấu trúc dữ liệu phiên.


## V.1.1.009 – Điều kiện căn 3/4 dấu vuông góc

- Lưu bounding box của từng dấu vuông lớn tại bốn góc của phiếu trong từng ứng viên nhận diện.
- Yêu cầu ít nhất 3/4 dấu vuông lớn nằm trọn trong hình chữ nhật căn chỉnh tương ứng trên camera trước khi xác nhận ổn định và cho phép chụp. Điều kiện này không thay thế yêu cầu nhận diện đủ cả bốn góc và đủ các mốc phụ của bộ nhận dạng.
- Kiểm tra lại điều kiện 3/4 trên ảnh chụp độ phân giải gốc trước khi chuyển ảnh vào quy trình chấm.
- Giảm đường viền khung nhận diện xuống 1,5 px, nền phủ xanh xuống 1,5% và dấu X xuống 1,5 px.
- Không thay đổi thuật toán đọc SBD, mã đề, đáp án hoặc công thức tính điểm.


## V.1.1.009 – Kiểm tra hình chữ nhật và thu gọn nhập đáp án

- Bổ sung tiêu chí hình học: bốn góc định vị phải tạo thành một tứ giác lồi lớn, gần hình chữ nhật trong giới hạn phối cảnh; kiểm tra góc trong, độ song song tương đối của cạnh đối diện, tỷ lệ hai cặp cạnh và diện tích vùng phiếu.
- Áp dụng cùng kiểm tra trên ảnh xem trước và ảnh chụp cuối trước khi chuyển sang bộ xử lý chấm hiện tại.
- Bước Thiết lập mặc định chỉ hiển thị hai lựa chọn Nhập thủ công và Nhập Excel.
- Giao diện nhập đáp án thủ công chỉ mở khi người dùng nhấn Nhập thủ công; chức năng tải mẫu Excel vẫn nằm trong giao diện thủ công.
- Nhập Excel giữ nguyên hàm importAnswerExcel và cấu trúc dữ liệu đáp án hiện có.
- Không thay đổi scanner.worker.js ở các phần đọc SBD, mã đề, câu trả lời và tính điểm; chỉ bổ sung điều kiện hình học trước khi chấm.


## V.1.1.009 – Sửa logo và độ tương phản tiêu đề

- Thay logo SVG nhúng ảnh bằng tài nguyên PNG `assets/icon-192.png` ổn định hơn trong header.
- Bỏ bộ lọc đảo màu trên logo để không làm biểu tượng bị biến thành mảng trắng.
- Đổi chữ “Chấm TN” và dòng mô tả sang màu trắng có độ tương phản cao trên nền xanh dương.
- Giữ phiên bản trong tiêu đề, bộ nhớ đệm PWA và manifest đồng bộ ở V.1.1.009.


## V.1.1.010 – Khắc phục lỗi khởi tạo làm các nút không phản hồi

- Khôi phục phần tử `activeCodeLabel` trong khu vực mã đề. Hàm `renderConfig()` và `updateKeyCodeSelect()` cập nhật phần tử này ngay khi khởi tạo; khi phần tử bị thiếu, JavaScript dừng trước `wireEvents()`, khiến toàn bộ nút không được gắn sự kiện.
- Bổ sung kiểm tra null an toàn khi cập nhật nhãn mã đề để thay đổi giao diện sau này không làm ứng dụng dừng khởi tạo.
- Đồng bộ phiên bản tiêu đề, manifest, Service Worker và cache PWA lên V.1.1.010.
- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng hoặc tính điểm.


## V.1.1.011 – Mở rộng các khung giao diện trên điện thoại

- Mở rộng các thẻ Thiết lập, Mã đề đang soạn, Camera, Phiếu vừa chấm, Bảng kết quả và khu vực xuất để chiếm toàn bộ chiều ngang khả dụng trên màn hình điện thoại.
- Giữ khoảng đệm bên trong để nội dung và nút bấm không sát mép.
- Ảnh phiếu vừa chấm và cửa sổ xem ảnh sử dụng toàn bộ chiều rộng khả dụng, vẫn giữ chế độ hiển thị ảnh không méo.
- Chỉ thay đổi CSS và mã phiên bản PWA; không thay đổi app.js, scanner.worker.js hoặc thuật toán xử lý.


## V.1.1.013 – Tối giản nút điều khiển khi camera hoạt động

- Bỏ nút “Chọn ảnh phiếu” khỏi hàng điều khiển trong chế độ camera.
- Đưa “Chụp và chấm” và “Đóng camera” về cùng một hàng ở cạnh dưới màn hình.
- Giữ chức năng chọn nhiều ảnh ở khu vực “Chấm theo lô” và chức năng chấm lại ảnh gốc.
- Không thay đổi thuật toán nhận diện, xử lý ảnh, đọc đáp án hoặc tính điểm.


## V.1.1.013 – Tối giản nút điều khiển camera

- Bỏ nút “Chọn ảnh phiếu” khỏi giao diện camera đang hoạt động.
- Đặt “Chụp và chấm” và “Đóng camera” trên cùng một hàng điều khiển ở cạnh dưới khung camera.
- Giữ nguyên chức năng chọn nhiều ảnh trong khu vực “Chấm theo lô” và chấm lại ảnh gốc ở khu vực kết quả.
- Không thay đổi bộ nhận diện phiếu, đọc SBD, mã đề, đáp án và thuật toán tính điểm.


## V.1.1.014 – Cập nhật dòng nhận diện góc trên trái

- Thay dòng phụ “CHẤM PHIẾU TRẮC NGHIỆM” thành “Copyright @ by TVL”.
- Giữ nguyên logo, tên ứng dụng, màu sắc thanh tiêu đề và các chức năng hiện có.
- Đặt `text-transform: none` để giữ nguyên cách viết hoa/thường của dòng bản quyền trên giao diện.
- Cập nhật phiên bản hiển thị, cache-busting và Service Worker sang V.1.1.014.
- Không thay đổi thuật toán nhận dạng, xử lý camera hoặc chấm điểm.


## V.1.1.015 – Tổ chức lại mục Thiết lập

- Mục Thiết lập hiển thị tuần tự: tạo phiên mới, chọn/xem/sửa phiên đang mở, nhập đáp án cho phiên.
- Tạo phiên mới mở biểu mẫu riêng, cho phép chọn tên phiên, môn thi, loại phiếu, số câu và điểm từng phần I/II/III.
- Xem chi tiết phiên mở biểu mẫu chỉnh sửa riêng với Lưu lại, Xóa phiên và Đóng không lưu.
- Nhập thủ công mở cửa sổ theo mã đề; đáp án được tạm giữ trong phiên nhập và chỉ ghi vào phiên khi nhấn Lưu đáp án. Đóng không lưu sẽ hoàn tác thay đổi trong cửa sổ.
- Nhập Excel vẫn nạp trực tiếp đáp án vào phiên đang mở.
- Không thay đổi thuật toán nhận dạng và chấm điểm.


## V.1.1.017 – Tùy chọn quét SBD và chặn lưu khi thiếu định danh

- Bổ sung công tắc **Quét SBD** cạnh **Tự động chấm**, hiển thị trước và trong chế độ camera. Mặc định bật và ghi nhớ lựa chọn trên trình duyệt.
- Khi bật: ảnh camera chỉ được lưu/chấm nếu đọc được mã đề đủ 4 chữ số và SBD đủ 8 chữ số, không có cột định danh mơ hồ. Nếu thiếu, không tạo bản ghi, không lưu ảnh và hiện thông báo lớn: “Chưa có Mã đề/SBD. Hãy quét lại phiếu!”.
- Khi tắt: Worker bỏ qua vùng SBD, vẫn đọc mã đề; chỉ cần mã đề hợp lệ để tiếp tục chấm và lưu. SBD của bản ghi để trống.
- Áp dụng cho chụp tự động và chụp thủ công bằng camera. Chấm ảnh theo lô/chấm lại từ ảnh đã lưu giữ cách xử lý cũ.
- Không thay đổi thuật toán đọc đáp án, đánh giá đúng/sai hay công thức tính điểm.


## V.1.1.018 – Đổi tên danh sách và nút xuất theo danh sách

- Đổi nhãn “Danh sách SBD” thành “Danh sách Họ tên, SBD” tại mục Thiết lập.
- Đổi nhãn “Xuất theo SBD” thành “Xuất theo Họ tên, SBD” tại mục Kết quả.
- Đồng bộ thông báo, tên mẫu Excel và tên tệp xuất liên quan.
- Không thay đổi cấu trúc dữ liệu roster, thuật toán ghép SBD với kết quả hoặc thuật toán chấm.


## V.1.1.019 – Ngoại lệ chấm điểm theo từng câu và mã đề

- Bổ sung **Thiết lập ngoại lệ chấm điểm** trong màn hình Nhập đáp án thủ công. Ngoại lệ được lưu riêng theo từng mã đề trong từng phiên làm việc.
- Phần I: hỗ trợ chấp nhận nhiều đáp án (học sinh chọn một phương án thuộc danh sách được chấp nhận) hoặc cho toàn bộ điểm câu.
- Phần II: hỗ trợ luôn tính đúng từng ý a/b/c/d khi học sinh có tô Đúng hoặc Sai; ý bỏ trống không được cộng. Có thể cho toàn bộ điểm câu, không phụ thuộc bài làm.
- Phần III: hỗ trợ cho toàn bộ điểm câu, kể cả khi học sinh tô sai hoặc bỏ trống.
- Khi lưu đáp án/ngoại lệ, ứng dụng tính lại các phiếu đã chấm thuộc đúng phiên và mã đề; mã đề khác và phiên khác không bị ảnh hưởng.
- Bổ sung sheet Excel tùy chọn `NgoaiLe` vào mẫu đáp án; nếu không có sheet này, cách nhập đáp án Excel cũ vẫn hoạt động.
- Bổ sung ghi chú ngoại lệ vào file Excel kết quả. Các phiên cũ không có cấu hình ngoại lệ tiếp tục sử dụng cách chấm bình thường.
- Không thay đổi bộ nhận dạng camera, scanner worker, thuật toán đọc SBD/mã đề/đáp án và công thức tính điểm cơ bản.

## Kiểm thử ngoại lệ chấm điểm V.1.1.019

- Phần I: kiểm tra chế độ bình thường, chấp nhận nhiều đáp án và cho toàn bộ điểm câu (kể cả bỏ trống).
- Phần II: kiểm tra chế độ bình thường, ý được tính đúng khi có tô Đúng/Sai, ý bỏ trống không được cộng, và toàn bộ điểm câu khi bỏ trống.
- Phần III: kiểm tra đối chiếu số bình thường và toàn bộ điểm câu khi bỏ trống.
- Kiểm tra phiên/mã đề cũ không có ngoại lệ và kiểm tra tính cô lập ngoại lệ giữa các mã đề/phiên.
- Kiểm tra nhập sheet Excel NgoaiLe, nhiều mã đề, gộp các ý ngoại lệ và đáp án được chấp nhận.
- Kiểm tra cú pháp JavaScript/Worker/Service Worker, cấu trúc HTML/CSS, manifest và tính toàn vẹn gói ZIP.


## V.1.1.020 – Từ chối chấm khi thiếu định danh hoặc không có đáp án mã đề

- Trước khi tạo bản ghi, lưu ảnh gốc/ảnh căn chỉnh/ảnh đánh dấu và cập nhật bảng kết quả, ứng dụng xác nhận phiếu đã căn chỉnh hợp lệ, mã đề đủ 4 chữ số, mã đề tồn tại trong đáp án của đúng phiên và có ít nhất một dữ liệu đáp án/ngoại lệ có thể chấm.
- Khi bật Quét SBD, SBD phải đọc đủ 8 chữ số và không có ô rỗng, tô kép hoặc chưa rõ. Khi tắt Quét SBD trên camera, bước kiểm tra SBD được bỏ qua; mã đề vẫn bắt buộc.
- Thông báo từ chối phân biệt nguyên nhân: không nhận diện đủ 4 góc; chưa quét được SBD; chưa quét được Mã đề; mã đề không có trong đáp án phiên; hoặc mã đề đã tạo nhưng chưa có đáp án.
- Với camera, thông báo lớn hiển thị trên lớp kết quả và trạng thái quét. Với ảnh nạp từ tệp/chấm lại, thông báo lỗi hiển thị bằng toast.
- Từ chối trước khi tạo record và ghi IndexedDB, do đó không phát sinh kết quả/ảnh mới từ lần quét bị từ chối. Bản ghi cũ khi chấm lại không bị ghi đè nếu lần quét mới không hợp lệ.
- Không thay đổi thuật toán đọc SBD/mã đề/đáp án, cách tính điểm và cấu trúc dữ liệu kết quả hợp lệ; không thay đổi scanner.worker.js.

## Kiểm tra V.1.1.020

- SBD bật + SBD đọc rõ + mã đề hợp lệ, có đáp án: cho phép chấm.
- SBD bật + SBD thiếu/sai định dạng/tô kép: từ chối, báo lỗi SBD.
- SBD tắt + SBD thiếu + mã đề hợp lệ có đáp án: cho phép chấm.
- Mã đề thiếu/chưa đủ 4 số: từ chối, báo lỗi mã đề.
- Mã đề đọc được nhưng không có trong answerKeys của phiên: từ chối và nêu mã đề cụ thể.
- Mã đề có mục nhưng toàn bộ đáp án trống, không có ngoại lệ: từ chối và yêu cầu nhập đáp án.
- Phiếu không được căn chỉnh hợp lệ: từ chối và yêu cầu căn lại đủ bốn góc.
- Xác nhận lệnh từ chối nằm trước resultFromScan, putImage và records.push.


## V.1.1.034 – Khôi phục nền V.1.1.020 và bổ sung xuất PDF ảnh đã chấm

- Khôi phục mã nguồn ứng dụng từ V.1.1.020; không kế thừa các thay đổi nhận dạng, camera, đánh dấu và lưu ảnh của các nhánh V.1.1.021–V.1.1.030.
- Bổ sung nút **Xuất PDF ảnh đã chấm** tại Bước 3.
- PDF gồm một ảnh phiếu trên mỗi trang A4, giữ tỷ lệ ảnh và đặt ảnh ở giữa trang.
- Xuất theo phạm vi đang chọn (tất cả, phiên, môn, phòng hoặc lớp), dùng cùng bộ lọc phạm vi với các chức năng xuất hiện có.
- Mỗi trang sử dụng ảnh đánh dấu đã lưu và chèn tổng điểm/điểm từng phần giống cửa sổ xem ảnh. Ảnh được chuyển tạm sang JPEG chất lượng 0,92 để nhúng trực tiếp vào PDF; ảnh trong IndexedDB không bị thay đổi.
- PDF được tạo ngay trong trình duyệt, không cần thư viện bên ngoài hoặc kết nối mạng. Phiếu không còn ảnh được bỏ qua và thông báo số lượng.
- Không thay đổi scanner.worker.js, thuật toán nhận dạng, điều kiện camera, cách tính điểm, dữ liệu phiên và cấu trúc lưu ảnh.

## Kiểm tra V.1.1.034

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm tra duy nhất ID `exportPdfBtn`, đối chiếu listener với giao diện.
- Tạo PDF thử nghiệm nhiều trang từ ảnh JPEG; kiểm tra cấu trúc xref, số trang, kích thước A4 và giải mã ảnh nhúng.
- Xác nhận các tệp `scanner.worker.js` và `styles.css` không thay đổi so với V.1.1.020.

## V.1.1.034 – Giảm nhẹ cảnh báo dấu vết tẩy

- Phần I/II: tăng nhẹ ngưỡng tín hiệu ô thứ hai để gắn `RESIDUE` từ 0,10 lên 0,11; vết rất mờ dưới ngưỡng này không tự động tạo cảnh báo vàng.
- Phần III: tăng ngưỡng ô thứ hai trong nhánh tô rõ từ 0,095 lên 0,105.
- Phần III: với chữ số đơn lẻ có độ đậm vừa phải, vẫn giữ đáp án đã chọn; chỉ gắn `RESIDUE` nếu ô ứng viên thứ hai có tín hiệu từ 0,085 trở lên. Trước đây nhánh này luôn gắn vàng dù không có tín hiệu ô thứ hai đáng kể.
- Không thay đổi ngưỡng `DOUBLE`, cách chọn đáp án đã đọc được, điều kiện từ chối chấm, thuật toán nhận dạng hình học hoặc công thức tính điểm.
- Giữ nguyên nút và chức năng xuất PDF ảnh đã chấm.

## Kiểm tra V.1.1.034

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm thử trực tiếp hai hàm phân loại: tín hiệu phụ rất mờ không còn tạo cảnh báo vàng; dấu vết rõ hơn vẫn giữ `RESIDUE`; hai ô tô rõ vẫn giữ `DOUBLE`.
- Kiểm tra duy nhất ID trong HTML và sự hiện diện của nút `exportPdfBtn`.
- Xác nhận việc tạo PDF và giao diện lọc kết quả không bị thay đổi.


## V.1.1.035 – Mẫu danh sách và bảng tổng hợp điểm theo PDF tham chiếu

- Mẫu Excel danh sách tại Bước 1 đổi thứ tự cột thành `STT`, `Họ và tên`, `SBD`, theo mẫu tham chiếu; bộ đọc vẫn tương thích các mẫu cũ có thêm Lớp, Điểm, Ghi chú.
- Bổ sung bảng tổng hợp PDF tại Bước 3 theo bố cục mẫu: đơn vị, tiêu đề môn/phiên, phạm vi phòng/lớp, số thí sinh, điểm tối đa, bảng `STT – Họ và tên – SBD – Mã đề – Phần I – Phần II – Phần III – Tổng`, cách tính, ghi chú rà soát và khu vực giám khảo ký tên.
- Bảng PDF được sắp theo thứ tự danh sách đã nạp ở Bước 1; thí sinh chưa có phiếu vẫn có dòng và để trống điểm. Phiếu có cảnh báo được đánh dấu `*` ở tổng điểm và liệt kê lý do phía cuối.
- Nút `Xuất theo Họ tên, SBD` xuất Excel theo cùng cấu trúc bảng tổng hợp và kèm sheet ghi chú. Nút `Bảng tổng hợp PDF` xuất PDF A4 nhiều trang khi danh sách vượt 30 thí sinh.
- Không thay đổi thuật toán nhận dạng, camera, tính điểm, dữ liệu lưu trữ, ảnh chấm hoặc chức năng PDF ảnh đã chấm.

## Kiểm tra V.1.1.035

- Kiểm tra cú pháp `app.js` và `sw.js`, JSON manifest, ID giao diện không trùng và listener cho nút bảng tổng hợp PDF.
- Kiểm tra bộ đọc header `STT`, `Họ và tên`, `SBD` và tính tương thích alias `Số thứ tự`, `Họ tên`, `SBD`.
- Kiểm tra hàm ghép bảng tổng hợp: giữ thứ tự roster, nối kết quả theo SBD, thêm dấu `*` và ghi chú; giữ dòng trống điểm đối với học sinh chưa có phiếu.
- Kiểm tra bộ dựng trang A4 và xuất PDF bằng PDF 1.4, một ảnh bảng trên mỗi trang; kiểm tra PDF bằng trình đọc và render lại trang.
- Không thay đổi `scanner.worker.js` so với V.1.1.034.


## V1.1.041 – Mẫu Excel đáp án và danh sách phòng/lớp đã nhập

- Di chuyển nút “Tải mẫu Excel” đáp án ra Bước 1, đặt ngay cạnh “Nhập Excel”; không còn nằm trong hộp thoại nhập thủ công.
- Khu vực Chấm bài có ô nhập phòng/lớp và danh sách chọn lại những giá trị đã nhập trước đó.
- Nút “Xóa” chỉ gỡ mục khỏi danh sách gợi ý; không xóa dữ liệu phòng/lớp đã gắn trên phiếu đã chấm.
- Lịch sử gợi ý được lưu riêng theo từng phiên, tách biệt Phòng và Lớp, tối đa 100 mục cho mỗi loại trong mỗi phiên.
- Khi đổi hoặc tạo phiên, ứng dụng khôi phục giá trị gần nhất đã dùng trong phiên đó, không mang tên phòng/lớp từ phiên khác sang.
- Tự ghi nhớ giá trị khi xác nhận nhập hoặc bắt đầu chụp; có thể tiếp tục nhập giá trị mới trực tiếp.
- Không thay đổi `scanner.worker.js`, thuật toán nhận dạng, căn chỉnh, đọc đáp án hoặc chấm điểm.

## Kiểm tra V.1.1.041

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm tra mẫu Excel đáp án được chuyển đúng vị trí; ID `downloadKeyTemplate` chỉ xuất hiện một lần và listener vẫn gắn đúng nút.
- Kiểm tra thêm, chọn, xóa gợi ý Phòng/Lớp; danh sách tách biệt theo phiên và lưu trong `localStorage`.
- Kiểm tra chuyển phiên/tao phiên sẽ phục hồi gợi ý gần nhất của phiên mới.
- Kiểm tra 147 ID HTML không trùng lặp; các tham chiếu DOM mới đều có phần tử tương ứng.
- Xác nhận `scanner.worker.js` giữ nguyên so với V.1.1.038.
- Kiểm tra ZIP sau đóng gói.


## V1.1.041 – Rút gọn thông tin khi camera đang hoạt động

- Khi camera mở, ẩn hoàn toàn hàng nhập/chọn/xóa phòng hoặc lớp.
- Chỉ hiển thị tên phiên và phòng/lớp đang chấm ở thẻ ngữ cảnh camera.
- Các trường chọn, nhập và xóa phòng/lớp được khóa trong lúc camera hoạt động; khi đóng camera, quyền thao tác được khôi phục và trạng thái nút xóa được tính lại.
- Không thay đổi thuật toán nhận dạng, quét và tính điểm.

## Kiểm tra V1.1.041

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm tra ID giao diện không trùng lặp.
- Kiểm tra CSS trạng thái camera: chỉ còn thông tin phiên và phòng/lớp; hàng điều khiển nhóm bị ẩn.
- Xác nhận `scanner.worker.js` không thay đổi so với V1.1.039.


## V.1.1.041 – Làm nổi bật thông tin phiên/môn và ẩn dòng hướng dẫn khi camera mở

- Trước khi mở camera: tăng cỡ chữ thông tin Phiên/Môn, làm nổi bật bằng khung nền xanh nhạt và viền nhấn.
- Khi camera hoạt động: ẩn dòng “Canh đủ 4/4 góc phiếu…” ở giữa khung camera; chỉ tăng cỡ chữ thông tin phiên và phòng/lớp, không dùng khung nền nổi bật.
- Không thay đổi thuật toán nhận dạng, ổn định camera, xử lý ảnh hoặc tính điểm.


## V.1.1.042 – Bộ nhận dạng riêng cho BGD-HTK mẫu mới

- Bổ sung lựa chọn mẫu phiếu theo từng phiên: BGD-HTK mẫu cũ, BGD-HTK mẫu mới (vòng tròn trống, số 0–9 in bên cạnh) và BGD-TVL.
- Giữ nguyên profile BGD-HTK cũ để các phiên cũ tiếp tục đọc đúng mẫu đã dùng.
- Tạo profile BGD-HTK-NEW riêng, cập nhật tâm 8 cột SBD, 4 cột mã đề và 10 hàng số theo ảnh phiếu mới người dùng cung cấp.
- Dùng bộ phân loại chữ số chuyên dụng cho lưới vòng tròn trống: chuẩn hóa theo trung vị/nhiễu của 10 ô trong cùng cột, dùng độ đậm, độ phủ, tương phản và độ chênh giữa hai ứng viên.
- Tiếp tục khai thác 11 vạch định vị bên phải vùng SBD/mã đề để hiệu chỉnh hàng.
- Bổ sung chẩn đoán điểm cao nhất/thứ hai, độ chênh và độ tin cậy cho từng cột SBD/mã đề.
- Không thay đổi các vùng đáp án Phần I, II, III, thuật toán chấm điểm và BGD-TVL.
- Phiên mới mặc định vẫn chọn HTK mẫu cũ để bảo toàn tương thích; người dùng chọn rõ HTK mẫu mới cho phiếu có vòng tròn trống.
- Kiểm tra trên ảnh phiếu HTK mẫu mới người dùng cung cấp sau hiệu chỉnh phối cảnh: đọc SBD `56100079`, mã đề `0104`; nhận diện đủ `11/11` vạch định vị. Một cột SBD còn dấu vết ở ô thứ hai được giữ số đậm nhất và phát cảnh báo `RESIDUE`.
- Kiểm tra phân loại tổng hợp cho lưới 10 chữ số: một ô đơn được tô → `MARKED`; một ô vượt trội kèm tín hiệu phụ phù hợp vết tẩy → `RESIDUE`; hai ô tô tương đương → `DOUBLE`.
- Kiểm tra cú pháp JavaScript, JSON manifest, ID giao diện không trùng và toàn bộ tài nguyên tĩnh được tham chiếu đều tồn tại.



## V.1.1.044 – Ưu tiên hiện điểm sau khi đọc ô

- Worker gửi một sự kiện `recognized` ngay sau khi hoàn tất căn chỉnh và đọc SBD, mã đề, Phần I, II, III; sau đó tiếp tục dựng ảnh đánh dấu và mã hóa ảnh ở phía Worker.
- Main thread kiểm tra điều kiện từ chối chấm và gọi `resultFromScan()` đúng một lần ngay khi nhận sự kiện `recognized`; với camera, điểm được hiển thị trong banner trong lúc ảnh tiếp tục hoàn thiện.
- Khi Worker hoàn tất, ứng dụng dùng lại bản ghi đã tính điểm sớm, không gọi `scoreRecord()` lần thứ hai.
- Bỏ gọi `recalculateAll()` sau mỗi phiếu mới. Ứng dụng chỉ thêm/cập nhật bản ghi vừa chấm, lưu trạng thái một lần, cập nhật bộ đếm và chỉ dựng lại bảng nếu người dùng đang ở bước Kết quả.
- Ảnh overlay, ảnh đã nắn, chèn điểm và lưu IndexedDB vẫn được hoàn tất đầy đủ sau khi điểm đã hiện. Nếu bước hoàn thiện ảnh gặp lỗi sau khi đã nhận dạng, ứng dụng vẫn giữ bản ghi điểm và lưu ảnh gốc làm phương án dự phòng, kèm cảnh báo.
- Bổ sung chẩn đoán: thời gian từ lúc bắt đầu đến khi hiện điểm, nhận dạng, tính điểm, mã hóa ảnh, hoàn thiện ảnh, lưu IndexedDB và lưu dữ liệu phiên.
- Không thay đổi hàm `scoreRecord()`, công thức điểm, ngoại lệ chấm, bộ nhận dạng HTK cũ/mới, TVL hoặc quy tắc phân loại ô.

## Kiểm tra V.1.1.044

- Kiểm tra cú pháp `app.js`, `scanner.worker.js`, `sw.js` và JSON manifest.
- Kiểm tra luồng Worker có hai giai đoạn: `recognized` không kết thúc request; `complete` mới resolve Promise.
- Kiểm tra luồng `processPhoto()` tái sử dụng bản ghi đã chấm sớm, không gọi `recalculateAll()` sau chấm và không tính lại bản ghi lần thứ hai.
- Kiểm tra đường dự phòng: nếu hoàn thiện ảnh lỗi sau sự kiện nhận dạng, bản ghi điểm vẫn được giữ và lưu ảnh gốc nếu IndexedDB hoạt động.
- Bổ sung hàng chẩn đoán thời gian xử lý; kiểm tra ID giao diện không trùng lặp và tài nguyên tĩnh tồn tại.
- Không thử nghiệm trực tiếp trên điện thoại trong bản phát triển này; cần đo thực tế trên thiết bị sử dụng để so sánh thời gian hiện điểm.

## V.1.1.044 – Mặc định HTK mẫu mới và xóa kết quả theo phòng/lớp

- Đưa `Phiếu BGD-HTK (mẫu mới – ô tròn trống, số 0–9 bên cạnh)` lên đầu danh sách lựa chọn và đặt làm mặc định khi tạo phiên mới. Phiên cũ vẫn giữ loại phiếu đã lưu; không tự chuyển mẫu.
- Đổi thao tác xóa ở Bước 3 thành `Xóa kết quả phòng/lớp này`. Thao tác chỉ hoạt động khi đã chọn một phòng hoặc lớp cụ thể (hoặc nhóm chưa phân phòng/lớp) trong phiên đang lọc.
- Khi đang chọn `Tất cả phòng/lớp trong phiên`, nút xóa bị vô hiệu hóa và hướng dẫn chọn một nhóm cụ thể; không còn đường xóa toàn bộ phiên từ nút này.
- Xóa chỉ các bản ghi và ảnh thuộc nhóm đang chọn; giữ nguyên các phòng/lớp khác, danh sách học sinh, cấu hình phiên và đáp án.
- Khi ảnh phiếu vừa chấm thuộc nhóm bị xóa, làm mới thẻ phiếu vừa chấm từ bản ghi còn lại; nếu không thuộc nhóm bị xóa thì giữ nguyên.
- Không thay đổi scanner.worker.js, thuật toán nhận dạng, tính điểm, camera hoặc chức năng xuất.
