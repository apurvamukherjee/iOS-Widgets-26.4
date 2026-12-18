// Multi Timer: 4 named timers that run side by side. Start or stop each; the running ones count down live and glow lime.
const TIMERS = [
  { id: "focus", name: "Pomodoro", min: 25, icon: "timer" },
  { id: "break", name: "Break", min: 5, icon: "coffee" },
  { id: "standup", name: "Standup", min: 15, icon: "users" },
  { id: "tea", name: "Tea", min: 4, icon: "drop" },
];
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = "#9BEA4E", DARK = "#101116";
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

widget = {
  layout: 2,
  initialState: { ends: {}, log: {} },
  actions: {
    start(ctx, a) { const tm = TIMERS.find(x => x.id === a.id); if (!tm) return; ctx.state.ends[a.id] = ctx.now + tm.min * 60000;
      const d = String(dayOf(ctx.now, ctx.timeZone)), log = ctx.state.log; log[d] = log[d] || {}; log[d][a.id] = (log[d][a.id] || 0) + 1;
      for (const k of Object.keys(log)) if (+k < +d - 30) delete log[k]; },
    stop(ctx, a) { delete ctx.state.ends[a.id]; },
  },
  // A picture at each end, and one 5 minutes later when "Done" goes back to ready.
  timeline(ctx) { return Object.values(ctx.state.ends).flatMap(e => [e, e + 300000]).filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 20).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return Object.values(ctx.state.ends).some(e => e + 300000 > ctx.now); },
  control: ctx => { const on = (ctx.state.ends.focus || 0) > ctx.now; return on ? { title: "Stop Pomodoro", value: "Running", icon: "stop", action: "stop", args: { id: "focus" } } : { title: "Start Pomodoro", value: "25 min", icon: "play", action: "start", args: { id: "focus" } }; },
  lockScreen: {
    circular: ctx => { const r = running(ctx)[0]; return r ? Progress({ timerInterval: [r.end - r.min * 60000, r.end], style: "circular" }) : VStack({ spacing: 0 }, Icon("timer", { font: 17, label: "Timers" }), Text("Ready", { font: 13 })); },
    rectangular: ctx => { const r = running(ctx)[0]; return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(r ? r.name : "Timers", { font: 15, weight: "semibold" }),
      r ? Text({ timerInterval: [ctx.now, r.end], countsDown: true }, { font: 15, monospacedDigit: true }) : Text("None running", { font: 15 }), r ? Progress({ timerInterval: [r.end - r.min * 60000, r.end] }) : Text(TIMERS.length + " ready", { font: 15, color: "secondary" })); },
    inline: ctx => { const r = running(ctx)[0]; return r ? HStack(Text(r.name + " "), Text({ timerInterval: [ctx.now, r.end], countsDown: true })) : Text("No timer running"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, now = ctx.now;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const st = tm => { const e = ctx.state.ends[tm.id]; return !e ? "ready" : e > now ? "run" : e + 300000 > now ? "done" : "ready"; };
    const left = (tm, size, o = {}) => { const s = st(tm), e = ctx.state.ends[tm.id];
      return s === "run" ? Text({ timerInterval: [now, e], countsDown: true }, { font: size, weight: "bold", color: DARK, monospacedDigit: true, fixedSize: true, ...o }) : t(s === "done" ? "Done" : tm.min + ":00", size, "bold", s === "done" ? LIME : INK, o); };
    // The key of a tile: play when ready, stop while running, again when done.
    const key = (tm, d = 36) => { const s = st(tm);
      return Button({ action: s === "run" ? "stop" : "start", args: { id: tm.id } }, Icon(s === "run" ? "stop" : s === "done" ? "arrow-clockwise" : "play", { font: 17, style: "fill", color: s === "run" ? LIME : DARK, width: d, height: d, background: s === "run" ? DARK : s === "done" ? LIME : INK, clip: "circle", label: (s === "run" ? "Stop " : "Start ") + tm.name })); };
    // The motif: a tile per timer; the running one is lit lime, and its bar empties live.
    const tile = (tm, w, h, size) => { const s = st(tm), lit = s === "run", e = ctx.state.ends[tm.id];
      return VStack({ align: "leading", spacing: 4, width: w, height: h, padding: { horizontal: 12, vertical: 10 }, background: lit ? LIME : WELL, cornerRadius: 10 },
        HStack({ spacing: 8, ...LEFT }, VStack({ align: "leading", spacing: 2, ...LEFT }, t(tm.name, 15, "semibold", lit ? DARK : GRAY), left(tm, size)), key(tm, 32)),
        h > 80 ? ZStack({ height: 6, maxWidth: "infinity" }, lit ? Progress({ timerInterval: [e - tm.min * 60000, e], tint: DARK }) : Capsule({ fill: { color: INK, opacity: 0.15 }, height: 6, maxWidth: "infinity" })) : null); };
    const today = ctx.state.log[String(dayOf(now, ctx.timeZone))] || {};
    if (f === "small") { const tm = running(ctx)[0] ? TIMERS.find(x => x.id === running(ctx)[0].id) : TIMERS[0], s = st(tm), e = ctx.state.ends[tm.id];
      return VStack({ ...root, align: "leading", spacing: 0 }, t(tm.name, 15, "regular", GRAY), s === "run" ? Text({ timerInterval: [now, e], countsDown: true }, { font: 34, weight: "bold", color: INK, monospacedDigit: true, accentable: true }) : t(s === "done" ? "Done" : tm.min + " min", 34, "bold", s === "done" ? LIME : INK, { accentable: true }),
        Spacer({ minLength: 4 }), ZStack({ height: 8, maxWidth: "infinity" }, s === "run" ? Progress({ timerInterval: [e - tm.min * 60000, e] }) : Capsule({ fill: { color: INK, opacity: 0.15 }, height: 8, maxWidth: "infinity" })), Spacer({ minLength: 8 }),
        Button({ action: s === "run" ? "stop" : "start", args: { id: tm.id } }, HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, background: INK, clip: "capsule", maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, Icon(s === "run" ? "stop" : "play", { font: 17, style: "fill", color: DARK }), t(s === "run" ? "Stop" : s === "done" ? "Again" : "Start", 15, "semibold", DARK, LEFT)))); }
    if (f === "medium") { const w = (W - 32 - 8) / 2, h = (H - 32 - 8) / 2;
      return VStack({ ...root, spacing: 8, margin: -4 }, HStack({ spacing: 8 }, tile(TIMERS[0], w, h, 17), tile(TIMERS[1], w, h, 17)), HStack({ spacing: 8 }, tile(TIMERS[2], w, h, 17), tile(TIMERS[3], w, h, 17))); }
    const n = Object.values(today).reduce((a, b) => a + b, 0);
    const head = VStack({ align: "leading", spacing: 2 }, t("Timers run today", 15, "regular", GRAY), t(count(n, "timer"), 34, "bold", INK, { accentable: true, contentTransition: "numericText" }));
    const grid = (w, h) => { const tw = (w + 8 - 8) / 2 - 4, th = (h - 8) / 2;
      return VStack({ spacing: 8, width: w + 8, margin: { horizontal: -4 } }, HStack({ spacing: 8 }, tile(TIMERS[0], tw, th, 20), tile(TIMERS[1], tw, th, 20)), HStack({ spacing: 8 }, tile(TIMERS[2], tw, th, 20), tile(TIMERS[3], tw, th, 20))); };
    // Today: how many times each timer ran, and the minutes they add up to.
    const tally = w => VStack({ align: "leading", spacing: 8, width: w }, t("Today", 15, "semibold", INK),
      ...TIMERS.map(tm => HStack({ spacing: 8, height: 28, ...LEFT }, Icon(tm.icon, { font: 17, color: GRAY }), t(tm.name, 15, "regular", INK, LEFT), t(count(today[tm.id] || 0, "run") + " · " + (today[tm.id] || 0) * tm.min + " min", 15, "regular", GRAY, { monospacedDigit: true, fixedSize: true }))));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2; return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity", frameAlign: "top" }, head, tally(cw)), grid(cw, H - 40)); }
    const xl = f === "extraLarge";
    return VStack({ ...root, align: "leading", spacing: 16, frameAlign: "top" }, head, grid(W - 40, xl ? 220 : H - 40 - 61 - 16), xl ? tally(W - 40) : null, xl ? Spacer({ minLength: 0 }) : null);
  },
};

function running(ctx) { return TIMERS.map(tm => ({ ...tm, end: ctx.state.ends[tm.id] })).filter(x => x.end > ctx.now).sort((a, b) => a.end - b.end); }
