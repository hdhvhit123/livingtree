# Cây lắng nghe (AI): cách bật

Người chơi không chọn cảm xúc. Cây tự cảm nhận tâm trạng từ lời kể và giọng nói:

- **Có máy chủ AI:** cây hiểu cả ý ngầm, tự đoán cảm xúc và độ mạnh, rồi đáp lại bằng lời riêng. Lúc gieo hạt, AI đọc tính cách của người chơi qua lời kể để chọn 1 trong 50 loài cây tính cách (app gửi kèm danh sách loài, nên thêm loài mới không cần sửa Worker).
- **Không có máy chủ, mất mạng hoặc lỗi:** cây lặng lẽ cảm nhận bằng bộ đọc trên máy (từ khóa tiếng Việt và giọng nói).

Máy chủ trung gian `worker.js` dùng được với **SubQ** (mặc định), **DeepSeek**, hoặc bất kỳ nền tảng nào theo chuẩn OpenAI. Khóa API **không bao giờ** nằm trong APK hay trang web, chỉ nằm trong Worker (Cloudflare, gói miễn phí). Mọi bước làm được trên điện thoại.

## 1. Lấy khóa SubQ
1. Vào https://console.subq.ai và đăng nhập.
2. Tạo một API key rồi sao chép lại.

## 2. Tạo máy chủ trung gian
1. Vào https://dash.cloudflare.com và đăng ký tài khoản miễn phí.
2. Chọn **Workers & Pages**, rồi **Create**, rồi **Start with Hello World** (hoặc "Create Worker"). Đặt tên, ví dụ `cay-lang-nghe`, rồi bấm **Deploy**.
3. Bấm **Edit code**. Xóa hết mã mẫu, dán toàn bộ nội dung tệp `worker.js`, rồi bấm **Deploy**.
4. Quay lại Worker, chọn **Settings**, rồi **Variables and Secrets**, rồi **Add**:
   - Type: **Secret**
   - Name: `AI_API_KEY`
   - Value: khóa SubQ

   Bấm **Deploy**. Với SubQ chỉ cần biến này.
5. Mở địa chỉ Worker, dạng `https://cay-lang-nghe.<ten-ban>.workers.dev`, trên trình duyệt. Nếu thấy `{"ok":true,...}` là máy chủ đã chạy. Sao chép địa chỉ này.

## 3. Gắn vào app (người chơi không thấy gì)
1. Vào kho GitHub, chọn **Settings**, rồi **Secrets and variables**, rồi **Actions**, rồi tab **Variables**, rồi **New repository variable**.
2. Name: `LG_AI_URL`, Value: địa chỉ Worker ở bước 2. Bấm **Add variable**.
3. Vào tab **Actions**, chọn **Build APK và bản web**, rồi **Run workflow**. Cũng có thể đợi lần đẩy code tiếp theo.

Khi build, địa chỉ được gắn thẳng vào app. Giao diện không có ô cài đặt nào về AI. Mục Cài đặt chỉ có một dòng nhỏ báo rằng lời tâm sự được gửi đến máy chủ để cây cảm nhận.

## Cập nhật Worker
Khi `worker.js` có bản mới, vào Worker trên Cloudflare, bấm **Edit code**, dán đè toàn bộ nội dung mới rồi **Deploy**. Các biến và Secret giữ nguyên.

## Đổi nền tảng hoặc mô hình (biến của Worker)
| Tên | Ý nghĩa |
|---|---|
| `AI_PROVIDER` | `subq` (mặc định), `deepseek`, hoặc `openai` cho nền tảng khác theo chuẩn OpenAI. |
| `AI_API_KEY` | Khóa của nền tảng (Secret). |
| `AI_MODEL` | Tên mô hình. Mặc định với SubQ là `subq-snap-1.3`: nhanh và hợp với việc đoán cảm xúc. Có thể đặt `subq-savant-1.4`: mô hình luôn suy nghĩ trước khi đáp, nên tinh tế hơn nhưng chậm hơn. Mặc định với DeepSeek là `deepseek-flash`. |
| `AI_BASE_URL` | Chỉ cần khi `AI_PROVIDER` là `openai`. Ví dụ `https://api.openai.com/v1`. |
| `ALLOW_ORIGINS` | Chỉ cho phép trang của bạn gọi: `https://hdhvhit123.github.io,https://localhost` (`https://localhost` là app Android). Để trống thì cho phép mọi nguồn. |

Đổi nền tảng chỉ cần sửa biến của Worker. Không phải build lại app.

## Riêng tư
- Worker không lưu lời kể. Nó chỉ chuyển lời kể đến nền tảng AI và trả kết quả về.
- Nền tảng AI xử lý dữ liệu theo chính sách của họ.
- Dữ liệu của cây vẫn chỉ nằm trên máy người chơi.
