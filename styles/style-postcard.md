# Style Postcard — chữ cinematic kiểu "podcast phong cảnh"

> Phân tích từ video tham khảo: TikTok @leehao202 — "Hồi xưa còn nhỏ bây giờ mệt nhen" (51s, khung 1:1 1080×1080).
> Tinh thần: một tấm **postcard có giọng kể** — cảnh thiên nhiên quay chậm, màu film ấm, chữ ít nhưng đắt, chỉ "nổ" chữ lớn ở câu hook rồi để phụ đề nhỏ dẫn chuyện.

---

## 1. Tổng quan bố cục

| Thành phần | Vị trí | Khi nào xuất hiện |
|---|---|---|
| **Hook title** (chữ lớn, nhiều font) | 1/3 trên → giữa khung, căn trái | Chỉ ở câu mở đầu (0 → ~2.5s) |
| **Phụ đề tiếng Việt** (vàng cam) | Dưới cùng, căn giữa, ~85% chiều cao | Mỗi câu thoại, tắt trong khoảng nghỉ |
| **Phụ đề tiếng Anh** (trắng) | Ngay dưới dòng tiếng Việt | Cùng lúc với dòng tiếng Việt |
| Đoạn kết | Không chữ | ~6–8s cuối: để cảnh rộng "thở" |

Quy tắc: **chữ không bao giờ chiếm quá 1/3 khung** (trừ hook). Phần lớn thời lượng là cảnh + phụ đề nhỏ.

---

## 2. Hook title — kinetic typography trộn font

Ví dụ trong video: **HỒI NHỎ** *cứ nghĩ* / ***LỚN LÊN*** / *sẽ được* **TỰ DO**

### Cách trộn font (key của style)
Một câu được tách thành **từ khóa** và **từ nối**, mỗi loại một kiểu chữ:

| Vai trò | Ví dụ | Font gợi ý | Màu | Kích thước tương đối |
|---|---|---|---|---|
| Từ khóa chính | HỒI NHỎ, TỰ DO | Sans siêu đậm, rộng, IN HOA (Montserrat Black / SVN-Gilroy Heavy / Be Vietnam Pro Black) | Vàng cam | 100% |
| Từ khóa nhấn cảm xúc | LỚN LÊN | Cùng font trên nhưng **nghiêng (italic)** | Vàng cam | 100% |
| Từ nối kiểu "nói" | cứ nghĩ | Sans condensed, chữ thường (Oswald Medium / Roboto Condensed) | Trắng | ~40% |
| Từ nối kiểu "mơ mộng" | sẽ được | Serif italic / script mảnh (Playfair Display Italic / chữ viết tay) | Trắng | ~45% |

→ Tương phản **đậm–mảnh, hoa–thường, vàng–trắng, đứng–nghiêng** tạo nhịp đọc như đang nghe giọng kể.

### Layout
- Căn trái, lề trái ~3% khung.
- 3 dòng, dòng sau lệch phải dần (zig-zag nhẹ): dòng 1 sát trái, dòng 2 thụt ~15%, dòng 3 thụt ~25% và từ khóa cuối (TỰ DO) to nhất, tràn gần mép phải.
- Từ nối nhỏ đặt **ngang baseline dưới** của từ khóa lớn bên cạnh (như "cứ nghĩ" nằm cạnh chân chữ "HỒI NHỎ").
- Line-height chặt (~0.9).

### Hiệu ứng xuất hiện
- **Pop từng cụm theo nhịp voice**: mỗi cụm hiện đúng lúc giọng đọc tới từ đó (≈ 0.3–0.4s/cụm).
  - 0.5s: HỒI NHỎ → 0.9s: cứ nghĩ + LỚN LÊN → 1.25s: sẽ được → 1.5s: TỰ DO
- Kiểu hiện: cut-in / scale 0.9 → 1.0 + fade 4–6 frame, không bounce lố.
- **Text behind subject**: chữ nằm *sau* nhân vật — mũ/đầu người đi bộ che lên chữ ("LỚN LÊN", "sẽ được"). Cần tách nền người (roto/mask) và đặt layer người lên trên layer chữ.
- Toàn bộ hook giữ ~1–1.5s sau khi đủ chữ rồi **cut mất cùng lúc** khi chuyển cảnh (≈ 2.5s).

---

## 3. Phụ đề song ngữ

### Dòng tiếng Việt (chính): trắng + vàng xen kẽ, từ khóa nổi bật
> Cập nhật: không để cả dòng một màu cam (dễ nhàm). Dòng phụ đề dùng **nền trắng, tô vàng cam cho cụm ý chính**, và **phóng to từ khóa quan trọng nhất** của câu.

- Font: sans condensed đậm vừa (Oswald SemiBold / Roboto Condensed Bold), **chữ thường**.
- Cỡ cơ bản: ~3.2–3.5% chiều cao khung (≈ 36px ở 1080).
- Không nền, không viền; chỉ **drop shadow mềm** đen 40–50% để đọc được trên cỏ/trời.

**3 cấp chữ trong một câu:**

| Cấp | Dùng cho | Màu | Cỡ / kiểu |
|---|---|---|---|
| **Thường** | Từ nối, chủ ngữ, hư từ | Trắng `#FFFFFF` | 100%, SemiBold |
| **Nhấn** | Cụm ý chính (động từ / danh từ mang nghĩa) | Vàng cam `#F5A20F` | 100%, Bold |
| **Từ khóa** | 1 từ đắt nhất câu (cảm xúc, con số, đối lập) | Vàng cam `#F5A20F` | **125–140%, Bold/Black**, có thể IN HOA hoặc nghiêng |

**Quy tắc xen kẽ:**
- Mỗi câu có **1 từ khóa** (tối đa 2 nếu câu có vế đối lập) và 1–2 cụm nhấn; phần còn lại trắng.
- Không để quá 50% số chữ trong câu là màu vàng, nếu không sẽ mất tác dụng nhấn.
- Có thể xen kẽ theo **vế câu**: vế 1 trắng, vế 2 vàng (hợp với câu đối lập "hồi nhỏ… / lớn lên…").
- Các từ khóa nên đồng bộ với chủ đề video (tự do, tiền, tương lai, tổn thương…) để người xem đọc lướt vẫn hiểu mạch.

**Ví dụ áp dụng lên câu trong video gốc** (`[vàng]`, `**TỪ KHÓA**`):
- ai ngờ chỉ là `[đổi]` **NỖI LO** của bố mẹ
- ngày bé `[buồn thì khóc]`, đói thì ăn, `[mệt thì ngủ]`
- cả thế giới gói gọn trong **MỘT NGÀY**
- lớn lên rồi, sáng mở mắt đã nghĩ đến **TIỀN**
- tôi nhắm mắt vẫn chưa thôi nghĩ về **TƯƠNG LAI**
- vì tiền nhà đâu có giảm chỉ vì mình đang **tổn thương**
- dù `[chẳng muốn]` **chút nào**

**Animation từ khóa** (nhẹ, giữ chất cinematic):
- Cả câu hiện bằng fade 2–3 frame như cũ.
- Từ khóa vào **trễ hơn 3–4 frame**, scale 1.2 → 1.0 + fade, hoặc đúng lúc giọng đọc nói tới từ đó.
- Không bounce, không rung, không đổi màu liên tục.

### Dòng tiếng Anh (bản dịch)
- Font: sans condensed rất đậm (Anton / Oswald Bold / Bebas Neue mixed-case), chữ thường có hoa đầu câu.
- Màu: trắng ngà (#F2F2F2).
- Cỡ: **to hơn dòng Việt** ~1.3× (≈ 46px).
- Shadow mềm như trên.

### Nhịp
- Hiện **nguyên câu một lần** (không karaoke từng chữ), cut-in/out cứng hoặc fade 2–3 frame.
- Tắt hẳn trong khoảng nghỉ giữa các câu (khung trống phụ đề 0.5–2s) → tạo nhịp thở.
- Mỗi câu ngắn, 1 dòng, tối đa ~10 từ.

---

## 4. Bảng màu

| Token | Hex gợi ý | Dùng cho |
|---|---|---|
| `--accent` | `#F5A20F` (vàng cam đậm) | Hook keyword, cụm nhấn + từ khóa trong phụ đề |
| `--accent-soft` | `#F7B52A` | Cụm nhấn khi nền tối (sáng hơn chút) |
| `--text` | `#FFFFFF` / `#F2F2F2` | Từ nối hook, phần thường của phụ đề Việt, phụ đề tiếng Anh |
| `--shadow` | `rgba(0,0,0,0.45)` blur 6–10px, offset 0 2px | Mọi chữ |

Chỉ **2 màu chữ** (vàng cam + trắng), dùng **xen kẽ trong cùng một câu**. Không gradient, không stroke.

### Color grade cảnh (để chữ vàng "ăn")
- Tông film ấm: xanh lá ngả olive/teal, highlight hơi vàng, shadow xanh lạnh.
- Contrast vừa, grain nhẹ, đôi khi light leak / flare vàng ở cảnh kết.
- Màu vàng cam của chữ chính là màu bổ trợ cho xanh lá/xanh trời → nổi bật mà không cần nền.

---

## 5. Nhịp dựng cảnh

- Cảnh thiên nhiên rộng (đồi thông, đồng cỏ, núi), nhân vật nhỏ trong khung, phần lớn quay **từ sau lưng / nghiêng**.
- Mỗi shot 3–6s, chuyển **cut thẳng** hoặc dissolve ngắn, có slow-mo nhẹ.
- Foreground mờ (cỏ, thân cây) tạo chiều sâu.
- Kết video: 1 cảnh rộng dài 6–8s, không chữ, nhạc/voice lắng xuống.

---

## 6. Checklist áp dụng nhanh

1. Chọn 1 câu hook ≤ 8 từ → tách 2–3 từ khóa (IN HOA, vàng, đậm, 1 cái nghiêng) + từ nối (trắng, nhỏ, condensed hoặc serif italic).
2. Xếp 3 dòng zig-zag căn trái ở nửa trên; từ khóa cuối to nhất.
3. Mask nhân vật để chữ nằm sau người.
4. Pop từng cụm theo voice, giữ ~1s, cut hết khi đổi cảnh.
5. Phần còn lại: phụ đề Việt **trắng, tô vàng cụm ý chính, phóng to 1 từ khóa/câu** + dòng Anh trắng to hơn, đáy khung, nguyên câu, có khoảng trống giữa các câu.
6. Grade ấm kiểu film, 2 màu chữ, chỉ dùng shadow mềm.

---

## 7. Gợi ý code (Remotion)

```tsx
const ACCENT = "#F5A20F";
const shadow = "0 2px 8px rgba(0,0,0,0.45)";

const pop = (frame: number, start: number) => {
  const p = interpolate(frame, [start, start + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { opacity: p, transform: `scale(${0.9 + 0.1 * p})` };
};

// Hook — layer thứ tự: <Video nền/> → <HookTitle/> → <Video người đã tách nền/>
const HookTitle = () => {
  const f = useCurrentFrame(); // 30fps
  return (
    <AbsoluteFill style={{ padding: "8% 3%", lineHeight: 0.9, textShadow: shadow }}>
      <div>
        <span style={{ ...pop(f, 15), display: "inline-block", font: "900 140px 'Montserrat'", color: ACCENT }}>HỒI NHỎ</span>
        <span style={{ ...pop(f, 27), display: "inline-block", font: "500 56px 'Oswald'", color: "#fff", marginLeft: 12 }}>cứ nghĩ</span>
      </div>
      <div style={{ marginLeft: "15%", ...pop(f, 27), font: "italic 900 140px 'Montserrat'", color: ACCENT }}>LỚN LÊN</div>
      <div style={{ marginLeft: "22%" }}>
        <span style={{ ...pop(f, 37), display: "inline-block", font: "italic 400 64px 'Playfair Display'", color: "#fff" }}>sẽ được</span>
        <span style={{ ...pop(f, 45), display: "inline-block", font: "900 170px 'Montserrat'", color: ACCENT, marginLeft: 12 }}>TỰ DO</span>
      </div>
    </AbsoluteFill>
  );
};

// Phụ đề song ngữ, dòng Việt trắng/vàng xen kẽ + từ khóa nổi bật
// Cú pháp: [cụm nhấn] -> vàng, {TỪ KHÓA} -> vàng + to, còn lại trắng
// VD: "lớn lên rồi, sáng mở mắt đã [nghĩ đến] {TIỀN}"
const parseSub = (s: string) =>
  s.split(/(\[[^\]]+\]|\{[^}]+\})/).filter(Boolean).map((t) =>
    t.startsWith("{") ? { text: t.slice(1, -1), kind: "key" as const }
    : t.startsWith("[") ? { text: t.slice(1, -1), kind: "hl" as const }
    : { text: t, kind: "plain" as const });

const Sub = ({ vi, en }: { vi: string; en: string }) => {
  const f = useCurrentFrame();
  const keyIn = interpolate(f, [3, 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: "9%", textShadow: shadow }}>
      <div style={{ font: "600 36px 'Oswald'", color: "#FFFFFF", display: "flex", alignItems: "baseline", whiteSpace: "pre" }}>
        {parseSub(vi).map((p, i) =>
          p.kind === "key" ? (
            <span key={i} style={{ color: ACCENT, fontWeight: 700, fontSize: "1.35em", display: "inline-block",
              opacity: keyIn, transform: `scale(${1.2 - 0.2 * keyIn})` }}>{p.text}</span>
          ) : (
            <span key={i} style={{ color: p.kind === "hl" ? ACCENT : "#FFFFFF", fontWeight: p.kind === "hl" ? 700 : 600 }}>{p.text}</span>
          )
        )}
      </div>
      <div style={{ font: "400 46px 'Anton'", color: "#F2F2F2" }}>{en}</div>
    </AbsoluteFill>
  );
};
```

> Font gợi ý đều có bản hỗ trợ tiếng Việt trên Google Fonts (Montserrat, Oswald, Playfair Display, Be Vietnam Pro). Anton không có dấu tiếng Việt → chỉ dùng cho dòng tiếng Anh.
