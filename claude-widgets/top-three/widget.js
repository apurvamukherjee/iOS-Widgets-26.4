// Top Three: today's three most important tasks, in order. Tick each when done. Tell Claude a new three in chat; the ticks start over with each new list.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#24262B", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", DARK = "#101116", LIME = "#9BEA4E";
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
  initialState: { items: [], at: "", done: [], days: {} },
  refreshMinutes: 720,
  async load(ctx) { const d = storage.get("data", null), items = (d?.items ?? []).filter(i => i && i.text).slice(0, 3).map((i, k) => ({ id: String(i.id ?? k), text: String(i.text) }));
    if ((d?.at ?? "") !== ctx.state.at) { ctx.state.done = []; ctx.state.at = d?.at ?? ""; }
    ctx.state.items = items; },
  actions: {
    toggle(ctx, a) { const s = ctx.state; s.done = s.done.includes(a.id) ? s.done.filter(x => x !== a.id) : [...s.done, a.id];
      const d = dayOf(ctx.now, ctx.timeZone), days = {}; for (const [k, n] of Object.entries(s.days || {})) if (+k > d - 60) days[k] = n;
      days[d] = s.items.filter(i => s.done.includes(i.id)).length; s.days = days; },
    reset(ctx) { ctx.state.done = []; },
  },
  timeline(ctx) { return midnights(ctx.now); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: v.n - v.left, max: Math.max(1, v.n), valueLabel: String(v.left), label: "Left", style: "circularCapacity" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(v.n ? v.left + " of " + v.n + " left" : "Top three", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(v.next ? v.next.text : v.n ? "All done" : "Tell Claude your three", { font: 15, lineLimit: 2 })); },
    inline: ctx => { const v = view(ctx); return Text(!v.n ? "Top three" : v.left ? "Top three: " + v.left + " left" : "Top three done"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("Top three", 15, "regular", GRAY),
      t(!v.n ? "None yet" : v.left ? v.left + " left" : "Done", font, "bold", v.n && !v.left ? LIME : INK, { contentTransition: "numericText", accentable: true, minScale: 0.75 }));
    // The motif: a keycap with the rank. Lime with a check once done.
    const cap = (k, on, s, font = 17) => ZStack({ width: s, height: s, background: on ? LIME : WELL, cornerRadius: 8, label: on ? "Done" : "Not done" },
      on ? Icon("check", { font: 17, weight: "bold", color: DARK }) : t(String(k + 1), font, "bold", INK));
    const row = (h, s, font, lines) => (i, k) => { const on = v.done(i.id);
      return Button({ action: "toggle", args: { id: i.id } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" }, cap(k, on, s, font),
        Text(i.text, { font, weight: on ? "regular" : "semibold", color: on ? MUTED : INK, lineLimit: lines, ...LEFT }))); };
    const again = (w, icon = true) => Button({ action: "reset" }, HStack({ spacing: 6, width: w, height: 36, background: WELL, clip: "capsule" }, icon ? Icon("arrow-counter-clockwise", { font: 17, weight: "bold", color: INK }) : null, t("Clear ticks", 15, "semibold", INK, { padding: { trailing: icon ? 4 : 0 } })));
    const empty = VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "leading" }, Spacer({ minLength: 0 }), Icon("list-numbers", { font: 28, color: LIME }), t("Tell Claude your three", 15, "semibold", INK), t("A new list starts fresh", 13, "regular", GRAY));
    const week = w => { const ds = daysFrom(v.day - 6, 7);
      return VStack({ align: "leading", spacing: 8, width: w }, t("Last 7 days", 15, "semibold", INK), ZStack({ label: "Tasks done each day, last 7 days" }, HStack({ spacing: 0, width: w }, ds.map(d => VStack({ spacing: 6, maxWidth: "infinity" },
        HStack({ spacing: 3 }, [0, 1, 2].map(j => Capsule({ fill: j < v.dayN(d) ? LIME : { color: INK, opacity: 0.18 }, width: 7, height: 22 }))),
        t(sayDay(d, L, { weekday: "narrow" }), 13, d === v.day ? "bold" : "regular", d === v.day ? INK : GRAY)))))); };

    if (f === "small") { const i = v.next;
      return VStack({ ...root, align: "leading", spacing: 0 }, t(!v.n ? "Top three" : v.left ? "Top three · " + v.left + " left" : "Top three", 13, "semibold", GRAY),
        Spacer({ minLength: 4 }), Text(!v.n ? "Tell Claude your three" : i ? i.text : "All done", { font: 15, weight: "bold", color: i ? INK : LIME, lineLimit: 3, accentable: true, ...LEFT }), Spacer({ minLength: 4 }),
        !v.n ? null : i ? Button({ action: "toggle", args: { id: i.id } }, HStack({ spacing: 6, height: 36, maxWidth: "infinity", background: LIME, clip: "capsule", margin: { horizontal: -4, bottom: -4 } }, Icon("check", { font: 17, weight: "bold", color: DARK }), t("Done " + (v.items.indexOf(i) + 1), 15, "semibold", DARK, { padding: { trailing: 4 } })))
          : HStack({ margin: { horizontal: -4, bottom: -4 } }, again(W - 32))); }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 }, VStack({ align: "leading", spacing: 0, width: 104, maxHeight: "infinity" }, hero(28), Spacer({ minLength: 0 }), v.n && !v.left ? HStack({ margin: { leading: -4, bottom: -4 } }, again(112, false)) : null),
      !v.n ? empty : VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "top", spacing: 0 }, v.items.map(row((H - 32 - 24) / 2, 28, 15, 2)))));
    const xl = f === "extraLarge", xw = f === "extraWide", cw = xw ? (W - 40 - 32) / 2 : W - 40, pitch = xl ? 92 : 74;
    const head = HStack({ align: "top", width: cw }, hero(34), Spacer({ minLength: 0 }), v.n && !v.left ? again(150) : null);
    const body = !v.n ? empty : VStack({ spacing: 0, width: cw }, v.items.map(row(pitch, 36, 17, 3)));
    if (xw) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, head, Spacer({ minLength: 0 }), week(cw)), VStack({ width: cw, maxHeight: "infinity" }, body, Spacer({ minLength: 0 })));
    return VStack({ ...root, align: "leading", spacing: 16 }, head, body, Spacer({ minLength: 0 }), xl ? week(cw) : null);
  },
};

function view(ctx) {
  const s = ctx.state, items = s.items || [], done = id => (s.done || []).includes(id), day = dayOf(ctx.now, ctx.timeZone);
  const open = items.filter(i => !done(i.id));
  return { items, n: items.length, left: open.length, next: open[0], done, day, dayN: d => (s.days || {})[d] || 0 };
}
