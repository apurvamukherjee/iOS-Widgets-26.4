// Security Alerts: the newest reviewed GitHub security advisories for npm packages, worst first, with a bar of how they split by severity.
const ECOSYSTEM = "npm";
const URL = "https://api.github.com/advisories?type=reviewed&ecosystem=" + ECOSYSTEM + "&per_page=30";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C";
const SEV = { critical: { word: "Critical", color: "#FF6A55", rank: 0 }, high: { word: "High", color: "#FFB547", rank: 1 }, medium: { word: "Moderate", color: "#5BB8FF", rank: 2 }, low: { word: "Low", color: "#A9AEB7", rank: 3 } };
const ORDER = ["critical", "high", "medium", "low"];
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const age = (ms, now) => { const h = Math.max(0, Math.floor((now - ms) / 3600000)); return h < 24 ? h + "h" : Math.floor(h / 24) + "d"; };

widget = {
  layout: 2,
  initialState: { items: [], at: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error("HTTP " + r.status + " for advisories: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    if (!Array.isArray(d)) throw new Error("advisories gave another shape");
    ctx.state.items = d.filter(a => a && a.summary && SEV[a.severity]).map(a => ({
      id: String(a.ghsa_id || ""), sev: a.severity, title: String(a.summary).slice(0, 160),
      pkg: String(a.vulnerabilities?.[0]?.package?.name || ECOSYSTEM).slice(0, 40), at: Date.parse(a.published_at) || ctx.now,
      url: /^https:\/\/github\.com\/advisories\//.test(a.html_url || "") ? a.html_url : "https://github.com/advisories" }));
    ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("shield-warning", { font: 17, label: "Critical advisories" }), Text(String(v.by.critical), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text(ECOSYSTEM + " advisories", { font: 15, weight: "semibold" }), Text(v.loaded ? v.by.critical + " critical, " + v.by.high + " high" : "Not loaded yet", { font: 15, lineLimit: 1 }), Text(v.top ? v.top.pkg : "", { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => { const v = view(ctx); return Text(v.loaded ? v.by.critical + " critical in " + ECOSYSTEM : ECOSYSTEM + " advisories"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), now = ctx.now;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: SEV.critical.color, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    // A row: the whole summary, then the severity in its color, the package and the age.
    const meta = (a, size = 13) => HStack({ spacing: 0, ...LEFT }, t(SEV[a.sev].word, size, "bold", SEV[a.sev].color, { fixedSize: true }), t(" · " + a.pkg + " · " + age(a.at, now), size, "regular", GRAY, LEFT));
    const row = (a, h, lines, size = 13) => { const body = VStack({ align: "leading", spacing: size > 13 ? 8 : 4, height: h, ...LEFT, frameAlign: f === "medium" ? "bottomLeading" : "topLeading" }, t(a.title, size, "semibold", INK, { lineLimit: lines }), meta(a, size)); return Link(a.url, body); };
    const list = (title, h, lines, trail = 32, size = 13) => List({ id: "adv", spacing: 0 }, Header({ height: 32, padding: { trailing: trail } }, t(title, f === "small" ? 15 : 17, "semibold", INK, { minScale: 0.8, ...LEFT })), v.items.map(a => row(a, h, lines, size)));
    // The motif: 1 bar split by severity, each part as wide as its share, its count and word under it.
    const bar = w => { const total = Math.max(1, v.items.length), gap = 4, room = w - gap * 3;
      return VStack({ align: "leading", spacing: 8, width: w, label: ORDER.map(k => v.by[k] + " " + SEV[k].word).join(", ") },
        HStack({ spacing: gap }, ORDER.map(k => Capsule({ fill: v.by[k] ? SEV[k].color : { color: INK, opacity: 0.15 }, width: Math.max(10, room * v.by[k] / total), height: 12 }))),
        HStack({ spacing: 12, ...LEFT }, ORDER.map(k => VStack({ align: "leading", spacing: 8, ...LEFT }, t(String(v.by[k]), 15, "bold", INK, { monospacedDigit: true }), t(SEV[k].word, 13, "regular", GRAY))))); };
    const empty = VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, Icon("shield-check", { font: 28, style: "duotone", color: GRAY, fill: "#9BEA4E" }), t(v.loaded ? "No advisories" : "Checking", 17, "semibold", INK), t(ECOSYSTEM + " packages", 15, "regular", GRAY));

    if (!v.items.length) return ZStack({ align: "topTrailing", ...root }, empty, f === "small" ? null : refreshAt("topTrailing"));
    // Small names each advisory by its package, its severity and age: a whole summary does not fit.
    if (f === "small") return VStack({ ...root, spacing: 0, align: "leading", padding: { horizontal: 4, bottom: 4 } }, List({ id: "adv", spacing: 0 }, Header({ height: 32 }, t(ECOSYSTEM, 15, "semibold", INK, LEFT)),
      v.items.map(a => VStack({ align: "leading", spacing: 4, height: H - 68, ...LEFT, frameAlign: "topLeading" }, t(SEV[a.sev].word, 28, "bold", SEV[a.sev].color, { minScale: 0.8 }), t(a.pkg, 13, "semibold", INK, { lineLimit: 2 }), Spacer({ minLength: 0 }), t("Advisory · " + age(a.at, now) + " ago", 13, "regular", GRAY)))));
    if (f === "medium") return ZStack({ align: "topTrailing", ...root, padding: { horizontal: 4, bottom: 4 } }, list(v.head, H - 68, 3, 32, 15), refreshAt("trailing"));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL },
        VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity", frameAlign: "top" }, VStack({ align: "leading", spacing: 2 }, t(ECOSYSTEM + " advisories", 15, "regular", GRAY), t(count(v.items.length, "advisory", "advisories"), 34, "bold", INK, { accentable: true })), bar(cw)),
        VStack({ width: cw, maxHeight: "infinity" }, list("Newest, worst first", (H - 76) / 4, 2))), refreshAt("trailing")); }
    const xl = f === "extraLarge", block = xl ? 104 : 0, rest = H - 40 - (xl ? block + 16 : 0) - 32 - 4, n = Math.max(1, Math.floor(rest / (xl ? 72 : 64)));
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL }, xl ? VStack({ align: "leading", spacing: 0, height: block, frameAlign: "top" }, t(ECOSYSTEM + " advisories", 17, "semibold", INK, { height: 32, ...LEFT, padding: { trailing: 36 } }), bar(W - 40)) : null,
      VStack({ ...FULL }, list(v.head, rest / n, 2))), refreshAt(xl ? "topTrailing" : "trailing"));
  },
};

function view(ctx) {
  const items = (ctx.state.items || []).slice().sort((a, b) => SEV[a.sev].rank - SEV[b.sev].rank || b.at - a.at);
  const by = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const a of items) by[a.sev]++;
  return { loaded: ctx.state.at > 0, items, by, top: items[0], head: by.critical ? by.critical + " critical, " + by.high + " high" : by.high ? by.high + " high" : count(items.length, "advisory", "advisories") };
}
