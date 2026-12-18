# Hướng dẫn triển khai “Hộp quà may mắn”

Trò chơi chạy hoàn toàn miễn phí trên **Google Apps Script + Google Sheets** bằng tài khoản Google của cô.
Thời gian cài đặt khoảng 10 phút. Không cần cài phần mềm nào.

Cô chỉ cần 3 tệp trong gói tải về từ trang **Hộp quà may mắn** của Teacher Toolbox
(tên lớp và mật khẩu ban đầu cô nhập ở đó đã được điền sẵn vào `Code.gs`):

| Tệp | Dán vào đâu |
|---|---|
| `Code.gs` | tệp `Code.gs` trong trình soạn Apps Script |
| `Index.html` | tệp HTML mới tên **Index** |
| `appsscript.json` | tệp kê khai (manifest), không bắt buộc |

**Đổi tên lớp hoặc mật khẩu ban đầu sau này?** Tải lại gói với thông tin mới, dán đè `Code.gs` rồi triển khai lại (xem “Câu hỏi thường gặp”).

## Bước 1 – Tạo Google Sheet

1. Vào <https://sheets.new> để tạo một bảng tính mới, đặt tên ví dụ **Hộp quà lớp Mầm 1**.
2. Trên menu chọn **Tiện ích mở rộng → Apps Script** (Extensions → Apps Script). Một tab mới mở ra.

## Bước 2 – Dán mã

1. Trong tab Apps Script, mở tệp `Code.gs`, **xóa hết** nội dung có sẵn, dán toàn bộ nội dung tệp `Code.gs`.
2. Bấm dấu **＋** cạnh chữ “Tệp” → **HTML**, đặt tên đúng là `Index` (không gõ đuôi .html).
   Xóa nội dung mẫu, dán toàn bộ nội dung tệp `Index.html`.
3. Bấm biểu tượng 💾 **Lưu**.

> Mẹo mở tệp `Index.html` để sao chép: mở bằng **Notepad** (Windows) hoặc **TextEdit** (Mac), nhấn Ctrl/Cmd + A rồi Ctrl/Cmd + C.

## Bước 3 – Cấp quyền (chỉ làm 1 lần)

1. Trên thanh công cụ, chọn hàm **`setup`** rồi bấm **▶ Chạy** (Run).
2. Google hỏi quyền → **Xem xét quyền** → chọn tài khoản của cô.
3. Nếu thấy “Google chưa xác minh ứng dụng này”: bấm **Nâng cao** → **Đi tới … (không an toàn)** → **Cho phép**.
   (Đây là ứng dụng do chính cô tạo nên Google hiển thị cảnh báo này.)
4. Quay lại Google Sheet sẽ thấy trang tính **“Kết quả”** được tạo.

## Bước 4 – Triển khai và lấy đường link

1. Bấm **Triển khai → Tùy chọn triển khai mới** (Deploy → New deployment).
2. Bấm ⚙️ cạnh “Chọn loại” → **Ứng dụng web** (Web app).
3. Điền:
   - **Thực thi với tư cách:** *Tôi* (Me)
   - **Người có quyền truy cập:** *Bất kỳ ai* (Anyone)
4. Bấm **Triển khai**, sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).

Đây là đường link gửi cho phụ huynh (qua Zalo/Messenger). Có thể rút gọn bằng bit.ly hoặc tạo mã QR.

**Link quản trị cho cô:** thêm `?page=admin` vào cuối link, ví dụ
`https://script.google.com/macros/s/…/exec?page=admin`.
Hoặc bấm dòng “Khu vực giáo viên” ở cuối trang trò chơi.

## Bước 5 – Chuẩn bị trước giờ chơi

1. Mở link quản trị, đăng nhập bằng mật khẩu ban đầu (cô đã chọn khi tải gói; mặc định **`hopqua`**).
2. **Đổi mật khẩu ngay** (mục “Đổi mật khẩu quản trị”) để phụ huynh không vào được.
3. Ở mục **Danh sách học sinh**: dán tên các bé, **mỗi dòng một tên** (2–40 bé), giữ số vé tham dự là **3**, bấm **Lưu danh sách**.
   - Tên trùng nhau cần thêm ký tự phân biệt, ví dụ “Minh Anh A”, “Minh Anh B”.
   - Mỗi lần lưu, phần thưởng trong các hộp được xáo trộn lại ngẫu nhiên.
4. (Tùy chọn) Ở mục **Lời chúc trong hộp quà**: sửa lời chúc khi trúng vé và các lời chúc thường.
   - Gõ `{ten}` để chèn tên bé, ví dụ “Chúc mừng bé {ten}!”.
   - Bấm biểu tượng bên trái để đổi emoji; nút **★** để lời chúc đó luôn có trong ván; nút **✕** để xóa.
   - Nếu có nhiều lời chúc hơn số hộp thường, mỗi ván chọn ngẫu nhiên; ít hơn thì một số lời chúc được lặp lại.
   - Bấm **Lưu lời chúc**. Chỉ sửa được khi chưa bé nào mở hộp.
5. Tự mở link trò chơi trên điện thoại để kiểm tra giao diện (đừng mở hộp).

## Trong lúc chơi

- Phụ huynh mở link → **Chọn tên bé** → chạm vào **1 hộp quà** → xem hiệu ứng mở hộp và phần thưởng.
- Khi một phụ huynh đang chọn tên, tên đó bị **giữ chỗ 2 phút** và hiện “Đang có người chọn…” trên máy người khác.
- Hộp đã mở và tên đã chơi được cập nhật cho mọi người trong vòng khoảng 2–3 giây.
- Nếu hai phụ huynh bấm cùng một hộp, máy chủ chỉ chấp nhận người bấm trước; người sau được báo “Hộp vừa được bạn khác mở, hãy chọn hộp khác”.
- Cô theo dõi trực tiếp ở trang quản trị hoặc trong trang tính **“Kết quả”** của Google Sheet.
- Khi tất cả các bé đã mở quà, màn hình hiện lời chúc mừng, pháo hoa và nút **Xem tổng kết phần thưởng**.

## Đặt lại trò chơi

Trang quản trị → **Đặt lại trò chơi** → gõ `DAT LAI` để xác nhận.
Toàn bộ kết quả bị xóa, danh sách học sinh giữ nguyên, phần thưởng được xáo trộn mới.

## Câu hỏi thường gặp

**Sửa mã rồi nhưng link vẫn chạy bản cũ?**
Phải triển khai lại: **Triển khai → Quản lý triển khai → ✏️ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai**. Link giữ nguyên.

**Quên mật khẩu quản trị?**
Trong Apps Script: ⚙️ **Cài đặt dự án → Thuộc tính tập lệnh**, xóa dòng `ADMIN_PASSWORD`. Mật khẩu trở về mật khẩu ban đầu trong `Code.gs`.

**Phụ huynh có xem trước được phần thưởng không?**
Không. Phần thưởng chỉ nằm trên máy chủ Google; trình duyệt chỉ nhận nội dung của những hộp đã mở.

**Dữ liệu nằm ở đâu?**
Trạng thái trò chơi nằm trong *Thuộc tính tập lệnh* của dự án Apps Script (khóa `HOP_QUA_STATE`); bản ghi dễ đọc nằm ở trang tính “Kết quả”. Tải lại trang hay đổi điện thoại đều không làm thay đổi kết quả.

**Có chịu được cả lớp cùng chơi một lúc không?**
Có. Mỗi lần mở hộp được xử lý tuần tự bằng khóa `LockService`; các lượt đọc trạng thái không cần khóa nên rất nhanh.
