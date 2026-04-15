# Hệ Thống Quản Lý Bán Vé Xe Khách (VeXeNhanh)

Dự án này là một hệ thống web quản lý và bán vé xe khách trực tuyến chuyên nghiệp. Giao diện được thiết kế hiện đại (Premium design, Glassmorphism, Micro-animations) mang lại trải nghiệm 30s nhanh chóng cho người dùng.

## Cấu trúc dự án:
- `server.js`: Web server NodeJS (Express) phục vụ API và Static files.
- `db.js`: Cấu hình kết nối cơ sở dữ liệu tới SQL Server (mssql).
- `.env`: Chứa thông tin cấu hình (Cổng, Database config...).
- `database.sql`: Mã SQL để tạo Database, Bảng, Ràng buộc và Mock data ban đầu.
- `public/`: Thư mục chứa giao diện Front-end
  - `index.html`: Giao diện chính (Tìm chuyến, Danh sách, Modal Đặt vé, Sơ đồ ghế thông minh).
  - `css/style.css`: File thiết kế (UI/UX) cao cấp.
  - `js/main.js`: Mã xử lý logic Front-end (Fetch API, cập nhật sơ đồ ghế, tính tiền).

## Hướng dẫn sử dụng:

### 1. Cài đặt Cơ Sở Dữ Liệu SQL Server
1. Mở SQL Server Management Studio (SSMS).
2. Mở file `database.sql` trong dự án.
3. Chạy toàn bộ file (Execute) để tạo database `BusBookingDB` và các bảng.
4. Nó cũng tự động chạy Stored Procedure `InitDummyData` để tạo một số dữ liệu mẩu.

### 2. Cấu hình Backend
1. Mở file `.env`
2. Chỉnh sửa thông tin kết nối Cơ sở dữ liệu cho đúng với máy của bạn:
   ```
   DB_USER=sa
   DB_PASSWORD=Mật_khẩu_của_bạn
   DB_SERVER=localhost
   DB_DATABASE=BusBookingDB
   ```
*(Lưu ý: Bạn phải bật TCP/IP cho SQL Server bằng SQL Server Configuration Manager)*

### 3. Chạy ứng dụng
1. Mở terminal tại thư mục dự án và chạy:
   ```bash
   npm install
   node server.js
   ```
2. Mở trình duyệt và truy cập: `http://localhost:3000`

### 4. Tính năng Front-end (Trải nghiệm thử)
- Ngay cả khi CSDL chưa kết nối thành công, bạn vẫn có thể trải nghiệm **Front-end UI** vì mình đã cài đặt Mock API (dữ liệu mẫu tĩnh) thay thế tự động khi có lỗi DB.
- Hãy thử click **"Chọn Chỗ & Đặt Vé"** để thấy sơ đồ thông minh khóa ghế và chọn chỗ!
