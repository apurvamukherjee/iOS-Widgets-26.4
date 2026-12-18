// Interruption Log: count today's interruptions by kind with one tap each. The week stands as bars, so you can see which days were broken up.
const KINDS = [
  { id: "chat", name: "Chat ping", short: "Chat", icon: "chat-circle-dots", color: "#5BB8FF" },
  { id: "meet", name: "Meeting", short: "Meeting", icon: "users-three", color: "#8C9EFF" },
  { id: "ask", name: "Someone asks", short: "Asks", icon: "hand-waving", color: "#FFB547" },
  { id: "switch", name: "Context switch", short: "Switch", icon: "shuffle", color: "#FF6A55" },
];
const KEEP = 35;
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", DARK = "#101116", CORAL = "#FF6A55";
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

widget = {
  layout: 2,
  initialState: { log: {}, taps: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    log(ctx, a) { if (!KINDS.some(k => k.id === a.id)) return; const d = dayOf(ctx.now, ctx.timeZone), log = {};
      for (const [k, m] of Object.entries(ctx.state.log || {})) if (+k > d - KEEP) log[k] = m;
      log[d] = { ...(log[d] || {}) }; log[d][a.id] = (log[d][a.id] || 0) + 1; ctx.state.log = log;
      ctx.state.taps = [...(ctx.state.taps || []).filter(x => x.d === d), { d, id: a.id }].slice(-30); },
    undo(ctx) { const d = dayOf(ctx.now, ctx.timeZone), taps = (ctx.state.taps || []).filter(x => x.d === d), last = taps.pop();
      ctx.state.taps = taps; if (!last) return; const day = ctx.state.log[d] || {}; day[last.id] = Math.max(0, (day[last.id] || 0) - 1); ctx.state.log[d] = day; },
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("bell-ringing", { font: 17 }), Text(String(v.total), { font: 20, weight: "bold" })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Interruptions", { font: 15, weight: "semibold" }), Text(v.total + " today", { font: 15, lineLimit: 1 }), Text(v.top ? "Most: " + v.top.name : "None yet", { font: 15, lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text("Interruptions " + v.total + " today"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: CORAL, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const hero = (font, long = true) => VStack({ align: "leading", spacing: 2 }, t("Interruptions", 15, "regular", GRAY),
      t(String(v.total), font, "bold", INK, { contentTransition: "numericText", accentable: true, monospacedDigit: true }),
      t(!long ? (v.total ? "today" : "None yet") : v.total ? "today, vs " + v.avg + " a day" : "None yet today", 15, "regular", GRAY, { minScale: 0.85 }));
    const undoBtn = () => Button({ action: "undo", hidden: !v.canUndo }, Icon("arrow-bend-up-left", { font: 17, weight: "bold", color: INK, width: 36, height: 36, background: WELL, clip: "circle", label: "Undo last" }));
    // The motif: a key for each kind. Tap it to count one more.
    const num = k => t(String(v.n(k.id)), 17, "bold", v.n(k.id) ? INK : GRAY, { monospacedDigit: true, contentTransition: "numericText" });
    const key = (k, w, hh) => Button({ action: "log", args: { id: k.id } }, w < 150
      ? VStack({ align: "leading", spacing: 2, width: w, height: hh, padding: { horizontal: 12 }, background: WELL, cornerRadius: 10 }, HStack({ spacing: 6, width: w - 24 }, Icon(k.icon, { font: 17, color: k.color }), Spacer({ minLength: 0 }), num(k)), t(k.short, 15, "semibold", INK, LEFT))
      : HStack({ spacing: 8, width: w, height: hh, padding: { horizontal: 12 }, background: WELL, cornerRadius: 10 }, Icon(k.icon, { font: 17, color: k.color }), t(k.short, 15, "semibold", INK, LEFT), num(k)));
    const keys = (w, hh) => { const kw = (w - 8) / 2; return VStack({ spacing: 8, width: w }, HStack({ spacing: 8 }, key(KINDS[0], kw, hh), key(KINDS[1], kw, hh)), HStack({ spacing: 8 }, key(KINDS[2], kw, hh), key(KINDS[3], kw, hh))); };
    const bars = (w, h) => { const ds = daysFrom(v.day - 6, 7), top = Math.max(6, ...ds.map(v.tot)), bh = h - 20, bw = Math.min(20, (w - 48) / 7);
      return ZStack({ width: w, height: h, label: "Interruptions, last 7 days: " + ds.map(v.tot).join(", ") }, VStack({ spacing: 4, width: w, height: h, label: "Last 7 days: " + ds.map(v.tot).join(", ") },
        HStack({ spacing: 0, align: "bottom", width: w, height: bh }, ds.map(d => { const n = v.tot(d);
          return ZStack({ align: "bottom", maxWidth: "infinity", height: bh }, Capsule({ fill: n ? (d === v.day ? CORAL : { color: CORAL, opacity: 0.55 }) : { color: INK, opacity: d === v.day ? 0.6 : 0.22 }, width: bw, height: Math.max(bw / 2.5, n / top * bh) })); })),
        HStack({ spacing: 0, width: w }, ds.map(d => t(sayDay(d, L, { weekday: "narrow" }), 13, d === v.day ? "bold" : "regular", d === v.day ? INK : GRAY, { maxWidth: "infinity", textAlign: "center" }))))); };
    // This week by kind: one bar each on a shared scale.
    const share = w => { const top = Math.max(1, ...KINDS.map(k => v.wk(k.id)));
      return VStack({ align: "leading", spacing: 10, width: w }, t("This week by kind", 15, "semibold", INK), KINDS.map(k => HStack({ spacing: 10, width: w },
        t(k.short, 15, "regular", GRAY, { width: 64, frameAlign: "leading" }), ZStack({ align: "leading", maxWidth: "infinity", height: 10 }, Capsule({ fill: { color: INK, opacity: 0.15 }, height: 10 }), Capsule({ fill: k.color, width: Math.max(10, v.wk(k.id) / top * (w - 64 - 40 - 20)), height: 10, hidden: !v.wk(k.id) })),
        t(String(v.wk(k.id)), 15, "semibold", INK, { width: 30, textAlign: "trailing", monospacedDigit: true })))); };

    if (f === "small") { const k = KINDS[0];
      return VStack({ ...root, align: "leading", spacing: 0 }, hero(34), Spacer({ minLength: 4 }),
        HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } },
          Button({ action: "log", args: { id: k.id } }, HStack({ spacing: 6, width: W - 32 - 44, height: 36, background: CORAL, clip: "capsule" }, Icon(k.icon, { font: 17, weight: "bold", color: DARK }), t("Chat", 15, "semibold", DARK, { padding: { trailing: 4 } }))), undoBtn())); }
    if (f === "medium") { const lw = 100, kw = W - 40 - lw - 12;
      return HStack({ ...root, align: "top", spacing: 12 }, VStack({ align: "leading", spacing: 0, width: lw, maxHeight: "infinity" }, hero(28, false), Spacer({ minLength: 4 }), undoBtn()),
        keys(kw, (H - 40 - 8) / 2)); }
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, HStack({ align: "top", width: cw }, hero(34), Spacer({ minLength: 0 }), undoBtn()), bars(cw, H - 40 - 96 - 16)),
        VStack({ spacing: 16, width: cw }, keys(cw, 52), share(cw))); }
    const xl = f === "extraLarge", w = W - 40;
    return VStack({ ...root, align: "leading", spacing: 16 }, HStack({ align: "top", width: w }, hero(34), Spacer({ minLength: 0 }), undoBtn()),
      bars(w, xl ? 110 : 80), xl ? share(w) : null, Spacer({ minLength: 0 }), keys(w, xl ? 52 : 48));
  },
};

function view(ctx) {
  const day = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log || {}, at = d => log[d] || {};
  const tot = d => KINDS.reduce((s, k) => s + (at(d)[k.id] || 0), 0), past = daysFrom(day - 7, 7), wk = id => daysFrom(day - 6, 7).reduce((s, d) => s + (at(d)[id] || 0), 0);
  const n = id => at(day)[id] || 0, total = tot(day), top = total ? KINDS.reduce((b, k) => (n(k.id) > n(b.id) ? k : b)) : null;
  return { day, n, tot, wk, total, top, avg: Math.round(past.reduce((s, d) => s + tot(d), 0) / 7), canUndo: (ctx.state.taps || []).some(x => x.d === day) };
}
