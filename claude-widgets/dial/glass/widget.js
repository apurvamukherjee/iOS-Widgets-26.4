// Dial: an analog clock on cobalt. Big 12, 3, 6, 9, a white minute hand, a short lime hour hand.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
// Glass: frosted graphite, pale numerals, white hands.
const BLUE = "#1C1D21", INK = "#FFFFFF", GRAY = "#FFFFFFC2", GREEN = "#FFFFFF";

const clockOf = ctx => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ctx.now))) p[type] = +value;
  const h = p.hour % 24, m = p.minute, twelve = ctx.units?.hours === 12;
  const digital = (twelve ? String(h % 12 || 12) : String(h).padStart(2, "0")) + ":" + String(m).padStart(2, "0") + (twelve ? (h < 12 ? " am" : " pm") : "");
  return { h, m, digital };
};
const r4 = v => Math.round(v * 1e4) / 1e4;
const hand = (deg, len) => [["M", 0.5, 0.5], ["L", r4(0.5 + len * Math.sin(deg * Math.PI / 180)), r4(0.5 - len * Math.cos(deg * Math.PI / 180))]];

// The face: d is its side. Numerals keep 20 pt from the widget's edge, the hands run over them.
const dial = (d, c, font, inset) => {
  const t = (s, x, y, opacity = 0.6) => Text(s, { font, weight: "bold", color: INK, opacity, lineLimit: 1, fixedSize: true, offset: { x, y } });
  const v = d / 2 - inset - font * 0.6, hz = d / 2 - inset - font * 0.36;
  const mins = c.m * 6, hours = (c.h % 12) * 30 + c.m * 0.5, reach = (d / 2 - inset - font * 1.2 - 8) / d;   // the hands stop short of the numerals
  return ZStack({ width: d, height: d, label: "Clock, " + c.digital },
    t("12", 0, -v, 1), t("3", hz, 0), t("6", 0, v), t("9", -hz, 0),
    Path({ d: hand(mins, reach), width: d, height: d, stroke: INK, lineWidth: Math.round(d * 0.035), lineCap: "round" }),
    Path({ d: hand(hours, reach * 0.62), width: d, height: d, stroke: GREEN, lineWidth: Math.round(d * 0.06), lineCap: "round", accentable: true }),
    Circle({ fill: GREEN, width: Math.round(d * 0.1), height: Math.round(d * 0.1) }));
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
    const root = { fullBleed: true, padding: 0, containerBackground: { linear: [BLUE, BLUE] }, tint: GREEN, color: INK, design: "rounded", ...FULL };
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

    if (f === "small") return ZStack(root, dial(Math.min(W, H), c, 20, 20));
    if (f === "medium" || f === "extraWide") {
      const d = H, big = f === "extraWide";
      return HStack({ ...root, spacing: 0, align: "center" }, dial(d, c, big ? 28 : 20, 20),
        VStack({ align: "leading", spacing: 6, padding: { leading: big ? 32 : 4, trailing: 20 }, ...LEFT },
          t(date, 15, "regular", GRAY, { minScale: 0.8 }), t(c.digital, big ? 48 : 34, "bold", INK, { contentTransition: "numericText", minScale: 0.7 }), t(leftText, 15, "regular", GRAY, { minScale: 0.8 })));
    }
    // Large and extra large: the dial, then the date, and the hours of today as lamps.
    const xl = f === "extraLarge", d = xl ? W : Math.min(W, H - 100);
    const hours = Array.from({ length: 24 }, (_, i) => (i < c.h ? 1 : i === c.h ? Math.max(0.3, c.m / 60) : 0));
    const side = { ...LEFT, padding: { horizontal: 20 } };
    return VStack({ ...root, spacing: 0, align: "center" }, dial(d, c, xl ? 34 : 28, 20),
      xl ? t(date, 17, "semibold", INK, side) : null,
      xl ? t(c.digital, 48, "bold", INK, { ...side, contentTransition: "numericText" }) : null,
      xl ? t(leftText, 15, "regular", GRAY, { ...side, padding: { horizontal: 20, top: 4, bottom: 8 } })
        : t(formatOf(ctx.locale, { timeZone: ctx.timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(ctx.now)) + " · " + leftText.replace(" today", ""), 15, "regular", GRAY, { ...side, minScale: 0.8, padding: { horizontal: 20, bottom: 8 } }),
      Dots({ data: hours, columns: xl ? 12 : 24, gap: 0.3, shape: "rounded", color: GREEN, empty: { color: INK, opacity: 0.2 }, today: c.h, width: W - 40, padding: { bottom: 20 }, label: c.h + " of 24 hours gone" }));
  },
};
