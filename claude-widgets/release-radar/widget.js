// Release Radar: the latest release of each watched repo, led by its version tag. Lime tags shipped this week.
const REPOS = ["vercel/next.js", "facebook/react", "microsoft/vscode", "denoland/deno", "nodejs/node", "oven-sh/bun"];
const API = "https://api.github.com/repos/";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#24262B", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", DARK = "#101116", LIME = "#9BEA4E";
const DAY = 86400000, WEEK = 7 * DAY;
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const ago = (ms, now) => { const h = Math.max(0, Math.floor((now - ms) / 3600000)); return h < 1 ? "just now" : h < 24 ? h + "h ago" : count(Math.floor(h / 24), "day") + " ago"; };
const short = full => full.split("/")[1] || full;

widget = {
  layout: 2,
  initialState: { repos: [], at: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    ctx.state.repos = await Promise.all(REPOS.map(async full => {
      const r = await fetch(API + full + "/releases?per_page=10", { headers: { Accept: "application/vnd.github+json" } });
      if (!r.ok) throw new Error("HTTP " + r.status + " for releases: " + (await r.text()).slice(0, 200));
      const d = await r.json();
      if (!Array.isArray(d)) throw new Error("releases gave another shape");
      const stable = d.filter(x => x && !x.draft && !x.prerelease && x.tag_name);
      const last = stable[0];
      return { full, tag: last ? String(last.tag_name).slice(0, 24) : "", at: last ? Date.parse(last.published_at || last.created_at) || 0 : 0,
        url: last && /^https:\/\/github\.com\//.test(last.html_url || "") ? last.html_url : "https://github.com/" + full + "/releases",
        month: stable.filter(x => ctx.now - (Date.parse(x.published_at) || 0) < 30 * DAY).length };
    }));
    ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("tag", { font: 17, label: "New releases" }), Text(String(v.fresh), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("Releases", { font: 15, weight: "semibold" }), Text(v.top ? short(v.top.full) + " " + v.top.tag : "Not loaded yet", { font: 15, lineLimit: 1, minScale: 0.6 }), Text(v.loaded ? v.verdict : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.loaded ? "Releases: " + v.fresh + " new" : "Releases"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), now = ctx.now;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    const isNew = x => x.at && now - x.at < WEEK;
    // The motif: the version tag on a flat chip, lime when it shipped this week.
    const chip = (x, w, font = 13) => HStack({ spacing: 4, width: w, height: 30, background: isNew(x) ? LIME : WELL, cornerRadius: 8 }, isNew(x) ? Icon("sparkle", { font: 17, style: "fill", color: DARK, label: "New" }) : null, t(x.tag || "none", font, "bold", isNew(x) ? DARK : INK, { design: "monospaced" }));
    const row = (x, h, cw) => Link(x.url, HStack({ spacing: 12, height: h, ...LEFT }, chip(x, cw),
      VStack({ align: "leading", spacing: 4, ...LEFT }, t(short(x.full), 13, "semibold", INK), t(x.at ? ago(x.at, now) : "No release", 13, "regular", isNew(x) ? INK : GRAY))));
    const list = (title, h, cw, trail = 32) => List({ id: "rel", spacing: 0 }, Header({ height: 32, padding: { trailing: trail } }, t(title, f === "small" ? 15 : 17, "semibold", INK, { minScale: 0.8, ...LEFT })), v.rows.map(x => row(x, h, cw)));
    const empty = VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, Icon("tag", { font: 28, style: "duotone", color: GRAY, fill: LIME }), t(v.loaded ? "No releases" : "Checking", 17, "semibold", INK), t(count(REPOS.length, "repo") + " watched", 15, "regular", GRAY));

    if (!v.rows.length) return ZStack({ align: "topTrailing", ...root }, empty, f === "small" ? null : refreshAt("topTrailing"));
    if (f === "small") return VStack({ ...root, spacing: 0, align: "leading", padding: { horizontal: 4, bottom: 4 } }, List({ id: "rel", spacing: 0 }, Header({ height: 32 }, t("Releases", 15, "semibold", INK, LEFT)),
      v.rows.map(x => VStack({ align: "leading", spacing: 8, height: H - 68, ...LEFT, frameAlign: "topLeading" }, t(short(x.full), 15, "semibold", INK), chip(x, 122, 15), t(x.at ? ago(x.at, now) : "No release", 13, "regular", GRAY)))));
    if (f === "medium") return ZStack({ align: "topTrailing", ...root, padding: { horizontal: 4, bottom: 4 } }, list(v.verdict, (H - 68) / 2, 120), refreshAt("trailing"));
    // Releases this month, a bar for each repo.
    const month = (w, h) => { const most = Math.max(1, ...v.rows.map(x => x.month)), bw = w - 84 - 36;
      return VStack({ align: "leading", spacing: 6, width: w, height: h, frameAlign: "top", label: v.rows.map(x => short(x.full) + " " + x.month).join(", ") }, t("Releases in 30 days", 15, "semibold", INK),
        ...v.rows.map(x => HStack({ spacing: 12, height: 16, ...LEFT }, t(short(x.full), 13, "regular", GRAY, { width: 72, frameAlign: "leading" }),
          ZStack({ align: "leading", width: bw }, Capsule({ fill: x.month ? LIME : { color: INK, opacity: 0.2 }, width: Math.max(10, x.month / most * bw), height: 10 })),
          t(String(x.month), 13, "bold", INK, { width: 24, frameAlign: "trailing", monospacedDigit: true })))); };
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL }, month(cw, H - 40), VStack({ width: cw, maxHeight: "infinity" }, list(v.verdict, (H - 76) / 5, 120))), refreshAt("trailing")); }
    const xl = f === "extraLarge", block = xl ? 150 : 0, rest = H - 40 - (xl ? block + 16 : 0) - 32 - 4, n = Math.max(1, Math.floor(rest / 50));
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL }, xl ? month(W - 40, block) : null,
      VStack({ ...FULL }, list(v.verdict, rest / n, 120))), refreshAt(xl ? "topTrailing" : "trailing"));
  },
};

function view(ctx) {
  const rows = (ctx.state.repos || []).slice().sort((a, b) => b.at - a.at);
  const fresh = rows.filter(x => x.at && ctx.now - x.at < WEEK).length;
  return { loaded: ctx.state.at > 0, rows, fresh, top: rows[0], verdict: fresh ? fresh + " new this week" : "Nothing new this week" };
}
