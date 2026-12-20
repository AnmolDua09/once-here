"""Trace the raster "once here" logo into a two-colour SVG.

Usage (from the repo root):
    python3 scripts/trace-logo.py design/reference/logo-original.png public/brand/logo.svg

Needs Pillow and the `potrace` CLI (brew install potrace).
The blue and orange parts are traced separately so the SVG keeps exact brand colours,
and each part gets an id so it can be animated (wordmark, arc, dot, star).
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

COBALT = "#001592"
ORANGE = "#FC6600"


def mask(img, predicate):
    w, h = img.size
    out = Image.new("1", (w, h), 1)  # 1 = white (background) for potrace
    src = img.load()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a > 128 and predicate(r, g, b):
                dst[x, y] = 0  # black = ink
    return out


def trace(bitmap, tmp: Path, name: str) -> list[str]:
    pbm = tmp / f"{name}.pbm"
    svg = tmp / f"{name}.svg"
    bitmap.save(pbm)
    subprocess.run(
        ["potrace", str(pbm), "--svg", "-o", str(svg), "--turdsize", "20",
         "--alphamax", "1.0", "--opttolerance", "0.2", "--flat"],
        check=True,
    )
    text = svg.read_text()
    transform = re.search(r'<g transform="([^"]+)"', text).group(1)
    paths = re.findall(r'<path d="([^"]+)"', text, flags=re.S)
    return transform, paths


def main(src: str, dst: str) -> None:
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    blue = mask(img, lambda r, g, b: b > r + 40)
    orange = mask(img, lambda r, g, b: r > 180 and g < 170 and b < 90)
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        bt, bpaths = trace(blue, tmp, "blue")
        ot, opaths = trace(orange, tmp, "orange")
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="once here">',
        f'  <g id="wordmark" transform="{bt}" fill="{COBALT}">',
        *[f'    <path d="{" ".join(p.split())}"/>' for p in bpaths],
        "  </g>",
        f'  <g id="accents" transform="{ot}" fill="{ORANGE}">',
        *[f'    <path d="{" ".join(p.split())}"/>' for p in opaths],
        "  </g>",
        "</svg>",
    ]
    Path(dst).parent.mkdir(parents=True, exist_ok=True)
    Path(dst).write_text("\n".join(out) + "\n")
    print(f"wrote {dst}: {len(bpaths)} blue path(s), {len(opaths)} orange path(s)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
