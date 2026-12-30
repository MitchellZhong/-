#!/usr/bin/env python3
"""Generate an A4 PDF with a cube net (cross layout) of 6 Chiang Kai-shek photos."""
import os
import tempfile
from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import Color

IMAGES = [
    "image-search/chiang-kai-shek-portrait-photo-1.png",
    "image-search/chiang-kai-shek-portrait-photo-2.png",
    "image-search/results-1.jpg",
    "image-search/results-2.jpg",
    "image-search/results-3.jpg",
    "image-search/results-3.png",
]

FACE = 50 * mm          # cube face size on paper (a bit small per user request)
MARGIN_X = 20 * mm
MARGIN_Y = 25 * mm

W, H = A4  # 210 x 297 mm

# Cross net layout in a 3 x 4 grid (grid cell = FACE):
#   .  A  .
#   B  C  D
#   .  E  .
#   .  F  .
# (1,0)=A, (0,1)=B, (1,1)=C, (2,1)=D, (1,2)=E, (1,3)=F
FACE_POS = [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2), (1, 3)]
# Fold edges: pairs of adjacent face indices that share an edge
FOLD_EDGES = [
    (0, 2), (1, 2), (2, 3),  # A-C, B-C, C-D
    (2, 4), (4, 5),          # C-E, E-F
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
        # ~10 px/mm is plenty for a 50mm face
        target = int(FACE / mm * 10)
        im = im.resize((target, target), Image.LANCZOS)
        out = os.path.join(tmpdir, f"face_{len(img_paths)}.png")
        im.save(out)
        img_paths.append(out)

    # net bounding box: 3 cells wide x 4 cells tall
    net_w = 3 * FACE
    net_h = 4 * FACE
    ox = (W - net_w) / 2.0
    oy = (H - net_h) / 2.0 + 5 * mm  # slight upward shift to leave room for title

    c = canvas.Canvas("蒋介石立方体骰子.pdf", pagesize=A4)

    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(W / 2, H - 20 * mm, "Chiang Kai-shek Cube Dice - A4 Cube Net")
    c.setFont("Helvetica", 10)
    c.setFillColor(Color(0.4, 0.4, 0.4))
    c.drawCentredString(
        W / 2, H - 26 * mm,
        "Cut along the solid outline, fold along the dashed lines, and assemble into a cube.",
    )
    c.setFillColor(Color(0, 0, 0))

    # Draw photos into their grid cells
    for idx, (gx, gy) in enumerate(FACE_POS):
        x = ox + gx * FACE
        y = oy + (3 - gy) * FACE  # PDF y grows upward; grid row 0 at top
        c.drawImage(img_paths[idx], x, y, width=FACE, height=FACE, preserveAspectRatio=False)
        # Face number badge (top-left of each face)
        c.setFillColor(Color(1, 1, 1, 0.85))
        c.circle(x + 8 * mm, y + FACE - 8 * mm, 4.2 * mm, stroke=0, fill=1)
        c.setFillColor(Color(0, 0, 0))
        c.setFont("Helvetica-Bold", 11)
        c.drawCentredString(x + 8 * mm, y + FACE - 8 * mm - 3.5, str(idx + 1))

    # Cut outline: solid rectangle around the whole net
    c.setLineWidth(1.2)
    c.rect(ox, oy, net_w, net_h)

    # Fold lines: dashed segments between adjacent faces
    c.setDash(4, 3)
    c.setLineWidth(0.8)
    c.setStrokeColor(Color(0.7, 0, 0))
    for a, b in FOLD_EDGES:
        ax, ay = FACE_POS[a]
        bx, by = FACE_POS[b]
        if ax == bx:  # vertical shared edge (same column, adjacent rows)
            x = ox + ax * FACE
            y0 = oy + (3 - ay) * FACE
            y1 = oy + (3 - by) * FACE
            c.line(x, y0, x, y1)
        else:  # horizontal shared edge (same row, adjacent columns)
            y = oy + (3 - ay) * FACE
            x0 = ox + ax * FACE
            x1 = ox + bx * FACE
            c.line(x0, y, x1, y)
    c.setDash()

    c.save()
    print("PDF written: 蒋介石立方体骰子.pdf")


if __name__ == "__main__":
    main()
