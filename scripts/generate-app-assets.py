#!/usr/bin/env python3
"""전국 맛집 아틀라스 앱 아이콘·SNS 미리보기 이미지 생성.

    python3 scripts/generate-app-assets.py

결과: public/icons/*.png, public/og-image.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
ICONS = os.path.join(PUBLIC, "icons")
os.makedirs(ICONS, exist_ok=True)

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"
SANS = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"

INK = (30, 26, 22)        # #1E1A16
CREAM = (255, 247, 236)   # #FFF7EC
TERRA = (200, 75, 49)     # #C84B31
TERRA_DARK = (150, 50, 32)
GOLD = (231, 179, 75)     # #E7B34B


def vertical_gradient(size, top, bottom):
    w, h = size
    grad = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        grad.putpixel(
            (0, y),
            tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)),
        )
    return grad.resize(size)


def centered_text(draw, box, text, font, fill):
    x0, y0, x1, y1 = box
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    tw, th = right - left, bottom - top
    draw.text(
        (x0 + (x1 - x0 - tw) / 2 - left, y0 + (y1 - y0 - th) / 2 - top),
        text,
        font=font,
        fill=fill,
    )


def make_icon(size, glyph_ratio=0.56, rounded=False, bg="terra"):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if bg == "terra":
        plate = vertical_gradient((size, size), TERRA, TERRA_DARK).convert("RGBA")
    else:
        plate = vertical_gradient((size, size), (42, 36, 31), INK).convert("RGBA")

    if rounded:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            (0, 0, size - 1, size - 1), radius=int(size * 0.22), fill=255
        )
        img.paste(plate, (0, 0), mask)
    else:
        img.paste(plate, (0, 0))

    draw = ImageDraw.Draw(img)
    # subtle ring
    ring = int(size * 0.055)
    draw.rounded_rectangle(
        (ring, ring, size - ring, size - ring),
        radius=int(size * 0.16),
        outline=(255, 247, 236, 70),
        width=max(2, size // 90),
    )

    font = ImageFont.truetype(SERIF, int(size * glyph_ratio))
    centered_text(draw, (0, 0, size, size), "味", font, CREAM)

    # small terracotta dot under the glyph
    dot_r = max(3, int(size * 0.022))
    cx, cy = size // 2, int(size * 0.795)
    draw.ellipse((cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r), fill=GOLD)
    return img


# --- app icons -------------------------------------------------------------
make_icon(512, rounded=False).convert("RGB").save(os.path.join(ICONS, "icon-512.png"))
make_icon(192, rounded=False).convert("RGB").save(os.path.join(ICONS, "icon-192.png"))
# maskable: 글리프를 안전영역(중앙 60%)에 작게
make_icon(512, glyph_ratio=0.44, rounded=False).convert("RGB").save(
    os.path.join(ICONS, "icon-maskable-512.png")
)
# iOS 홈 화면 아이콘 (모서리는 iOS가 알아서 깎는다)
make_icon(180, glyph_ratio=0.54, rounded=False).convert("RGB").save(
    os.path.join(ICONS, "apple-touch-icon.png")
)
# 파비콘
make_icon(64, glyph_ratio=0.62, rounded=True).save(os.path.join(PUBLIC, "favicon.png"))

# --- Open Graph 1200x630 ---------------------------------------------------
W, H = 1200, 630
og = vertical_gradient((W, H), (36, 31, 26), INK).convert("RGBA")
d = ImageDraw.Draw(og)

# 배경 격자 (지도 느낌)
for gx in range(0, W, 60):
    d.line([(gx, 0), (gx, H)], fill=(255, 255, 255, 8), width=1)
for gy in range(0, H, 60):
    d.line([(0, gy), (W, gy)], fill=(255, 255, 255, 8), width=1)

# 왼쪽 테라코타 액센트 바
d.rectangle((0, 0, 14, H), fill=TERRA)

# 味 배지
badge = make_icon(180, glyph_ratio=0.58, rounded=True)
og.paste(badge, (92, 108), badge)

title_font = ImageFont.truetype(SERIF, 78)
sub_font = ImageFont.truetype(SANS, 32)
small_font = ImageFont.truetype(SANS, 26)

d.text((92, 330), "전국 맛집 아틀라스", font=title_font, fill=CREAM)
d.text(
    (94, 432),
    "방송·유튜브에 소개된 전국 2,878곳을 한 장의 지도에서",
    font=sub_font,
    fill=(214, 203, 186),
)
d.text(
    (94, 492),
    "내 맛집 등록 · 네이버 별표 연동 · 미식 코스",
    font=small_font,
    fill=(170, 158, 143),
)

# 오른쪽 아래 작은 표식
d.text((W - 392, H - 92), "KOREA CULINARY ATLAS", font=ImageFont.truetype(SANS, 22), fill=(120, 108, 94))
d.ellipse((W - 62, H - 96, W - 46, H - 80), fill=GOLD)

og.convert("RGB").save(os.path.join(PUBLIC, "og-image.png"), quality=92)

print("생성 완료:")
for p in [
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/icon-maskable-512.png",
    "icons/apple-touch-icon.png",
    "favicon.png",
    "og-image.png",
]:
    full = os.path.join(PUBLIC, p)
    print(f"  public/{p}  {os.path.getsize(full):,} bytes")
