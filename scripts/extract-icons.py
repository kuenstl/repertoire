"""One-off: crop the exercise pictograms out of the training cards PDF.

Usage: python3 extract-icons.py Trainingskarten.pdf out_dir
Needs poppler (pdftoppm, pdftotext), Pillow and numpy.
Each table row has a label ("1", "3a", ...) in the first column; the icon box sits
right of it, vertically centred. Writes one 144 px wide PNG per unique exercise (see NAMES) into out_dir.
"""
import os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image

pdf, out = sys.argv[1], sys.argv[2]

# "<page>-<row label>" on the cards -> icon file name
NAMES = {
    "1-1": "goblet-squat", "1-2": "rdl-kh", "1-3a": "bulgarian-split-squat", "1-3b": "kh-rudern",
    "1-4a": "wadenheben-stehend", "1-4b": "liegestuetz", "1-5": "dead-bug", "1-6": "seitstuetz",
    "1-7": "suitcase-carry", "2-1": "kb-kreuzheben", "2-2": "step-up", "2-3": "hip-thrust",
    "2-4a": "wadenheben-sitzend", "2-4b": "schulterdruecken", "2-5": "inverted-row", "2-6": "bird-dog",
    "2-7": "rkc-plank", "3-1": "bankdruecken", "3-3a": "einbeiniges-rdl", "3-3b": "schulterdruecken-kniend",
    "3-4": "ab-rollout", "3-5": "copenhagen", "4-0": "pogo-hops", "4-1": "lh-kniebeuge", "4-2": "rdl-lh",
    "5-0": "kb-swing", "5-1": "lh-kreuzheben", "5-5": "klimmzug", "6-3b": "liegestuetz-fuesse-erhoeht",
    "7-1": "box-jump", "10-1": "rudern", "10-2": "knie-zur-wand", "10-3": "hueftwechsel",
    "10-4": "worlds-greatest-stretch", "10-5": "katze-kuh", "10-6": "glute-bridge",
    "10-9": "hueftbeuger-stretch", "10-10": "bws-rolle", "10-11": "wadenstretch", "10-12": "atmung",
    "11-1b": "ytw", "11-2a": "pike-liegestuetz", "11-2b": "einbeiniges-rdl-kg",
    "11-3a": "einbeinige-glute-bridge", "11-3b": "wadenheben-boden", "11-6": "hollow-hold",
    "11-7": "stuetz-armheben",
}
os.makedirs(out, exist_ok=True)
DPI = 200
K = DPI / 72  # pt -> px

tmp = tempfile.mkdtemp()
subprocess.run(["pdftoppm", "-r", str(DPI), "-png", pdf, os.path.join(tmp, "p")], check=True)
bbox = subprocess.run(["pdftotext", "-bbox", pdf, "-"], check=True, capture_output=True, text=True).stdout

for page, body in enumerate(bbox.split("<page ")[1:], start=1):
    labels = []
    for m in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([^<]+)</word>', body):
        x, y0, y1, w = float(m[1]), float(m[2]), float(m[3]), m[4]
        if x < 45 and y0 > 100 and re.fullmatch(r"\d+[ab]?", w):
            labels.append(((y0 + y1) / 2, w))
    labels.sort()
    a = np.array(Image.open(os.path.join(tmp, f"p-{page:02d}.png")).convert("RGB"))
    ink = a[..., 0] <= 252  # box fill is off-white, page is pure white
    pitch = min(b[0] - a_[0] for a_, b in zip(labels, labels[1:]))
    half = min(30, pitch / 2 - 2)
    for yc, label in labels:
        name = NAMES.get(f"{page}-{label}")
        if not name:
            continue
        cy = round(yc * K)
        ya, yb = round((yc - half) * K), round((yc + half) * K)
        xa, xb = round(48 * K), round(112 * K)
        win = ink[ya:yb, xa:xb]
        cols = np.where(win.sum(axis=0) > win.shape[0] * 0.5)[0]
        cols = cols[: int(np.argmax(np.diff(cols) > 4)) + 1] if (np.diff(cols) > 4).any() else cols
        rows = np.where(win.sum(axis=1) > win.shape[1] * 0.5)[0]
        x0, x1 = xa + cols.min(), xa + cols.max() + 1
        y0, y1 = ya + rows.min(), ya + rows.max() + 1
        im = Image.fromarray(a[y0:y1, x0:x1])
        im = im.resize((144, round(144 * im.height / im.width)), Image.LANCZOS)
        im = im.quantize(32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        im.save(os.path.join(out, f"{name}.png"), optimize=True)
