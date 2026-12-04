# Clipflow Studio

Ứng dụng tiếng Việt để quản lý video ngắn, cắt clip, tạo ảnh bìa và theo dõi lịch đăng theo GMT+7.

## Chạy trên máy cá nhân

Cần Node.js 20 trở lên. Chạy `node server.mjs` rồi mở [Studio](http://127.0.0.1:4173). Cài FFmpeg và thêm vào PATH hoặc đặt biến `FFMPEG_PATH` để cắt video.

Video và lịch lưu trong thư mục `.data`. Có thể đổi vị trí bằng `CLIPFLOW_DATA`. Hãy giữ tiến trình server chạy để gửi đúng giờ. Tác vụ đến hạn trong lúc server tắt sẽ được xử lý khi server chạy lại. Studio chạy trên loopback cho một người dùng. Cần bổ sung đăng nhập và kiểm soát truy cập trước khi đưa ra Internet.

## Kết nối dịch vụ đăng

| Kênh | Biến môi trường chứa URL HTTPS |
| --- | --- |
| YouTube Shorts | `CLIPFLOW_YT_WEBHOOK` |
| Facebook Reels | `CLIPFLOW_FB_WEBHOOK` |
| TikTok | `CLIPFLOW_TT_WEBHOOK` |
| Instagram Reels | `CLIPFLOW_IG_WEBHOOK` |

Có thể đặt thêm token tương ứng như `CLIPFLOW_YT_TOKEN`. Khởi động lại Studio sau khi cấu hình. Mỗi webhook cần được triển khai ở dịch vụ có quyền đăng trên nền tảng tương ứng. Người dùng chọn kênh, nhập mô tả và nhấn **Đăng ngay** hoặc **Lên lịch** để tạo tác vụ.

Studio gửi POST chứa nội dung nhị phân của video. Header `Content-Type` là MIME của video, `Authorization` chứa Bearer token nếu được cấu hình, và `X-Clipflow-Metadata` chứa JSON UTF-8 mã hóa base64url với các trường `title`, `caption`, `channel`. Dùng header `Idempotency-Key` để chống đăng trùng và trả lại cùng kết quả nếu nhận lại cùng mã tác vụ.

Trả về HTTP 2xx với JSON dạng `{"status":"published","postId":"mã-bài-đăng"}` sau khi xác nhận xuất bản. Studio đánh dấu cần xử lý nếu webhook báo lỗi, hết thời gian chờ hoặc chưa xác nhận xuất bản. Kiểm tra tình trạng trên dịch vụ đăng trước khi thử lại. Studio giữ nguyên mã chống trùng khi thử lại.

## Liên kết tài khoản bằng nút Kết nối

Đăng ký ứng dụng OAuth một lần cho mỗi nền tảng. Sau đó mở **Kênh kết nối**, nhấn **Kết nối**, đăng nhập trên trang của nền tảng và chấp thuận. Studio sẽ hiển thị tên tài khoản sau khi quay lại.

| Kênh | Biến môi trường | Đường dẫn chuyển hướng |
| --- | --- | --- |
| YouTube | `CLIPFLOW_YT_CLIENT_ID`, `CLIPFLOW_YT_CLIENT_SECRET` | `http://127.0.0.1:4173/oauth/yt/callback` mặc định |
| Facebook | `CLIPFLOW_FB_CLIENT_ID`, `CLIPFLOW_FB_CLIENT_SECRET`, `CLIPFLOW_FB_REDIRECT_URI` | `/oauth/fb/callback` trên địa chỉ HTTPS của Studio |
| TikTok | `CLIPFLOW_TT_CLIENT_ID` (Client Key), `CLIPFLOW_TT_CLIENT_SECRET`, `CLIPFLOW_TT_REDIRECT_URI` | `/oauth/tt/callback` trên địa chỉ HTTPS của Studio |
| Instagram | `CLIPFLOW_IG_CLIENT_ID` (Instagram App ID), `CLIPFLOW_IG_CLIENT_SECRET`, `CLIPFLOW_IG_REDIRECT_URI` | `/oauth/ig/callback` trên địa chỉ HTTPS của Studio |

Các biến `REDIRECT_URI` chứa URL đầy đủ. URL phải trùng với địa chỉ đăng ký trên trang cấu hình của nền tảng. Mở Studio từ cùng origin với URL chuyển hướng. Nếu dùng HTTPS, reverse proxy phải chuyển nguyên header Host và chỉ nên cho người được cấp quyền vào Studio.

### Bắt đầu với YouTube trên máy cá nhân

Trong Google Cloud, bật YouTube Data API v3, cấu hình màn hình đồng ý, thêm tài khoản kiểm thử nếu ứng dụng đang ở chế độ thử nghiệm và tạo OAuth client loại **Web application**. Đăng ký chính xác redirect URI trong bảng. Đặt biến môi trường và chạy lại server trong cùng cửa sổ PowerShell.

```powershell
$env:CLIPFLOW_YT_CLIENT_ID = 'client-id-cua-ban'
$env:CLIPFLOW_YT_CLIENT_SECRET = 'client-secret-cua-ban'
node server.mjs
```

Sau khi cấp quyền đọc kênh và tải video lên, chọn YouTube Shorts khi đăng hoặc hẹn giờ. YouTube quyết định video nào đủ điều kiện hiển thị dưới dạng Shorts. Studio lưu refresh token trong `.data/social.json` để tải lên khi đến giờ. Hãy giữ riêng tệp này và thư mục dữ liệu. Khi ngắt kết nối, Studio xóa token cục bộ. Bạn có thể thu hồi quyền trên trang cài đặt bảo mật của Google.

Facebook Login liên kết hồ sơ Facebook. TikTok Login Kit liên kết hồ sơ TikTok. Instagram API with Instagram Login dùng tài khoản chuyên nghiệp. Đăng bài lên ba nền tảng này tiếp tục dùng dịch vụ webhook đã được cấp quyền đăng. Tài khoản đích của webhook được quản lý trên dịch vụ đó.

## Tạo Shorts từ video dài

Trong thư viện, mở **Chỉnh sửa → Tạo Shorts**, chọn từ 1 đến 12 clip và thời lượng mục tiêu (tối đa 180 giây mỗi clip). Có thể sửa mốc bắt đầu, kết thúc và tên từng clip trước khi xuất, rồi chọn tỷ lệ 9:16, 4:5, 3:4, 1:1, 4:3, 16:9, 21:9 hoặc giữ tỷ lệ gốc. Các tỷ lệ đặt sẵn cắt giữa khung nguồn. Bộ clip được lưu vào thư viện. Tính năng cần cả FFmpeg và FFprobe trên PATH hoặc qua hai biến FFMPEG_PATH và FFPROBE_PATH.

Chế độ chia theo thời lượng chạy cục bộ. Để dùng tài khoản ChatGPT hoặc Claude, chọn trợ lý trên thẻ video, nhập ghi chú có mốc thời gian nếu có, rồi nhấn **Mở ChatGPT** hoặc **Mở Claude**. Clipflow mở trang chat và chuẩn bị yêu cầu để bạn dán và gửi. Luồng này dùng tài khoản web của bạn và không cần API key.

Quay lại Clipflow và dán JSON mà trợ lý trả về. Thẻ video hiển thị trợ lý đã chọn cùng trạng thái **Chờ phản hồi**, **Chờ duyệt**, **Đang xuất clip** hoặc **Đã xuất clip**. Trạng thái này phản ánh các bước trong Clipflow. Trình duyệt giữ phiên chờ hoặc duyệt để bạn có thể tiếp tục sau khi tải lại trang. FFmpeg cắt và xuất tệp trên máy chạy Studio.

### Dựng highlight qua Codex và Remotion

Chạy `npm install` để cài Remotion và các phụ thuộc. Cài Codex CLI và chạy `codex login` với cùng tài khoản hệ điều hành đang chạy Studio. Kiểm tra bằng `codex login status`. Nếu Studio không tìm thấy Codex qua PATH, đặt `CLIPFLOW_CODEX_PATH` trong `.env` thành đường dẫn tuyệt đối đến tệp thực thi Codex và khởi động lại bằng `npm start`. Remotion dùng Chrome hoặc trình duyệt headless tương thích. Có thể đặt `CLIPFLOW_CHROME_PATH` để chỉ định Chrome.

Trong thư viện bấm **Tạo qua Codex**, chọn số clip rồi bấm **Đồng ý và tạo Shorts**. Studio đọc phụ đề có sẵn hoặc dùng bộ lọc Whisper của FFmpeg để chuyển lời nói thành phụ đề tại máy. Mô hình Whisper đa ngôn ngữ ggml-tiny.bin được tìm trong thư mục dữ liệu, hoặc đặt đường dẫn tệp qua CLIPFLOW_WHISPER_MODEL. Khi có mô hình và bộ lọc Whisper, Studio có thể xử lý lời nói ngay cả với video chưa có phụ đề.

Studio gửi mốc chuyển cảnh, đỉnh âm lượng, trích đoạn phụ đề và các khung thời gian gợi ý qua phiên Codex đã đăng nhập. Khi dựng từng clip, Studio nhận dạng lại chính đoạn audio được cắt để phụ đề xuất hiện theo từng câu hoặc cụm thoại. Remotion ghép phụ đề, chữ mở đầu và hiệu ứng vào MP4 cục bộ. Nếu nhận dạng clip không có kết quả, Studio dùng phụ đề sẵn có tương ứng với đoạn cắt. Phụ đề và phân tích tín hiệu được xử lý cho tối đa một giờ đầu của video nguồn.

Studio hỗ trợ `whisper-cli` từ whisper.cpp khi FFmpeg thiếu bộ lọc Whisper. Trên macOS có thể cài bằng `brew install whisper-cpp`. Đặt mô hình đa ngôn ngữ `ggml-base.bin` hoặc `ggml-tiny.bin` trong thư mục dữ liệu, hoặc đặt đường dẫn qua `CLIPFLOW_WHISPER_MODEL`. Có thể chỉ định tệp thực thi bằng `CLIPFLOW_WHISPER_PATH` và ngôn ngữ bằng `CLIPFLOW_WHISPER_LANGUAGE=vi`.

Thẻ video hiển thị các bước phân tích, chọn highlight, dựng MP4 và hoàn tất. Giữ Studio chạy đến khi tác vụ hoàn tất. Các clip xuất hiện trong thư viện và có thể phát trực tiếp.

### Phong cách và tệp biên tập

Mặc định, lượt dựng mới chọn **Kêu gọi mua hàng V2**. Hai preset bán hàng dùng [skill biên tập bán hàng](styles/keu-goi-mua-hang/SKILL.md) để đề xuất bỏ câu đệm và câu lặp. Studio rút khoảng lặng dựa trên audio, ghép lại hình và tiếng, rồi cập nhật mốc phụ đề trên clip đã cắt. Phụ đề hiển thị số lượng, giá và tỷ lệ phần trăm bằng chữ số. Preset V2 lấy phong cách từ video Kelssie với chữ số xanh thép, phụ đề trắng gần giữa khung và chữ nghiêng vàng. Mục **Ảnh dẫn chứng** cho phép chọn ảnh thật và nhập số giây trên video nguồn. Studio hiển thị ảnh khi đoạn đó được giữ lại trong clip và xử lý ảnh trên máy.

Chọn **Review sản phẩm**, **Postcard** hoặc **Kêu gọi mua hàng** trong **Tạo qua Codex**. Xem thử câu mở đầu và phụ đề trên khung video. Trong **Nhập skill và kiểu chữ riêng**, bạn có thể chọn SKILL.md hoặc một tệp Markdown tối đa 20 KB. Clipflow gửi nội dung như ghi chú biên tập cho Codex. Tệp có thể mô tả cách chọn highlight, giọng chữ và khi nào nên dùng reaction. Clipflow không chạy script hoặc cài công cụ từ tệp.

Tệp style.json (tối đa 4 KB) thay đổi các thuộc tính hiển thị của phong cách. Ví dụ:

    {
      "accent": "#FFE78A",
      "text": "#FFFFFF",
      "background": "#151922",
      "font": "sans",
      "captionSize": 40,
      "captionPosition": 18,
      "captionMode": "keyword",
      "effects": "soft",
      "reactions": false
    }

Chỉ cần khai báo các trường muốn đổi. Màu dùng mã hex sáu chữ số. font nhận sans hoặc serif. captionSize từ 30 đến 48 và được tính theo khung rộng 720 px. captionPosition từ 10 đến 48, tính theo phần trăm từ đáy. captionMode nhận plain hoặc keyword. effects nhận none, soft hoặc lively.

### Tạo Shorts qua Claude Code

Cài Claude Code CLI chính thức trên máy chạy Studio và xác thực trong CLI bằng thông tin xác thực của bạn. Kiểm tra bằng claude auth status. Trong thư viện, chọn **Tạo qua Claude Code**, phong cách, tỷ lệ và phạm vi dữ liệu gửi Anthropic.

- **Chỉ mốc thời gian và tín hiệu highlight** gửi thời lượng, mốc chuyển cảnh và đỉnh âm lượng. Phụ đề được giữ trên máy và ghép vào MP4 tại đây.
- **Thêm phụ đề và SKILL.md** cho phép gửi thêm trích đoạn phụ đề và nội dung Markdown được chọn để Claude Code biên tập theo ngữ cảnh.

Studio dùng Claude Code để chọn đoạn và lên kế hoạch. Remotion dựng video trên máy. Tiến độ trên thẻ video hiển thị Claude Code, và clip hoàn chỉnh tự xuất hiện trong thư viện.

## Đăng nhiều kênh với Buffer và Cloudflare R2

Kết nối từng Page/tài khoản YouTube, Facebook, TikTok hoặc Instagram trong Buffer. Tạo API key ở Buffer và tạo một bucket Cloudflare R2 Standard dành riêng cho MP4 đã chọn đăng. Cấp quyền đọc/ghi thông qua token R2 giới hạn trong bucket này. Thêm Custom Domain công khai cho môi trường vận hành. Có thể dùng URL phát triển r2.dev để thử nghiệm. URL phải trỏ trực tiếp đến MP4 qua HTTPS, không yêu cầu đăng nhập và còn hoạt động khi Buffer đến giờ lấy video.

Đặt các biến sau trên máy chạy server Clipflow. Giữ thông tin xác thực ngoài Git.

| Biến | Nội dung |
| --- | --- |
| CLIPFLOW_BUFFER_API_KEY | API key của tài khoản Buffer |
| CLIPFLOW_R2_ACCOUNT_ID | Cloudflare Account ID |
| CLIPFLOW_R2_BUCKET | Tên bucket dành cho nội dung xuất bản |
| CLIPFLOW_R2_ACCESS_KEY_ID | Access Key ID của token R2 |
| CLIPFLOW_R2_SECRET_ACCESS_KEY | Secret Access Key của token R2 |
| CLIPFLOW_R2_PUBLIC_URL | URL gốc HTTPS công khai của bucket |

Khởi động lại Studio, mở **Kênh kết nối** và bấm **Đồng bộ kênh**. Trong **Đăng hoặc hẹn giờ**, chọn các kênh Buffer muốn đăng. Có thể chọn nhiều kênh của cùng nền tảng. Clipflow tải một bản MP4 lên R2 và tạo một bài riêng theo từng ID kênh. Vào **Lịch đăng** để xem trạng thái riêng. Các kênh yêu cầu thao tác thủ công có thể dùng chế độ nhắc đăng của Buffer.

Giữ server chạy đến khi thấy lịch đã được Buffer nhận. Sau đó Buffer sẽ đăng theo lịch đã nhận, kể cả khi server Clipflow tắt, miễn URL R2 còn hoạt động. Bản MP4 trong bucket hiện được giữ lại. Nếu dọn file thủ công, chờ toàn bộ bài dùng file đó hoàn thành và xử lý hết các bài cần thử lại.

### Vercel

R2 cung cấp URL video cho Buffer. Clipflow hiện chạy dưới dạng tiến trình Node thường trực, lưu dữ liệu trong thư mục .data và dùng FFmpeg/Remotion/Codex hoặc Claude Code trên máy chạy server. Để vận hành qua Vercel, có thể đặt giao diện trên Vercel sau khi tách API. Đặt worker xử lý video, xử lý hàng đợi và lưu trữ trạng thái trên máy hiện tại, VPS hoặc dịch vụ container có ổ đĩa bền vững. Đối với truy cập ngoài localhost, bổ sung xác thực người dùng trước khi công khai máy chủ. Không đưa file video dung lượng lớn qua Vercel Functions.

## Chỉnh trong Remotion

Mặc định, **Chỉnh trong Remotion** cho phép chọn **Tự dựng bằng Codex** hoặc **Tự dựng bằng Claude Code**. Clipflow chọn đoạn theo preset và SKILL.md tùy chọn, dựng MP4, nghe lại phụ đề và đối chiếu kế hoạch với skill. Khi phát hiện điểm cần sửa, Studio thử dựng lại một lượt và giữ bản có ít vấn đề hơn. MP4 tự xuất hiện trong thư viện, kèm dự án Remotion có thể mở lại để chỉnh tiếp. Những vấn đề còn lại hiện trên thẻ video nguồn và mục **Kết quả phụ đề**. Chọn **Chỉnh tương tác** nếu muốn mở phiên trợ lý và Studio để tự duyệt.

Trong **Thư viện video**, mở **Chỉnh sửa → Chỉnh trong Remotion**. Chọn Codex hoặc Claude Code, phong cách, tỷ lệ và đoạn nháp. Clipflow lưu dự án vào thư mục remotion-projects bên trong CLIPFLOW_DATA (mặc định là .data). Dự án có một bản sao video nguồn, phụ đề nếu Whisper nhận dạng được, composition.json để chỉnh thông số và EDIT-BRIEF.md để giao việc cho trợ lý.

Trên Windows, **Tạo và mở dự án** mở terminal tương tác và Remotion Studio trên localhost. Nếu trình duyệt chặn tab mới, bấm **Xem Studio** trong cửa sổ dự án. Nếu terminal không mở được, chạy codex hoặc claude từ thư mục dự án và yêu cầu đọc EDIT-BRIEF.md. Có thể mở lại một phiên qua nút **Dự án Remotion** trong thư viện.

Khi đã xem và duyệt clip, render bằng Remotion Studio với đích out/clip.mp4 hoặc chạy npm run render trong thư mục dự án. Sau đó bấm **Nhập MP4 vào thư viện** trong Clipflow. Khi di chuyển dự án sang máy khác, bỏ qua liên kết node_modules và chạy npm install trong thư mục dự án.
