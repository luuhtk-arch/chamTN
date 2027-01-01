# Chấm TN V.1.1.056

## V.1.1.056 – Bỏ xác nhận thủ công SBD/mã đề

- Đã loại bỏ hộp thoại cho phép giáo viên nhập SBD/mã đề thay cho kết quả nhận dạng của camera.
- Khi SBD hoặc mã đề không đọc đủ tin cậy, ứng dụng thông báo nguyên nhân và yêu cầu căn lại/chụp lại; không tự chấm và không lưu kết quả của lần quét đó.
- Giữ nguyên chức năng chỉnh sửa thông tin của một kết quả đã lưu trong màn hình Kết quả; chức năng này không phải xác nhận thủ công trong lúc quét.
- Giữ nguyên luồng chụp 3 khung hình, hiệu chỉnh cục bộ SBD/mã đề, bộ nhận dạng, quy tắc cảnh báo vàng và công thức tính điểm của V.1.1.055.

## V.1.1.055 – Tăng độ bền nhận dạng SBD/mã đề khi lóa nhẹ hoặc giấy cong nhẹ

### Thay đổi
- Dò viền tâm ô trong vùng SBD/mã đề với cửa sổ hiệu chỉnh rộng hơn; các phần trả lời giữ nguyên cửa sổ cũ.
- Nhận diện 11 vạch căn HTK bằng ngưỡng tương phản thích nghi theo nền cục bộ; giảm số vạch tối thiểu từ 6 xuống 4 nhưng bắt buộc các vạch phát hiện phải phủ đủ chiều cao vùng SBD/mã đề.
- Với phiếu BGD-TVL, dùng hai mốc neo nội bộ trong vùng định danh để ước lượng trôi hàng SBD/mã đề một cách giới hạn.
- Lấy 3 khung hình camera liên tiếp, đánh giá hình học và độ nét, rồi chọn khung hình tốt nhất trước khi nhận dạng cuối cùng.
- Vùng SBD/mã đề được tách đánh giá chất lượng riêng; khi chữ số không đủ tin cậy, lần quét bị từ chối và yêu cầu quét lại.

### Không thay đổi
- Công thức tính điểm và luồng tính điểm.
- Tọa độ/hình học của ba mẫu phiếu.
- Quy tắc nhận dạng dấu tẩy, cảnh báo vàng và loại bỏ ô vàng khỏi đáp án.
- Độ phân giải xử lý 1800/1400 px.
- Hệ thống lưu trữ cục bộ và endpoint thống kê Cloudflare.

### Lưu ý
Hiệu chỉnh giấy cong ở bản này là hiệu chỉnh cục bộ giới hạn theo các mốc in hiện có, không phải mô hình dewarping phi tuyến toàn trang. Với giấy gấp mạnh, lóa trắng che mất nét hoặc thiếu mốc hình học, app vẫn có thể yêu cầu chụp lại. SBD và mã đề phải được camera nhận dạng đủ tin cậy; nếu không, giáo viên cần căn lại phiếu và quét lại.

### Kiểm soát bổ sung
- Nếu không tạo được ảnh đánh giá trong loạt chụp 3 khung hình, camera tự mở lại cơ hội thử sau thời gian chờ ngắn; không giữ nút chụp ở trạng thái khóa.
- Ngưỡng nhận vạch ngang HTK được hiệu chỉnh để hỗ trợ vạch mảnh ở kích thước phiếu 1400 px.
- Chấm điểm chọn khung hình camera ưu tiên độ nét của cả hai vùng SBD và mã đề, có phạt tương đối khi vùng định danh bị bão hòa sáng; đây chỉ là tiêu chí xếp hạng 3 khung hình, không tự phục hồi vùng lóa đã mất chi tiết.
