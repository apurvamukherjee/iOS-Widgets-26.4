"""Design mock of the widget set. Same point geometry as the Swift views."""
import math, json, sys

G = "#161618"; INK = "#F4F5F7"; COBALT = "#2340FF"; LIME = "#A6F25B"
SKY = "#7CCBFA"; BLUE = "#3B82F6"; ORANGE = "#F5A83C"; VIOLET = "#6A5CE8"; MAG = "#B65CE0"; GREEN = "#5CD267"
S, M = 164, 344


def box(w, h, inner, bg=G):
    return f'<div class="w" style="width:{w}px;height:{h}px;background:{bg}">{inner}</div>'


def svg(w, h, inner):
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{inner}</svg>'


def txt(x, y, s, size, weight=600, fill=INK, anchor="start", op=1, extra=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" opacity="{op}" {extra}>{s}</text>'


# ---- 1. tick clock
def perimeter(w, h, inset, r, t):
    """point + outward normal at fraction t, clockwise from top centre"""
    x0, y0, x1, y1 = inset, inset, w - inset, h - inset
    sw, sh, arc = x1 - x0 - 2 * r, y1 - y0 - 2 * r, math.pi * r / 2
    d = t * (2 * sw + 2 * sh + 4 * arc)
    segs = [("l", sw / 2, (w / 2, y0), (1, 0), (0, -1)), ("a", arc, (x1 - r, y0 + r), -90),
            ("l", sh, (x1, y0 + r), (0, 1), (1, 0)), ("a", arc, (x1 - r, y1 - r), 0),
            ("l", sw, (x1 - r, y1), (-1, 0), (0, 1)), ("a", arc, (x0 + r, y1 - r), 90),
            ("l", sh, (x0, y1 - r), (0, -1), (-1, 0)), ("a", arc, (x0 + r, y0 + r), 180),
            ("l", sw / 2, (x0 + r, y0), (1, 0), (0, -1))]
    for s in segs:
        if d <= s[1]:
            if s[0] == "l":
                return s[2][0] + s[3][0] * d, s[2][1] + s[3][1] * d, *s[4]
            a = math.radians(s[3] + d / r * 180 / math.pi)
            return s[2][0] + r * math.cos(a), s[2][1] + r * math.sin(a), math.cos(a), math.sin(a)
        d -= s[1]
    return w / 2, y0, 0, -1


def tick_clock(w, h, hh, mm, stacked=False):
    o = ""
    for i in range(60):
        x, y, nx, ny = perimeter(w, h, 12, 18, i / 60)
        L = 9 if i % 5 == 0 else 6
        lit = i <= mm
        o += f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x-nx*L:.1f}" y2="{y-ny*L:.1f}" stroke="{LIME if i==mm else INK}" stroke-width="2" stroke-linecap="round" opacity="{1 if lit else .18}"/>'
    c = w / 2
    if stacked:
        o += txt(c, 42, "THU 17 DEC", 10, 600, anchor="middle", op=.6)
        o += txt(c, 88, f"{hh:02d}", 48, 700, anchor="middle", extra='style="font-stretch:125%"')
        o += txt(c, 130, f"{mm:02d}", 48, 700, anchor="middle", op=.62)
    else:
        o += txt(c, 46, "THU 17 DEC", 12, 600, anchor="middle", op=.6)
        o += txt(c, 108, f"{hh:02d}:{mm:02d}", 70, 700, anchor="middle", extra='letter-spacing="-1"')
        for k, dx in enumerate((-30, 0, 30)):
            on = k == 2
            if k == 2:
                o += f'<path d="M{c+dx+1.5} 123a5.5 5.5 0 1 0 5 8a4.6 4.6 0 0 1-5-8z" fill="{INK}" opacity="{1 if on else .25}"/>'
            else:
                o += f'<circle cx="{c+dx}" cy="{129}" r="{4 if k else 4}" fill="{INK}" opacity="{1 if on else .25}"/>'
    return box(w, h, svg(w, h, o))


# ---- 2. big-numeral dial: strokes in a 100 x 100 square
NUM = [
    ["M", 35, -8, "L", 35, 29],
    ["M", 48, 13, "C", 48, -3, 68, -3, 68, 11, "C", 68, 20, 48, 20, 48, 29, "L", 69, 29],
    ["M", 74, 36, "C", 84, 32, 95, 32, 95, 41, "C", 95, 48, 90, 50, 82, 50, "C", 91, 50, 97, 53, 97, 60, "C", 97, 69, 84, 69, 74, 65],
    ["M", 63, 74, "C", 52, 69, 38, 73, 38, 88, "C", 38, 99, 63, 99, 63, 87, "C", 63, 78, 41, 79, 38, 88],
    ["M", 25, 48, "C", 25, 59, 4, 59, 4, 46, "C", 4, 33, 26, 33, 26, 46, "C", 26, 60, 18, 66, 5, 66],
]


def dial(w, hh, mm):
    k = w / 100
    o = f'<g transform="scale({k})">'
    for p in NUM:
        d = " ".join(str(v) for v in p)
        o += f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'
    for h_ in (1, 2, 4, 5, 7, 8, 10, 11):
        a = math.radians(h_ * 30 - 90)
        # ray to the edge of the square
        m = 1 / max(abs(math.cos(a)), abs(math.sin(a)))
        r1, r0 = 47 * m, 47 * m - 6
        if h_ in (1, 2, 4, 5, 7, 8, 10, 11):
            o += f'<circle cx="{50+44*m*math.cos(a)*.98:.1f}" cy="{50+44*m*math.sin(a)*.98:.1f}" r="1.3" fill="{INK}" opacity=".0"/>'
    am, ah = mm * 6, (hh % 12 + mm / 60) * 30
    o += f'<g transform="rotate({am} 50 50)"><rect x="47.4" y="12" width="5.2" height="38" rx="2.6" fill="#0B0C10"/></g>'
    o += f'<g transform="rotate({ah} 50 50)"><rect x="46.2" y="25" width="7.6" height="27" rx="3.8" fill="{LIME}"/></g>'
    o += f'<circle cx="50" cy="50" r="5.4" fill="{LIME}"/><circle cx="50" cy="50" r="1.8" fill="#0B0C10"/></g>'
    return box(w, w, svg(w, w, o), COBALT)


# ---- 3. keycaps, 5x7 pixel font shared with Swift
FONT = {
    "A": "01110 10001 10001 11111 10001 10001 10001", "B": "11110 10001 10001 11110 10001 10001 11110",
    "C": "01111 10000 10000 10000 10000 10000 01111", "D": "11110 10001 10001 10001 10001 10001 11110",
    "E": "11111 10000 10000 11110 10000 10000 11111", "F": "11111 10000 10000 11110 10000 10000 10000",
    "G": "01111 10000 10000 10011 10001 10001 01111", "H": "10001 10001 10001 11111 10001 10001 10001",
    "I": "11111 00100 00100 00100 00100 00100 11111", "J": "00111 00010 00010 00010 00010 10010 01100",
    "L": "10000 10000 10000 10000 10000 10000 11111", "M": "10001 11011 10101 10101 10001 10001 10001",
    "N": "10001 11001 10101 10011 10001 10001 10001", "O": "01110 10001 10001 10001 10001 10001 01110",
    "P": "11110 10001 10001 11110 10000 10000 10000", "R": "11110 10001 10001 11110 10100 10010 10001",
    "S": "01111 10000 10000 01110 00001 00001 11110", "T": "11111 00100 00100 00100 00100 00100 00100",
    "U": "10001 10001 10001 10001 10001 10001 01110", "V": "10001 10001 10001 10001 10001 01010 00100",
    "W": "10001 10001 10001 10101 10101 11011 10001", "Y": "10001 10001 01010 00100 00100 00100 00100",
    "0": "01110 10001 10011 10101 11001 10001 01110", "1": "00100 01100 00100 00100 00100 00100 01110",
    "2": "01110 10001 00001 00110 01000 10000 11111", "3": "11110 00001 00001 01110 00001 00001 11110",
    "4": "10010 10010 10010 11111 00010 00010 00010", "5": "11111 10000 11110 00001 00001 10001 01110",
    "6": "01110 10000 10000 11110 10001 10001 01110", "7": "11111 00001 00010 00100 01000 01000 01000",
    "8": "01110 10001 10001 01110 10001 10001 01110", "9": "01110 10001 10001 01111 00001 00001 01110",
}
FACES = {  # 11 x 9, one glyph per mood
    "good": "01100000110 10010001001 00000000000 00000000000 00000000000 01000000010 00100000100 00011111000 00000000000",
    "okay": "01100000110 01100000110 00000000000 00000000000 00000000000 00000000000 00111111100 00000000000 00000000000",
    "low": "00000000000 01100000110 01100000110 00000000000 00000000000 00011111000 00100000100 01000000010 00000000000",
    "tired": "00000000000 11110001111 00000000000 00000000000 00000000000 00001110000 00010001000 00001110000 00000000000",
}


def pixels(rows, cx, cy, px, fill):
    rows = rows.split()
    W, H = len(rows[0]), len(rows)
    o = ""
    for j, r in enumerate(rows):
        for i, b in enumerate(r):
            if b == "1":
                o += f'<rect x="{cx-W*px/2+i*px:.2f}" y="{cy-H*px/2+j*px:.2f}" width="{px+.15}" height="{px+.15}" fill="{fill}"/>'
    return o


def word(s, cx, cy, px, fill):
    gl = [FONT[c].split() for c in s.upper()]
    rows = " ".join("0".join(g[j] for g in gl) for j in range(7))
    return pixels(rows, cx, cy, px, fill)


KEY = {  # face top, face bottom, skirt light, skirt mid, skirt dark
    "white": ("#D9DCE6", "#F3F4F8", "#FFFFFF", "#B9BECC", "#8C92A4"),
    "blue": ("#1B35E6", "#3B57FF", "#7D92FF", "#1A2FCB", "#0F1C86"),
    "lime": ("#9BEB4C", "#B9FA77", "#DDFFB4", "#79C932", "#4C8A1B"),
}


def key(x, y, s, tone, inner):
    a, b, hi, mid, lo = KEY[tone]
    ins, r = s * .11, s * .17
    f = s - 2 * ins
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;border-radius:{r}px;'
            f'background:conic-gradient(from 45deg,{hi} 0 1deg,{hi} 88deg,{mid} 92deg 178deg,{lo} 182deg 268deg,{hi} 272deg)"></div>'
            f'<div style="position:absolute;left:{x+ins*.8}px;top:{y+ins*.6}px;width:{f}px;height:{f}px;border-radius:{r*.85}px;'
            f'background:linear-gradient(160deg,{a},{b})"></div>'
            f'<div style="position:absolute;left:{x+ins*.8}px;top:{y+ins*.6}px">{svg(f,f,inner(f))}</div>')


def keys(w, h, n_cols):
    dark = "#101116"
    caps = [("white", lambda f: word("THU", f / 2, f / 2, f * .74 / 17, dark)),
            ("blue", lambda f: word("17", f / 2, f / 2, f * .5 / 11, "#FFF")),
            ("white", lambda f: word("DEC", f / 2, f / 2, f * .74 / 17, dark)),
            ("lime", lambda f: pixels(FACES["good"], f / 2, f / 2, f * .62 / 11, dark))]
    pad, gap = 12, 4
    s = (w - 2 * pad - gap * (n_cols - 1)) / n_cols
    rows = math.ceil(4 / n_cols)
    y0 = (h - rows * s - (rows - 1) * gap) / 2
    return box(w, h, "".join(key(pad + (i % n_cols) * (s + gap), y0 + (i // n_cols) * (s + gap), s, *c) for i, c in enumerate(caps)), "#000")


# ---- 4. github
def github(w, h):
    import random
    random.seed(4)
    cols, cell, gap = 11, 12.5, 3.2
    lv = [random.choice([0, 0, 1, 1, 2, 3, 4]) for _ in range(cols * 7)]
    o = txt(16, 33, "18", 22, 700) + txt(44, 33, "day streak", 11, 500, op=.6)
    gx, gy = 16, 46
    cell = (h - gy - 14 - 6 * gap) / 7
    for i, l in enumerate(lv[:cols * 7 - 3]):
        c, r = divmod(i, 7)
        o += f'<rect x="{gx+c*(cell+gap):.1f}" y="{gy+r*(cell+gap):.1f}" width="{cell:.1f}" height="{cell:.1f}" rx="3" fill="{GREEN if l else INK}" opacity="{[.12,.35,.55,.78,1][l]}"/>'
    if w < 200:
        return box(w, h, svg(w, h, o))
    cx, cy, R = w - 84, h / 2 + 1, 44
    vals = [3516, 1, 25, 78]
    v = [math.log10(1 + x) / math.log10(1 + max(vals)) for x in vals]
    for f in (1, .5):
        o += f'<path d="M{cx} {cy-R*f}L{cx+R*f} {cy}L{cx} {cy+R*f}L{cx-R*f} {cy}Z" fill="none" stroke="{INK}" opacity=".2"/>'
    o += f'<path d="M{cx} {cy-R}V{cy+R}M{cx-R} {cy}H{cx+R}" stroke="{INK}" opacity=".2"/>'
    pts = [(cx, cy - R * v[0]), (cx + R * v[1], cy), (cx, cy + R * v[2]), (cx - R * v[3], cy)]
    o += f'<path d="M{"L".join(f"{a:.1f} {b:.1f}" for a, b in pts)}Z" fill="{GREEN}" fill-opacity=".3" stroke="{GREEN}" stroke-width="1.5" stroke-linejoin="round"/>'
    o += "".join(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="2.5" fill="{GREEN}"/>' for a, b in pts)
    o += txt(cx, cy - R - 8, "3.5K commits", 10, 600, anchor="middle", op=.8) + txt(cx, cy + R + 16, "25 issues", 10, 600, anchor="middle", op=.8)
    o += txt(cx + R + 5, cy - 1, "1", 10, 600, op=.8) + txt(cx + R + 5, cy + 10, "review", 9, 500, op=.6)
    o += txt(cx - R - 5, cy - 1, "78", 10, 600, anchor="end", op=.8) + txt(cx - R - 5, cy + 10, "PRs", 9, 500, anchor="end", op=.6)
    return box(w, h, svg(w, h, o))


# ---- 5. memory
def memory(w, h):
    used, total = [9.1, 2.9, 3.2], 24
    o = txt(16, 38, "15.2", 26, 700) + txt(72, 38, "/ 24 GB", 12, 500, op=.6)
    cols, rows, gap = 16, 7, 2.6
    c = (w - 32 - gap * (cols - 1)) / cols
    cum = [sum(used[:i + 1]) / total * cols * rows for i in range(3)]
    for i in range(cols * rows):
        x, y = divmod(i, rows)
        k = next((q for q in range(3) if i < round(cum[q])), None)
        o += f'<rect x="{16+x*(c+gap):.1f}" y="{56+y*(c+gap):.1f}" width="{c:.1f}" height="{c:.1f}" rx="1.8" fill="{[VIOLET,MAG,BLUE][k] if k is not None else INK}" opacity="{1 if k is not None else .14}"/>'
    for x, v, n, cl in ((16, "9.1", "Apps", "#9A8FFF"), (64, "2.9", "Wired", "#D38BF5"), (112, "3.2", "Packed", "#7DB2FF")):
        o += txt(x, 136, v, 12, 700, cl) + txt(x, 149, n, 10, 500, op=.6)
    o += f'<circle cx="{w-28}" cy="28" r="14" fill="{INK}" opacity=".12"/><path d="M{w-23.5} 25.5a5 5 0 1 0 .5 4.2M{w-23} 22.5v3.4h-3.4" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
    return box(w, h, svg(w, h, o))


# ---- 6. calendar
def calendar(w, h):
    span, lead = (95, 25) if w < 200 else (190, 35)
    now = 17 * 60 + 54
    X = lambda m: (m - (now - lead)) / span * w
    ev = [("Standup", 17 * 60 + 35, 18 * 60 + 5, ORANGE, 0), ("Design review", 18 * 60 + 5, 19 * 60, SKY, 1), ("Gym", 19 * 60 + 15, 20 * 60 + 15, LIME, 0), ("Ship notes", 18 * 60 + 20, 18 * 60 + 50, "#FF7A90", 2)]
    o = txt(16, 33, "Thu 17", 17, 700) + txt(w - 16, 32, "next 18:05", 11, 500, anchor="end", op=.6)
    top, lane = 48, 24
    for m in range(0, 24 * 60, 30):
        if -5 < X(m) < w + 5:
            o += f'<line x1="{X(m):.1f}" y1="{top}" x2="{X(m):.1f}" y2="{h-28}" stroke="{INK}" opacity=".14"/>' + txt(round(X(m) + 4, 1), h - 13, f"{m//60:02d}:{m%60:02d}", 10, 500, op=.55)
    for t, a, b, c, l in ev:
        x, x2 = X(a), X(b)
        if x > w: continue
        cid = f"c{w}{l}{a}"
        y = top + 4 + l * lane
        o += f'<clipPath id="{cid}"><rect x="{x:.1f}" y="{y}" width="{x2-x-2:.1f}" height="20" rx="6"/></clipPath><rect x="{x:.1f}" y="{y}" width="{x2-x-2:.1f}" height="20" rx="6" fill="{c}"/><g clip-path="url(#{cid})">{txt(round(max(x,0)+7,1), y+14, t, 11, 600, "#101116")}</g>'
    nx = X(now)
    o += f'<line x1="{nx:.1f}" y1="{top-2}" x2="{nx:.1f}" y2="{h-28}" stroke="#fff" stroke-width="2"/><circle cx="{nx:.1f}" cy="{top-2}" r="3.5" fill="#fff"/>'
    return box(w, h, svg(w, h, o))


# ---- 7. focus
def focus(w, h):
    seg = [("f", 0, 25), ("b", 25, 30), ("f", 30, 78), ("b", 78, 90), ("f", 96, 120)]
    o = txt(16, 30, "Focusing", 12, 600, SKY) + txt(16, 62, "24:07", 30, 700)
    o += txt(w - 16, 30, "1h 37m", 12, 600, anchor="end", op=.6)
    x0, W = 16, w - 32
    o += f'<rect x="{x0}" y="76" width="{W}" height="30" rx="5" fill="{INK}" opacity=".1"/>'
    for k, a, b in seg:
        o += f'<rect x="{x0+a/120*W:.1f}" y="76" width="{(b-a)/120*W-1.5:.1f}" height="30" rx="3" fill="{SKY if k=="f" else INK}" opacity="{1 if k=="f" else .55}"/>'
    bw = (W - 8) / 2
    o += f'<rect x="{x0}" y="116" width="{bw}" height="32" rx="10" fill="{SKY}"/>' + txt(x0 + bw / 2, 136.5, "Stop", 13, 700, "#0B1A26", "middle")
    o += f'<rect x="{x0+bw+8}" y="116" width="{bw}" height="32" rx="10" fill="{INK}" opacity=".14"/>' + txt(x0 + bw * 1.5 + 8, 136.5, "Break", 13, 600, INK, "middle")
    return box(w, h, svg(w, h, o))


FONTF = "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
css = f"""@font-face{{font-family:I;src:url({FONTF});font-weight:100 900}}
*{{margin:0;box-sizing:border-box}}body{{width:392px;background:#050506;font-family:I;padding:24px;font-variant-numeric:tabular-nums}}
.r{{display:flex;gap:16px;margin-bottom:16px}}.w{{position:relative;overflow:hidden;border-radius:24px;flex:none}}svg{{display:block}}text{{font-family:I}}"""
rows = [[tick_clock(M, S, 17, 54)], [dial(S, 17, 54), keys(S, S, 2)], [github(M, S)], [memory(S, S), focus(S, S)], [calendar(M, S)], [calendar(S, S), tick_clock(S, S, 17, 54, True)], [keys(M, S, 4)]]
html = f'<!doctype html><meta charset=utf8><style>{css}</style>' + "".join(f'<div class="r">{"".join(r)}</div>' for r in rows)
open("mock.html", "w").write(html)
json.dump({"font": FONT, "faces": FACES, "num": NUM}, open("glyphs.json", "w"))

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 392, "height": 800}, device_scale_factor=3)
    pg.goto("file:///home/claude/mock/mock.html"); pg.wait_for_timeout(300)
    pg.screenshot(path="preview.png", full_page=True)
    b.close()
