// GitHub streak: the days in a row with contributions, over the green contribution grid of recent weeks.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const USER = "apurvamukherjee";
const URL = "https://github-contributions-api.jogruber.de/v4/" + USER + "?y=last";
const PROFILE = "https://github.com/" + USER;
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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const fmtN = (n, locale) => new Intl.NumberFormat(locale, { notation: n >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);

const SEARCHES = [["commits", "commits?q=author:" + USER], ["prs", "issues?q=author:" + USER + "+type:pr"], ["issues", "issues?q=author:" + USER + "+type:issue"], ["reviews", "issues?q=reviewed-by:" + USER + "+type:pr"]];
const GLASS = false;
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = GLASS ? "#FFFFFF" : "#4FD15C", WELL = "#1C1E22";
const GROUND = GLASS ? { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] } : { linear: ["#1C1D22", "#0B0C0E"] };

widget = {
  layout: 2,
  initialState: { from: 0, counts: [], levels: [], total: 0, at: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(URL);
    if (!r.ok) throw new Error("HTTP " + r.status + " for contributions: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    if (!d || !Array.isArray(d.contributions)) throw new Error("contributions gave another shape");
    const rows = d.contributions.filter(x => x && typeof x.date === "string").map(x => ({ day: dayOf(x.date, "UTC"), c: Math.max(0, +x.count || 0), l: Math.max(0, Math.min(4, +x.level || 0)) })).filter(x => !isNaN(x.day)).sort((a, b) => a.day - b.day);
    if (!rows.length) throw new Error("contributions were empty");
    const from = rows[0].day, counts = [], levels = [];
    for (const x of rows) { counts[x.day - from] = x.c; levels[x.day - from] = x.l; }
    Object.assign(ctx.state, { from, counts: Array.from(counts, v => v || 0), levels: Array.from(levels, v => v || 0), total: +d.total?.lastYear || counts.reduce((a, b) => a + (b || 0), 0), at: ctx.now });
    // The radar: public totals from GitHub's search. One that fails keeps its last value.
    const totals = await Promise.all(SEARCHES.map(async ([key, path]) => {
      const res = await fetch("https://api.github.com/search/" + path + "&per_page=1", { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error("HTTP " + res.status + " for search " + key + ": " + (await res.text()).slice(0, 200));
      const j = await res.json();
      return [key, typeof j?.total_count === "number" ? j.total_count : null];
    }));
    ctx.state.radar = { ...(ctx.state.radar || {}), ...Object.fromEntries(totals.filter(([, n]) => n !== null)) };
  },
  timeline(ctx) { const d = new Date(ctx.now); return [1, 2].map(i => ({ at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime() + 1000, state: {} })); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("fire", { font: 17, label: "Streak" }), Text(v.loaded ? String(v.run) : "–", { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("GitHub streak", { font: 15, weight: "semibold" }), Text(v.loaded ? count(v.run, "day") : "Not loaded yet", { font: 15, lineLimit: 1 }), Text(v.loaded ? v.today + " today" : "", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.loaded ? "GitHub streak " + count(v.run, "day") : "GitHub streak"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, v = view(ctx);
    const t = (str, font, weight, color, o = {}) => Text(String(str), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: GROUND, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const refresh = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "topTrailing" }));
    const heroText = v.loaded ? count(v.run, "day") : "– days";
    const heroBody = font => VStack({ align: "leading", spacing: 2 }, t("GitHub streak", 15, "regular", GRAY), t(heroText, font, "bold", INK, { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    const hero = (font = 34) => (f === "small" ? heroBody(font) : Link(PROFILE, heroBody(font)));
    const sub = v.loaded ? (v.today ? v.today + " today" : "None yet today") : "Loading";
    // The grid: weeks as columns, Sunday on top, lit by GitHub's 4 levels.
    const grid = (weeks, w, h) => {
      const first = weekOf(v.day, 0)[0] - (weeks - 1) * 7;
      const data = daysFrom(first, weeks * 7).map(d => (d > v.day ? null : v.levelOn(d) / 4));
      return Dots({ data, rows: 7, gap: 0.3, shape: "rounded", color: LIME, empty: { color: INK, opacity: 0.12 }, today: v.day - first, width: w, height: h, label: count(v.run, "day") + " streak, " + v.week + " contributions this week" });
    };
    const stat = (label, value) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(label, 15, "regular", GRAY), t(value, 20, "bold", INK));

    if (f === "small") {
      const w = W - 40, last7 = daysFrom(v.day - 6, 7).map(d => v.levelOn(d) / 4);
      return VStack({ ...root, spacing: 0, align: "leading" }, hero(), t(sub, 15, "regular", GRAY, { padding: { top: 2 } }), Spacer({ minLength: 8 }),
        Dots({ data: last7, columns: 7, gap: 0.3, shape: "rounded", color: LIME, empty: { color: INK, opacity: 0.12 }, today: 6, width: w, height: w / 8.8, label: "Last 7 days" }));
    }
    if (f === "medium") {
      // The streak over the grid at the left, the radar of commits, PRs, issues and reviews at the right.
      const H = ctx.height - 40, leftW = 150, head = 34, gh = H - head - 6, cell = gh / (7 + 6 * 0.3), weeks = Math.floor((leftW + cell * 0.3) / (cell * 1.3));
      return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 12, align: "top", ...FULL },
        VStack({ align: "leading", spacing: 6, width: leftW, maxHeight: "infinity", frameAlign: "topLeading" },
          HStack({ spacing: 6, align: "baseline", height: head }, Link(PROFILE, HStack({ spacing: 6, align: "baseline" }, t(v.loaded ? String(v.run) : "–", 28, "bold", INK, { contentTransition: "numericText", accentable: true }), t("day streak", 15, "regular", GRAY)))),
          grid(weeks, weeks * cell + (weeks - 1) * cell * 0.3, gh)),
        radar(W - 40 - leftW - 12 - 30, H, ctx.state.radar || {}, ctx.locale, true)), refresh);
    }
    // Large and up: the hero, the grid, then the numbers; extra large adds the months as bars.
    const colW = f === "extraWide" ? (W - 40 - 32) / 2 : W - 40;
    // Row 2: the grid at the left, the radar of commits, reviews, issues and PRs at the right.
    const rowH = 150, cell = rowH / (7 + 6 * 0.3), weeks = 7, gridW = weeks * cell + (weeks - 1) * cell * 0.3;
    const stats = HStack({ spacing: 16 }, stat("This week", fmtN(v.week, ctx.locale)), stat("Best streak", count(v.best, "day")), stat("Last year", fmtN(v.total, ctx.locale)));
    const top = VStack({ align: "leading", spacing: 12, width: colW },
      HStack({ spacing: 8, align: "top" }, hero(), Spacer({ minLength: 32 })),
      HStack({ spacing: 12, align: "center" }, grid(weeks, gridW, rowH), radar(colW - gridW - 12, rowH, ctx.state.radar || {}, ctx.locale)), stats);
    const months = Array.from({ length: 6 }, (_, i) => { const p = partsOf(v.day), m = (p.month - 1 - (5 - i) + 12) % 12, y = p.year - (p.month - 1 - (5 - i) < 0 ? 1 : 0); const a = dayAt(y, m + 1, 1), b = dayAt(y, m + 2, 1); let n = 0; for (let d = a; d < b && d <= v.day; d++) n += v.countOn(d); return { label: sayDay(a, ctx.locale, { month: "short" }), n }; });
    const most = Math.max(1, ...months.map(m => m.n)), bh = f === "extraWide" ? 200 : 96, bw = (colW - 5 * 12) / 6;
    const monthBlock = VStack({ align: "leading", spacing: 8, width: colW },
      t("By month", 15, "semibold", INK),
      ZStack({ label: months.map(m => m.label + " " + m.n).join(", ") }, HStack({ spacing: 12, align: "bottom" }, months.map((m, i) => VStack({ spacing: 4, width: bw },
        t(fmtN(m.n, ctx.locale), 13, i === 5 ? "bold" : "regular", i === 5 ? INK : GRAY),
        ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: m.n > 0 ? (i === 5 ? LIME : { color: LIME, opacity: 0.55 }) : { color: INK, opacity: 0.25 }, width: Math.min(bw, 22), height: Math.max(Math.min(bw, 22), m.n / most * bh) })),
        t(m.label, 13, i === 5 ? "bold" : "regular", i === 5 ? INK : GRAY))))));
    if (f === "extraWide") return ZStack({ align: "topTrailing", ...root }, HStack({ spacing: 32, align: "top", ...FULL }, top, monthBlock), refresh);
    return ZStack({ align: "topTrailing", ...root }, VStack({ spacing: 24, align: "leading", ...FULL, frameAlign: "top" }, top, f === "extraLarge" ? monthBlock : null), refresh);
  },
};

// The radar: 4 axes on a log scale (10,000 at the rim), labels at the ends, the side ones turned like the Deskset mock-up.
function radar(w, h, r, locale, tight) {
  const side = tight ? 24 : 20, d = Math.max(40, Math.min(w - 2 * side - 4, h - 2 * 18 - 8)), INK15 = { color: INK, opacity: 0.15 };
  const k = v => (v == null ? 0.02 : Math.max(0.02, Math.min(1, Math.log10(1 + v) / 4)) * 0.5), q = x => Math.round(x * 1e4) / 1e4;
  const c = k(r.commits), rv = k(r.reviews), is = k(r.issues), pr = k(r.prs);
  const shape = [["M", 0.5, q(0.5 - c)], ["L", q(0.5 + rv), 0.5], ["L", 0.5, q(0.5 + is)], ["L", q(0.5 - pr), 0.5], ["Z"]];
  const say = (v, word) => (v == null ? "– " : (tight && v >= 1000 ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v) : fmtN(v, locale)) + " ") + word;
  const lab = (s, o) => Text(s, { font: 13, weight: "semibold", color: GRAY, lineLimit: 1, fixedSize: true, ...o });
  return ZStack({ width: w, height: h, label: [say(r.commits, "commits"), say(r.prs, "pull requests"), say(r.issues, "issues"), say(r.reviews, "reviews")].join(", ") },
    Circle({ stroke: INK15, lineWidth: 1, width: d, height: d }), Circle({ stroke: INK15, lineWidth: 1, width: d / 2, height: d / 2 }),
    Path({ d: [["M", 0.5, 0], ["L", 0.5, 1], ["M", 0, 0.5], ["L", 1, 0.5]], width: d, height: d, stroke: INK15, lineWidth: 1 }),
    Path({ d: shape, width: d, height: d, fill: { color: LIME, opacity: 0.3 } }),
    Path({ d: shape, width: d, height: d, stroke: LIME, lineWidth: 2, accentable: true }),
    lab(say(r.commits, "commits"), { offset: { x: 0, y: -(d / 2 + 11) } }), lab(say(r.issues, "issues"), { offset: { x: 0, y: d / 2 + 11 } }),
    // Medium has no room for turned words: the side axes show an icon over the number.
    tight ? VStack({ spacing: 0, offset: { x: -(d / 2 + 14), y: 0 } }, Icon("git-pull-request", { font: 17, color: GRAY }), lab(r.prs == null ? "–" : fmtN(r.prs, locale))) : lab(say(r.prs, "PRs"), { rotation: -90, offset: { x: -(d / 2 + 12), y: 0 } }),
    tight ? VStack({ spacing: 0, offset: { x: d / 2 + 14, y: 0 } }, Icon("eye", { font: 17, color: GRAY }), lab(r.reviews == null ? "–" : fmtN(r.reviews, locale))) : lab(say(r.reviews, "reviews"), { rotation: 90, offset: { x: d / 2 + 12, y: 0 } }));
}

// What each size reads: today, the streak, the best run, this week.
function view(ctx) {
  const s = ctx.state, day = dayOf(ctx.now, ctx.timeZone), loaded = s.counts && s.counts.length > 0;
  const countOn = d => (loaded ? s.counts[d - s.from] || 0 : 0), levelOn = d => (loaded ? s.levels[d - s.from] || 0 : 0);
  // Today with nothing yet keeps the streak open.
  const markOf = d => (d === day && !countOn(d) ? undefined : countOn(d) > 0);
  const run = loaded ? streak(markOf, day) : 0, best = loaded ? Math.max(run, bestStreak(markOf, s.from, day)) : 0;
  const week = weekOf(day, 0).filter(d => d <= day).reduce((a, d) => a + countOn(d), 0);
  return { day, loaded, countOn, levelOn, run, best, week, today: countOn(day), total: s.total || 0 };
}
