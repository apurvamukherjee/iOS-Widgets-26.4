// Command of the Day: one git, shell or Swift command each day on a terminal card, with what it does. Next shows another.
const TIPS = [
  ["git", "git switch -c feature", "Make a branch and switch to it"],
  ["git", "git restore --staged app.js", "Unstage a file, keep its changes"],
  ["git", "git commit --amend --no-edit", "Fold staged changes into the last commit"],
  ["git", "git log --oneline --graph", "Draw history as a compact graph"],
  ["git", "git stash push -m \"wip\"", "Shelve changes under a name"],
  ["git", "git stash pop", "Bring back the last stash"],
  ["git", "git bisect start", "Binary search for the commit that broke it"],
  ["git", "git reflog", "Find lost commits by where HEAD has been"],
  ["git", "git diff --staged", "Show what goes into the next commit"],
  ["git", "git blame -L 10,20 app.js", "Who last changed lines 10 to 20"],
  ["git", "git clean -n", "List the untracked files a clean would delete"],
  ["git", "git cherry-pick <sha>", "Copy one commit onto this branch"],
  ["git", "git worktree add ../fix", "Work on a new branch in a second folder"],
  ["git", "git rebase -i HEAD~3", "Reword, squash or drop the last 3 commits"],
  ["git", "git push --force-with-lease", "Force push only if nobody else pushed"],
  ["git", "git shortlog -sn", "Count commits by author"],
  ["git", "git grep \"TODO\"", "Search the tracked files"],
  ["git", "git log -S \"parseDate\"", "Find commits that add or drop a string"],
  ["git", "git switch -", "Jump back to the branch you were on"],
  ["shell", "cd -", "Go back to the folder you were in"],
  ["shell", "sudo !!", "Run the last command again with sudo"],
  ["shell", "lsof -i :3000", "See what is using port 3000"],
  ["shell", "du -sh * | sort -h", "Folder sizes, smallest to largest"],
  ["shell", "grep -rn \"TODO\" .", "Search files, with line numbers"],
  ["shell", "tail -f app.log", "Follow a log as it grows"],
  ["shell", "jq '.items[0]' data.json", "Pull one field out of a JSON file"],
  ["shell", "curl -sI example.com", "Show only the response headers"],
  ["shell", "python3 -m http.server", "Serve this folder on port 8000"],
  ["swift", "swift build -c release", "Build an optimized release"],
  ["swift", "xcrun simctl list devices", "List the iOS simulators you have"],
];
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = "#9BEA4E", SKY = "#5BB8FF";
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
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  layout: 2,
  initialState: { day: 0, shift: 0 },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    // Next moves on from today's tip; a new day starts again from that day's own.
    next(ctx) { const day = dayOf(ctx.now, ctx.timeZone); if (ctx.state.day !== day) { ctx.state.day = day; ctx.state.shift = 0; } ctx.state.shift = (ctx.state.shift + 1) % TIPS.length; },
    back(ctx) { const day = dayOf(ctx.now, ctx.timeZone); if (ctx.state.day === day && ctx.state.shift > 0) ctx.state.shift--; },
  },
  leftOut: { small: ["back"] },
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("terminal-window", { font: 17, label: "Command" }), Text(tip(ctx)[0], { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => { const [, cmd, what] = tip(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(cmd, { font: 13, weight: "semibold", design: "monospaced", lineLimit: 2 }), Text(tip(ctx)[0] === "git" ? "Git command" : "Command of the day", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => Text(tip(ctx)[1].slice(0, 24)),
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, [kind, cmd, what] = tip(ctx), i = index(ctx), shifted = shiftOf(ctx) > 0;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const nav = (icon, label, action, o = {}) => Button({ action }, Icon(icon, { label, font: 17, weight: "bold", color: INK, width: 40, height: 36, background: WELL, cornerRadius: 12, ...o }));
    const back = nav("arrow-left", "Back", "back", { hidden: !shifted }), next = nav("arrow-right", "Next", "next");
    // The motif: the prompt. A lime $ and the command in monospace, as in a terminal.
    const prompt = (font, lines) => HStack({ align: "top", spacing: 8, ...LEFT }, t("$", font, "bold", LIME, { design: "monospaced" }), t(cmd, font, "semibold", INK, { design: "monospaced", lineLimit: lines, ...LEFT }));
    const label = t(kind === "git" ? "Git command" : kind === "swift" ? "Swift command" : "Shell command", 15, "regular", GRAY);
    // Small: the command alone, with Next in the corner. What it does comes from medium on.
    if (f === "small") return ZStack({ ...root, align: "topTrailing" }, VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "topLeading" }, Icon("terminal-window", { font: 28, style: "duotone", color: INK, fill: LIME, label: "Command" }), Spacer({ minLength: 0 }), prompt(13, 4)),
      Button({ action: "next" }, Icon("arrow-right", { label: "Next", font: 17, weight: "bold", color: GRAY, width: 32, height: 32, frameAlign: "topTrailing" })));
    const controls = HStack({ spacing: 8 }, back, next);
    if (f === "medium") return VStack({ ...root, align: "leading", spacing: 0 }, HStack({ spacing: 8, height: 36, ...LEFT }, Icon("terminal-window", { font: 28, style: "duotone", color: INK, fill: LIME, label: "Terminal" }), label, Spacer(), controls), Spacer({ minLength: 6 }), prompt(20, 2), Spacer({ minLength: 4 }), t(what, 15, "regular", GRAY, { lineLimit: 1, minScale: 0.8, ...LEFT }));
    // Large: today's command on top, then the ones after it, so a tap shows the next.
    const more = (w, n, head = true) => VStack({ align: "leading", spacing: 0, width: w }, head ? t("Up next", 15, "semibold", INK, { height: 32, ...LEFT }) : null,
      ...Array.from({ length: n }, (_, k) => { const [, c, d] = TIPS[(i + 1 + k) % TIPS.length]; return VStack({ align: "leading", spacing: 4, height: 44, ...LEFT }, t(c, 13, "semibold", INK, { design: "monospaced", minScale: 0.8, ...LEFT }), t(d, 13, "regular", GRAY, LEFT)); }));
    const today = w => VStack({ align: "leading", spacing: 8, width: w }, HStack({ spacing: 8, ...LEFT }, label, Spacer(), controls), VStack({ height: 68, ...LEFT, frameAlign: "topLeading" }, prompt(17, 3)), t(what, 15, "regular", GRAY, { minScale: 0.8, ...LEFT }));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2; return HStack({ ...root, align: "top", spacing: 32 }, VStack({ width: cw, maxHeight: "infinity", frameAlign: "top" }, today(cw)), more(cw, 6)); }
    const xl = f === "extraLarge";
    return VStack({ ...root, align: "leading", spacing: 16, frameAlign: "top" }, today(W - 40), more(W - 40, xl ? 7 : 3, xl), Spacer({ minLength: 0 }));
  },
};

function shiftOf(ctx) { return ctx.state.day === dayOf(ctx.now, ctx.timeZone) ? ctx.state.shift : 0; }
function index(ctx) { const day = dayOf(ctx.now, ctx.timeZone); return (((day * 7) % TIPS.length) + shiftOf(ctx)) % TIPS.length; }
function tip(ctx) { return TIPS[index(ctx)]; }
