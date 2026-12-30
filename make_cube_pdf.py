#!/usr/bin/env python3
"""Generate an A4 PDF: cube net (cross layout) with 6 Chiang Kai-shek photos,
slightly smaller faces, with glue tabs for assembly."""
import os
import tempfile
from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import Color, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont

IMAGES = [
    "image-search/chiang-kai-shek-portrait-photo-1.png",
    "image-search/chiang-kai-shek-portrait-photo-2.png",
    "image-search/results-1.jpg",
    "image-search/results-2.jpg",
    "image-search/results-3.jpg",
    "image-search/results-3.png",
]

FACE = 45 * mm   # slightly smaller cube face
TAB = 8 * mm     # glue tab width
TAB_U = TAB / FACE  # tab width in grid units

W, H = A4  # 210 x 297 mm
CJK = "STSong-Light"

pdfmetrics.registerFont(UnicodeCIDFont(CJK))

# Cross net layout in a 3 x 4 grid (grid cell = FACE), row 0 at top:
#   .  A  .
#   B  C  D
#   .  E  .
#   .  F  .
FACE_POS = [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2), (1, 3)]

# Glue tabs: (gx0, gy0, gx1, gy1) in grid units, face it attaches to, "v"/"h"
# orientation for the label rotation.
TABS = [
    (1 - TAB_U, 0, 1, 1, 0, "v"),   # A left
    (2, 0, 2 + TAB_U, 1, 0, "v"),   # A right
    (0, 2, 1, 2 + TAB_U, 1, "h"),   # B bottom
    (2, 2, 3, 2 + TAB_U, 3, "h"),   # D bottom
    (1 - TAB_U, 3, 1, 4, 5, "v"),   # F left
    (2, 3, 2 + TAB_U, 4, 5, "v"),   # F right
]

# Fold lines: shared edges (dashed), as endpoint pairs (gx0, gy0) -> (gx1, gy1).
FOLDS = [
    (1, 0, 1, 1),   # T1-A
    (2, 0, 2, 1),   # A-T2
    (1, 1, 1, 2),   # B-C
    (2, 1, 2, 2),   # C-D
    (1, 3, 1, 4),   # T5-F
    (2, 3, 2, 4),   # F-T6
    (1, 1, 2, 1),   # A-C
    (1, 2, 2, 2),   # C-E
    (1, 3, 2, 3),   # E-F
    (0, 2, 1, 2),   # B-T3
    (2, 2, 3, 2),   # D-T4
]

# Glue guide lines: internal free edges where a tab meets a face (thin gray).
GLUE = [
    (1, 2, 1, 2 + TAB_U),   # T3 right edge vs E left edge
    (2, 2, 2, 2 + TAB_U),   # T4 left edge vs E right edge
]

# Cut outline (solid): 17-vertex path around net + tabs, grid units, (gx, gy).
OUTLINE = [
    (1 - TAB_U, 0), (2 + TAB_U, 0), (2 + TAB_U, 1), (3, 1), (3, 2 + TAB_U),
    (2, 2 + TAB_U), (2, 3), (2 + TAB_U, 3), (2 + TAB_U, 4), (1 - TAB_U, 4),
    (1 - TAB_U, 3), (1, 3), (1, 2 + TAB_U), (0, 2 + TAB_U), (0, 2), (0, 1),
    (1 - TAB_U, 1),
]


def square_crop(img: Image.Image) -> Image.Image:
    w, h = img.size
    if w == h:
        return img
    s = min(w, h)
    left = (w - s) // 2
    top = (h - s) // 2
    return img.crop((left, top, left + s, top + s))


def main():
    tmpdir = tempfile.mkdtemp(prefix="cube_faces_")
    img_paths = []
    for p in IMAGES:
        im = Image.open(p).convert("RGB")
        print(f"{p}: {im.size}")
        im = square_crop(im)
        target = int(FACE / mm * 10)
        im = im.resize((target, target), Image.LANCZOS)
        out = os.path.join(tmpdir, f"face_{len(img_paths)}.png")
        im.save(out)
        img_paths.append(out)

    net_w = 3 * FACE
    net_h = 4 * FACE
    ox = (W - net_w) / 2.0
    oy = (H - net_h) / 2.0 + 6 * mm

    def px(gx, gy):
        """Grid (gx, gy) [gx right, gy down from top] -> PDF point (x, y)."""
        return (ox + gx * FACE, oy + (4 - gy) * FACE)

    c = canvas.Canvas("蒋介石立方体骰子.pdf", pagesize=A4)

    # Title + instructions (Chinese)
    c.setFont(CJK, 16)
    c.drawCentredString(W / 2, H - 20 * mm, "蒋介石立方体骰子（A4 展开图）")
    c.setFont(CJK, 10)
    c.setFillColor(Color(0.4, 0.4, 0.4))
    c.drawCentredString(
        W / 2, H - 26 * mm,
        "沿黑色实线裁剪，沿红色虚线折叠，在“涂胶”处涂胶后组装成骰子。",
    )
    c.setFillColor(Color(0, 0, 0))

    # Draw photos into their grid cells
    for idx, (gx, gy) in enumerate(FACE_POS):
        x, y = px(gx, gy + 1)  # cell bottom-left; cell spans (gy, gy+1)
        c.drawImage(img_paths[idx], x, y, width=FACE, height=FACE,
                    preserveAspectRatio=False)
        # Face number badge (top-left of each face)
        c.setFillColor(Color(1, 1, 1, 0.85))
        c.circle(x + 7 * mm, y + FACE - 7 * mm, 4 * mm, stroke=0, fill=1)
        c.setFillColor(Color(0, 0, 0))
        c.setFont("Helvetica-Bold", 11)
        c.drawCentredString(x + 7 * mm, y + FACE - 7 * mm - 3.5, str(idx + 1))

    # Draw glue tabs (blank white flaps with border)
    for (gx0, gy0, gx1, gy1, face_idx, orient) in TABS:
        x0, y0 = px(gx0, gy1)
        x1, y1 = px(gx1, gy0)
        c.setFillColor(white)
        c.setStrokeColor(Color(0.5, 0.5, 0.5))
        c.setLineWidth(0.5)
        c.rect(x0, y0, x1 - x0, y1 - y0, stroke=1, fill=1)
        # "涂胶" label, rotated along the long axis
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        c.saveState()
        c.translate(cx, cy)
        if orient == "v":
            c.rotate(90)
        c.setFont(CJK, 7)
        c.setFillColor(Color(0.35, 0.35, 0.35))
        c.drawCentredString(0, -2.5, "涂胶")
        c.restoreState()
        c.setFillColor(Color(0, 0, 0))

    # Cut outline (solid)
    c.setStrokeColor(Color(0, 0, 0))
    c.setLineWidth(1.2)
    p = c.beginPath()
    for i, (gx, gy) in enumerate(OUTLINE):
        x, y = px(gx, gy)
        if i == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    c.drawPath(p, stroke=1, fill=0)

    # Fold lines (dashed red)
    c.setDash(4, 3)
    c.setStrokeColor(Color(0.7, 0, 0))
    c.setLineWidth(0.8)
    for (gx0, gy0, gx1, gy1) in FOLDS:
        x0, y0 = px(gx0, gy0)
        x1, y1 = px(gx1, gy1)
        c.line(x0, y0, x1, y1)

    # Glue guide lines (thin gray, internal free edges)
    c.setDash()
    c.setStrokeColor(Color(0.6, 0.6, 0.6))
    c.setLineWidth(0.6)
    for (gx0, gy0, gx1, gy1) in GLUE:
        x0, y0 = px(gx0, gy0)
        x1, y1 = px(gx1, gy1)
        c.line(x0, y0, x1, y1)

    c.save()
    print("PDF written: 蒋介石立方体骰子.pdf")


if __name__ == "__main__":
    main()
