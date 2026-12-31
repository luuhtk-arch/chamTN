# Chấm TN V.1.1.053

## V.1.1.053 – Tách nhận dạng SBD/mã đề khỏi bộ ngưỡng ô đáp án

- Tạo bộ phân loại riêng cho vùng SBD và vùng mã đề, không dùng chung ngưỡng với các ô đáp án Phần I, II, III.
- Với lưới SBD và mã đề kiểu cũ, dùng đánh giá tương phản theo từng cột (so với nền trung vị của 10 lựa chọn), kết hợp điểm tuyệt đối, độ chênh với nền, khoảng cách với lựa chọn thứ hai, diện tích và phân bố dấu chì.
- Với BGD-HTK mẫu mới (lưới bong bóng trống), tiếp tục dùng bộ phân loại riêng phù hợp lưới trống nhưng tăng độ nhạy với nét chì 2B nhẹ.
- Chỉ loại bỏ các hạt graphite gần mức nền, rất nhỏ và tập trung ở một vùng; không áp dụng bộ lọc bụi chì/đánh dấu vết tẩy đã siết cho vùng đáp án lên SBD/mã đề.
- Tách thống kê chất lượng ảnh của SBD và mã đề; cảnh báo vùng nào chưa rõ sẽ ghi rõ vùng đó, không gộp chung thành một khu vực nhận dạng.
- Có cấu hình ngưỡng riêng cho SBD và mã đề để tiếp tục hiệu chuẩn độc lập theo ảnh thực tế.
- Giữ nguyên bộ phân loại ô đáp án và các ngưỡng giảm cảnh báo vàng của V.1.1.052. Phần III vẫn sử dụng `classifyDigitColumn` theo bộ ngưỡng cũ.
- Giữ nguyên công thức tính điểm, tọa độ/hình học 3 mẫu phiếu, độ phân giải 1800/1400 px, camera, lưu trữ và thống kê Cloudflare.

## Lưu ý kiểm chứng

Các thay đổi được kiểm tra bằng kiểm thử tổng hợp đối với nét tô nhẹ, dấu rất mờ gần nền, hai lựa chọn gần nhau và chất lượng vùng SBD/mã đề tách biệt. Cần kiểm thử thực tế trên phiếu của từng loại mẫu để hiệu chuẩn cuối cùng; không khẳng định độ chính xác thực tế nếu chưa có ảnh gốc và SBD/mã đề chuẩn để đối chiếu.
