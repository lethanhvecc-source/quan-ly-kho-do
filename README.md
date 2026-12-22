# Kho skin của tôi (CS2)

Trang tự ghi những skin CS2 đang có, hiện giá BUFF163 và YouPin của từng món và tổng giá trị kho.

## Đưa lên GitHub

1. Vào <https://github.com/new>, đặt tên ví dụ `kho-skin-cs2`, rồi bấm **Create repository**.
2. Bấm **uploading an existing file**.
3. Giải nén file zip, mở thư mục `kho-skin-cs2`, chọn **tất cả nội dung bên trong** rồi kéo vào trang GitHub. File `netlify.toml` phải nằm ngay ở ngoài cùng, không nằm trong thư mục con.
4. Bấm **Commit changes**.

## Deploy trên Netlify

1. Vào <https://app.netlify.com>, chọn **Add new project**, rồi **Import an existing project** và chọn GitHub.
2. Chọn repository vừa tạo. Netlify tự đọc `netlify.toml`, không cần điền gì thêm.
3. Bấm **Deploy**.

Nên deploy qua GitHub như trên. Nếu kéo thả thư mục trực tiếp vào Netlify, phần tự lấy giá mới có thể không chạy và trang chỉ dùng bản giá dự phòng.

Kiểm tra: mở `https://<tên-trang>.netlify.app/api/prices`. Thấy nhiều dữ liệu là phần lấy giá đang chạy.

## Kho của mỗi người lưu ở đâu

- Kho lưu trong trình duyệt của từng người (localStorage), không gửi lên máy chủ. Nhiều người dùng cùng lúc không thấy và không ghi đè kho của nhau.
- Thêm lại một skin đã có thì số lượng tăng thêm, không tạo dòng trùng. Riêng dao Doppler luôn tạo dòng mới, vì mỗi con có thể khác phase.
- Hai người dùng chung một trình duyệt trên cùng một máy sẽ thấy chung một kho.
- Đổi máy, đổi trình duyệt, đổi tên miền hoặc xóa dữ liệu trình duyệt thì kho không đi theo. Dùng nút **Tải bản sao lưu** và **Nhập bản sao lưu** ở cuối trang để chuyển.

## Giá

- `/api/prices` lấy giá từ [BuyCS2](https://item.buycs2.com), nếu lỗi thì chuyển sang [OpenSkin](https://openskin.dev). Tỷ giá lấy từ [ExchangeRate-API](https://www.exchangerate-api.com). Netlify giữ bản giá khoảng 10 phút để mọi người dùng chung.
- Nút **Cập nhật giá** gọi `/api/refresh` để lấy giá mới nhất mà nguồn đang có cho các món trong kho, không chờ 10 phút. Nguồn quét từng món theo nhịp riêng, nên có lúc bấm mà giá chưa đổi. Giờ ghi nhận giá hiện dưới tên từng món.
- Khi không lấy được giá mới, trang dùng bản dự phòng trong `public/` và luôn ghi rõ giờ của giá. Làm mới bản dự phòng: `npm run update-prices` (cần Node 20 trở lên).
- BuyCS2 và OpenSkin là dịch vụ bên thứ ba, có thể thay đổi hoặc ngừng. BuyCS2 không công bố điều khoản sử dụng API, nên nếu trang có nhiều người dùng thì nên hỏi họ trước. Khi đang dùng OpenSkin, giá theo phase Doppler của YouPin sẽ không có.
- Thông tin độ hiếm: [CSGO-API](https://github.com/ByMykel/CSGO-API). Trang không thuộc BUFF163, YouPin hay Valve.

## Cấu trúc

- `public/`: trang web và bản giá dự phòng
- `netlify/functions/prices.mjs`: địa chỉ `/api/prices`
- `netlify/functions/refresh.mjs`: địa chỉ `/api/refresh` cho nút Cập nhật giá
- `netlify/functions/images.mjs`: địa chỉ `/api/images`, trả về địa chỉ hình skin trên máy chủ ảnh của Steam
- `lib/prices.mjs`: tải và rút gọn bảng giá
- `scripts/update-prices.mjs`: làm mới bản dự phòng
