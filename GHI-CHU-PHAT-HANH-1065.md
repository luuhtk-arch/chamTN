# Chấm TN V.1.1.065

Bản phát hành này quay lại nền chức năng và giao diện V.1.1.057, sau đó chỉ thêm hai yêu cầu:

1. Bộ chọn thời gian chờ giữa hai lần quét camera: 0, 1, 2, 3, 5, 8 hoặc 10 giây; mặc định 5 giây; lưu riêng trên thiết bị; chỉ hiển thị khi camera chưa mở.
2. Nút xóa riêng từng phiếu cạnh nút Xem trong bảng Kết quả; yêu cầu xác nhận và xóa cả ảnh lưu tương ứng. Các phiếu khác và dữ liệu cấu hình không bị ảnh hưởng.

Không kế thừa các tính năng AI được bổ sung trong các bản 058–064. `scanner.worker.js` và `scoreRecord()` giữ nguyên như V.1.1.057.
