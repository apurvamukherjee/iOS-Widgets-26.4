// Dial: an analog clock on cobalt. Giant hollow 12, 3, 6, 9 to the edges, a dark minute hand, a lime hour hand and hub.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const GLASS = false;
const BLUE = GLASS ? "#24262B" : "#2340E6", INK = "#FFFFFF", GRAY = "#FFFFFFC2", GREEN = GLASS ? "#FFFFFF" : "#9BEA4E";
const GROUND = GLASS ? { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] } : { linear: ["#2C4BF0", "#1F38D6"] };
const MIN_HAND = GLASS ? "#FFFFFF" : "#0B0D1A", HUB_DOT = GLASS ? "#1D1E22" : "#0B0D1A";

const clockOf = ctx => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ctx.now))) p[type] = +value;
  const h = p.hour % 24, m = p.minute, twelve = ctx.units?.hours === 12;
  const digital = (twelve ? String(h % 12 || 12) : String(h).padStart(2, "0")) + ":" + String(m).padStart(2, "0") + (twelve ? (h < 12 ? " am" : " pm") : "");
  return { h, m, digital };
};
const r4 = v => Math.round(Math.max(0, Math.min(1, v)) * 1e4) / 1e4;
const hand = (deg, len, tail = 0) => { const s = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180); return [["M", r4(0.5 - tail * s), r4(0.5 + tail * c)], ["L", r4(0.5 + len * s), r4(0.5 - len * c)]]; };

// The numerals as strokes in a 1 x 1 box. Drawn twice, wide in white and thin in the ground, they read as hollow outlines.
const GLYPH = {
  "1": [["M", 0.26, 0.2], ["L", 0.58, 0.02], ["L", 0.58, 0.98]],
  "2": [["M", 0.1, 0.27], ["C", 0.12, 0.07, 0.3, 0.02, 0.5, 0.02], ["C", 0.74, 0.02, 0.9, 0.15, 0.9, 0.33], ["C", 0.9, 0.53, 0.62, 0.66, 0.12, 0.98], ["L", 0.92, 0.98]],
  "3": [["M", 0.12, 0.15], ["C", 0.3, 0.01, 0.86, 0.01, 0.86, 0.26], ["C", 0.86, 0.44, 0.66, 0.48, 0.46, 0.48], ["C", 0.76, 0.48, 0.9, 0.6, 0.9, 0.76], ["C", 0.9, 0.99, 0.36, 0.99, 0.1, 0.85]],
  "6": [["M", 0.82, 0.1], ["C", 0.62, 0.0, 0.14, 0.02, 0.12, 0.56], ["C", 0.1, 0.86, 0.3, 0.98, 0.52, 0.98], ["C", 0.78, 0.98, 0.9, 0.84, 0.9, 0.68], ["C", 0.9, 0.5, 0.76, 0.38, 0.52, 0.38], ["C", 0.3, 0.38, 0.14, 0.5, 0.12, 0.64]],
};
GLYPH["9"] = GLYPH["6"].map(([c, ...n]) => [c, ...n.map(v => 1 - v)]);
const place = (ch, x0, y0, w, h) => GLYPH[ch].map(([c, ...n]) => [c, ...n.map((v, i) => r4(i % 2 ? y0 + v * h : x0 + v * w))]);
const NUMERALS = [...place("1", 0.2, 0.02, 0.25, 0.4), ...place("2", 0.47, 0.02, 0.25, 0.4), ...place("9", 0.03, 0.3, 0.25, 0.4), ...place("3", 0.72, 0.3, 0.25, 0.4), ...place("6", 0.375, 0.58, 0.25, 0.4)];

// The face: d is its side. Giant hollow 12, 3, 6 and 9 run to its edges; the hands lie over them.
const dial = (d, c) => {
  const mins = c.m * 6, hours = (c.h % 12) * 30 + c.m * 0.5;
  return ZStack({ width: d, height: d, label: "Clock, " + c.digital },
    Path({ d: NUMERALS, width: d, height: d, stroke: INK, lineWidth: Math.round(d * 0.075), lineCap: "round" }),
    Path({ d: NUMERALS, width: d, height: d, stroke: BLUE, lineWidth: Math.round(d * 0.04), lineCap: "round" }),
    Path({ d: hand(mins, 0.4, 0.06), width: d, height: d, stroke: MIN_HAND, lineWidth: Math.max(3, Math.round(d * 0.028)), lineCap: "round" }),
    Path({ d: hand(hours, 0.26, 0.05), width: d, height: d, stroke: GREEN, lineWidth: Math.round(d * 0.06), lineCap: "round", accentable: true }),
    Circle({ fill: GREEN, width: Math.round(d * 0.11), height: Math.round(d * 0.11) }),
    Circle({ fill: HUB_DOT, width: Math.round(d * 0.035), height: Math.round(d * 0.035) }));
};

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 15,
  timeline(ctx) {
    const next = Math.floor(ctx.now / 60000) * 60000 + 60000;
    return Array.from({ length: 60 }, (_, i) => ({ at: next + i * 60000, state: {} }));
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, c = clockOf(ctx);
    const date = formatOf(ctx.locale, { timeZone: ctx.timeZone, weekday: "long", day: "numeric", month: "long" }).format(new Date(ctx.now));
    const left = 24 * 60 - (c.h * 60 + c.m), leftText = Math.floor(left / 60) + " h " + (left % 60) + " min left today";
    const root = { fullBleed: true, padding: 0, containerBackground: GROUND, tint: GREEN, color: INK, design: "rounded", ...FULL };
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

    if (f === "small") return ZStack(root, dial(Math.min(W, H), c));
    if (f === "medium" || f === "extraWide") {
      const d = H, big = f === "extraWide";
      return HStack({ ...root, spacing: 0, align: "center" }, dial(d, c),
        VStack({ align: "leading", spacing: 6, padding: { leading: big ? 32 : 4, trailing: 20 }, ...LEFT },
          t(date, 15, "regular", GRAY, { minScale: 0.8 }), t(c.digital, big ? 48 : 34, "bold", INK, { contentTransition: "numericText", minScale: 0.7 }), t(leftText, 15, "regular", GRAY, { minScale: 0.8 })));
    }
    // Large and extra large: the dial, then the date, and the hours of today as lamps.
    const xl = f === "extraLarge", d = xl ? W : Math.min(W, H - 100);
    const hours = Array.from({ length: 24 }, (_, i) => (i < c.h ? 1 : i === c.h ? Math.max(0.3, c.m / 60) : 0));
    const side = { ...LEFT, padding: { horizontal: 20 } };
    return VStack({ ...root, spacing: 0, align: "center" }, dial(d, c),
      xl ? t(date, 17, "semibold", INK, side) : null,
      xl ? t(c.digital, 48, "bold", INK, { ...side, contentTransition: "numericText" }) : null,
      xl ? t(leftText, 15, "regular", GRAY, { ...side, padding: { horizontal: 20, top: 4, bottom: 8 } })
        : t(formatOf(ctx.locale, { timeZone: ctx.timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(ctx.now)) + " · " + leftText.replace(" today", ""), 15, "regular", GRAY, { ...side, minScale: 0.8, padding: { horizontal: 20, bottom: 8 } }),
      Dots({ data: hours, columns: xl ? 12 : 24, gap: 0.3, shape: "rounded", color: GREEN, empty: { color: INK, opacity: 0.2 }, today: c.h, width: W - 40, padding: { bottom: 20 }, label: c.h + " of 24 hours gone" }));
  },
};
