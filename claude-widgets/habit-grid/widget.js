// Habit Grid: 4 daily habits. Tick each one today; every habit keeps a streak and a GitHub-style grid of its done days.
const HABITS = [
  { id: "code", name: "Ship code", icon: "code", color: "#9BEA4E" },
  { id: "read", name: "Read", icon: "book-open", color: "#5BB8FF" },
  { id: "move", name: "Move", icon: "person-simple-run", color: "#8C9EFF" },
  { id: "sleep", name: "Sleep by 11", icon: "moon", color: "#FFB547" },
];
const KEEP = 120; // days of history kept
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", DARK = "#101116";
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
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  layout: 2,
  initialState: { done: { code: [], read: [], move: [], sleep: [] } },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) {
      const today = dayOf(ctx.now, ctx.timeZone), list = (ctx.state.done[a.id] || []).filter(d => d > today - KEEP);
      ctx.state.done[a.id] = list.includes(today) ? list.filter(d => d !== today) : [...list, today];
    },
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: v.today, max: HABITS.length, valueLabel: String(v.today), label: "Habits", style: "circularCapacity" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Habits", { font: 15, weight: "semibold" }), Text(v.today + " of " + HABITS.length + " today", { font: 15, lineLimit: 1 }), Progress({ value: v.today, total: HABITS.length })); },
    inline: ctx => { const v = view(ctx); return Text("Habits " + v.today + " of " + HABITS.length + " today"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, v = view(ctx), L = ctx.locale;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: "#9BEA4E", color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("Habits today", 15, "regular", GRAY), t(v.today + " of " + HABITS.length, font, "bold", INK, { contentTransition: "numericText", accentable: true }));
    // A tick: an empty ring in the habit's color until done, then a filled check.
    const ring = (h, on) => Icon(on ? "check-circle" : "circle", { font: 20, style: on ? "fill" : "regular", color: on ? h.color : MUTED, label: on ? "Done" : "Not done", effect: { value: on } });
    // The motif: each habit's own grid of weeks, Sunday on top, today ringed.
    const grid = (h, weeks, w, hh) => { const first = weekOf(v.day, 0)[0] - (weeks - 1) * 7;
      return Dots({ data: daysFrom(first, weeks * 7).map(d => (d > v.day ? null : v.on(h.id, d) ? 1 : 0)), rows: 7, gap: 0.3, shape: "rounded", color: h.color, empty: { color: INK, opacity: 0.12 }, today: v.day - first, width: w, height: hh, label: h.name + ", " + count(v.streak(h.id), "day") + " streak" }); };
    const week = (h, w) => Dots({ data: daysFrom(v.day - 6, 7).map(d => (v.on(h.id, d) ? 1 : 0)), columns: 7, gap: 0.35, shape: "rounded", color: h.color, empty: { color: INK, opacity: 0.12 }, today: 6, width: w, height: w / 7 / 1.3 * 1.0, label: "Last 7 days, " + daysFrom(v.day - 6, 7).filter(d => v.on(h.id, d)).length + " done" });

    if (f === "small") {
      // The count, a dot for each habit, and 1 button that ticks the next open one. When all are done, it undoes the last.
      const next = HABITS.find(h => !v.on(h.id, v.day)), last = HABITS.slice().reverse().find(h => v.on(h.id, v.day));
      const pill = (label, icon, id) => Button({ action: "toggle", args: { id } }, HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, background: INK, clip: "capsule", maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, Icon(icon, { font: 17, weight: "bold", color: DARK }), t(label, 15, "semibold", DARK, { minScale: 0.8, ...LEFT })));
      return VStack({ ...root, align: "leading", spacing: 0 }, hero(28), Spacer({ minLength: 6 }),
        HStack({ spacing: 6, label: v.today + " of " + HABITS.length + " done" }, HABITS.map(h => Circle({ fill: v.on(h.id, v.day) ? h.color : { color: INK, opacity: 0.15 }, width: 14, height: 14 }))), Spacer({ minLength: 8 }),
        next ? pill(next.name, "circle", next.id) : pill("Undo", "arrow-bend-up-left", last.id));
    }
    const tile = (h, w, hh) => Button({ action: "toggle", args: { id: h.id } }, VStack({ align: "leading", spacing: 4, width: w, height: hh, padding: { horizontal: 10, vertical: 8 }, background: WELL, cornerRadius: 14 },
      HStack({ spacing: 6, ...LEFT }, ring(h, v.on(h.id, v.day)), t(h.name, 13, "semibold", INK, LEFT), t(String(v.streak(h.id)), 13, "bold", h.color, { monospacedDigit: true })), week(h, w - 20)));
    if (f === "medium") { const w = (W - 32 - 8) / 2, hh = (ctx.height - 32 - 8) / 2;
      return VStack({ ...root, spacing: 8, margin: -4 }, HStack({ spacing: 8 }, tile(HABITS[0], w, hh), tile(HABITS[1], w, hh)), HStack({ spacing: 8 }, tile(HABITS[2], w, hh), tile(HABITS[3], w, hh))); }
    // Large: the count, then a row for each habit with its tick, streak and 12 weeks.
    const row = (h, w, pitch, weeks) => { const gh = pitch - 12, gw = Math.min(w - 150, weeks * gh / 7 * 1.3 - gh / 7 * 0.3);
      return HStack({ spacing: 12, height: pitch, width: w },
        Button({ action: "toggle", args: { id: h.id } }, HStack({ spacing: 10, width: w - gw - 12, height: pitch }, ring(h, v.on(h.id, v.day)),
          VStack({ align: "leading", spacing: 4, ...LEFT }, t(h.name, 15, "semibold", INK), t(v.streak(h.id) ? count(v.streak(h.id), "day") + " streak" : "Start today", 13, "regular", GRAY)))),
        grid(h, weeks, gw, gh)); };
    const rows = (w, pitch, weeks) => VStack({ spacing: 4, width: w }, HABITS.map(h => row(h, w, pitch, weeks)));
    // This week: how many habits were done each day.
    const days = (w, hh) => { const ds = daysFrom(v.day - 6, 7), bw = (w - 6 * 10) / 7, bh = hh - 28 - 22;
      return VStack({ align: "leading", spacing: 8, width: w, height: hh }, t("Last 7 days", 15, "semibold", INK),
        ZStack({ label: "Habits done each day: " + ds.map(d => HABITS.filter(h => v.on(h.id, d)).length).join(", ") }, HStack({ spacing: 10, align: "bottom" }, ds.map(d => { const n = HABITS.filter(h => v.on(h.id, d)).length;
          return VStack({ spacing: 4, width: bw }, ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: n ? (d === v.day ? "#9BEA4E" : { color: "#9BEA4E", opacity: 0.45 }) : { color: INK, opacity: 0.2 }, width: Math.min(bw, 18), height: Math.max(Math.min(bw, 18), n / HABITS.length * bh) })),
            t(sayDay(d, L, { weekday: "narrow" }), 13, d === v.day ? "bold" : "regular", d === v.day ? INK : GRAY)); })))); };
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, hero(34), days(cw, ctx.height - 40 - 80)), rows(cw, 63, 12)); }
    const xl = f === "extraLarge";
    return VStack({ ...root, align: "leading", spacing: 16, frameAlign: "top" }, hero(34), rows(W - 40, xl ? 70 : 53, xl ? 14 : 12), xl ? days(W - 40, 110) : null, Spacer({ minLength: 0 }));
  },
};

function view(ctx) {
  const day = dayOf(ctx.now, ctx.timeZone), done = ctx.state.done || {};
  const on = (id, d) => (done[id] || []).includes(d);
  const markOf = id => d => (d === day && !on(id, d) ? undefined : on(id, d));
  return { day, on, streak: id => streak(markOf(id), day), today: HABITS.filter(h => on(h.id, day)).length };
}
