// npm Downloads: one live number from a public API. Daily downloads of one package, with the last 30 days as a lime line.
const PKG = "react";
const URL = "https://api.npmjs.org/downloads/range/last-month/" + PKG;
const PAGE = "https://www.npmjs.com/package/" + PKG;
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = "#9BEA4E";
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const big = (n, locale) => new Intl.NumberFormat(locale, { notation: "compact", maximumSignificantDigits: 3 }).format(n);

widget = {
  layout: 2,
  initialState: { days: [], at: 0 },
  refreshMinutes: 360,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(URL);
    if (!r.ok) throw new Error("HTTP " + r.status + " for downloads: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    if (!d || !Array.isArray(d.downloads)) throw new Error("downloads gave another shape");
    const days = d.downloads.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.day)).map(x => ({ day: dayAt(+x.day.slice(0, 4), +x.day.slice(5, 7), +x.day.slice(8, 10)), n: Math.max(0, +x.downloads || 0) })).sort((a, b) => a.day - b.day);
    if (!days.length) throw new Error("downloads were empty");
    ctx.state.days = days.slice(-30);
    ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("download-simple", { font: 17, label: "Downloads" }), Text(v.last ? big(v.last.n, ctx.locale) : "–", { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text(PKG + " on npm", { font: 15, weight: "semibold", lineLimit: 1 }), Text(v.last ? big(v.last.n, ctx.locale) + " a day" : "Not loaded yet", { font: 15, lineLimit: 1 }), Text(v.last ? v.changeText : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.last ? PKG + " " + big(v.last.n, ctx.locale) + " a day" : PKG + " on npm"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    const hero = font => Link(PAGE, VStack({ align: "leading", spacing: 2 }, t(PKG + " on npm", 15, "regular", GRAY), t(v.last ? big(v.last.n, L) : "–", font, "bold", INK, { contentTransition: "numericText", accentable: true })));
    const change = (size, long) => t(v.last ? v.changeText + (long && v.days.length > 7 ? " on last week" : "") : "Waiting for data", size, "regular", GRAY);
    // The motif: the lime line of the days, the last one marked.
    const line = (w, h) => v.days.length > 1
      ? Chart({ type: "line", data: v.days.map(d => d.n), color: LIME, lineWidth: 3, smooth: true, fill: { from: 0.25, to: 0 }, mark: { at: -1, dot: 8 }, xAxis: false, yAxis: false, width: w, height: h, label: "Downloads over " + v.days.length + " days" })
      : Capsule({ fill: { color: LIME, opacity: 0.2 }, width: w, height: 6 });
    const stat = (label, value) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(label, 13, "regular", GRAY), t(value, 15, "semibold", INK, { monospacedDigit: true }));
    const stats = () => HStack({ spacing: 12, ...LEFT }, stat("Last 7 days", v.week ? big(v.week, L) : "–"), stat("Best day", v.best ? big(v.best.n, L) : "–"), stat("30 days", v.month ? big(v.month, L) : "–"));
    const rows = h => List({ id: "days", spacing: 0 }, Header({ height: 32 }, t("By day", 17, "semibold", INK, LEFT)),
      v.days.slice().reverse().slice(0, 14).map(d => HStack({ spacing: 8, height: h, ...LEFT }, t(sayDay(d.day, L), 15, "regular", GRAY, LEFT), t(new Intl.NumberFormat(L).format(d.n), 15, "semibold", d === v.best ? LIME : INK, { monospacedDigit: true, fixedSize: true }))));
    // Weekly totals, the last 4 weeks, oldest at the left.
    const weeks = (w, h) => { const ws = [3, 2, 1, 0].map(i => v.days.slice(Math.max(0, v.days.length - 7 * (i + 1)), v.days.length - 7 * i).reduce((a, d) => a + d.n, 0)), most = Math.max(1, ...ws), bw = (w - 36) / 4, bh = h - 28 - 44;
      return VStack({ align: "leading", spacing: 8, width: w, height: h, label: "Weekly totals " + ws.map(n => big(n, L)).join(", ") }, t("By week", 15, "semibold", INK),
        HStack({ spacing: 12, align: "bottom" }, ws.map((n, i) => VStack({ spacing: 4, width: bw }, t(n ? big(n, L) : "–", 13, i === 3 ? "bold" : "regular", i === 3 ? INK : GRAY),
          ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: n ? (i === 3 ? LIME : { color: LIME, opacity: 0.45 }) : { color: INK, opacity: 0.2 }, width: 22, height: Math.max(22, n / most * bh), accentable: i === 3 })),
          t(i === 3 ? "This week" : (3 - i) + "w ago", 13, "regular", GRAY))))); };

    if (f === "small") return VStack({ ...root, spacing: 0, align: "leading" }, hero(34), change(15), Spacer({ minLength: 8 }), line(W - 40, 28));
    if (f === "medium") return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 16, align: "top", ...FULL },
      VStack({ align: "leading", spacing: 0, width: 120, maxHeight: "infinity" }, hero(34), Spacer({ minLength: 4 }), change(15), Spacer({ minLength: 4 }), t("on last week", 15, "regular", MUTED)),
      VStack({ maxWidth: "infinity", maxHeight: "infinity", frameAlign: "bottom" }, line(W - 40 - 136, 76))), refreshAt("topTrailing"));
    const top = (w, ch, withStats = true) => VStack({ align: "leading", spacing: 12, width: w }, hero(34), change(15, true), line(w, ch), withStats ? stats() : null);
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL }, top(cw, 130), VStack({ width: cw, maxHeight: "infinity" }, weeks(cw, H - 40))), refreshAt("topTrailing")); }
    const xl = f === "extraLarge", chartH = xl ? 64 : 48, topH = 61 + 12 + 18 + 12 + chartH + (xl ? 12 + 36 : 0), wk = xl ? 110 : 0;
    const rest = H - 40 - topH - 16 - (xl ? wk + 16 : 0) - 32, n = Math.max(1, Math.floor(rest / 32));
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "top" }, VStack({ height: topH, frameAlign: "top" }, top(W - 40, chartH, xl)), xl ? weeks(W - 40, wk) : null, VStack({ ...FULL }, rows(rest / n))), refreshAt("topTrailing"));
  },
};

function view(ctx) {
  const days = ctx.state.days || [], last = days[days.length - 1];
  const prev = days[days.length - 8];
  const change = last && prev && prev.n ? Math.round((last.n / prev.n - 1) * 1000) / 10 : 0;
  const week = days.slice(-7).reduce((a, d) => a + d.n, 0), month = days.reduce((a, d) => a + d.n, 0);
  const best = days.reduce((b, d) => (!b || d.n > b.n ? d : b), null);
  return { days, last, change, week, month, best, changeText: prev ? (change > 0 ? "Up " : change < 0 ? "Down " : "Flat ") + Math.abs(change) + "%" : "First week" };
}
