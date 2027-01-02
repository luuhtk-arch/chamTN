# Hướng dẫn sử dụng – Chấm TN V.1.1.065

Bản này được xây dựng trở lại từ nền mã nguồn V.1.1.057 và chỉ bổ sung hai chức năng được yêu cầu. Không kế thừa các chức năng AI của các bản V.1.1.058–V.1.1.064.

## 1. Chọn thời gian chờ giữa hai phiếu

1. Mở Bước **2. Chấm bài**.
2. Trước khi mở camera, tìm mục **Thời gian chờ quét phiếu tiếp theo**.
3. Chọn một trong các mức: **0, 1, 2, 3, 5, 8 hoặc 10 giây**.
4. Mặc định là **5 giây**, tương tự hành vi của bản V.1.1.057.
5. Cài đặt được lưu riêng trên trình duyệt/thiết bị. Khi mở camera, mục chọn thời gian tự ẩn; đóng camera thì mục này xuất hiện lại.

Thời gian chờ chỉ áp dụng sau khi một phiếu được chấm thành công bằng camera. Nếu chọn 0 giây, ứng dụng bỏ thời gian khóa bổ sung; phiếu tiếp theo vẫn phải vượt qua điều kiện ổn định camera và nhận diện hình học hiện có. Chấm theo lô và chấm lại ảnh không bị ảnh hưởng.

## 2. Xóa riêng một phiếu trong Kết quả

1. Mở **3. Kết quả**, chọn phiên và phòng/lớp cần xem.
2. Tại dòng của học sinh, nút **Xóa** nằm cạnh nút **Xem**.
3. Bấm **Xóa**. Hộp xác nhận sẽ hiển thị SBD, mã đề, điểm và phiên làm việc.
4. Chỉ khi xác nhận, ứng dụng mới xóa kết quả cùng ảnh gốc/ảnh đã chấm của phiếu đó.

Nếu thao tác xóa ảnh trong IndexedDB thất bại, ứng dụng giữ lại dòng kết quả để tránh mất dữ liệu không đồng bộ. Danh sách học sinh, cấu hình phiên và các phiếu còn lại không bị xóa.

## 3. Cập nhật website

- Sao lưu thư mục ứng dụng đang chạy.
- Giải nén ZIP và tải toàn bộ nội dung thư mục `Cham-TN_V.1.1.065` lên hosting tĩnh.
- Nếu đã cấu hình thống kê Cloudflare, giữ lại URL endpoint hiện có trong `usage-stats-config.js` trước khi thay thế.
- Đóng/mở lại PWA hoặc tải lại website để Service Worker dùng cache V.1.1.065.
