// CI Pulse: the latest GitHub Actions run of each watched repo, as a status light, with how long ago it ran.
const REPOS = ["vercel/next.js", "facebook/react", "microsoft/vscode", "denoland/deno"];
const API = "https://api.github.com/repos/";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", DARK = "#101116";
const LIME = "#9BEA4E", CORAL = "#FF6A55", SKY = "#5BB8FF", STONE = "#8A8F98";
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

// A run's state: pass, fail, run (queued or in progress) or skip (cancelled, skipped, neutral).
const stateOf = r => (r.status && r.status !== "completed" ? "run" : r.conclusion === "success" ? "pass" : ["failure", "timed_out", "startup_failure", "action_required"].includes(r.conclusion) ? "fail" : "skip");
const LOOK = {
  pass: { color: LIME, icon: "check", word: "Passed" },
  fail: { color: CORAL, icon: "x", word: "Failed" },
  run: { color: SKY, icon: "circle-notch", word: "Running" },
  skip: { color: STONE, icon: "minus", word: "Skipped" },
};
const ago = (ms, now) => { const m = Math.max(0, Math.round((now - ms) / 60000)); return m < 1 ? "now" : m < 60 ? m + "m" : m < 1440 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
const short = full => full.split("/")[1] || full;

widget = {
  layout: 2,
  initialState: { repos: [], at: 0 },
  refreshMinutes: 30,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const repos = await Promise.all(REPOS.map(async full => {
      const r = await fetch(API + full + "/actions/runs?per_page=8&exclude_pull_requests=true", { headers: { Accept: "application/vnd.github+json" } });
      if (!r.ok) throw new Error("HTTP " + r.status + " for workflow runs: " + (await r.text()).slice(0, 200));
      const d = await r.json();
      if (!d || !Array.isArray(d.workflow_runs)) throw new Error("workflow runs gave another shape");
      const runs = d.workflow_runs.map(x => ({ s: stateOf(x), name: String(x.name || "Workflow"), branch: String(x.head_branch || ""), at: Date.parse(x.updated_at || x.created_at) || 0, url: /^https:\/\/github\.com\//.test(x.html_url || "") ? x.html_url : "https://github.com/" + full + "/actions" }));
      return { full, runs };
    }));
    ctx.state.repos = repos;
    ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  relevantNow(ctx) { return view(ctx).running > 0; },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon(v.failing ? "x-circle" : "check-circle", { font: 17, label: v.failing ? "Failing" : "Passing" }), Text(v.loaded ? String(v.failing || v.green) : "–", { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("CI runs", { font: 15, weight: "semibold" }), Text(v.loaded ? v.verdict : "Not loaded yet", { font: 15, lineLimit: 1 }), Text(v.worst ? short(v.worst.full) + " " + LOOK[v.worst.last.s].word.toLowerCase() : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.loaded ? "CI: " + v.verdict.toLowerCase() : "CI runs"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx);
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const refreshAt = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: align }));
    const refresh = refreshAt("topTrailing");
    // The motif: a round status light, the result's icon cut in dark ink.
    const light = (s, d = 28) => ZStack({ width: d, height: d, label: LOOK[s].word }, Circle({ fill: LOOK[s].color, width: d, height: d }), Icon(LOOK[s].icon, { font: 17, weight: "bold", color: DARK }));
    const heroColor = v.failing ? CORAL : INK;
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("CI runs", 15, "regular", GRAY), t(v.loaded ? v.verdict : "Loading", font, "bold", heroColor, { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    // A row: light, repo over workflow and branch, age at the right. The whole row opens the run.
    const row = (x, h, size) => Link(x.last.url, HStack({ spacing: 12, height: h, ...LEFT },
      light(x.last.s, 28),
      VStack({ align: "leading", spacing: size > 13 ? 6 : 4, ...LEFT }, t(short(x.full), size, "semibold", INK), t(x.last.name + (x.last.branch ? " · " + x.last.branch : ""), size, "regular", GRAY)),
      t(ago(x.last.at, ctx.now), size, "regular", MUTED, { monospacedDigit: true, fixedSize: true })));
    const list = (title, h, size, n) => List({ id: "repos", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(title, 17, "semibold", INK, { minScale: 0.8, ...LEFT })), v.rows.map(x => row(x, h, size)));
    const empty = VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, Icon("git-branch", { font: 28, style: "duotone", color: GRAY, fill: LIME }), t(v.loaded ? "No runs yet" : "Checking repos", 17, "semibold", INK), t(count(REPOS.length, "repo") + " watched", 15, "regular", GRAY));
    // History: the last 8 runs of each repo, oldest at the left.
    // A pass is a tall lime bar, a run a middle sky one, a fail a short coral stub: the height tells them apart without color.
    const BAR = { pass: 24, run: 15, fail: 7, skip: 4 };
    const history = w => VStack({ align: "leading", spacing: 8, width: w, height: 28 + REPOS.length * 40, frameAlign: "top" }, t("Last 8 runs", 17, "semibold", INK),
      ...v.rows.map(x => HStack({ spacing: 12, height: 32, ...LEFT }, t(short(x.full), 15, "regular", GRAY, { width: 88, frameAlign: "leading" }),
        HStack({ spacing: 6, align: "bottom", height: 24, label: short(x.full) + ": " + x.runs.filter(r => r.s === "pass").length + " of " + x.runs.length + " passed" },
          Array.from({ length: 8 }, (_, i) => { const r = x.runs[7 - i]; return Capsule({ fill: r ? LOOK[r.s].color : { color: INK, opacity: 0.15 }, width: (w - 100 - 42) / 8, height: r ? BAR[r.s] : 4 }); })))));

    if (f === "small") {
      const lead = v.worst || v.rows[0];
      const leadRow = lead ? HStack({ spacing: 8, ...LEFT }, t(short(lead.full) + " " + LOOK[lead.last.s].word.toLowerCase(), 15, "regular", GRAY, { minScale: 0.8 })) : t(count(REPOS.length, "repo") + " watched", 15, "regular", GRAY);
      return VStack({ ...root, spacing: 0, align: "leading" }, hero(28), Spacer({ minLength: 4 }), leadRow, Spacer({ minLength: 8 }),
        HStack({ spacing: 6, ...LEFT, label: v.verdict }, REPOS.map((_, i) => (v.rows[i] ? light(v.rows[i].last.s, 26) : Circle({ fill: { color: INK, opacity: 0.15 }, width: 26, height: 26 })))));
    }
    if (!v.rows.length) return ZStack({ align: "topTrailing", ...root }, f === "medium" ? empty : VStack({ align: "leading", spacing: 16, ...FULL }, hero(34), empty), refresh);
    if (f === "medium") return ZStack({ align: "topTrailing", ...root, padding: { horizontal: 4, bottom: 4 } }, list(v.verdict, (H - 68) / 2, 13), refreshAt("trailing"));
    if (f === "extraWide") {
      const cw = (W - 40 - 32) / 2;
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL },
        VStack({ align: "leading", spacing: 24, width: cw, maxHeight: "infinity", frameAlign: "top" }, hero(34), history(cw)),
        VStack({ width: cw, maxHeight: "infinity" }, list(count(REPOS.length, "repo"), (H - 76) / 4, 15))), refresh);
    }
    // Large: the verdict on top, then the repos. Extra large adds each repo's last 8 runs.
    const xl = f === "extraLarge", histH = xl ? 28 + REPOS.length * 40 : 0, rest = H - 40 - 60 - 16 - (xl ? histH + 24 : 0) - 32 - 4;
    const size = xl ? 15 : 13, n = Math.max(1, Math.min(v.rows.length, Math.floor(rest / (size > 13 ? 56 : 48))));
    return ZStack({ align: "topTrailing", ...root }, VStack({ align: "leading", spacing: 16, ...FULL },
      HStack({ height: 60, ...LEFT }, hero(34)),
      xl ? history(W - 40) : null,
      VStack({ ...FULL }, list(count(REPOS.length, "repo"), rest / n, size))), refresh);
  },
};

// What each size reads: the repos with their last run, the worst one, and the verdict.
function view(ctx) {
  const rows = (ctx.state.repos || []).filter(x => x.runs && x.runs.length).map(x => ({ ...x, last: x.runs[0] }));
  const rank = { fail: 0, run: 1, skip: 2, pass: 3 };
  rows.sort((a, b) => rank[a.last.s] - rank[b.last.s] || b.last.at - a.last.at);
  const failing = rows.filter(x => x.last.s === "fail").length, running = rows.filter(x => x.last.s === "run").length, green = rows.filter(x => x.last.s === "pass").length;
  const verdict = !rows.length ? "No runs yet" : failing ? failing + " failing" : running ? running + " running" : green === rows.length ? "All " + green + " green" : green + " of " + rows.length + " green";
  return { loaded: ctx.state.at > 0, rows, failing, running, green, verdict, worst: rows.find(x => x.last.s !== "pass") };
}
