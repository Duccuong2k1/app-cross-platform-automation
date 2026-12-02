# Style Kêu Gọi Mua Hàng — "Sale event hype" (dùng lại cho mọi video giới thiệu / review / chốt đơn)

> Phân tích từ video tham khảo: TikTok @topgiahn — "Cùng Topgia tham gia Mega Brand Festival" (28s, dọc 9:16, 1080×1920).
> Tinh thần: **người bán đứng giữa đống hàng nói thẳng vào camera, chữ và hiệu ứng làm phần "hô hào"**. Video gần như 1 shot cố định, mọi năng lượng đến từ lớp chữ: vàng kim 3D cho con số và sự kiện, xanh mint cho hook, vàng viền xanh cho sản phẩm, trắng viền đỏ đô cho quà tặng.

---

## 1. Bối cảnh

| Lớp | Mô tả | Vị trí |
|---|---|---|
| **Bối cảnh** | Người bán ngồi giữa, hàng chất đầy phía trước + kệ phía sau | Shot cố định, có thể jump-cut |
| **Mũi tên đỏ** | Mũi tên đỏ chỉ xuống một sản phẩm (cảnh CTA) | Góc dưới trái |

→ Không dùng thanh header hay dải màu phủ nền. Chữ đứng trực tiếp trên video, nên **mọi kiểu chữ đều phải có viền dày + bóng đổ** để đọc được trên nền sáng hoặc rối.

---

## 2. Bốn kiểu chữ (text style system)

Mỗi câu thuộc một **vai trò** và vai trò quyết định kiểu chữ. Đây là phần quan trọng nhất để dùng lại cho video khác.

### Kiểu A: GOLD HYPE (vàng kim 3D), dùng cho con số lớn, sự kiện, ngày live
- Ví dụ: `HÀNG TRĂM / TRIỆU ĐỒNG`, `MEGALIVE / TOPGIA HN`, `2.X.X`, `HÀNG NGÀN / PHẦN QUÀ`, `CÓ HẸN VỚI / TOPGIA HN`
- Font: sans đậm vuông, IN HOA (Montserrat Black / SVN-Gilroy Heavy / Be Vietnam Pro ExtraBold); `2.X.X` dùng font tròn mập (Baloo 2 ExtraBold).
- Fill: gradient vàng kim dọc `#FFF3B0 → #F7C531 → #C98A12`, highlight trắng ở mép trên.
- Viền: nâu đồng đậm `#6B3A06` 3–4px + extrude/bevel 3D xuống dưới 4–6px (`#8A5208`) + bóng đen mềm.
- Bóng: thêm bóng đen tỏa rộng `0 0 18px rgba(0,0,0,.55)` quanh chữ để tách khỏi nền sáng (thay cho dải nền màu).
- Vị trí: **trên** (12–25% chiều cao). Có lúc đặt **dưới** (70–80%) khi phía trên đang có logo sự kiện.

### Kiểu B: MINT HOOK (xanh mint phẳng), dùng cho câu mở đầu
- Ví dụ: `SĂN DEAL / CỰC SỐC`
- Font: sans đậm sạch, IN HOA (Be Vietnam Pro ExtraBold / Montserrat ExtraBold).
- Fill: xanh mint `#5FF2D8`, viền mỏng xanh đậm `#0B4F4A` 3px + bóng đen `0 4px 10px rgba(0,0,0,.5)` (vì không còn nền tối phía sau).
- Vị trí: trên, 12–25%.
- Đi kèm **thẻ poster sự kiện** (key visual dạng card) đặt giữa màn hình, chồng lên người bán.

### Kiểu C: PRODUCT STICKER (vàng viền xanh), dùng cho sản phẩm, combo, CTA
- Ví dụ: `TOPGIA HN / COMBO 9 BỊCH / GIẤY RÚT ĐA SẮC`, `NHẬN NGAY / ĐĂNG KÝ / SỰ KIỆN LIVE`
- 3 tầng:
  1. **Tag nhỏ** trên cùng: vàng, viền đỏ cam `#E8421E`, cỡ ~35% (VD: `TOPGIA HN`, `NHẬN NGAY`).
  2. **Dòng chính** to nhất: vàng `#FFE41C`, viền xanh dương `#1F6FE0` dày, font tròn mập (Baloo 2 ExtraBold / Lilita One).
  3. **Dòng phụ**: trắng, viền xanh, font condensed đậm (Barlow Condensed ExtraBold), cỡ ~70%.
- Toàn khối **nghiêng nhẹ (skew -6° đến -10°)**, tạo cảm giác "giật deal".
- Vị trí: dưới, 62–75%. Nếu phía dưới đang bận (có chữ quà tặng), **thu nhỏ còn ~60% rồi đẩy lên trên** (18–25%).

### Kiểu D: GIFT (trắng viền đỏ đô), dùng cho quà tặng kèm, freeship, voucher
- Ví dụ: `TẶNG 10 GÓI / KHĂN ƯỚT MINI TOPGIA`, `TẶNG 10 GÓI / GIẤY TIỂU HẠ MINI TOPGIA`
- Dòng 1: trắng, viền đỏ đô `#5A0A14` dày, font condensed siêu đậm, to.
- Dòng 2: nhỏ hơn (~55%), chữ thường trắng + **từ khóa tô vàng** (`MINI TOPGIA` vàng `#FFD23F`).
- Vị trí: dưới, 70–80%.
- Đi kèm **PNG sản phẩm quà** (đã tách nền) pop lên giữa màn hình phía trên chữ.

### Bảng màu tổng
| Token | Hex | Kiểu |
|---|---|---|
| `--gold-top` / `--gold-mid` / `--gold-bot` | `#FFF3B0` / `#F7C531` / `#C98A12` | A |
| `--gold-edge` | `#6B3A06` | A (viền + extrude) |
| `--mint` | `#5FF2D8` | B |
| `--yellow` | `#FFE41C` | C, nhấn từ khóa D |
| `--blue` | `#1F6FE0` | C (viền) |
| `--hot` | `#E8421E` | C (viền tag nhỏ), mũi tên |
| `--white` | `#FFFFFF` | C dòng phụ, D |
| `--maroon` | `#5A0A14` | D (viền) |
| `--mint-edge` | `#0B4F4A` | B (viền mỏng) |

---

## 3. Animation chữ (đo từng frame)

| Tên | Dùng cho | Cách chạy | Thời lượng |
|---|---|---|---|
| **Letter tumble-in** | Kiểu A (HÀNG TRĂM…, CÓ HẸN VỚI…) và Kiểu D (TẶNG 10 GÓI) | Từng chữ cái bay vào từ vị trí ngẫu nhiên, **to gấp 2–3 lần, xoay ±30°, lệch vị trí**, rồi co về đúng chỗ; stagger 1–2 frame/chữ | 0.3–0.5s |
| **Slam scale** | Con số/ngày (2.X.X) | Từ scale 2.2 + trắng sáng → 1.0 vàng kim, overshoot nhẹ 0.95 → 1.0, kèm rung màn hình 2–3 frame | 0.2–0.25s |
| **Confetti burst** | Đi kèm Kiểu A khi nói tiền / giải thưởng | Giấy màu (vàng, xanh, đỏ, trắng) bắn từ trên rơi xuống phủ toàn khung | 0.8–1.2s |
| **Stagger pop + tilt** | Kiểu C | Dòng chính vào trước (scale 0.6 → 1, xoay -8° → -4°), dòng phụ trượt từ trái vào, tag nhỏ pop sau cùng; cách nhau ~0.15s | 0.4s tổng |
| **Word stack** | CTA (Kiểu C) | Từng cụm hiện lần lượt theo lời nói: ĐĂNG KÝ → NHẬN NGAY → SỰ KIỆN → LIVE | ~0.15s/cụm |
| **Fly-in card** | Poster sự kiện | Từ rất to + motion blur (gần camera) → thu về card ở giữa, hơi nghiêng | 0.3s |
| **Fade/scale-in mềm** | Kiểu B, logo sự kiện | Fade + scale 0.95 → 1 | 0.2s |
| **Ra** | Tất cả | **Cut cứng** theo nhịp câu nói; chữ neo (2.X.X) có thể giữ qua nhiều câu | 0 |

Quy tắc nhịp:
- Mỗi câu chữ sống **1.5–3s**, khớp đúng 1 câu thoại.
- Có **0.2–0.8s trống chữ** giữa các khối (chỉ còn người nói) để mắt nghỉ.
- **Tối đa 2 khối chữ cùng lúc**: 1 trên (neo: ngày, combo thu nhỏ, slogan) + 1 dưới (nội dung đang nói).

---

## 4. Cấu trúc kịch bản (timeline gốc → template)

| Thời gian | Beat | Chữ gốc | Kiểu | Vị trí |
|---|---|---|---|---|
| 0.0–1.7s | **Hook** + poster sự kiện bay vào | SĂN DEAL / CỰC SỐC | B + card | Trên + giữa |
| 2.0–2.9s | **Giá trị lớn** (confetti) | HÀNG TRĂM / TRIỆU ĐỒNG | A | Trên |
| 3.0–4.6s | **Tên sự kiện** + logo chiến dịch | MEGALIVE / TOPGIA HN | A | Dưới (logo ở trên) |
| 5.3–15s | **Ngày live** (neo suốt đoạn ưu đãi) | 2.X.X | A slam | Trên |
| 7.0–9.2s | **Quà 1** | TẶNG 10 GÓI / KHĂN ƯỚT MINI TOPGIA | D + PNG quà | Dưới |
| 9.6–12s | **Sản phẩm 1** | TOPGIA HN / COMBO 9 BỊCH / GIẤY RÚT ĐA SẮC | C | Dưới |
| 12.5–15s | **Quà kèm SP 1** | TẶNG 10 GÓI / KHĂN ƯỚT MINI TOPGIA | D | Dưới |
| 15.5–18.5s | **Sản phẩm 2** (thu nhỏ đẩy lên) + **quà kèm** | COMBO 6 BỊCH / GIẤY RÚT TIỂU HẠ + TẶNG 10 GÓI / GIẤY TIỂU HẠ MINI TOPGIA | C nhỏ + D | Trên + dưới |
| 20.0–22.5s | **Nhắc giá trị** + poster | HÀNG NGÀN / PHẦN QUÀ | A + card | Trên + giữa |
| 23.0–24.5s | **Logo chiến dịch** | 11.11 SALE TO VÔ ĐỐI | logo | Trên |
| 25.5–28s | **CTA** + hẹn | NHẬN NGAY / ĐĂNG KÝ / SỰ KIỆN LIVE + CÓ HẸN VỚI / TOPGIA HN + mũi tên | C + A | Dưới + trên |

### Template câu chữ (thay [ ] cho từng video)
```
HOOK        (B)  SĂN DEAL / CỰC SỐC            | [ĐỘNG TỪ] DEAL / [TÍNH TỪ MẠNH]
GIÁ TRỊ     (A)  HÀNG TRĂM / TRIỆU ĐỒNG        | HÀNG [SỐ LỚN] / [ĐƠN VỊ]  (quà, voucher, phần thưởng)
SỰ KIỆN     (A)  MEGALIVE / [BRAND]            | [TÊN SỰ KIỆN] / [BRAND]
NGÀY        (A)  [DD.MM] hoặc [N.N]            | giữ làm neo ở trên
SẢN PHẨM    (C)  [BRAND] / COMBO [N] [ĐV] / [TÊN SP]
QUÀ         (D)  TẶNG [N] [ĐV] / [TÊN QUÀ] [TỪ KHÓA VÀNG]
NHẮC        (A)  HÀNG NGÀN / PHẦN QUÀ
CTA         (C)  NHẬN NGAY / ĐĂNG KÝ / SỰ KIỆN LIVE   (hoặc: BẤM / GIỎ HÀNG / NGAY KẺO HẾT)
CHỐT        (A)  CÓ HẸN VỚI / [BRAND]
```

Nguyên tắc câu chữ:
- **IN HOA**, 2 dòng, dòng 1 ≤ 3 từ cho kiểu A/B (càng ngắn càng to).
- Luôn có **con số** (10 gói, 9 bịch, 2.X.X, hàng trăm triệu): số bán được hàng.
- Câu theo thứ tự **cảm xúc → lý do → hành động**: hype → sự kiện/ngày → sản phẩm + quà → CTA.
- Từ "mồi" hay dùng: SĂN, CỰC SỐC, HÀNG TRĂM/NGÀN, TẶNG, COMBO, NHẬN NGAY, ĐĂNG KÝ, CÓ HẸN.
- Cặp **sản phẩm → quà** lặp lại cho mỗi sản phẩm (mua X tặng Y) để người xem thấy càng mua càng lời.

---

## 5. Áp dụng cho các loại video khác

| Loại video | Hook (B) | Giá trị (A) | Thân (C/D) | CTA |
|---|---|---|---|---|
| **Review 1 sản phẩm** | ĐÁNG TIỀN / KHÔNG? | CHỈ [GIÁ]K | C: tên SP + USP; D: quà tặng kèm | BẤM GIỎ HÀNG / NGAY |
| **Unbox / hàng mới về** | HÀNG MỚI / VỀ KHO | [N] MẪU / MỚI TOANH | C cho từng mẫu (thu nhỏ lên trên khi đổi mẫu) | XEM NGAY / GIỎ HÀNG |
| **Flash sale / xả kho** | XẢ KHO / GIÁ GỐC | GIẢM [N]% | D: freeship, voucher | CHỐT ĐƠN / KẺO HẾT |
| **Hẹn livestream** | SĂN DEAL / CỰC SỐC | ngày giờ live (slam, neo) | C combo + D quà từng combo | ĐĂNG KÝ / SỰ KIỆN LIVE |
| **So sánh A vs B** | A HAY B? (B) | chênh [GIÁ] (A) | C trái/phải cho từng SP | CHỌN NGAY / GIỎ HÀNG |

Giữ nguyên: 4 kiểu chữ, quy tắc 1 trên + 1 dưới, cut theo câu nói.

---

## 6. Checklist dựng nhanh

1. Quay 1 shot người nói giữa đống hàng (hoặc jump-cut nhiều đoạn).
2. Chia thoại thành beat theo bảng mục 4, mỗi beat gán 1 kiểu chữ A/B/C/D.
3. Số/ngày dùng slam; tiền/quà lớn dùng tumble-in + confetti; sản phẩm dùng stagger pop nghiêng.
4. Tối đa 2 khối chữ cùng lúc; khi có khối mới ở dưới thì đẩy khối cũ thu nhỏ lên trên.
5. Chèn PNG quà / poster sự kiện khi nhắc tới.
6. Kết bằng CTA 3 tầng + câu hẹn vàng kim + mũi tên đỏ.

---

## 7. Gợi ý code (Remotion)

```tsx
const C = {
  goldTop: "#FFF3B0", goldMid: "#F7C531", goldBot: "#C98A12", goldEdge: "#6B3A06",
  mint: "#5FF2D8", yellow: "#FFE41C", blue: "#1F6FE0", hot: "#E8421E", maroon: "#5A0A14",
};

// ---- Kiểu A: vàng kim 3D ----
const goldStyle: React.CSSProperties = {
  background: `linear-gradient(180deg, ${C.goldTop} 0%, ${C.goldMid} 45%, ${C.goldBot} 100%)`,
  WebkitBackgroundClip: "text", color: "transparent",
  WebkitTextStroke: `3px ${C.goldEdge}`,
  filter: `drop-shadow(0 3px 0 #8A5208) drop-shadow(0 6px 0 #5A3305) drop-shadow(0 10px 12px rgba(0,0,0,.5)) drop-shadow(0 0 18px rgba(0,0,0,.55))`,
};

// Letter tumble-in: mỗi chữ cái bay từ to/xoay/lệch về đúng chỗ
const Tumble: React.FC<{ text: string; start?: number; style: React.CSSProperties }> = ({ text, start = 0, style }) => {
  const f = useCurrentFrame() - start;
  const { fps } = useVideoConfig();
  return (
    <span style={{ display: "inline-block", whiteSpace: "pre" }}>
      {[...text].map((ch, i) => {
        const s = spring({ frame: f - i * 1.5, fps, config: { damping: 12, stiffness: 180 } });
        const seed = (i * 9301 + 49297) % 233280 / 233280; // pseudo-random ổn định
        return (
          <span key={i} style={{
            display: "inline-block", ...style,
            opacity: Math.min(1, s * 2),
            transform: `translate(${(1 - s) * (seed - 0.5) * 160}px, ${(1 - s) * -80}px) rotate(${(1 - s) * (seed - 0.5) * 60}deg) scale(${1 + (1 - s) * 1.8})`,
          }}>{ch}</span>
        );
      })}
    </span>
  );
};

// Slam scale cho ngày / con số
const Slam: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 9, stiffness: 260 } });
  const flash = interpolate(f, [0, 4], [1, 0], { extrapolateRight: "clamp" });
  return <div style={{ transform: `scale(${2.2 - 1.2 * s})`, filter: `brightness(${1 + flash})` }}>{children}</div>;
};

// ---- Kiểu C: sticker sản phẩm 3 tầng ----
const stroke = (fill: string, color: string, px: number): React.CSSProperties => ({
  color: fill, WebkitTextStroke: `${px}px ${color}`, paintOrder: "stroke fill",
  textShadow: "0 4px 6px rgba(0,0,0,.35)",
});
const ProductSticker: React.FC<{ tag: string; main: string; sub: string; small?: boolean }> = ({ tag, main, sub, small }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = (d: number) => spring({ frame: f - d, fps, config: { damping: 11 } });
  const k = small ? 0.6 : 1;
  return (
    <div style={{ transform: `skewX(-8deg) scale(${k})`, textAlign: "center", lineHeight: 0.95 }}>
      <div style={{ ...stroke(C.yellow, C.hot, 4), font: "800 40px 'Barlow Condensed'", opacity: p(10), transform: `scale(${p(10)})` }}>{tag}</div>
      <div style={{ ...stroke(C.yellow, C.blue, 9), font: "800 118px 'Baloo 2'", transform: `scale(${0.6 + 0.4 * p(0)}) rotate(${-8 + 4 * p(0)}deg)` }}>{main}</div>
      <div style={{ ...stroke("#fff", C.blue, 7), font: "800 78px 'Barlow Condensed'", transform: `translateX(${(1 - p(5)) * -300}px)` }}>{sub}</div>
    </div>
  );
};

// ---- Kiểu D: quà tặng ----
const Gift: React.FC<{ l1: string; l2: string; hl: string }> = ({ l1, l2, hl }) => (
  <div style={{ textAlign: "center" }}>
    <Tumble text={l1} style={{ ...stroke("#fff", C.maroon, 10), font: "800 120px 'Barlow Condensed'" }} />
    <div style={{ ...stroke("#fff", C.maroon, 6), font: "800 62px 'Barlow Condensed'" }}>
      {l2} <span style={{ color: C.yellow }}>{hl}</span>
    </div>
  </div>
);

// Bố cục vùng: TOP = top 12%, BOTTOM = top 66% (khung 1080x1920)
```

> Confetti: dùng `@remotion/confetti` hoặc vẽ ~80 hạt hình chữ nhật màu `#FFD23F #3FD1FF #FF4D6D #FFFFFF` rơi có xoay. Rung màn hình khi slam: `translate(random ±6px)` trong 3 frame.
