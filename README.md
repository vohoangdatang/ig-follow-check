# Instagram Follow Check by Maru (1.11)

Tiện ích trình duyệt: quét follower/following của profile bạn xem được, rồi so sánh giữa các lần quét. Dữ liệu chỉ lưu trên máy.

- `chrome/`: chrome://extensions, bật Developer mode, Load unpacked, chọn thư mục này.
- `firefox/` (Firefox 140 trở lên): about:debugging#/runtime/this-firefox, Load Temporary Add-on, chọn file `manifest.json` trong thư mục này. Bản tạm sẽ mất khi đóng Firefox.

## Sử dụng
Mở một profile Instagram, bấm **Scan profile này**. Bấm icon tiện ích để mở dashboard.

Trong dashboard, mục **Cài đặt quét** chọn số lần quét bù. Càng nhiều lần thì càng lâu.

## Lưu ý
Dùng API không chính thức của Instagram. Quét nhiều có thể khiến tài khoản bị hạn chế, và danh sách có thể thiếu vài người.

## Lịch sử thay đổi

### 1.11
- Thêm nút **So sánh với lần trước** để xem thay đổi cả khi quét thiếu.

### 1.10
- Thêm Cài đặt quét trong dashboard: tự động theo số người, hoặc nhập số lần quét bù từ 0 đến 10.

### 1.9
- Chỉ so sánh follower/following khi quét đủ số, với lần đủ gần nhất trước đó.
- Quét bù nhiều lượt hơn, lỗi ở lượt bù vẫn giữ phần đã lấy được.

### 1.8
- Thêm phiên bản cho Firefox.

### 1.7
- Sửa lỗi nút Scan và Mở dashboard nhảy liên tục trên profile người khác.

### 1.6
- Bỏ khung bên trái, danh sách profile thành các nút bo tròn.

### 1.5
- Chuyển nút Scan và Mở dashboard xuống dưới hàng nút của profile, theo kiểu giao diện Instagram.
- Sửa lỗi không đọc được tổng số following trên giao diện tiếng Việt.

### 1.4
- Giao diện Giáng Sinh: tuyết (có nút tắt), dây đèn, rừng thông, viền tuyết trên cột.
- Thu gọn các cột.

### 1.3
- Dashboard 4 cột: Following, Follower, thay đổi following, thay đổi follower.
- So sánh với lần quét ngay trước đó, chọn xem lại được lần quét cũ.
- Thêm ảnh đại diện.
- Quét nhiều lượt rồi gộp lại để giảm sót người.

### 1.2
- Sửa lỗi không lấy được ID profile: thêm nhiều cách lấy, cho phép nhập tay.

### 1.1
- Nút Scan ngay trên trang profile, lưu dữ liệu riêng cho từng profile và từng lần quét, sửa lỗi phân trang gây thiếu hoặc trùng người.

### 1.0
- Quét follower/following, lọc người không follow lại, hủy follow, xuất CSV.
