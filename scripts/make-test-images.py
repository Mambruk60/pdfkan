"""Generates the extra image fixtures used by the enhancement e2e specs."""
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parent.parent / "replica" / "testdata"

# Portrait photo used to test Image to PDF page size, margin and ordering.
tall = Image.new("RGB", (200, 400), "#1d4ed8")
d = ImageDraw.Draw(tall)
d.rectangle([20, 20, 180, 120], fill="#f59e0b")
d.ellipse([40, 180, 160, 360], fill="#ffffff")
tall.save(out / "test-tall.png")

# Ink on a white paper background, with wide white margins. The signature
# tool must trim the margins and knock out the white background.
sig = Image.new("RGB", (320, 140), "#ffffff")
d = ImageDraw.Draw(sig)
pts = [(80, 95), (105, 55), (130, 100), (160, 45), (190, 100), (215, 60), (245, 90)]
d.line(pts, fill="#111111", width=5, joint="curve")
sig.save(out / "signature-white.png")

print("fixtures written")
