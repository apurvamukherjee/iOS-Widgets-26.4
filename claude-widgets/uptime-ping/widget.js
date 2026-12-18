// Uptime Ping: pings one service's public status page at each refresh, times the reply, and keeps the last 24 checks as bars.
const SERVICE = "Cloudflare";
const URL = "https://www.cloudflarestatus.com/api/v2/status.json";
const PAGE = "https://www.cloudflarestatus.com";
const KEEP = 24;
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", DARK = "#101116";
const LIME = "#9BEA4E", CORAL = "#FF6A55", SKY = "#5BB8FF";
const LOOK = { up: { color: LIME, word: "Up", icon: "check" }, slow: { color: SKY, word: "Degraded", icon: "warning" }, down: { color: CORAL, word: "Down", icon: "x" } };
const levelOf = ind => (ind === "none" ? "up" : ind === "minor" || ind === "maintenance" ? "slow" : "down");
const clock = (ms, ctx) => new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", hourCycle: ctx.units?.hours === 24 ? "h23" : "h12", timeZone: ctx.timeZone }).format(new Date(ms));

widget = {
  layout: 2,
  initialState: { checks: [] },
  refreshMinutes: 30,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    // A failed or slow reply is data here: it goes into the log as Down, so the bars show the outage.
    const t0 = Date.now(); let check;
    try {
      const r = await fetch(URL);
      const ms = Date.now() - t0;
      const d = r.ok ? await r.json() : null;
      const ind = d && d.status && typeof d.status.indicator === "string" ? d.status.indicator : null;
      check = { at: ctx.now, ms, s: !r.ok || !ind ? "down" : levelOf(ind), text: String(d?.status?.description || (r.ok ? "No status" : "HTTP " + r.status)).slice(0, 40) };
    } catch (e) { check = { at: ctx.now, ms: Date.now() - t0, s: "down", text: "No reply" }; }
    ctx.state.checks = [...(ctx.state.checks || []), check].slice(-KEEP);
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  relevantNow(ctx) { const v = view(ctx); return !!v.last && v.last.s !== "up"; },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon(v.last ? LOOK[v.last.s].icon : "pulse", { font: 17, label: v.last ? LOOK[v.last.s].word : "Not checked" }), Text(v.last ? String(v.last.ms) : "–", { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text(SERVICE, { font: 15, weight: "semibold" }), Text(v.last ? LOOK[v.last.s].word + " · " + v.last.ms + " ms" : "Not checked yet", { font: 15, lineLimit: 1 }), Text(v.last ? v.uptime + "% up, last " + v.n : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.last ? SERVICE + " " + LOOK[v.last.s].word.toLowerCase() + " " + v.last.ms + " ms" : SERVICE); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx);
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    const st = v.last ? LOOK[v.last.s] : null;
    const hero = font => VStack({ align: "leading", spacing: 2 }, t(SERVICE, 15, "regular", GRAY),
      t(v.last ? (v.last.s === "down" ? "Down" : v.last.ms + " ms") : "Not checked", font, "bold", v.last?.s === "down" ? CORAL : INK, { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    const status = (size, long) => HStack({ spacing: 6, ...LEFT }, st ? Icon(st.icon, { font: 17, weight: "bold", color: st.color }) : null, t(v.last ? (long ? v.last.text : st.word) : "First check soon", size, "regular", GRAY, long ? { lineLimit: 2 } : {}));
    // The motif: 1 bar per check, as tall as its reply was slow. A down check is a short coral stub, an empty slot a faint dot.
    const bars = (w, h) => { const gap = w > 200 ? 4 : 3, bw = (w - (KEEP - 1) * gap) / KEEP, most = Math.max(1, ...v.checks.map(c => c.ms));
      return HStack({ spacing: gap, align: "bottom", width: w, height: h, label: "Last " + v.n + " checks, " + v.uptime + "% up" }, Array.from({ length: KEEP }, (_, i) => {
        const c = v.checks[v.checks.length - KEEP + i];
        if (!c) return Capsule({ fill: { color: INK, opacity: 0.15 }, width: bw, height: bw });
        return Capsule({ fill: LOOK[c.s].color, width: bw, height: c.s === "down" ? Math.max(bw, h * 0.18) : h * (0.35 + 0.65 * Math.min(1, c.ms / most)), accentable: i === KEEP - 1 }); })); };
    const stat = (label, value) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(label, 13, "regular", GRAY), t(value, 15, "semibold", INK, { monospacedDigit: true }));
    const stats = () => HStack({ spacing: 12, ...LEFT }, stat("Uptime", v.n ? v.uptime + "%" : "–"), stat("Average", v.n ? v.avg + " ms" : "–"), stat("Slowest", v.n ? v.max + " ms" : "–"));
    const rows = (h, trail = 32) => List({ id: "checks", spacing: 0 }, Header({ height: 32, padding: { trailing: trail } }, t("Checks", 17, "semibold", INK, LEFT)),
      v.checks.slice().reverse().map(c => HStack({ spacing: 8, height: h, ...LEFT }, Icon(LOOK[c.s].icon, { font: 17, weight: "bold", color: LOOK[c.s].color, label: LOOK[c.s].word }),
        t(clock(c.at, ctx), 15, "regular", GRAY, { ...LEFT, monospacedDigit: true }), t(c.ms + " ms", 15, "semibold", INK, { monospacedDigit: true, fixedSize: true }))));
    // The reply time as a line, oldest at the left.
    const line = (w, h) => VStack({ align: "leading", spacing: 6, width: w, height: h }, t("Reply time", 15, "semibold", INK),
      v.n > 1 ? Chart({ type: "line", data: v.checks.map(c => c.ms), color: LIME, lineWidth: 3, smooth: true, fill: { from: 0.25, to: 0 }, mark: { at: -1, dot: 8 }, xAxis: false, yAxis: false, height: h - 26, maxWidth: "infinity" })
        : t("The line starts after the next check", 15, "regular", GRAY, { height: h - 26, frameAlign: "topLeading" }));

    if (f === "small") return VStack({ ...root, spacing: 0, align: "leading" }, hero(28), Spacer({ minLength: 4 }), status(15), Spacer({ minLength: 8 }), bars(W - 40, 28));
    if (f === "medium") return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 16, align: "top", ...FULL },
      VStack({ align: "leading", spacing: 0, width: 130, maxHeight: "infinity" }, hero(34), Spacer({ minLength: 6 }), status(15), Spacer({ minLength: 4 }), t(v.n ? v.uptime + "% up" : "No checks yet", 15, "regular", MUTED, LEFT)),
      VStack({ align: "leading", spacing: 0, maxWidth: "infinity", maxHeight: "infinity" }, ZStack({ width: 44, height: 44, label: st ? st.word : "Not checked" }, Circle({ fill: st ? st.color : { color: INK, opacity: 0.15 }, width: 44, height: 44 }), Icon(st ? st.icon : "pulse", { font: 17, weight: "bold", color: st ? DARK : GRAY })), Spacer({ minLength: 8 }), bars(W - 40 - 146, 40))), refreshAt("topTrailing"));
    const top = (w, bh) => VStack({ align: "leading", spacing: 12, width: w }, hero(34), status(15, true), bars(w, bh), stats());
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL }, VStack({ width: cw, maxHeight: "infinity", frameAlign: "top" }, top(cw, 160)),
        VStack({ width: cw, maxHeight: "infinity", spacing: 16 }, line(cw, 120), VStack({ ...FULL }, v.checks.length ? rows(34, 0) : null))), refreshAt("topTrailing")); }
    const xl = f === "extraLarge", bh = xl ? 72 : 56;
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "top" }, top(W - 40, bh),
      xl ? line(W - 40, 130) : null,
      v.checks.length ? VStack({ ...FULL }, rows(36, 0)) : VStack({ ...FULL, frameAlign: "topLeading" }, t("A check every 30 minutes", 15, "regular", GRAY))), refreshAt("topTrailing"));
  },
};

function view(ctx) {
  const checks = ctx.state.checks || [], n = checks.length, last = checks[n - 1];
  const ok = checks.filter(c => c.s !== "down"), uptime = n ? Math.floor(ok.length / n * 1000) / 10 : 0;
  const avg = ok.length ? Math.round(ok.reduce((a, c) => a + c.ms, 0) / ok.length) : 0, max = ok.length ? Math.max(...ok.map(c => c.ms)) : 0;
  return { checks, n, last, uptime, avg, max };
}
