// Focus Week: deep-work minutes today against a 4 hour goal. Add a 25 minute block with one tap; the last 7 days stand as bars on the goal line.
const GOAL = 240, STEP = 25, KEEP = 42;
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", DARK = "#101116", LIME = "#9BEA4E", COBALT = "#6F86FF";
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const hm = m => (m < 60 ? m + "m" : Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : ""));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx) { const d = dayOf(ctx.now, ctx.timeZone), log = {};
      for (const [k, m] of Object.entries(ctx.state.log || {})) if (+k > d - KEEP) log[k] = m;
      log[d] = (log[d] || 0) + STEP; ctx.state.log = log; },
    undo(ctx) { const d = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log || {}; log[d] = Math.max(0, (log[d] || 0) - STEP); ctx.state.log = log; },
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: Math.min(v.today, GOAL), max: GOAL, valueLabel: hm(v.today), label: "Focus", style: "circularCapacity" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Focus today", { font: 15, weight: "semibold" }), Text(hm(v.today) + " of " + hm(GOAL), { font: 15, lineLimit: 1 }), Progress({ value: Math.min(v.today, GOAL), total: GOAL })); },
    inline: ctx => { const v = view(ctx); return Text("Focus " + hm(v.today) + " of " + hm(GOAL)); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale, met = v.today >= GOAL;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("Focus today", 15, "regular", GRAY),
      t(hm(v.today), font, "bold", INK, { contentTransition: "numericText", accentable: true, minScale: 0.8 }),
      HStack({ spacing: 4 }, Icon(met ? "check-circle" : "target", { font: 17, style: met ? "fill" : "regular", color: met ? LIME : GRAY, effect: { value: met } }),
        t(met ? "Goal met" : hm(GOAL - v.today) + " to go", 15, met ? "semibold" : "regular", met ? LIME : GRAY)));
    const track = w => ZStack({ align: "leading", width: w, height: 8, clip: "capsule", label: Math.round(Math.min(1, v.today / GOAL) * 100) + "% of goal" },
      Capsule({ fill: { color: INK, opacity: 0.18 }, width: w, height: 8 }), Rectangle({ fill: LIME, width: Math.max(0, Math.min(1, v.today / GOAL) * w), height: 8 }));
    const addBtn = (w, label, icon = true) => Button({ action: "add" }, HStack({ spacing: 6, width: w, height: 36, background: LIME, clip: "capsule" },
      icon ? Icon("plus", { font: 17, weight: "bold", color: DARK }) : null, t(label, 15, "semibold", DARK, { padding: { trailing: icon ? 4 : 0 } })));
    const undoBtn = () => Button({ action: "undo", hidden: v.today === 0 }, Icon("arrow-bend-up-left", { font: 17, weight: "bold", color: INK, width: 36, height: 36, background: WELL, clip: "circle", label: "Undo 25 minutes" }));
    const buttons = (w, label = "25 min") => HStack({ spacing: 8, width: w }, addBtn(w - 44, label), undoBtn());
    // The motif: 7 days as bars on one base line, a dashed goal line across them.
    const bars = (w, h, n = 7) => { const ds = daysFrom(v.day - n + 1, n), top = Math.max(GOAL * 1.25, ...ds.map(v.min)), bh = h - 20, bw = Math.min(22, (w - (n - 1) * 8) / n), gy = bh - GOAL / top * bh;
      return VStack({ spacing: 4, width: w, height: h, label: "Last " + n + " days: " + ds.map(d => hm(v.min(d))).join(", ") },
        ZStack({ align: "topLeading", width: w, height: bh },
          HStack({ spacing: 0, align: "bottom", width: w, height: bh }, ds.map(d => { const m = v.min(d);
            return ZStack({ align: "bottom", maxWidth: "infinity", height: bh }, Capsule({ fill: m >= GOAL ? LIME : m > 0 ? (d === v.day ? LIME : { color: LIME, opacity: 0.55 }) : { color: INK, opacity: d === v.day ? 0.6 : 0.22 }, width: bw, height: Math.max(bw / 2.5, m / top * bh) })); })),
          Path({ d: [["M", 0, 0], ["L", 1, 0]], stroke: { color: INK, opacity: 0.5 }, lineWidth: 1.5, dash: [4, 4], width: w, height: 2, offset: { x: 0, y: gy } })),
        HStack({ spacing: 0, width: w }, ds.map(d => t(sayDay(d, L, { weekday: "narrow" }), 13, d === v.day ? "bold" : "regular", d === v.day ? INK : GRAY, { maxWidth: "infinity", textAlign: "center" })))); };
    const stat = (label, value) => VStack({ align: "leading", spacing: 2, maxWidth: "infinity" }, t(value, 17, "bold", INK, { monospacedDigit: true, contentTransition: "numericText" }), t(label, 15, "regular", GRAY));
    const stats = w => HStack({ spacing: 12, width: w }, stat("This week", hm(v.week)), stat("At goal", v.hit + " of 7"), stat("Best day", v.best ? sayDay(v.best, L, { weekday: "short" }) : "–"));
    const month = (w, h) => VStack({ align: "leading", spacing: 8, width: w }, t("Last 4 weeks", 15, "semibold", INK),
      Dots({ data: daysFrom(v.day - 27, 28).map(d => Math.min(1, v.min(d) / GOAL)), columns: 14, gap: 0.3, shape: "rounded", color: LIME, empty: { color: INK, opacity: 0.12 }, today: 27, width: w, height: h, label: "Focus by day, last 4 weeks, " + daysFrom(v.day - 27, 28).filter(d => v.min(d) >= GOAL).length + " days at goal" }));

    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 }, hero(28), Spacer({ minLength: 4 }), track(W - 40), Spacer({ minLength: 6 }),
      HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, addBtn(W - 32 - 44, "+ 25 min", false), undoBtn()));
    if (f === "medium") { const lw = 132;
      return HStack({ ...root, align: "top", spacing: 16 }, VStack({ align: "leading", spacing: 0, width: lw, maxHeight: "infinity" }, hero(28), Spacer({ minLength: 4 }), buttons(lw, "25m")),
        bars(W - 40 - lw - 16, H - 40)); }
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, hero(34), stats(cw), Spacer({ minLength: 0 }), buttons(cw, "25 min")),
        VStack({ spacing: 16, width: cw }, bars(cw, 120), month(cw, (cw / 14) * 2))); }
    const xl = f === "extraLarge", w = W - 40;
    return VStack({ ...root, align: "leading", spacing: 16 }, HStack({ align: "top", spacing: 12, width: w }, hero(34), Spacer({ minLength: 0 })),
      bars(w, xl ? 150 : 92), stats(w), xl ? month(w, (w / 14) * 2) : null, Spacer({ minLength: 0 }), buttons(w, "Add 25 min"));
  },
};

function view(ctx) {
  const day = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log || {}, min = d => log[d] || 0, ds = daysFrom(day - 6, 7);
  const best = ds.reduce((b, d) => (min(d) > (b ? min(b) : 0) ? d : b), null);
  return { day, min, today: min(day), week: ds.reduce((s, d) => s + min(d), 0), hit: ds.filter(d => min(d) >= GOAL).length, best };
}
