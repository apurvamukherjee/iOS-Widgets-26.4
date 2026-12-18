// Focus: a 25 minute focus timer with 5 minute breaks. Today's sessions as a bar of segments, the week as columns.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const FOCUS_MIN = 25, BREAK_MIN = 5;
const GLASS = false;
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C";
const SKY = GLASS ? "#ECEDF0" : "#5BB8FF", SKY_INK = GLASS ? "#17181B" : "#06233D", LIME = GLASS ? "#A7AAB2" : "#9BEA4E", LIME_INK = GLASS ? "#111214" : "#16300A", WELL = GLASS ? "#FFFFFF2E" : "#2A2C31";
const GROUND = GLASS ? { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] } : { linear: ["#1C1D22", "#0B0C0E"] };

// End the running timer and keep what it did. A focus session counts from 1 minute on.
const commit = ctx => {
  const s = ctx.state;
  if (s.mode !== "idle" && s.startedAt) {
    const end = Math.min(ctx.now, s.endsAt);
    if (end - s.startedAt >= 60000) s.sessions = [...(s.sessions || []), { s: s.startedAt, e: end, k: s.mode === "break" ? "b" : "f" }];
  }
  s.sessions = (s.sessions || []).filter(x => x.e > ctx.now - 8 * DAY).slice(-200);
  s.mode = "idle"; s.startedAt = 0; s.endsAt = 0;
};
const run = (ctx, mode, min) => { commit(ctx); Object.assign(ctx.state, { mode, startedAt: ctx.now, endsAt: ctx.now + min * 60000 }); };
const fmtMin = m => (m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m");

widget = {
  layout: 2,
  initialState: { mode: "idle", startedAt: 0, endsAt: 0, sessions: [] },
  refreshMinutes: 720,
  actions: {
    start(ctx) { run(ctx, "focus", FOCUS_MIN); },
    brk(ctx) { run(ctx, "break", BREAK_MIN); },
    stop(ctx) { commit(ctx); },
  },
  leftOut: { small: ["brk"] },
  timeline(ctx) { const s = ctx.state; return [...(s.endsAt > ctx.now ? [{ at: s.endsAt, state: {} }] : []), ...midnights(ctx.now)]; },
  relevantNow(ctx) { return ctx.state.endsAt > ctx.now; },
  control: ctx => (ctx.state.endsAt > ctx.now && ctx.state.mode === "focus"
    ? { title: "Stop focus", value: "Until " + formatOf(ctx.locale, { timeZone: ctx.timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(ctx.state.endsAt)), icon: "stop", action: "stop" }
    : { title: "Start focus", value: FOCUS_MIN + " min", icon: "play", action: "start" }),
  lockScreen: {
    circular: ctx => { const v = view(ctx); return v.on ? ZStack(Progress({ timerInterval: [v.s.startedAt, v.s.endsAt], style: "circular" }), Icon(v.brk ? "coffee" : "timer", { font: 20, label: v.brk ? "Break" : "Focusing" })) : VStack({ spacing: 0 }, Icon("timer", { font: 17, label: "Focus" }), Text(v.todayMin + "m", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(v.on ? (v.brk ? "Break" : "Focusing") : "Focus", { font: 15, weight: "semibold" }),
      v.on ? Text({ timerInterval: [v.s.startedAt, v.s.endsAt], countsDown: true, font: 15, monospacedDigit: true }) : Text("Not running", { font: 15 }),
      Text(fmtMin(v.todayMin) + " today", { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => { const v = view(ctx); return v.on ? HStack(Text(v.brk ? "Break" : "Focus"), Text({ date: v.s.endsAt, style: "timer" })) : Text("Focus " + fmtMin(v.todayMin) + " today"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, v = view(ctx), s = v.s;
    const t = (str, font, weight, color, o = {}) => Text(String(str), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: GROUND, tint: SKY, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const tint = v.brk ? LIME : SKY, tintInk = v.brk ? LIME_INK : SKY_INK;
    const stateWord = v.on ? (v.brk ? "On a break" : "Focusing") : "Ready to focus";
    const chip = HStack({ spacing: 6, padding: { horizontal: 10, vertical: 1 }, background: { color: v.on ? tint : INK, opacity: 0.16 }, clip: "capsule" }, Icon(v.brk ? "coffee" : "target", { font: 17, weight: "bold", color: v.on ? tint : INK }), t(v.on ? (v.brk ? "Break" : "Focusing") : "Ready", 15, "semibold", v.on ? tint : INK));
    const total = t(f === "medium" ? fmtMin(v.todayMin) : fmtMin(v.todayMin) + " today", 15, "semibold", GRAY, { fixedSize: true });
    const face = { font: f === "small" ? 34 : 48, weight: "bold", color: INK, lineLimit: 1, monospacedDigit: true, accentable: true, height: f === "small" ? 41 : 58, maxWidth: "infinity", frameAlign: "leading" };
    const clock = v.on ? Text({ timerInterval: [s.startedAt, s.endsAt], countsDown: true, ...face }) : Text(FOCUS_MIN + ":00", face);

    // Today's sessions as segments, each as wide as it was long; the running one fills live.
    const segs = (w, sh = 12) => {
      const done = v.today.slice(-8), room = w - 4 * Math.max(0, done.length), sum = Math.max(FOCUS_MIN * 60000 * 4, done.reduce((a, x) => a + (x.e - x.s), 0) + (v.on ? s.endsAt - s.startedAt : 0));
      return HStack({ spacing: 4, height: sh, width: w, label: count(v.today.filter(x => x.k === "f").length) + " today" },
        done.map(x => RoundedRectangle({ radius: 4, fill: x.k === "b" ? LIME : SKY, width: Math.max(8, room * (x.e - x.s) / sum), height: sh })),
        v.on ? ZStack({ width: Math.max(12, room * (s.endsAt - s.startedAt) / sum), height: sh }, Progress({ timerInterval: [s.startedAt, s.endsAt], tint })) : null,
        RoundedRectangle({ radius: 4, fill: { color: INK, opacity: 0.15 }, height: sh, maxWidth: "infinity" }));
    };
    const count = n => n + (n === 1 ? " focus session" : " focus sessions");
    const main = (o = {}) => Button({ action: v.on && !v.brk ? "stop" : "start" },
      HStack({ spacing: 6, height: f === "large" || f === "extraLarge" || f === "extraWide" ? 40 : 36, maxWidth: "infinity", background: tint, cornerRadius: 12, ...o },
        Icon(v.on && !v.brk ? "stop" : "play", { font: 17, weight: "bold", color: tintInk }), t(v.on && !v.brk ? "Stop" : "Focus", 15, "semibold", tintInk, { padding: { trailing: 4 } })));
    const second = Button({ action: v.brk ? "stop" : "brk" },
      HStack({ spacing: 6, height: f === "medium" ? 36 : 40, maxWidth: "infinity", background: WELL, cornerRadius: 12 },
        Icon(v.brk ? "x" : "coffee", { font: 17, weight: "semibold", color: INK }), t(v.brk ? "End break" : "Break", 15, "semibold", INK, { padding: { trailing: 4 } })));
    const buttons = HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, main(), second);

    if (f === "small")
      return VStack({ ...root, spacing: 0, align: "leading" }, t(v.on ? (v.brk ? "Break" : "Focusing") : "Focus", 15, "semibold", v.on ? tint : GRAY), clock,
        t(fmtMin(v.todayMin) + " today", 13, "regular", GRAY), Spacer({ minLength: 4 }), main({ margin: { horizontal: -4, bottom: -4 } }));
    if (f === "medium")
      return VStack({ ...root, spacing: 0, align: "leading" }, HStack({ spacing: 8 }, chip, Spacer({ minLength: 4 }), total), clock, segs(W - 48, 6), Spacer({ minLength: 2 }), buttons);

    // Large and up: the timer, today's segments, the buttons, then the week as columns.
    const colW = f === "extraWide" ? (W - 40 - 32) / 2 : W - 40;
    const top = VStack({ spacing: 0, align: "leading", width: colW }, HStack({ spacing: 8 }, chip, Spacer({ minLength: 4 }), total), clock, segs(colW), Spacer({ minLength: 16, maxHeight: 16 }), buttons);
    const week = weekOf(v.day, 1), mins = week.map(d => v.minutesOn(d)), most = Math.max(FOCUS_MIN * 4, ...mins), h = f === "large" ? 100 : f === "extraLarge" ? 220 : 104, cw = (colW - 6 * 10) / 7;
    const weekBlock = VStack({ spacing: 8, align: "leading", width: colW },
      t("This week · " + fmtMin(mins.reduce((a, b) => a + b, 0)), 15, "semibold", INK),
      ZStack({ label: "Focus this week: " + week.map((d, i) => sayDay(d, ctx.locale, { weekday: "short" }) + " " + mins[i] + " min").join(", ") }, HStack({ spacing: 10, align: "bottom" }, week.map((d, i) => VStack({ spacing: 4, width: cw },
        ZStack({ align: "bottom", width: cw, height: h }, Capsule({ fill: mins[i] > 0 ? SKY : d === v.day ? INK : { color: INK, opacity: 0.25 }, width: Math.min(cw, 14), height: Math.max(Math.min(cw, 14), mins[i] / most * h) })),
        t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === v.day ? "bold" : "regular", d === v.day ? INK : GRAY))))));
    const fmtT = ms => formatOf(ctx.locale, { timeZone: ctx.timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(ms));
    const rows = [...v.today].reverse().map(x => HStack({ spacing: 12, height: 36, maxWidth: "infinity" },
      Capsule({ fill: x.k === "b" ? LIME : SKY, width: 6, height: 24 }),
      t(fmtT(x.s) + " – " + fmtT(x.e), 15, "semibold", INK, { maxWidth: "infinity", frameAlign: "leading" }),
      t((x.k === "b" ? "Break " : "Focus ") + Math.round((x.e - x.s) / 60000) + " min", 15, "regular", GRAY)));
    const list = rows.length
      ? List({ id: "sessions", spacing: 0 }, Header({ height: 32 }, t("Today's sessions", 17, "semibold", INK, { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })), rows)
      : VStack({ spacing: 6, ...FULL, align: "leading", frameAlign: "topLeading" }, t("Today's sessions", 17, "semibold", INK), t("Your sessions show here", 15, "regular", GRAY));

    if (f === "extraWide") return HStack({ ...root, spacing: 32, align: "top" }, VStack({ spacing: 20, width: colW, maxHeight: "infinity", frameAlign: "top" }, top, weekBlock), VStack({ width: colW, maxHeight: "infinity" }, list));
    if (f === "large") return VStack({ ...root, spacing: 20, align: "leading", frameAlign: "top" }, top, weekBlock);
    return VStack({ ...root, spacing: 20, align: "leading" }, top, weekBlock, list);
  },
};

// What every size reads: the state, today's sessions and minutes.
function view(ctx) {
  const s = ctx.state, on = s.mode !== "idle" && s.endsAt > ctx.now, day = dayOf(ctx.now, ctx.timeZone);
  const all = [...(s.sessions || [])];
  if (s.mode !== "idle" && s.startedAt && !on && Math.min(ctx.now, s.endsAt) - s.startedAt >= 60000) all.push({ s: s.startedAt, e: s.endsAt, k: s.mode === "break" ? "b" : "f" });
  const minutesOn = d => Math.round(all.filter(x => x.k === "f" && dayOf(x.s, ctx.timeZone) === d).reduce((a, x) => a + (x.e - x.s), 0) / 60000) + (on && s.mode === "focus" && d === day ? Math.floor((ctx.now - s.startedAt) / 60000) : 0);
  return { s, on, brk: on && s.mode === "break", day, today: all.filter(x => dayOf(x.s, ctx.timeZone) === day), minutesOn, todayMin: minutesOn(day) };
}
