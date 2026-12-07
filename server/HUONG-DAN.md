# Cây lắng nghe (DeepSeek): cách bật

Người chơi không chọn cảm xúc. Cây tự cảm nhận tâm trạng từ lời kể và giọng nói:

- **Có máy chủ DeepSeek:** cây hiểu cả ý ngầm, tự đoán cảm xúc và độ mạnh, rồi đáp lại bằng lời riêng. Lúc gieo hạt, DeepSeek còn góp ý chọn loài cây.
- **Không có máy chủ, mất mạng hoặc hết tiền:** cây tự cảm nhận bằng bộ đọc trên máy (từ khóa tiếng Việt và giọng nói).

Khóa DeepSeek **không bao giờ** nằm trong APK hay trang web. Khóa chỉ nằm trong một máy chủ trung gian nhỏ (Cloudflare Worker, gói miễn phí). Mọi bước dưới đây làm được trên điện thoại.

## 1. Lấy khóa DeepSeek
1. Vào https://platform.deepseek.com, đăng ký và đăng nhập.
2. Nạp một ít tiền (Top up). DeepSeek trả trước, nên hết tiền thì dừng, không bị trừ quá.
3. Vào **API keys**, chọn **Create new API key**, rồi sao chép khóa (dạng `sk-...`).

## 2. Tạo máy chủ trung gian
1. Vào https://dash.cloudflare.com và đăng ký tài khoản miễn phí.
2. Chọn **Workers & Pages**, rồi **Create**, rồi **Start with Hello World** (hoặc "Create Worker"). Đặt tên, ví dụ `cay-lang-nghe`, rồi bấm **Deploy**.
3. Bấm **Edit code**. Xóa hết mã mẫu, dán toàn bộ nội dung tệp `worker.js`, rồi bấm **Deploy**.
4. Quay lại Worker, chọn **Settings**, rồi **Variables and Secrets**, rồi **Add**:
   - Type: **Secret**
   - Name: `DEEPSEEK_API_KEY`
   - Value: khóa `sk-...` ở bước 1
   
   Bấm **Deploy**.
5. Sao chép địa chỉ Worker, dạng `https://cay-lang-nghe.<ten-ban>.workers.dev`.

## 3. Gắn vào app (người chơi không thấy gì)
1. Vào kho GitHub, chọn **Settings**, rồi **Secrets and variables**, rồi **Actions**, rồi tab **Variables**, rồi **New repository variable**.
2. Name: `LG_AI_URL`, Value: địa chỉ Worker ở bước 2. Bấm **Add variable**.
3. Vào tab **Actions**, chọn **Build APK và bản web**, rồi **Run workflow**. Cũng có thể đợi lần đẩy code tiếp theo.

Khi build, địa chỉ được gắn thẳng vào app. Giao diện không có ô cài đặt nào về AI: cây cứ thế lắng nghe. Nếu máy chủ lỗi hoặc mất mạng, cây lặng lẽ dùng bộ đọc trên máy. Mục Cài đặt chỉ có một dòng nhỏ báo rằng lời tâm sự được gửi đến máy chủ để cây cảm nhận.

## Tùy chọn của Worker (Variables)
| Tên | Ý nghĩa |
|---|---|
| `DEEPSEEK_MODEL` | Mặc định `deepseek-flash` (nhanh, rẻ). Đặt `deepseek-v4-pro` nếu muốn hiểu sâu hơn, giá cao hơn khoảng 4 lần. |
| `DEEPSEEK_THINKING` | `enabled` để mô hình suy nghĩ trước khi đáp: tinh tế hơn nhưng chậm hơn vài giây. Mặc định là tắt. |
| `ALLOW_ORIGINS` | Chỉ cho phép trang của bạn gọi: `https://hdhvhit123.github.io,https://localhost` (`https://localhost` là app Android). Để trống thì cho phép mọi nguồn. |

## Chi phí
Với `deepseek-flash`, mỗi lần tâm sự tốn khoảng 1.500 token gửi vào và 250 token trả về. Như vậy là chưa tới 0,001 USD (khoảng 20 đồng) ở giờ cao điểm, và rẻ bằng nửa ngoài giờ cao điểm. Một người chơi tâm sự 3 lần mỗi ngày trong 30 ngày tốn khoảng 2.000 đồng.

## Riêng tư
- Worker không lưu lời kể. Nó chỉ chuyển lời kể đến DeepSeek và trả kết quả về.
- DeepSeek xử lý dữ liệu theo chính sách của họ.
- Dữ liệu của cây vẫn chỉ nằm trên máy người chơi.
