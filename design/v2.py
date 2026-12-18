"""Design sheets, version 2. G=False: full colour. G=True: Clear Home Screen, where only white and opacity exist."""
import json, math, os, random, sys
from playwright.sync_api import sync_playwright
import build_geo as geo

S, M = 164, 344
INK = "#F4F5F7"; DARK = "#101116"; LIME = "#A6F25B"; SKY = "#7CCBFA"; GREEN = "#5CD267"; COBALT = "#2340FF"
n = 0


def uid():
    global n
    n += 1
    return f"i{n}"


def svg(w, h, o):
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="position:absolute;left:0;top:0">{o}</svg>'


def t(x, y, s, size, wt=600, fill=INK, a="start", op=1, extra=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{wt}" fill="{fill}" text-anchor="{a}" opacity="{op}" {extra}>{s}</text>'


def lin(c1, c2, x2=0, y2=1):
    i = uid()
    return i, f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'


def rr(x, y, w, h, r, fill, op=1, extra=""):
    return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{r}" fill="{fill}" opacity="{op}" {extra}/>'


def card(w, h, inner, G, bg="linear-gradient(#26262B,#131316)"):
    if G:
        return f'<div class="w g" style="width:{w}px;height:{h}px">{inner}<i class="rim"></i></div>'
    return f'<div class="w" style="width:{w}px;height:{h}px;background:{bg}">{inner}<i class="edge"></i></div>'


# ---------------------------------------------------------------- tick clock
def icon(kind, x, y, op):
    if kind == "moon":
        return f'<path d="M{x+1.5} {y-6}a6 6 0 1 0 5 9a5.2 5.2 0 0 1-5-9z" fill="{INK}" opacity="{op}"/>'
    rays = range(0, 360, 45) if kind == "sun" else (180, 225, 270, 315, 0)
    o = "".join(f'<line x1="{x+5.4*math.cos(math.radians(a)):.1f}" y1="{y+5.4*math.sin(math.radians(a)):.1f}" x2="{x+7*math.cos(math.radians(a)):.1f}" y2="{y+7*math.sin(math.radians(a)):.1f}" stroke="{INK}" stroke-width="1.4" stroke-linecap="round"/>' for a in rays)
    if kind == "sun":
        return f'<g opacity="{op}">{o}<circle cx="{x}" cy="{y}" r="3.4" fill="{INK}"/></g>'
    return f'<g opacity="{op}"><g transform="translate(0 2)">{o}<path d="M{x-3.4} {y}a3.4 3.4 0 0 1 6.8 0z" fill="{INK}"/></g><line x1="{x-7}" y1="{y+5}" x2="{x+7}" y2="{y+5}" stroke="{INK}" stroke-width="1.4" stroke-linecap="round"/></g>'


def tick(w, h, hh, mm, G):
    o = ""
    for i in range(60):
        x, y, nx, ny = geo.perimeter(w, h, 11, 20, i / 60)
        L = 10 if i % 5 == 0 else 6.5
        # elapsed ticks brighten towards the current minute
        op = .16 if i > mm else (1 if i == mm else .38 + .62 * (i / max(mm, 1)) ** 1.6)
        col = LIME if i == mm and not G else INK
        wd = 3 if i == mm else 2
        if i == mm:
            L = 12
            if not G:
                o += f'<circle cx="{x-nx*6:.1f}" cy="{y-ny*6:.1f}" r="13" fill="url(#glow)"/>'
        o += f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x-nx*L:.1f}" y2="{y-ny*L:.1f}" stroke="{col}" stroke-width="{wd}" stroke-linecap="round" opacity="{op:.2f}"/>'
    g, d = lin("#FFFFFF", "#FFFFFF" if G else "#A9ADBB")
    d += f'<radialGradient id="glow"><stop offset="0" stop-color="{LIME}" stop-opacity=".55"/><stop offset="1" stop-color="{LIME}" stop-opacity="0"/></radialGradient>'
    c = w / 2
    X = 'style="font-family:E;font-stretch:125%"'
    if w == M:
        o += t(c, 45, "THU 17 DEC", 11, 600, a="middle", op=.62, extra='letter-spacing="1.2"')
        o += t(c, 105, f"{hh:02d}:{mm:02d}", 70, 700, f"url(#{g})", "middle", extra=X)
        for k, kind in enumerate(("rise", "sun", "moon")):
            o += icon(kind, c - 32 + 32 * k, 128, 1 if k == 2 else .28)
    else:
        o += t(c, 42, "THU 17 DEC", 9.5, 600, a="middle", op=.62, extra='letter-spacing="1"')
        o += t(c, 88, f"{hh:02d}", 50, 700, f"url(#{g})", "middle", extra=X)
        o += t(c, 131, f"{mm:02d}", 50, 700, INK, "middle", op=.55, extra=X)
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G, "radial-gradient(120% 120% at 20% 0%,#2B2C33,#0C0C0F 70%)")


# ---------------------------------------------------------------- dial
def dial(w, hh, mm, G):
    m, d = uid(), ""
    path = " ".join(" ".join(str(v) for v in p) for p in geo.NUM)
    d += f'<mask id="{m}"><rect x="-10" y="-20" width="120" height="140" fill="#000"/><path d="{path}" fill="none" stroke="#fff" stroke-width="9.4" stroke-linecap="round" stroke-linejoin="round"/><path d="{path}" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></mask>'
    d += '<radialGradient id="num" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="66"><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".72" stop-color="#E9ECFF"/><stop offset="1" stop-color="#8FA0FF"/></radialGradient>'
    d += '<filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.5" flood-color="#050A38" flood-opacity=".55"/></filter>'
    o = f'<g transform="scale({w/100})">'
    o += f'<rect x="-10" y="-20" width="120" height="140" fill="{INK if G else "url(#num)"}" opacity="{.34 if G else 1}" mask="url(#{m})"/>'
    am, ah = mm * 6, (hh % 12 + mm / 60) * 30
    sh = "" if G else 'filter="url(#sh)"'
    o += f'<g {sh}><g transform="rotate({am} 50 50)"><rect x="47.5" y="9" width="5" height="43" rx="2.5" fill="{INK if G else "#0B0C12"}"/>'
    o += "" if G else '<rect x="49.2" y="12" width="1.6" height="18" rx=".8" fill="#fff" opacity=".9"/>'
    o += "</g></g>"
    o += f'<g {sh}><g transform="rotate({ah} 50 50)"><rect x="46" y="24" width="8" height="29" rx="4" fill="{INK if G else LIME}"/></g><circle cx="50" cy="50" r="5.6" fill="{INK if G else LIME}"/></g>'
    o += "" if G else '<circle cx="50" cy="50" r="1.9" fill="#0B0C12"/>'
    o += "</g>"
    return card(w, w, svg(w, w, f"<defs>{d}</defs>" + o), G, "radial-gradient(75% 75% at 50% 46%,#3F5BFF,#1E36EE 55%,#0B1795 100%)")


# ---------------------------------------------------------------- keycaps
KEY = {
    "white": ("#CFD3DF", "#F6F7FA", "#FFFFFF", "#AEB4C4", "#777E92", DARK),
    "blue": ("#1530D8", "#3F5CFF", "#8FA2FF", "#172BC2", "#0B1672", "#FFFFFF"),
    "lime": ("#97E646", "#C2FF82", "#E6FFC6", "#74C42E", "#417A15", DARK),
}


def key(x, y, s, tone, inner, G, spill=None):
    a, b, hi, mid, lo, leg = KEY[tone]
    r, f = s * .19, s * .76
    fx, fy = s * .095, s * .07
    if G:
        return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;border-radius:{r}px;background:linear-gradient(200deg,rgba(255,255,255,.34),rgba(255,255,255,.10))"></div>'
                f'<div style="position:absolute;left:{x+fx}px;top:{y+fy}px;width:{f}px;height:{f}px;border-radius:{r*.9}px;background:linear-gradient(rgba(255,255,255,.10),rgba(255,255,255,.22));box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)">{svg(f, f, inner(f, INK))}</div>')
    stem = ""
    if tone == "blue":
        c = f / 2
        stem = svg(f, f, f'<g opacity=".42"><circle cx="{c}" cy="{c}" r="{f*.25}" fill="#0A1AA8"/><circle cx="{c}" cy="{c}" r="{f*.25}" fill="none" stroke="#7F95FF" stroke-width="1"/>'
                         f'<path d="M{c-f*.055} 0h{f*.11}v{f}h{-f*.11}zM0 {c-f*.055}v{f*.11}h{f}v{-f*.11}z" fill="#0A1AA8"/></g>')
    sp = f'<div style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;border-radius:{r}px;background:{spill}"></div>' if spill else ""
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;border-radius:{r}px;background:conic-gradient(from 45deg,{hi} 0 84deg,{mid} 96deg 174deg,{lo} 186deg 264deg,{hi} 276deg);box-shadow:0 0 {s*.22}px {b}44"></div>{sp}'
            f'<div style="position:absolute;left:{x+fx}px;top:{y+fy}px;width:{f}px;height:{f}px;border-radius:{r*.9}px;overflow:hidden;background:linear-gradient(170deg,{a},{b});box-shadow:0 0 {s*.05}px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.35)">{stem}{svg(f, f, inner(f, leg))}</div>')


def keys(w, h, cols, G):
    caps = [("white", lambda f, c: geo.word("THU", f / 2, f / 2, f * .72 / 17, c), "linear-gradient(95deg,transparent 78%,#2A45FF66)"),
            ("blue", lambda f, c: geo.word("17", f / 2, f / 2, f * .52 / 11, c), None),
            ("white", lambda f, c: geo.word("DEC", f / 2, f / 2, f * .72 / 17, c), "linear-gradient(95deg,transparent 78%,#9BEB4C88)"),
            ("lime", lambda f, c: geo.pixels(geo.FACES["good"], f / 2, f / 2, f * .62 / 11, c), None)]
    pad, gap = 13, 5
    s = (w - 2 * pad - gap * (cols - 1)) / cols
    rows = math.ceil(4 / cols)
    y0 = (h - rows * s - (rows - 1) * gap) / 2
    return card(w, h, "".join(key(pad + (i % cols) * (s + gap), y0 + (i // cols) * (s + gap), s, a, b, G, sp) for i, (a, b, sp) in enumerate(caps)), G, "radial-gradient(90% 90% at 60% 50%,#14151B,#000)")


# ---------------------------------------------------------------- github
def arc_text(cx, cy, r, mid_deg, s, size, op, flip=False):
    step = math.degrees(size * .66 / r)
    o = ""
    for i, ch in enumerate(s):
        k = (i - (len(s) - 1) / 2) * step
        a = mid_deg - k if flip else mid_deg + k
        x, y = cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))
        rot = a - 90 if flip else a + 90
        o += f'<text transform="translate({x:.2f} {y:.2f}) rotate({rot:.2f})" text-anchor="middle" dominant-baseline="central" font-size="{size}" font-weight="600" fill="{INK}" opacity="{op}" style="font-family:J">{ch}</text>'
    return o


def github(w, h, G):
    random.seed(4)
    lv = [random.choice([0, 0, 1, 1, 2, 3, 4]) for _ in range(90)]
    col = INK if G else GREEN
    g, d = lin("#8BEF8F", "#3DB650")
    o = t(16, 35, "18", 24, 700) + t(49, 35, "day streak", 11, 500, op=.62)
    gap, gx, gy = 3, 16, 47
    cell = (h - gy - 15 - 6 * gap) / 7
    cols = 11 if w > S else int((w - 32 + gap) / (cell + gap))
    for i, l in enumerate(lv[:cols * 7 - 3]):
        c, r = divmod(i, 7)
        op = ([.12, .3, .5, .74, 1] if not G else [.10, .28, .46, .7, 1])[l]
        o += rr(gx + c * (cell + gap), gy + r * (cell + gap), cell, cell, 3.2, INK if l == 0 or G else f"url(#{g})", op)
    if w == S:
        return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G)
    cx, cy, R = w - 82, h / 2, 50
    vals = [3516, 1, 25, 78]
    v = [.12 + .88 * math.log10(1 + x) / math.log10(1 + max(vals)) for x in vals]
    d += f'<radialGradient id="rad"><stop offset="0" stop-color="{GREEN}" stop-opacity="0"/><stop offset=".7" stop-color="{GREEN}" stop-opacity=".05"/><stop offset="1" stop-color="{GREEN}" stop-opacity=".28"/></radialGradient>'
    o += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{INK if G else "url(#rad)"}" opacity="{.08 if G else 1}"/>'
    for f in (1, .66, .33):
        o += f'<circle cx="{cx}" cy="{cy}" r="{R*f}" fill="none" stroke="{INK}" stroke-width="{1.2 if f==1 else .8}" opacity="{.34 if f==1 else .14}"/>'
    o += f'<path d="M{cx} {cy-R}V{cy+R}M{cx-R} {cy}H{cx+R}" stroke="{INK}" stroke-width=".8" opacity=".16"/>'
    pts = [(cx, cy - R * v[0]), (cx + R * v[1], cy), (cx, cy + R * v[2]), (cx - R * v[3], cy)]
    o += f'<path d="M{"L".join(f"{a:.1f} {b:.1f}" for a, b in pts)}Z" fill="{col}" fill-opacity=".3" stroke="{col}" stroke-width="1.8" stroke-linejoin="round"/>'
    o += "".join(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="2.8" fill="{col}"/>' for a, b in pts)
    for a, s, fl in ((-90, "3.5K COMMITS", 0), (0, "1 REVIEW", 0), (90, "25 ISSUES", 1), (180, "78 PRS", 0)):
        o += arc_text(cx, cy, R + 10, a, s, 8.4, .78, fl)
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G)


# ---------------------------------------------------------------- memory
def memory(w, h, G):
    used, total = [9.1, 2.9, 3.2], 24
    share = sum(used) / total
    grads = [("#8C7FFF", "#5A4BE0"), ("#D07BF2", "#A24BD0"), ("#5FA4FF", "#2D6FE6")]
    ids, d = [], ""
    for a, b in grads:
        i, x = lin(a, b); ids.append(i); d += x
    o = t(16, 38, "15.2", 27, 700) + t(16, 53, "of 24 GB", 11, 500, op=.62)
    gap, cols, rows = 2.8, 16, 7
    c = (w - 32 - gap * (cols - 1)) / cols
    cum = [round(sum(used[:i + 1]) / total * cols * rows) for i in range(3)]
    for i in range(cols * rows):
        x, y = divmod(i, rows)
        k = next((q for q in range(3) if i < cum[q]), None)
        op = .13 if k is None else ([1, .66, .38][k] if G else 1)
        o += rr(16 + x * (c + gap), 65 + y * (c + gap), c, c, 1.9, INK if k is None or G else f"url(#{ids[k]})", op)
    for x, v, name, cl, go in ((16, "9.1", "Apps", "#A79DFF", 1), (51, "2.9", "Wired", "#DB9CF8", .8), (88, "3.2", "Compressed", "#8BBCFF", .62)):
        o += t(x, 139, v, 12, 700, INK if G else cl) + t(x, 151, name, 9.5, 500, op=.62)
        # legend swatch, so the parts stay apart with no colour
        o += rr(x + 21, 131.4, 6, 6, 1.9, INK if G else cl, [1, .66, .38][(x > 16) + (x > 51)] if G else 1) if G else ""
    cx, cy, R = w - 33, 33, 16
    L = 2 * math.pi * R
    o += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{INK}" fill-opacity=".08" stroke="{INK}" stroke-opacity=".16" stroke-width="3.4"/>'
    o += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{INK if G else f"url(#{ids[0]})"}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="{L*share:.1f} {L:.1f}" transform="rotate(-90 {cx} {cy})"/>'
    o += f'<g transform="translate({cx} {cy}) scale(.82)"><path d="M4.4 -2.6a5 5 0 1 0 .6 4M5 -5.6v3.4h-3.4" fill="none" stroke="{INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>'
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G)


# ---------------------------------------------------------------- focus
def focus(w, h, G):
    seg = [("f", 0, 25), ("b", 25, 30), ("f", 30, 78), ("b", 78, 90), ("f", 96, 120)]
    g, d = lin("#A9E0FF", "#57B4F2")
    f_ = INK if G else f"url(#{g})"
    o = rr(16, 15, 78, 22, 11, INK if G else SKY, .18) + f'<circle cx="27.5" cy="26" r="4.6" fill="none" stroke="{INK if G else SKY}" stroke-width="1.6"/><circle cx="27.5" cy="26" r="1.6" fill="{INK if G else SKY}"/>'
    o += t(37, 30, "Focusing", 11, 600, INK if G else SKY) + t(w - 16, 30, "1h 37m", 11, 600, a="end", op=.62)
    o += t(15, 70, "24:07", 33, 700, extra='style="font-family:E;font-stretch:112%"')
    x0, W = 16, w - 32
    o += rr(x0, 80, W, 22, 5, INK, .10)
    for k, a, b in seg:
        o += rr(x0 + a / 120 * W, 80, (b - a) / 120 * W - 1.5, 22, 3.5, f_ if k == "f" else INK, (.95 if k == "f" else .36) if G else (1 if k == "f" else .42))
    for i in range(25):
        o += f'<circle cx="{x0+1+i*(W-2)/24:.1f}" cy="107.5" r="{1.1 if i%6==0 else .7}" fill="{INK}" opacity="{.7 if i%6==0 else .3}"/>'
    bw = (W - 8) / 2
    o += rr(x0, 116, bw, 32, 11, f_, .34 if G else 1) + t(x0 + bw / 2, 136.5, "Stop", 13, 700, INK if G else "#08202F", "middle")
    o += rr(x0 + bw + 8, 116, bw, 32, 11, INK, .14) + t(x0 + bw * 1.5 + 8, 136.5, "Break", 13, 600, INK, "middle")
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G)


# ---------------------------------------------------------------- agenda
def agenda(w, h, G):
    span, lead = (95, 25) if w == S else (190, 35)
    now = 17 * 60 + 54
    X = lambda m: (m - (now - lead)) / span * w
    ev = [("Standup", 1055, 1085, "#F5A83C", 0), ("Design review", 1085, 1140, SKY, 1), ("Gym", 1155, 1215, LIME, 0), ("Notes", 1100, 1130, "#FF7A90", 2)]
    o = t(16, 34, "Thu 17", 18, 700) + t(w - 16, 33, "Design review at 18:05" if w == M else "next 18:05", 11, 500, a="end", op=.62)
    top, lane, nx = 48, 25, X(now)
    g, d = lin("#000", "#000", 1, 0)
    o += rr(0, top, nx, h - top, 0, INK if G else "#000", .05 if G else .22)
    o += f'<line x1="0" y1="{top}" x2="{w}" y2="{top}" stroke="{INK}" opacity=".12"/>'
    for m in range(0, 1440, 10):
        if -2 < X(m) < w + 2:
            big = m % 30 == 0
            o += f'<line x1="{X(m):.1f}" y1="{top if big else h-30}" x2="{X(m):.1f}" y2="{h-26}" stroke="{INK}" opacity="{.14 if big else .24}"/>'
            if big and X(m) < w - 20:
                o += t(round(X(m) + 4, 1), h - 12, f"{m//60:02d}:{m%60:02d}", 9.5, 500, op=.6)
    for s, a, b, c, l in ev:
        x, x2 = max(X(a), 0), min(X(b), w + 8)
        if x > w: continue
        live = a <= now < b
        y, wd = top + 5 + l * lane, x2 - x - 2
        s = s if wd > 14 + 6.2 * len(s) else s[:max(1, int((wd - 20) / 6.4))] + "…"
        if G:
            o += rr(x, y, wd, 21, 6.5, INK, .42 if live else .17, f'stroke="{INK}" stroke-opacity=".9" stroke-width="{0 if live else .6}"') + t(round(x + 8, 1), y + 14.6, s, 11, 600)
        elif live:
            o += rr(x, y, wd, 21, 6.5, c) + t(round(x + 8, 1), y + 14.6, s, 11, 600, DARK)
        else:
            o += f'<rect x="{x+.6:.1f}" y="{y+.6}" width="{wd-1.2:.1f}" height="19.8" rx="6" fill="{c}" fill-opacity=".24" stroke="{c}" stroke-opacity=".85" stroke-width="1.2"/>' + t(round(x + 8, 1), y + 14.6, s, 11, 600)
    o += f'<line x1="{nx:.1f}" y1="{top}" x2="{nx:.1f}" y2="{h-26}" stroke="#fff" stroke-width="1.6"/><path d="M{nx-5} {top-1}h10l-5 6.5z" fill="#fff"/>'
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G)


# ---------------------------------------------------------------- checkup
def checkup(w, h, G):
    c = INK if G else "#FF6A55"
    cid = uid()
    d = f'<clipPath id="{cid}"><rect width="{w}" height="17"/></clipPath>'
    o = f'<g clip-path="url(#{cid})">' + "".join(f'<path d="M{x} 17l12-17h8l-12 17z" fill="{c}" opacity="{.5 if not G else .4}"/>' for x in range(-20, w, 17)) + "</g>"
    o += t(16, 42, "Needs a look", 12, 600, c) + t(16, 76, "18", 34, 700, extra='style="font-family:E;font-stretch:112%"') + t(62, 76, "GB free", 12, 500, op=.62)
    o += t(16, 94, "Up 16 days", 11, 500, op=.62)
    x, y, W, H, k = 16, 108, w - 32, 40, 9
    o += f'<path d="M{x+k} {y}H{x+W-k}L{x+W} {y+k}V{y+H-k}L{x+W-k} {y+H}H{x+k}L{x} {y+H-k}V{y+k}Z" fill="{c}" fill-opacity=".2" stroke="{c}" stroke-width="1.6" stroke-linejoin="round"/>'
    o += f'<path d="M{x+21} {y+13.4}l7.4 12.8h-14.8z" fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round"/>'
    o += t(x + 37, y + 18, "Storage low", 10.5, 600) + t(x + 37, y + 30.5, "Restart due", 10.5, 600)
    return card(w, h, svg(w, h, f"<defs>{d}</defs>" + o), G, "linear-gradient(#26262B 10%,#3A1A17)")


CSS = """@font-face{font-family:I;src:url(node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2);font-weight:100 900}
@font-face{font-family:E;src:url("/usr/share/fonts/truetype/google-fonts/ofl/archivo/Archivo[wdth,wght].ttf");font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:J;src:url("/usr/share/fonts/truetype/google-fonts/ofl/jetbrainsmono/JetBrainsMono[wght].ttf");font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:392px;font-family:I;padding:24px;background:#050506}
body.glass{background:url(wall.png) center/100% 100%}
.r{display:flex;gap:16px;margin-bottom:16px}.r:last-child{margin:0}
.w{position:relative;overflow:hidden;border-radius:26px;flex:none}
.g{background:rgba(20,22,30,.30);backdrop-filter:blur(5px) saturate(1.1)}
i{position:absolute;inset:0;border-radius:26px;pointer-events:none}
.edge{box-shadow:inset 0 0 0 .7px rgba(255,255,255,.12),inset 0 1px .5px rgba(255,255,255,.16)}
.rim{box-shadow:inset 1px 1px 1px rgba(255,255,255,.55),inset -1px -1px 1px rgba(255,255,255,.35),inset 0 0 12px rgba(255,255,255,.10)}
text{font-family:I;font-variant-numeric:tabular-nums}"""


def sheet(G):
    rows = [[tick(M, S, 17, 54, G)], [dial(S, 17, 54, G), keys(S, S, 2, G)], [github(M, S, G)],
            [memory(S, S, G), focus(S, S, G)], [agenda(M, S, G)], [checkup(S, S, G), tick(S, S, 17, 54, G)], [keys(M, S, 4, G)]]
    return f'<!doctype html><meta charset=utf8><style>{CSS}</style><body class="{"glass" if G else ""}">' + "".join(f'<div class="r">{"".join(r)}</div>' for r in rows)


if __name__ == "__main__":
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": 392, "height": 1300}, device_scale_factor=3)
        for name, G in (("polished", False), ("glass", True)):
            open(f"{name}.html", "w").write(sheet(G))
            pg.goto(f"file://{os.path.abspath(name)}.html"); pg.wait_for_timeout(500)
            pg.screenshot(path=f"{name}.png", full_page=True)
        b.close()
