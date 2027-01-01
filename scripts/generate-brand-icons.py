#!/usr/bin/env python3
"""Build favicon, PWA, and Apple touch icons from the approved logo files.

This script does not redraw the seal. It rasterizes assets/logo/bell_and_whisker_icon.svg
and writes the derived sizes the app serves from public/.
"""
from pathlib import Path

import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE_SVG = ROOT / "assets/logo/bell_and_whisker_icon.svg"
PUBLIC = ROOT / "public"
PLATE = (0xD9, 0xEF, 0xF3, 255)


def render(size: int) -> Image.Image:
    png = cairosvg.svg2png(url=str(SOURCE_SVG), output_width=size, output_height=size)
    from io import BytesIO
    return Image.open(BytesIO(png)).convert("RGBA")


def opaque(image: Image.Image) -> Image.Image:
    canvas = Image.new("RGBA", image.size, PLATE)
    canvas.alpha_composite(image)
    return canvas.convert("RGB")


def maskable(size: int) -> Image.Image:
    # Maskable icons may be cropped to a circle. Keep the approved art inside the
    # center safe zone and fill the margin with the icon's own plate color.
    canvas = Image.new("RGBA", (size, size), PLATE)
    inner = int(size * 0.72)
    art = render(inner)
    offset = (size - inner) // 2
    canvas.alpha_composite(art, (offset, offset))
    return canvas.convert("RGB")


def main() -> None:
    PUBLIC.mkdir(exist_ok=True)
    (PUBLIC / "icon.svg").write_text(SOURCE_SVG.read_text())
    (PUBLIC / "favicon.svg").write_text(SOURCE_SVG.read_text())

    favicon = opaque(render(32))
    favicon.save(PUBLIC / "favicon-32.png")
    favicon.save(PUBLIC / "favicon.ico", sizes=[(32, 32)])

    opaque(render(180)).save(PUBLIC / "apple-touch-icon.png")
    opaque(render(192)).save(PUBLIC / "icon-192.png")
    opaque(render(512)).save(PUBLIC / "icon-512.png")
    maskable(192).save(PUBLIC / "icon-192-maskable.png")
    maskable(512).save(PUBLIC / "icon-512-maskable.png")
    print("wrote favicon and app icons")


if __name__ == "__main__":
    main()
