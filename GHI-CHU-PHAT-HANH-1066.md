# Chấm TN V.1.1.066 – Cải thiện giao diện camera trên Android

## Thay đổi
1. Ẩn hoàn toàn vùng preview camera trước khi mở camera; chỉ hiện sau khi trình duyệt cấp stream camera.
2. Khi đóng camera hoặc mở camera thất bại, vùng preview được ẩn lại và media track được dừng.
3. Làm ổn định thanh thông tin phiên và phòng/lớp trong chế độ camera bằng bố cục flex, chiều cao tự động, không cắt nội dung; bổ sung màu nền tương phản và lớp hiển thị cao hơn preview.

## Không thay đổi
- Thuật toán nhận dạng, worker, công thức tính điểm.
- Thời gian chờ quét phiếu tiếp theo.
- Camera constraints, chọn 3 khung ảnh, lưu kết quả và thao tác khác.

## Kiểm thử
- Kiểm tra cú pháp JavaScript.
- Xác minh vùng camera có `hidden` ở trạng thái ban đầu và được bật/tắt ở đúng vòng đời mở/đóng camera.
- Xác minh Worker và hàm tính điểm không đổi.
- CSS cuối được ưu tiên để tránh các quy tắc grid/height/overflow cũ che thông tin phiên và phòng/lớp trên Android.
- Chưa có thử nghiệm trực tiếp trên thiết bị Android/iPad thật.
