#!/usr/bin/env python3
"""律助理 · 生成占位图标（墨青底 + 金边 + 白色“律”字）。

正式图标待替换：这是占位图，只为让 Tauri 打包先跑通，
不是最终品牌图标。替换方法：把 1024x1024 的正式 PNG
放到 src-tauri/icons/icon.png，再跑 `npx tauri icon` 重新生成全套。
字体：系统自带的 Noto Serif CJK Bold（思源宋体粗体）。
"""
import struct
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "src-tauri" / "icons"
ICONS.mkdir(parents=True, exist_ok=True)

BRAND = (27, 42, 61, 255)      # 墨青 #1B2A3D
GOLD = (185, 151, 91, 255)     # 黛金 #B9975B
WHITE = (255, 255, 255, 255)
FONT_PATHS = [
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc",
    "/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc",
]


def find_font() -> str | None:
    for p in FONT_PATHS:
        if Path(p).exists():
            return p
    return None


def make_base(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), BRAND)
    draw = ImageDraw.Draw(img)
    # 金边
    margin = max(2, size // 64)
    draw.rectangle([margin, margin, size - margin - 1, size - margin - 1],
                   outline=GOLD, width=max(2, size // 128))
    # “律”字
    font_path = find_font()
    if font_path:
        font = ImageFont.truetype(font_path, int(size * 0.62), index=0)
        draw.text((size / 2, size / 2), "律", font=font, fill=WHITE, anchor="mm")
    else:
        # 无中文字体时画一个朱砂印章方块代替，绝不静默跳过
        s = size // 3
        draw.rectangle([size / 2 - s / 2, size / 2 - s / 2,
                        size / 2 + s / 2, size / 2 + s / 2],
                       fill=(192, 57, 43, 255))
        print("WARNING: 未找到中文字体，图标用印章方块代替")
    return img


def write_icns(png_1024: Path, out: Path) -> None:
    """写一个最小但合法的 ICNS：只含 512 与 1024 两档 PNG 元素（ic09/ic10）。
    macOS 与 Tauri 打包可接受 PNG 元素；如需全套尺寸，跑 `npx tauri icon`。"""
    base = Image.open(png_1024)
    elements = b""
    for kind, size in (("ic09", 512), ("ic10", 1024)):
        import io
        buf = io.BytesIO()
        base.resize((size, size), Image.LANCZOS).save(buf, format="PNG")
        data = buf.getvalue()
        elements += kind.encode() + struct.pack(">I", 8 + len(data)) + data
    total = 8 + len(elements)
    out.write_bytes(b"icns" + struct.pack(">I", total) + elements)


def main() -> None:
    base = make_base(1024)
    base.save(ICONS / "icon.png")
    for size in (32, 128, 256, 512):
        base.resize((size, size), Image.LANCZOS).save(ICONS / f"{size}x{size}.png")
    base.resize((128, 128), Image.LANCZOS).save(ICONS / "128x128@2x.png")
    # ICO：PIL 直接写多尺寸
    base.save(ICONS / "icon.ico", format="ICO",
              sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
    write_icns(ICONS / "icon.png", ICONS / "icon.icns")
    for p in sorted(ICONS.iterdir()):
        print(p.name, p.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
