// Life Progress: how much of today, this week, this month and this year has gone, as 4 lime bars, and the year as a grid of days.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = "#9BEA4E";
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
// The clock in the iPhone's zone: the day as a number, and the minutes since midnight.
const local = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return { day: dayAt(p.year, p.month, p.day), mins: p.hour * 60 + p.minute }; };

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 360,
  // A picture every 30 minutes for the next 13 hours: the day bar moves 2% each time.
  timeline(ctx) { const step = 30 * 60000, first = Math.ceil(ctx.now / step) * step; return Array.from({ length: 26 }, (_, i) => ({ at: first + i * step + 1000, state: {} })); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: v.bars[3].share, max: 1, valueLabel: v.bars[3].pct + "%", label: String(v.year), style: "circularCapacity" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(v.year + " is " + v.bars[3].pct + "% gone", { font: 15, weight: "semibold", lineLimit: 1 }), Text("Today " + v.bars[0].pct + "% gone", { font: 15, lineLimit: 1 }), Progress({ value: v.bars[3].share, total: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.year + " " + v.bars[3].pct + "% gone"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, v = view(ctx);
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    // The motif: a bar on its track, as full as the share that has gone. Its words over its ends.
    const bar = (b, w, size = 15, th = 10) => VStack({ align: "leading", spacing: 6, width: w, label: b.label + ", " + b.pct + "% gone" },
      HStack({ spacing: 8, ...LEFT }, t(b.label, size, "semibold", INK, LEFT), t(b.pct + "%", size, "regular", GRAY, { monospacedDigit: true, contentTransition: "numericText" })),
      ZStack({ align: "leading", width: w, height: th }, Capsule({ fill: { color: INK, opacity: 0.15 }, width: w, height: th }), Capsule({ fill: LIME, width: Math.max(th, b.share * w), height: th, accentable: true })));
    const hero = font => VStack({ align: "leading", spacing: 2 }, t(v.year + " gone", 15, "regular", GRAY), t(v.bars[3].pct + "%", font, "bold", INK, { contentTransition: "numericText", accentable: true }));
    // The year as days: gone ones solid, today ringed.
    const year = (w, cols) => { const rows = Math.ceil(v.daysInYear / cols);
      return Dots({ data: Array.from({ length: v.daysInYear }, (_, i) => (i < v.dayOfYear - 1 ? 1 : 0)), columns: cols, gap: 0.3, shape: "circle", color: LIME, empty: { color: INK, opacity: 0.15 }, today: v.dayOfYear - 1, width: w, height: w / cols * rows, label: count(v.daysInYear - v.dayOfYear, "day") + " left in " + v.year }); };
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 }, hero(34), Spacer({ minLength: 6 }), bar(v.bars[0], W - 40, 15, 8), Spacer({ minLength: 0 }));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 }, VStack({ align: "leading", spacing: 0, width: 96, maxHeight: "infinity" }, hero(34), Spacer({ minLength: 0 }), t(count(v.daysInYear - v.dayOfYear, "day") + " left", 15, "regular", GRAY, { minScale: 0.8 })),
      VStack({ align: "leading", spacing: 6, maxWidth: "infinity", maxHeight: "infinity", frameAlign: "top" }, v.bars.slice(0, 3).map(b => bar(b, W - 40 - 112, 13, 8))));
    const all = w => VStack({ align: "leading", spacing: 14, width: w }, v.bars.map(b => bar(b, w)));
    const left = w => HStack({ spacing: 12, width: w }, [["Days left", v.daysInYear - v.dayOfYear], ["Weeks left", Math.floor((v.daysInYear - v.dayOfYear) / 7)], ["Day", v.dayOfYear]].map(([a, n]) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(a, 13, "regular", GRAY), t(String(n), 15, "bold", INK, { monospacedDigit: true }))));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2; return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity", frameAlign: "top" }, hero(34), all(cw)), VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity", frameAlign: "top" }, left(cw), year(cw, 24))); }
    if (f === "large") return VStack({ ...root, align: "leading", spacing: 16 }, all(W - 40), year(W - 40, 37), Spacer({ minLength: 0 }));
    return VStack({ ...root, align: "leading", spacing: 16 }, hero(34), all(W - 40), left(W - 40), year(W - 40, 30), Spacer({ minLength: 0 }));
  },
};

function view(ctx) {
  const { day, mins } = local(ctx.now, ctx.timeZone), p = partsOf(day), inDay = mins / 1440;
  const first = dayAt(p.year, 1, 1), daysInYear = dayAt(p.year + 1, 1, 1) - first, dayOfYear = day - first + 1, sinceMonday = (p.weekday + 6) % 7;
  const pct = s => (s <= 0 ? 0 : s >= 1 ? 100 : Math.min(99, Math.max(1, Math.floor(s * 100))));
  const mk = (label, share) => ({ label, share, pct: pct(share) });
  return { year: p.year, daysInYear, dayOfYear, bars: [mk("Today", inDay), mk("This week", (sinceMonday + inDay) / 7), mk(formatOf(ctx.locale, { month: "long", timeZone: "UTC" }).format(new Date(day * DAY)), (p.n - 1 + inDay) / daysInMonth(p.year, p.month)), mk(String(p.year), (dayOfYear - 1 + inDay) / daysInYear)] };
}
