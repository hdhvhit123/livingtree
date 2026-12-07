# Living Garden 3D

Cây ảo 3D lớn lên từ **lời tâm sự**, **giọng nói** và **cảm xúc** của bạn. Một mã nguồn web duy nhất (`www/`) chạy được:

- **Trên web**: mở `www/index.html` hoặc chạy `npm run serve` rồi vào http://localhost:8080
- **Trên Android**: đóng gói bằng [Capacitor](https://capacitorjs.com) thành APK (chạy offline, có micro)

## Cách cây được tạo

Người dùng **không chọn dáng cây**. Lúc gieo hạt, ứng dụng đọc lời kể (từ khóa chủ đề, độ dài câu, dấu chấm than/hỏi) và giọng nói (năng lượng, cao độ, biến thiên, nhịp, độ mềm) để suy ra **1 trong 50 loài cây**, mỗi loài tượng trưng một nét tính cách (Sồi: người che chở, Bách: người chính trực, Trầm hương: người mạnh lên sau tổn thương, Me: người hóm hỉnh...). Danh sách đầy đủ nằm trong `SPECIES` và `EXTRA_SPECIES` ở `www/garden.js`. Mỗi loài có kiến trúc cành riêng (thân xuyên ngọn, cành tầng, cành rủ, tán ô, rễ phụ...), lá vẽ thủ tục có gân/răng cưa/thùy, vỏ cây có vân.

Trong cùng một loài, các tham số liên tục (chiều cao, góc cành, độ uốn, mật độ lá...) cũng đến từ lời kể và giọng nói, nên hai người kể khác nhau sẽ có hai cây khác nhau. Phân tích chạy trên máy; nếu bật Cây lắng nghe (AI), lời kể được gửi qua máy chủ trung gian để AI góp ý. Đây là ánh xạ sáng tạo, không phải đánh giá tâm lý.

Sau khi gieo: lớn theo 30 ngày (tối đa 3 điểm chăm sóc/ngày), cảm xúc do cây tự cảm nhận từ lời kể và giọng nói (người chơi không chọn) nắn dáng và màu cây (không trừng phạt cảm xúc buồn), mỗi lần tâm sự làm tán dày hơn, hoa ký ức gắn lên cành.

## Build APK

**Cách 1, tự động (khuyên dùng):** mỗi lần đẩy lên nhánh `main`, workflow `.github/workflows/build.yml` sẽ:
- build APK và đăng ở [bản phát hành mới nhất](../../releases/latest) (tải `living-garden.apk` trực tiếp trên điện thoại);
- đăng bản web lên GitHub Pages.

APK ký bằng khóa debug cố định trong `android/app/debug.keystore`, nên bản mới cài đè lên bản cũ mà không mất dữ liệu.

**Cách 2, trên máy:** cần Node 18+, JDK 17 và Android SDK (cài Android Studio).

```bash
npm install
npm run apk          # = npx cap sync android && cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Hoặc `npx cap open android` để mở bằng Android Studio.

## Cấu trúc

```
www/index.html        giao diện
www/garden.js         genome, suy luận loài, tăng trưởng, cảm xúc, renderer 3D (Three.js 0.187)
www/vendor/three.module.js, three.core.js  Three.js 0.187 đi kèm để chạy offline (cùng bản với thư viện 00gamedevs)
android/              dự án Android do Capacitor tạo (đã thêm quyền micro)
```

## Thư viện 00GameDevs (nét màu nước)

- `www/vendor/00gamedevs/`: Round Tree, Pine Tree, Grass Clump, Flower Clump, Watercolor Tree 2 tải từ https://00gamedevs.com (giấy phép MIT, giữ nguyên ghi chú bản quyền ở đầu mỗi tệp; SHA-256 ghi trong `NOTICE.txt`).
- 12 loài cây vẫn mọc theo bộ gen suy ra từ lời kể và giọng nói, nhưng thân, lá, hoa được vẽ bằng chất liệu cọ `createVegetationMaterial` của thư viện.
- Loài thứ 13 "Cổ thụ màu nước" dùng nguyên Watercolor Tree 2; cảm xúc đổi màu lá, ánh sáng và gió.
- Cài đặt → Nét vẽ: chuyển giữa "Màu nước" và "Tả thực".

## Cây lắng nghe (AI)
Người chơi không chọn cảm xúc. Cây tự cảm nhận tâm trạng từ lời kể và giọng nói, bằng mô hình AI (SubQ mặc định; DeepSeek hoặc nền tảng chuẩn OpenAI khác) qua máy chủ trung gian `server/worker.js` (Cloudflare Worker). Khi không có máy chủ hoặc mất mạng, cây dùng bộ đọc trên máy. Địa chỉ Worker được gắn lúc build từ biến kho `LG_AI_URL`, giao diện không có cài đặt AI. Cách bật: xem `server/HUONG-DAN.md`. Khóa API chỉ nằm trong Worker, không nằm trong APK.
