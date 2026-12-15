# Học Tiếng Anh

Một ứng dụng web, hai chương trình:

- **Mia**: chương trình học từ vựng, trò chơi 3D và quà cho bé Mia (thư mục `mia/`).
- **Người lớn**: giao tiếp mỗi ngày, luyện đọc có chấm điểm, du lịch và công tác nước ngoài (thư mục `adult/`).

Màn đầu tiên (`index.html`) cho chọn Mia hoặc Người lớn. Trong mỗi chương trình có nút **‹ Chọn Mia / Người lớn** để quay lại.

## Chạy trên laptop

Bấm đúp `Mo Ung Dung.bat`, trình duyệt sẽ tự mở http://localhost:5110.

## Kiểm thử

```powershell
npm test
```

## Đưa lên mạng

Web tĩnh, đưa nguyên thư mục này lên GitHub Pages. Không tải thư mục `node_modules` nếu có. Mọi đường dẫn đều tương đối nên chạy được trong thư mục con của địa chỉ Pages.

## Cài lên điện thoại

iPhone không cài được tệp ngoài App Store. Cách chính thức cho web là **Thêm vào MH chính**: mở địa chỉ trên Safari, bấm Chia sẻ, chọn **Thêm vào MH chính**. Biểu tượng hiện ở màn hình chính và mở toàn màn hình như ứng dụng. Android và laptop (Chrome, Edge) có nút **Cài ứng dụng** ngay trên màn chọn.

## Ghi chú

- Tiến độ của mỗi chương trình lưu riêng trong trình duyệt: Mia ở khóa `mia-adventure-v1`, Người lớn ở khóa `pho-tieng-anh-v1`. Bản cài trên màn hình chính của iPhone có bộ nhớ riêng, tách khỏi Safari.
- Chỉ màn chọn được cài dạng ứng dụng. `mia/` và `adult/` không có manifest riêng để khỏi cài nhầm thành hai biểu tượng.
- Thêm tệp mới vào `mia/` hoặc `adult/` thì thêm vào danh sách `FILES` trong `sw.js` của chương trình đó.
- Mia đang để `TEST_OPEN_WORLDS = true` trong `mia/js/config.js` (mở thử cả 10 thế giới 3D). Đổi thành `false` để khóa lại theo số cấp đã qua.
