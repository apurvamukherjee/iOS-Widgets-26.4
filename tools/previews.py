"""Crop each Deskset widget from the polished and glass design sheets and build gallery/hero images."""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
POL = Image.open(os.path.join(SRC, "Deskset polished.png")).convert("RGB")
GLA = Image.open(os.path.join(SRC, "Deskset glass.png")).convert("RGB")
L, R, LX, RX, W = 72, 1104, 564, 612, 1032
ROWS = [72, 612, 1152, 1692, 2232, 2772, 3312]
H = 492
WIDGETS = {  # name: (row, x0, x1, label, size)
    "tick-clock": (0, L, R, "Tick clock", "Medium"),
    "dial": (1, L, LX, "Dial", "Small"),
    "keycaps": (1, RX, R, "Keycaps", "Small"),
    "github": (2, L, R, "GitHub streak", "Medium"),
    "memory": (3, L, LX, "Memory", "Small"),
    "focus": (3, RX, R, "Focus", "Small"),
    "agenda": (4, L, R, "Agenda", "Medium"),
    "checkup": (5, L, LX, "Checkup", "Small"),
    "tick-clock-stacked": (5, RX, R, "Tick clock, stacked", "Small"),
    "keycaps-wide": (6, L, R, "Keycaps, wide", "Medium"),
}
F = "/usr/share/fonts/opentype/inter/"
def font(w, s): return ImageFont.truetype(F + f"Inter-{w}.otf", s)
M = 28

def crop(img, row, x0, x1):
    y0 = ROWS[row]
    return img.crop((x0 - M, y0 - M, x1 + M, y0 + H + M))

def rounded(im, r=44):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255)
    out = Image.new("RGBA", im.size); out.paste(im, (0, 0), mask); return out

crops = {}
for name, (row, x0, x1, label, size) in WIDGETS.items():
    p, g = crop(POL, row, x0, x1), crop(GLA, row, x0, x1)
    rounded(p).save(f"{OUT}/{name}-polished.png")
    rounded(g).save(f"{OUT}/{name}-glass.png")
    crops[name] = (p, g)
    # side-by-side comparison card
    gap, pad, head = 40, 48, 92
    cw = p.width * 2 + gap + pad * 2; ch = p.height + pad * 2 + head
    c = Image.new("RGB", (cw, ch), (14, 14, 18)); d = ImageDraw.Draw(c)
    d.text((pad, pad - 6), label, font=font("Bold", 40), fill=(244, 245, 247))
    d.text((pad + d.textlength(label, font=font("Bold", 40)) + 18, pad + 8), f"{size} widget", font=font("Medium", 24), fill=(140, 142, 150))
    for i, (im, tag) in enumerate(((p, "Polished"), (g, "Glass"))):
        x = pad + i * (p.width + gap); y = pad + head
        c.paste(rounded(im), (x, y), rounded(im))
        tw = d.textlength(tag, font=font("SemiBold", 20))
        d.rounded_rectangle((x + 16, y + 16, x + 40 + tw, y + 52), 18, fill=(0, 0, 0))
        d.text((x + 28, y + 21), tag, font=font("SemiBold", 20), fill=(244, 245, 247))
    c.save(f"{OUT}/{name}-compare.png")

# hero: both full sheets side by side under a title
sc = 0.42
def sheet(img): return img.resize((int(img.width * sc), int(img.height * sc)), Image.LANCZOS)
ps, gs = sheet(POL), sheet(GLA)
pad, gap, head = 80, 60, 230
hw = ps.width * 2 + gap + pad * 2; hh = ps.height + pad + head
hero = Image.new("RGB", (hw, hh), (10, 10, 13)); d = ImageDraw.Draw(hero)
glow = Image.new("RGB", (hw // 4, hh // 4), (10, 10, 13)); gd = ImageDraw.Draw(glow)
gd.ellipse((hw // 16, 10, hw // 4 - hw // 16, hh // 8), fill=(40, 52, 140))
hero = Image.blend(hero, glow.filter(ImageFilter.GaussianBlur(40)).resize((hw, hh)), 0.6); d = ImageDraw.Draw(hero)
t = "iPhone Widgets"; ft = font("Bold", 84)
d.text(((hw - d.textlength(t, font=ft)) / 2, 50), t, font=ft, fill=(244, 245, 247))
s = "Deskset for iOS 26.4 and macOS  ·  polished and glass"; fs = font("Medium", 30)
d.text(((hw - d.textlength(s, font=fs)) / 2, 152), s, font=fs, fill=(150, 152, 162))
for i, im in enumerate((ps, gs)):
    x = pad + i * (ps.width + gap)
    r = rounded(im, 36); hero.paste(r, (x, head), r)
hero.save(f"{OUT}/hero.png")
print("ok", hero.size)
