# Chấm TN V.1.1.030

## Bản hiện tại – V.1.1.030: tăng thời gian ổn định camera

- Tăng thời gian ổn định tối thiểu trước khi tự động chụp từ 500 ms lên 800 ms.
- Cửa sổ xác nhận tăng từ 3 lên 4 mẫu; tối thiểu 2 mẫu phải hợp lệ và mẫu mới nhất phải hợp lệ. Với chu kỳ lấy mẫu 280 ms, 4 mẫu trải trên khoảng 840 ms để ngưỡng 800 ms có thể đạt được ngay cả khi Worker xử lý nhanh.
- Tăng cửa sổ ổn định từ 3 lên 4 mẫu để thời gian 800 ms có thể đạt được trên thiết bị xử lý nhanh với chu kỳ lấy mẫu 280 ms; vẫn yêu cầu tối thiểu 2 mẫu hợp lệ. Bốn mẫu cách nhau 280 ms tương ứng khoảng 840 ms từ mẫu đầu đến mẫu cuối.
- Không thay đổi thuật toán nhận diện hình học, kiểm tra độ nét, đọc SBD/mã đề/đáp án, phân loại dấu vết tẩy, công thức tính điểm, ảnh JPEG 0,92, đặt tên ảnh hoặc xuất PDF.
- Chỉ thay đổi tham số thời gian ổn định cùng thông báo hướng dẫn; chưa thử nghiệm trên camera điện thoại thực tế.

---

## Bản trước – V.1.1.029: tăng độ nhạy phát hiện dấu vết tẩy

- Tăng độ nhạy phát hiện vết chì/tẩy còn sót: ngưỡng tín hiệu ô thứ hai từ 0,135 xuống 0,10; độ đậm trung bình từ 0,085 xuống 0,065; tỷ lệ vùng tối từ 0,17 xuống 0,12; texture từ 0,055 xuống 0,045.
- Nới tỷ lệ tương đối giữa ô thứ hai và ô đậm nhất: score ratio 0,74 → 0,86; coverage ratio 0,78 → 0,88; mean ratio 0,72 → 0,84. Vẫn yêu cầu bằng chứng nét tẩy bị phân mảnh để tránh coi một ô tô rõ thứ hai là vết tẩy.
- Đổi thứ tự quyết định: khi ô đậm nhất đủ mạnh, ô thứ hai có đặc trưng tẩy và khoảng cách vượt trội đạt yêu cầu, chọn ô đậm nhất với trạng thái `RESIDUE` trước khi kiểm tra `DOUBLE`. Hai ô tô rõ, có hình thái tương tự và không có bằng chứng tẩy vẫn bị từ chối tự chọn. Nếu có tín hiệu giống tẩy nhưng khoảng cách không đủ rõ, phân loại `UNCERTAIN`.
- Áp dụng chung cho SBD, mã đề, Phần I, Phần II và từng cột Phần III; giữ nguyên quy tắc bình thường khi không có dấu tẩy.
- Bổ sung chẩn đoán cho vị trí cần rà soát: điểm hai ô, độ chênh, tỷ lệ score/mean/coverage/texture, baseline, noise và cờ bằng chứng tẩy. Chẩn đoán được lưu trong `answers.diagnostics.markReviewDetails` và hiển thị tối đa 12 dòng trong cửa sổ xem ảnh đã chấm.
- Không thay đổi công thức tính điểm, bố cục phiếu, quy trình lưu ảnh JPEG 0,92, tên ảnh, xuất PDF, điều kiện ổn định camera 500 ms, chu kỳ 280 ms hoặc khóa chụp 5 giây.
- Kiểm thử bộ phân loại bằng dữ liệu mô phỏng có kiểm soát: vết tẩy chiếm ưu thế → `RESIDUE` và chọn ô mạnh nhất; hai ô tô rõ có texture tương đồng → `DOUBLE`; tín hiệu nhạt/gần nhau → `UNCERTAIN`; tô sạch một ô → `MARKED`. Thử riêng classifier 4 lựa chọn và classifier 10 chữ số.
- Cấu hình ngưỡng cũng được ghi trong `answers.diagnostics.markClassifierConfig`; các vị trí có cảnh báo ghi độ đậm, margin, score ratio, mean ratio, coverage ratio, texture ratio, baseline/noise và bằng chứng tẩy.
- Bộ ngưỡng là cấu hình tăng độ nhạy ban đầu theo phản hồi test thực tế; cần tiếp tục kiểm chứng trên nhiều phiếu có dấu tẩy thật và các tình huống tô hai ô thật. Chưa xác nhận thống kê độ chính xác tổng thể trên nhiều thiết bị.

---

## Bản trước – V.1.1.028: phân loại dấu tô và dấu vết tẩy thành ba mức

- Bổ sung phân loại dấu tô theo ba nhóm có ý nghĩa nghiệp vụ: `RESIDUE` (còn dấu vết tẩy nhưng có ô đậm vượt trội), `DOUBLE` (ít nhất hai lựa chọn được tô rõ) và `UNCERTAIN` (độ đậm/hình dạng nét không đủ tin cậy). Ô trống vẫn là `EMPTY`; ô tô rõ một lựa chọn vẫn là `MARKED`.
- Phân biệt bằng độ đậm trung bình, tỷ lệ điểm ảnh tối, độ chênh hai ô, nền sáng cục bộ và độ phân tán/texture của nét. Có xét mức nền và nhiễu của từng nhóm ô để giảm nhầm lẫn với viền in sẵn.
- `RESIDUE`: chọn ô có tín hiệu đậm nhất, vẫn đưa lựa chọn vào tính điểm nhưng gắn cảnh báo cần rà soát. Trên ảnh, ô được chọn khoanh vàng kèm dấu `~`; nếu đáp án đó sai khóa thì có thêm chấm đỏ nhỏ để báo sai mà không làm mất ý nghĩa cảnh báo tẩy.
- `DOUBLE`: không tự chọn đáp án và không cho điểm phần lựa chọn đó; hai ô ứng viên được khoanh đỏ kèm dấu `!` để giáo viên xác nhận.
- `UNCERTAIN`: không tự chọn và không cho điểm phần lựa chọn đó; ứng viên được khoanh tím kèm dấu `?`.
- Áp dụng chung cho SBD, mã đề, Phần I, Phần II và các cột chữ số/ký hiệu của Phần III. Các ô bình thường vẫn giữ quy tắc màu xanh đúng, đỏ sai; ô trống không bị tô màu cảnh báo.
- Bổ sung cảnh báo chi tiết theo vị trí cột/câu, trạng thái rà soát trong bảng kết quả và cách làm mới cảnh báo sau khi giáo viên sửa câu trả lời. Các trường được sửa thủ công được đánh dấu `MANUAL` để không tiếp tục hiển thị cảnh báo cũ cho chính phần đã sửa.
- Không thay đổi điều kiện ổn định camera 500 ms, chu kỳ lấy mẫu 280 ms, thời gian khóa chụp 5 giây, tọa độ mẫu phiếu hoặc công thức tính điểm. Với `DOUBLE`/`UNCERTAIN`, chỉ phần lựa chọn không rõ bị bỏ khỏi tính điểm; các phần/câu khác vẫn được chấm bình thường.
- Kiểm thử bộ phân loại bằng các bộ điểm mô phỏng có kiểm soát: tô sạch, tô rồi tẩy còn vết mờ, tô hai ô rõ, lựa chọn yếu/mơ hồ và phiếu trống; kiểm tra riêng cột chữ số và màu đánh dấu ứng viên Phần III. Kiểm tra luồng cảnh báo, trạng thái rà soát và cú pháp JavaScript. Các ngưỡng hiện là bộ khởi đầu, cần hiệu chỉnh thêm bằng ảnh thật có tình huống tẩy từ nhiều thiết bị; chưa xác nhận độ chính xác thực địa trên camera điện thoại.

## Bản trước – V.1.1.027: thay màu vòng tròn sai đáp án

- Khi một ô được nhận diện hợp lệ nhưng đáp án khác khóa, vòng tròn tại chính ô được chọn đổi trực tiếp từ xanh sang đỏ; không còn vẽ thêm vòng đỏ lớn chồng bên ngoài.
- Áp dụng đồng nhất cho Phần I, Phần II và các chữ số/dấu trong Phần III.
- Ô hợp lệ và đúng đáp án vẫn màu xanh; ô không hợp lệ/tô nhiều ô/không chắc chắn/có dấu vết tẩy vẫn màu tím; các ô còn lại giữ màu trung tính.
- Không thay đổi tọa độ, cách nhận diện ô, đáp án đọc được, cảnh báo, công thức chấm điểm, lưu ảnh JPEG 0,92, đặt tên ảnh hoặc xuất PDF.
- Kiểm tra cú pháp và hồi quy bằng mẫu HTK/TVL: dữ liệu SBD, mã đề, đáp án, cảnh báo và ảnh đã nắn không đổi. Kiểm tra overlay xác nhận không còn vẽ vòng đỏ thứ hai chồng lên vòng xanh. Chưa thử nghiệm trực tiếp trên camera điện thoại.

## Bản hiện tại – V.1.1.026: trực quan hóa lỗi, đặt tên ảnh theo SBD và xuất PDF

- Vị trí điểm BGD-HTK: thêm dải ở mép trên ảnh; dòng đầu hiển thị SBD và mã đề, dòng tiếp theo là tổng điểm và điểm từng phần. Không che tiêu đề phiếu. BGD-TVL tiếp tục dùng ô Điểm in sẵn ở góc trên trái.
- Đáp án đã đọc được nhưng sai khóa được khoanh vòng tròn đỏ, thay cho dấu X cũ.
- Các ô không hợp lệ/mơ hồ hoặc có dấu vết tẩy (DOUBLE, UNCERTAIN, RESIDUE) được đánh dấu bằng vòng tròn tím; ô trống thông thường giữ màu trung tính. Đáp án đúng, hợp lệ vẫn có vòng xanh.
- Tên lưu metadata ảnh và tên khi xuất bộ ảnh bắt đầu bằng SBD, sau đó là phiên, môn và Phòng hoặc Lớp theo chế độ phân loại, kèm mã đề nếu đọc được. Tên tệp vẫn sử dụng phần mở rộng đúng theo MIME ảnh; tên trùng được thêm hậu tố lượt.
- Bổ sung nút **PDF ảnh đã chấm** tại bước Kết quả. Ứng dụng gom ảnh thuộc phạm vi lọc hiện tại (tất cả, phiên, môn, phòng hoặc lớp) thành một PDF nhiều trang A4, một phiếu mỗi trang, sắp theo thời gian chấm. Ảnh thiếu được bỏ qua và báo số lượng.
- PDF được tạo trực tiếp từ JPEG nhúng; ảnh phiếu được giữ tỷ lệ, căn giữa trang A4. Không cần thư viện PDF bên ngoài.
- Giữ nguyên nhánh JPEG 0,92 từ V.1.1.025; ảnh PNG/JPEG cũ vẫn được đọc, xem và xuất. Không sử dụng WebP.
- Không thay đổi thuật toán nhận dạng, tọa độ đọc đáp án, điều kiện từ chối chấm hoặc công thức tính điểm.
- Kiểm thử Chromium: kết quả nhận dạng/đáp án, cảnh báo và ảnh đã nắn trùng V.1.1.025 trên mẫu HTK/TVL; HTK đọc SBD `12345678`, mã đề `0101`, số lượng đáp án 40/8/6. Đã kiểm tra trực quan ảnh overlay, vị trí điểm và tạo PDF A4 hai trang từ hai ảnh mẫu. Chưa kiểm thử trực tiếp trên điện thoại.


## Bản trước – V.1.1.025: ảnh đánh dấu JPEG 0,92 (nhánh dựa trên V.1.1.023)

- Phát triển trực tiếp từ V.1.1.023, không lấy thay đổi WebP của V.1.1.024; không sử dụng WebP.
- Worker tiếp tục tạo ảnh đánh dấu PNG tạm thời không mất dữ liệu. Sau khi chèn tổng điểm và điểm từng phần, `app.js` mã hóa ảnh cuối đúng một lần thành JPEG với chất lượng 0,92.
- Ảnh cuối JPEG được lưu vào IndexedDB và khi xuất ảnh dùng phần mở rộng `.jpg` dựa trên MIME thực tế. Các ảnh PNG/JPEG đã lưu ở phiên bản cũ vẫn được đọc và xuất theo đúng định dạng.
- Ảnh gốc JPEG và ảnh đã nắn JPEG giữ nguyên quy trình, kích thước và chất lượng; không thay đổi dữ liệu đáp án, nhận dạng hoặc công thức chấm điểm.
- Nếu trình duyệt không tạo được JPEG, ứng dụng dùng PNG làm phương án dự phòng để không mất ảnh.
- Kiểm thử mẫu Chromium: JPEG 0,92 giảm kích thước ảnh đánh dấu cuối khoảng 45–47% so với PNG trên hai mẫu HTK/TVL đã dùng trong thử nghiệm. Đây là kết quả phụ thuộc ảnh đầu vào, không phải cam kết mọi phiếu.

## Nội dung nền kế thừa – V.1.1.023: hiển thị điểm sớm, hoàn thiện ảnh nền

- Tách thông báo kết quả nhận dạng khỏi công đoạn vẽ overlay và mã hóa ảnh trong Worker. Với luồng camera, Worker gửi SBD, mã đề, đáp án và chẩn đoán ngay sau khi đọc xong; ứng dụng tính điểm và hiển thị banner kết quả trước khi tiếp tục hoàn thiện ảnh.
- Lưu bản ghi điểm trước khi hoàn tất ảnh, sau khi trình duyệt đã có cơ hội vẽ kết quả ra màn hình. Nếu phần hậu xử lý ảnh lỗi, vẫn giữ bản ghi đã chấm và cố gắng lưu ảnh gốc.
- Chụp camera: tạo JPEG gốc và ImageBitmap song song trên cùng khung hình đã cố định, thay vì chờ mã hóa JPEG xong mới tạo bitmap.
- Luồng camera bỏ bước `recalculateAll()` sau mỗi phiếu; bản ghi vừa chấm đã được chấm một lần, bảng kết quả tổng thể cập nhật khi mở bước Kết quả. Luồng chấm ảnh hàng loạt và chỉnh sửa kết quả vẫn giữ cơ chế cập nhật hiện tại.
- Bổ sung thời gian hiển thị điểm, nhận dạng, hoàn thiện ảnh trong Worker, chèn điểm lên ảnh, ghi IndexedDB và chuẩn bị khung hình camera.
- Giữ nguyên thuật toán nhận diện, các điều kiện từ chối, cách đọc SBD/mã đề/đáp án, công thức tính điểm, điều kiện ổn định 500 ms, chu kỳ camera 280 ms và khóa chụp 5 giây.
- Kiểm tra hồi quy trên Chromium: với phiếu BGD-HTK tổng hợp đã tô, Worker đọc đúng SBD `12345678`, mã đề `0101`, 40 đáp án Phần I theo mẫu A–B–C–D lặp và các đáp án Phần II đã tạo; kết quả mới trùng nội dung câu trả lời và cảnh báo của V.1.1.022. Hash ảnh overlay và ảnh đã nắn trùng khớp. Với mẫu BGD-TVL, kiểm tra hình học và ảnh đầu ra cũng trùng khớp trên phiếu mẫu trắng. Sự kiện `recognized` luôn đến trước `complete`. Đây là kiểm tra hồi quy trong Chromium, không phải kiểm thử camera điện thoại thực tế.

## Bản trước – V.1.1.022: rút ngắn thời gian ổn định camera

- Hạ thời gian ổn định tối thiểu từ 800 ms xuống 500 ms.
- Giữ nguyên cửa sổ 3 lần kiểm tra, tối thiểu 2 lần phát hiện hợp lệ, chu kỳ lấy mẫu 280 ms, các điều kiện nhận diện/căn chỉnh, ngưỡng độ nét cuối và khóa chụp 5 giây.
- Không thay đổi thuật toán quét, đọc SBD, mã đề, câu trả lời, ngoại lệ chấm điểm hoặc công thức tính điểm.

## Bản trước – V.1.1.021: tối ưu tốc độ camera

- Đường kiểm tra camera nhắm chu kỳ 280 ms giữa thời điểm bắt đầu các lần lấy mẫu; nếu Worker bận, lần tiếp theo được lên lịch ngay khi tác vụ trước hoàn tất.
- Tính độ nét xem trước mỗi 4 khung hình; ảnh chụp cuối vẫn được kiểm tra trực tiếp từ ảnh gốc ở kích thước tối đa 720 px với ngưỡng cũ.
- Gộp xác nhận chất lượng ảnh cuối và quét vào một tác vụ Worker, bỏ lượt dò hình học riêng trước khi quét.
- Quét ảnh camera 1400 px trong ROI quanh phiếu đã chọn, có lề an toàn; giữ tọa độ nguồn để phép nắn phối cảnh tạo ảnh giống đường xử lý đầy đủ.
- Dùng lại ảnh xám, danh sách thành phần và các bộ đệm tạm; tối ưu vòng nắn phối cảnh bằng bước gia số theo từng hàng.
- Bổ sung số đo thời gian resize, ảnh xám, ngưỡng thích nghi, thành phần liên thông, ghép góc, nắn phiếu, đọc đáp án và mã hóa ảnh trong phần Trạng thái quét.
- Giữ nguyên điều kiện 3 lần kiểm tra/2 lần đạt/800 ms, đủ 4 góc và mốc phụ, điều kiện căn chỉnh 3/4 vùng, ngưỡng độ nét cuối và khóa chụp 5 giây.
- Không sửa phần đọc SBD, mã đề, câu trả lời, ngoại lệ chấm điểm hoặc công thức tính điểm.

## Lịch sử giao diện V.1.1.012 – Tinh gọn giao diện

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


## V.1.1.021 – Tối ưu tốc độ camera (chi tiết triển khai và kiểm thử)

- Chu kỳ camera mục tiêu 280 ms giữa thời điểm bắt đầu các lần kiểm tra; nếu Worker bận lâu hơn, lần tiếp theo bắt đầu ngay khi có thể, không cộng thêm 280 ms sau khi hoàn tất.
- Chỉ tính độ nét xem trước mỗi 4 lần kiểm tra; ảnh chụp cuối vẫn áp dụng ngưỡng độ nét cũ trên ảnh chuẩn hóa 720 px.
- Đường chấm ảnh camera dùng vùng quan tâm ROI quanh tứ giác đã chọn, có lề an toàn để giữ đủ dấu góc và mốc phụ.
- Gộp kiểm tra độ nét cuối và quét ảnh vào cùng tác vụ Worker; không chạy riêng một lượt dò hình học 720 px trước khi bắt đầu quét ảnh 1400 px.
- Tái sử dụng một lượt ảnh xám và phát hiện thành phần thích nghi cho bước tìm ứng viên cuối, bỏ lượt dò hướng/ngưỡng cố định lặp lại trên cùng ảnh camera.
- Tối ưu vòng lặp nắn phối cảnh bằng phép cập nhật gia số theo từng hàng; kiểm thử ảnh nắn so với bản trước cho kết quả điểm ảnh trùng khớp trên mẫu kiểm tra.
- Bổ sung số đo thời gian từng công đoạn vào mục Trạng thái quét: đổi kích thước, ảnh xám, ngưỡng thích nghi, thành phần liên thông, ghép góc, nắn phiếu và đọc đáp án.
- Giữ nguyên cửa sổ ổn định 3 lần kiểm tra, tối thiểu 2 lần đạt trong ít nhất 800 ms; giữ đủ 4 góc, mốc phụ, điều kiện 3/4 ô vuông trong vùng căn chỉnh và khóa sau chấm 5 giây.
- Không thay đổi thuật toán đọc SBD, mã đề, đáp án, ngoại lệ chấm điểm và công thức tính điểm.


### Kết quả so sánh hiệu năng trong Chromium

- BGD-HTK (phiếu đặt trong khung gần kín): trung vị quy trình xem trước + chụp cuối + quét giảm từ khoảng 688 ms xuống 409 ms trong bộ kiểm thử cục bộ.
- BGD-HTK (khung camera mô phỏng có lề và phiếu nghiêng 1,5°): trung vị giảm từ khoảng 601 ms xuống 416 ms; vùng xử lý ROI còn khoảng 69,3% diện tích khung ảnh.
- BGD-TVL: trung vị trong mẫu kiểm thử giảm từ khoảng 605 ms xuống 558 ms. Mẫu PDF cung cấp được nhận diện hình học; dữ liệu tô thử của mẫu này không dùng để xác nhận độ chính xác đọc SBD/mã đề.
- Ảnh sau nắn phối cảnh và dữ liệu câu trả lời so sánh giữa đường xử lý cũ/mới cho kết quả trùng nhau trên các mẫu kiểm thử. Với BGD-HTK có tô thử, SBD 12345678, mã đề 0101, 40 đáp án Phần I, 32 ý Phần II và 6 câu Phần III được đọc giống nhau.
- Đây là số đo trên Chromium chạy tại máy kiểm thử, không phải cam kết tốc độ trên mọi điện thoại. Cần đo thêm trên thiết bị thực tế và các điều kiện ánh sáng khác nhau.
