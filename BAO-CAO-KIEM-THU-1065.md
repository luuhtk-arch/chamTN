# Báo cáo kiểm thử – Chấm TN V.1.1.065

## Nền mã nguồn

- Nguồn: Chấm TN V.1.1.057.
- Hai tính năng mới: thời gian chờ tùy chọn trước lần quét tiếp theo; xóa một phiếu riêng lẻ có xác nhận.
- Không kế thừa các thay đổi AI từ nhánh V.1.1.058–V.1.1.064.

## Kiểm tra đã thực hiện

1. `node --check app.js`: đạt.
2. `node --check sw.js`: đạt.
3. `node --check usage-stats.js`: đạt.
4. Kiểm tra HTML: 153 ID, không trùng ID.
5. Kiểm tra manifest JSON: hợp lệ.
6. Kiểm tra 17 tài nguyên trong danh sách precache của Service Worker: không thiếu tệp.
7. Kiểm tra lựa chọn thời gian: mặc định 5 giây khi chưa có thiết lập; lưu được 2 giây; 0 giây tương ứng 0 ms.
8. Kiểm tra thao tác xóa: hủy xác nhận thì giữ phiếu; xác nhận thì xóa record và ảnh; lỗi IndexedDB thì giữ record.
9. Đối chiếu `scanner.worker.js`: giống hệt V.1.1.057.
10. Đối chiếu hàm `scoreRecord()`: giống hệt V.1.1.057.
11. Đối chiếu `usage-stats.js`, `usage-stats-config.js` và `theme-v1.1.057.css`: không thay đổi.

## Giới hạn

- Môi trường kiểm thử không cho phép mở trình duyệt Chromium tới trang localhost/file, nên chưa thực hiện được bài thử giao diện tương tác end-to-end trong trình duyệt.
- Chưa thử trực tiếp camera trên điện thoại.
- Không thay đổi thuật toán nhận dạng hoặc công thức tính điểm.
