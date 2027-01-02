# Hướng dẫn kiểm thử – Chấm TN V.1.1.066

## 1. Trước khi mở camera

1. Mở mục **2. Chấm bài**.
2. Xác nhận khung camera đen lớn không còn xuất hiện.
3. Kiểm tra vẫn thấy phiên, môn học, phòng/lớp, thời gian chờ và nút **Mở camera**.

## 2. Khi mở camera

1. Bấm **Mở camera** và cấp quyền camera nếu trình duyệt hỏi.
2. Khi video bắt đầu, khung preview xuất hiện cùng các khung căn chỉnh.
3. Kiểm tra thanh thông tin phiên và phòng/lớp hiển thị rõ, không bị video che hoặc cắt chữ.
4. Đổi phòng/lớp trước khi mở camera và xác nhận đúng tên đang chấm.
5. Bấm **Đóng camera**: preview phải biến mất. Mở lại camera: preview xuất hiện bình thường.

## 3. Trường hợp lỗi camera

Từ chối quyền camera hoặc thử mở camera trong ngữ cảnh không hỗ trợ HTTPS. Ứng dụng không được để lại khung đen lớn hoặc giữ camera hoạt động sau khi báo lỗi.

## 4. Thiết bị cần đối chiếu

Ưu tiên kiểm tra trên các điện thoại Android từng gặp lỗi thông tin phòng/lớp, sau đó kiểm tra trên iPad để bảo đảm bố cục cũ không bị ảnh hưởng.

## Cập nhật website

Sao lưu phiên bản đang dùng, tải toàn bộ thư mục V.1.1.066 lên hosting và tải lại PWA. Giữ URL thống kê Cloudflare trong `usage-stats-config.js` nếu đã cấu hình.
