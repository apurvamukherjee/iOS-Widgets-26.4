// Ship Countdown: days left to a launch, as a runway of day marks to a lime flag, with the launch steps to tick.
const NAME = "v1.0";
const SHIP = [2027, 1, 31];    // it comes once: the year is fixed
const START = [2026, 12, 1];   // the first mark of the runway
const STEPS = [["Code freeze", 14], ["Release notes", 7], ["Screenshots", 5], ["Tag release", 1], ["Announce", 0]];   // days before the ship date
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, INK = "#FFFFFF", SOFT = "#FFFFFFC2", LIME = "#9BEA4E", AGAIN = "arrow-counter-clockwise";
const { t, second, main, quiet, round, hero, pair, box, root: base } = system({ ground: "#2340E6", well: "#1A30B0", ink: INK, gray: SOFT, accent: LIME });

widget = {
  layout: 2,
  initialState: { done: [] }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) { const d = ctx.state.done; ctx.state.done = d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]; },
    reset(ctx) { ctx.state.done = []; },
  },
  control: ctx => { const next = STEPS.find(s => !ctx.state.done.includes(s[0])); return next ? { title: "Tick next step", value: next[0].slice(0, 14), icon: "check", action: "toggle", args: { name: next[0] } } : { title: "All steps done", value: NAME + " ready", icon: "flag", action: "reset" }; },
  lockScreen: {
    circular: ctx => { const n = left(ctx); return Gauge({ value: ctx.state.done.length, max: STEPS.length, valueLabel: n >= 0 ? String(n) : "0", label: "Days", style: "circularCapacity" }); },
    rectangular: ctx => { const n = left(ctx), next = STEPS.find(s => !ctx.state.done.includes(s[0]));
      return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(NAME + " ships", { font: 15, weight: "semibold" }), Text(n > 0 ? "In " + count(n, "day") : n === 0 ? "Today" : count(-n, "day") + " ago", { font: 15, lineLimit: 1 }), Text(next ? "Next: " + next[0] : "All steps done", { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => { const n = left(ctx); return Text(n > 0 ? NAME + " in " + count(n, "day") : n === 0 ? NAME + " ships today" : NAME + " shipped"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, ship = dayAt(...SHIP), start = dayAt(...START), today = dayOf(ctx.now, ctx.timeZone), n = ship - today;
    const done = ctx.state.done, on = name => done.includes(name), next = STEPS.find(s => !on(s[0]));
    const root = { ...base, align: "leading", spacing: 0, design: "rounded" }, gap = min => Spacer({ minLength: min });
    const days = n > 0 ? hero(NAME + " ships in", count(n, "day"), n > 99 || f === "small" ? 28 : 34, { minScale: 0.8 }) : n ? hero(NAME + " shipped", sayDay(ship, ctx.locale, { month: "short", day: "numeric" }), 28, { minScale: 0.8 }) : hero(NAME + " ships", "Today", 34);
    const date = second(sayDay(ship, ctx.locale));
    // The motif: the runway. 1 mark for each day from the start to the ship date: gone days solid white, days to come faint, the ship day a lime flag.
    const runway = (w, rows) => { const total = Math.max(1, ship - start), data = Array.from({ length: total }, (_, i) => (start + i < today ? 1 : 0)), cols = Math.ceil(total / rows);
      return HStack({ spacing: 8, width: w, align: "center" }, Dots({ data, columns: cols, gap: 0.35, shape: "rounded", color: INK, empty: { color: INK, opacity: 0.22 }, today: today >= start && today < ship ? today - start : undefined, width: w - 32, height: (w - 32) / cols * rows * 0.95, label: count(Math.max(0, n), "day") + " to go of " + total }),
        Icon("flag", { font: 17, style: "fill", color: LIME, label: "Ship day" })); };
    const ring = name => Icon(on(name) ? "check-circle" : "circle", { style: on(name) ? "fill" : "regular", label: on(name) ? "Done, " + name : "Not done, " + name, font: 17, color: on(name) ? LIME : SOFT });
    const tick = (name, o, words) => Button({ action: "toggle", args: { name } }, HStack({ spacing: 8, maxWidth: "infinity", ...o }, ring(name), words));
    // Small: the days, then the next step as the 1 button. When all are done, Undo takes its place, Reset the corner.
    if (f === "small") { const wide = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
      return VStack(root, ZStack({ align: "topTrailing" }, HStack(LEFT, days), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "topTrailing" })), gap(4),
        n > 0 ? second(next ? next[0] : "All steps done", 15, LEFT) : null, gap(8),
        next ? main("Done", "toggle", { name: next[0] }, { icon: "check", ...wide }) : main("Undo", "toggle", { name: done.at(-1) }, { icon: "arrow-bend-up-left", ...wide })); }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 12 }, VStack({ align: "leading", spacing: 0, width: 124, maxHeight: "infinity" }, days, gap(4), runway(124, 3), gap(0),
        HStack({ align: "bottom", spacing: 0, height: 32, ...LEFT, frameAlign: "bottomLeading" }, date, gap(0), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "bottomTrailing" }))),
      box({ spacing: 0, ...FULL, padding: { horizontal: 12 }, margin: { vertical: -4, trailing: -4 } }, List({ id: "steps", spacing: 0 }, STEPS.map(([name]) => tick(name, { height: 32 }, on(name) ? second(name, 13, LEFT) : t(name, 13, "semibold", LEFT))))));
    const head = HStack({ align: "top", spacing: 8 }, days, gap(0), VStack({ align: "trailing", spacing: 6 }, date,
      ZStack({ height: 32, frameAlign: "topTrailing" }, next ? second(done.length + " of " + STEPS.length + " done") : quiet("Reset", "reset", {}, { margin: { trailing: -4 } }))));
    const rows = (w, pitch) => VStack({ spacing: 2, width: w }, STEPS.map(([name, before]) => tick(name, { spacing: 12, height: pitch }, HStack({ spacing: 8, ...LEFT }, t(name, 15, "semibold", { color: on(name) ? SOFT : INK, ...LEFT }), second((before ? "By " : "On ") + sayDay(ship - before, ctx.locale, { weekday: "short", month: "short", day: "numeric" }), 15, { fixedSize: true })))));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, head, runway(cw, 5)), VStack({ width: cw, maxHeight: "infinity" }, rows(cw, 52))); }
    if (f === "large") return VStack(root, head, gap(12), runway(W - 40, 2), gap(12), rows(W - 40, 40));
    return VStack(root, head, gap(16), runway(W - 40, 4), gap(16), rows(W - 40, 48), gap(12),
      box({ spacing: 6, margin: { horizontal: -4, bottom: -4 }, maxWidth: "infinity" }, t(next ? "Next: " + next[0] : "All steps done", 17, "semibold"), second(next ? (next[1] ? "Due " : "On ") + sayDay(ship - next[1], ctx.locale, { weekday: "long", month: "long", day: "numeric" }) : "Tap Reset for the next launch")));
  },
};

function left(ctx) { return dayAt(...SHIP) - dayOf(ctx.now, ctx.timeZone); }
