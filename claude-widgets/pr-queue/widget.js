// PR Queue: open pull requests waiting for review in one repo, oldest first. A cobalt bar fills as each one waits.
const REPO = "apurvamukherjee/iphone-widgets-ios-26.4-";
const URL = "https://api.github.com/repos/" + REPO + "/pulls?state=open&sort=created&direction=asc&per_page=30";
const PULLS = "https://github.com/" + REPO + "/pulls";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C";
const COBALT = "#6F86FF", CORAL = "#FF6A55", LIME = "#9BEA4E";
const FULL_AGE = 14; // days for a full bar
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysOld = (ms, now) => Math.max(0, Math.floor((now - ms) / 86400000));
const age = (ms, now) => { const h = Math.max(0, Math.floor((now - ms) / 3600000)); return h < 24 ? h + "h" : Math.floor(h / 24) + "d"; };

widget = {
  layout: 2,
  initialState: { prs: [], at: 0 },
  refreshMinutes: 30,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error("HTTP " + r.status + " for open pulls: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    if (!Array.isArray(d)) throw new Error("open pulls gave another shape");
    ctx.state.prs = d.filter(p => p && !p.draft && typeof p.title === "string").slice(0, 30).map(p => ({
      n: +p.number || 0, title: p.title.slice(0, 140), by: String(p.user?.login || ""), at: Date.parse(p.created_at) || ctx.now,
      url: /^https:\/\/github\.com\//.test(p.html_url || "") ? p.html_url : PULLS }));
    ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("git-pull-request", { font: 17, label: "Pull requests" }), Text(String(v.prs.length), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("PR queue", { font: 15, weight: "semibold" }), Text(count(v.prs.length, "PR") + " waiting", { font: 15, lineLimit: 1 }), Text(v.oldest ? "Oldest " + age(v.oldest.at, ctx.now) + " #" + v.oldest.n : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(count(v.prs.length, "PR") + " to review"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), now = ctx.now;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: COBALT, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    // The motif: a bar that fills from the bottom as the PR waits. Coral once it passes a week.
    const bar = (p, h) => { const d = daysOld(p.at, now), share = Math.min(1, Math.max(0.12, d / FULL_AGE));
      return ZStack({ align: "bottom", clip: "capsule", width: 6, height: h, label: "Waiting " + count(d, "day") }, Capsule({ fill: { color: INK, opacity: 0.15 }, width: 6, height: h }), Rectangle({ fill: d >= 7 ? CORAL : COBALT, width: 6, height: share * h })); };
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("To review", 15, "regular", GRAY), t(count(v.prs.length, "PR"), font, "bold", INK, { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    // A row: the bar, the whole title on up to 2 lines (3 in small), and its number and age under it. Medium keeps the title alone and puts the age at the right.
    const row = (p, h, size, meta = true, lines = 2) => { const body = HStack({ spacing: 12, height: h, ...LEFT }, bar(p, h - 14),
      VStack({ align: "leading", spacing: 4, ...LEFT }, t(p.title, size, "semibold", INK, { lineLimit: lines }), meta ? t("#" + p.n + " · " + age(p.at, now) + (p.by && f !== "small" ? " · " + p.by : ""), size, "regular", GRAY) : null),
      meta ? null : t(age(p.at, now), size, "regular", daysOld(p.at, now) >= 7 ? CORAL : MUTED, { monospacedDigit: true, fixedSize: true }));
      return f === "small" ? body : Link(p.url, body); };
    const list = (title, h, size, meta, lines, trail = 32) => List({ id: "prs", spacing: 0 }, Header({ height: 32, padding: { trailing: trail } }, t(title, f === "small" ? 15 : 17, "semibold", INK, { minScale: 0.8, ...LEFT })), v.prs.map(p => row(p, h, size, meta, lines)));
    const empty = VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, Icon("git-pull-request", { font: 28, style: "duotone", color: GRAY, fill: COBALT }),
      t(v.loaded ? "Queue is clear" : "Checking", 17, "semibold", INK), t(REPO.split("/")[1], 15, "regular", GRAY, { minScale: 0.8 }));

    if (f === "small") {
      const o = v.oldest;
      if (!o) return VStack({ ...root, spacing: 0, align: "leading" }, hero(28), Spacer(), t(v.loaded ? "Queue is clear" : "Checking", 15, "regular", GRAY));
      return VStack({ ...root, spacing: 0, align: "leading", padding: { horizontal: 4, bottom: 4 } }, List({ id: "prs", spacing: 0 }, Header({ height: 32 }, t(count(v.prs.length, "PR"), 15, "semibold", INK, { minScale: 0.8, ...LEFT })),
        v.prs.map(p => VStack({ align: "leading", spacing: 4, height: H - 68, ...LEFT, frameAlign: "topLeading" }, t(p.title, 13, "semibold", INK, { lineLimit: 4 }), t("#" + p.n + " · " + age(p.at, now), 13, "regular", daysOld(p.at, now) >= 7 ? CORAL : GRAY)))));
    }
    if (!v.prs.length) return ZStack({ align: "topTrailing", ...root }, f === "medium" ? empty : VStack({ align: "leading", spacing: 16, ...FULL }, hero(34), empty), refreshAt("topTrailing"));
    if (f === "medium") return ZStack({ align: "topTrailing", ...root, padding: { horizontal: 4, bottom: 4 } }, list(count(v.prs.length, "PR") + " waiting", (H - 68) / 2, 13, false, 2), refreshAt("trailing"));
    if (f === "extraWide") {
      const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL },
        VStack({ align: "leading", spacing: 24, width: cw, maxHeight: "infinity", frameAlign: "top" }, hero(34), ages(cw, 150)),
        VStack({ width: cw, maxHeight: "infinity" }, list("Oldest first", (H - 76) / 4, 13, true, 2))), refreshAt("trailing"));
    }
    // Large: the count, then the PRs. Extra large adds how long they have waited, by week.
    const xl = f === "extraLarge", block = xl ? 110 : 0, rest = H - 40 - (xl ? block + 16 : 0) - 32 - 4;
    const size = 13, n = Math.max(1, Math.floor(rest / 64));
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL },
      xl ? ages(W - 40, block) : null,
      VStack({ ...FULL }, list(count(v.prs.length, "PR") + " waiting", rest / n, size, true, 2))), refreshAt(xl ? "topTrailing" : "trailing"));

    // How long the queue has waited: PRs by age band.
    function ages(w, h) {
      const bands = [["Today", 0, 1], ["1–3d", 1, 4], ["4–7d", 4, 8], ["8d+", 8, 1e9]].map(([label, a, b]) => ({ label, n: v.prs.filter(p => { const d = daysOld(p.at, now); return d >= a && d < b; }).length }));
      const most = Math.max(1, ...bands.map(b => b.n)), bw = (w - 3 * 12) / 4, bh = h - 28 - 40;
      return VStack({ align: "leading", spacing: 8, width: w, height: h }, t("By age", 15, "semibold", INK),
        HStack({ spacing: 12, align: "bottom", label: bands.map(b => b.label + " " + b.n).join(", ") }, bands.map((b, i) => VStack({ spacing: 4, width: bw },
          t(String(b.n), 15, "bold", INK), ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: b.n ? (i === 3 ? CORAL : COBALT) : { color: INK, opacity: 0.2 }, width: 20, height: Math.max(20, b.n / most * bh) })),
          t(b.label, 13, "regular", GRAY)))));
    }
  },
};

function view(ctx) {
  const prs = (ctx.state.prs || []).slice().sort((a, b) => a.at - b.at);
  return { loaded: ctx.state.at > 0, prs, oldest: prs[0] };
}
