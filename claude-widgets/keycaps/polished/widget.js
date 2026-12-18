// Keycaps: the date as keys (weekday, day, month) and a mood key that you tap to log how today feels.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const GLASS = false;
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3";
const GROUND = GLASS ? { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] } : { linear: ["#1A1B1F", "#0B0C0E"] };
// A key's colors: its top face as a soft gradient, and the darker skirt that shows under it.
const CAP = GLASS
  ? { light: ["#6A6D75", "#4C4E55", "#26272B", "#FFFFFF"], blue: ["#6A6D75", "#4C4E55", "#26272B", "#FFFFFF"], empty: ["#55575E", "#3C3E44", "#202125", "#FFFFFF"] }
  : { light: ["#FFFFFF", "#D6D8DF", "#8E919C", "#17181B"], blue: ["#4F6BFF", "#2340E6", "#13238F", "#FFFFFF"], empty: ["#3A3C42", "#2B2D32", "#16171A", "#F2F3F5"] };
const MOODS = {
  great: { word: "Great", mouth: [["M", 0.24, 0.56], ["Q", 0.5, 0.92, 0.76, 0.56]], cap: GLASS ? CAP.light : ["#BDF27F", "#86D83A", "#3F7A12", "#16300A"] },
  okay: { word: "Okay", mouth: [["M", 0.28, 0.68], ["L", 0.72, 0.68]], cap: GLASS ? CAP.light : ["#FFE27A", "#F5C531", "#9A7404", "#3A2A00"] },
  low: { word: "Low", mouth: [["M", 0.26, 0.78], ["Q", 0.5, 0.5, 0.74, 0.78]], cap: GLASS ? CAP.light : ["#BCC8FF", "#8DA2FF", "#3E50B8", "#121C4A"] },
};
const ORDER = ["great", "okay", "low"];
const EMPTY_KEY = "#2A2C31";
// A smiley drawn as strokes: 2 eyes and the mood's mouth.
const face = (m, s, ink, label) => Path({ d: [["M", 0.34, 0.28], ["L", 0.34, 0.42], ["M", 0.66, 0.28], ["L", 0.66, 0.42], ...m.mouth], width: s, height: s, stroke: ink, lineWidth: Math.max(3, Math.round(s * 0.09)), lineCap: "round", privacy: true, label });

const setMood = (ctx, mood) => {
  const today = dayOf(ctx.now, ctx.timeZone), log = { ...(ctx.state.log || {}) };
  log[today] = mood;
  for (const k of Object.keys(log)) if (+k < today - 400) delete log[k];
  ctx.state.log = log;
};

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    async cycle(ctx) { const cur = (ctx.state.log || {})[dayOf(ctx.now, ctx.timeZone)]; setMood(ctx, ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length]); },
    async pick(ctx, args) { if (MOODS[args?.mood]) setMood(ctx, args.mood); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, log = ctx.state.log || {};
    const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today), mood = MOODS[log[today]];
    const wd = sayDay(today, ctx.locale, { weekday: "short" }), mon = sayDay(today, ctx.locale, { month: "short" });
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: GROUND, tint: "#9BEA4E", color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };

    // One key: a raised cap, its face lighter at the top, with a skirt that shows under it.
    const key = (w, h, cap, ...kids) => ZStack({ width: w, height: h, align: "top" },
      RoundedRectangle({ radius: 12, fill: cap[2], width: w, height: h }),
      ZStack({ width: w - 6, height: h - 9, offset: { x: 0, y: 2 } },
        RoundedRectangle({ radius: 10, fill: { linear: [cap[0], cap[1]], from: "top", to: "bottom" } }), kids));
    const label = (s, font, cap, o = {}) => t(s, font, "bold", cap[3], { design: "monospaced", textCase: "uppercase", minScale: 0.7, ...o });
    const dayFont = font => (font >= 28 ? 48 : 28);
    const dateKeys = (w, h, font) => [
      key(w, h, CAP.light, label(wd, font, CAP.light)),
      key(w, h, CAP.blue, label(p.n, dayFont(font), CAP.blue, { accentable: true })),
      key(w, h, CAP.light, label(mon, font, CAP.light)),
    ];
    const moodKey = (w, h, font) => Button({ action: "cycle", style: "plain" },
      key(w, h, mood ? mood.cap : CAP.empty, mood
        ? face(mood, Math.min(w, h) * 0.62, mood.cap[3], "Mood: " + mood.word + ". Change mood")
        : Icon("plus", { font: 28, weight: "bold", color: INK, label: "Log today's mood" })));
    const moodLine = mood ? "Feeling " + mood.word.toLowerCase() + " today" : "How is today going?";

    if (f === "small") {
      const k = (W - 40 - 8) / 2;
      const keys = dateKeys(k, k, 20);
      return VStack({ ...root, spacing: 8 }, HStack({ spacing: 8 }, keys[0], keys[1]), HStack({ spacing: 8 }, keys[2], moodKey(k, k, 34)));
    }
    if (f === "medium") {
      const k = (W - 40 - 24) / 4, h = H - 40 - 26;
      return VStack({ ...root, spacing: 8, align: "leading" }, HStack({ spacing: 8 }, dateKeys(k, h, 28), moodKey(k, h, 48)),
        t(moodLine, 15, "regular", GRAY, { privacy: !!mood, maxWidth: "infinity", frameAlign: "leading" }));
    }

    // Large and up: the keys, then the mood picker, then this week as small keys.
    const xl = f === "extraLarge" || f === "extraWide", colW = f === "extraWide" ? (W - 40 - 32) / 2 : W - 40;
    const k = (colW - 24) / 4;
    const picker = HStack({ spacing: 8, maxWidth: "infinity" }, ORDER.map(m => Button({ action: "pick", args: { mood: m }, style: "plain" },
      HStack({ spacing: 6, height: 44, maxWidth: "infinity", background: log[today] === m ? MOODS[m].cap[1] : { color: INK, opacity: 0.1 }, cornerRadius: 12 },
        face(MOODS[m], 20, log[today] === m ? MOODS[m].cap[3] : INK, log[today] === m ? "Chosen" : undefined),
        t(MOODS[m].word, 15, "semibold", log[today] === m ? MOODS[m].cap[3] : INK, { padding: { trailing: 4 } })))));
    const week = weekOf(today, 1), letters = weekdayLabels(ctx.locale, 1);
    const wk = (colW - 6 * 8) / 7;
    const logged = week.filter(d => log[d]).length;
    const weekRow = d7 => ZStack({ label: logged + " of 7 days logged this week" }, HStack({ spacing: 8 }, d7));
    const weekCells = week.map((d, i) => {
      const m = MOODS[log[d]], future = d > today;
      return VStack({ spacing: 4, width: wk },
        ZStack({ width: wk, height: wk }, RoundedRectangle({ radius: 10, fill: m ? m.cap[1] : future ? { color: INK, opacity: 0.06 } : EMPTY_KEY, border: d === today ? { color: INK, width: 2 } : undefined }),
          m ? face(m, wk * 0.6, m.cap[3], sayDay(d, ctx.locale, { weekday: "long" }) + ": " + m.word) : null),
        t(letters[i], 13, d === today ? "bold" : "regular", d === today ? INK : GRAY));
    });
    const kh = f === "extraLarge" ? k : f === "extraWide" ? k + 30 : k + 50;
    const head = VStack({ align: "leading", spacing: 8, width: colW },
      HStack({ spacing: 8 }, dateKeys(k, kh, 28), moodKey(k, kh, 48)),
      t(moodLine, 15, "regular", GRAY, { privacy: !!mood, padding: { top: 4 } }), picker);
    const weekBlock = VStack({ align: "leading", spacing: 8, width: colW },
      t("This week · " + logged + " of 7 logged", 15, "semibold", INK), weekRow(weekCells));

    // Extra large: the whole month as dots, each in its mood's color.
    const first = dayAt(p.year, p.month, 1), lead = (partsOf(first).weekday + 6) % 7, n = daysInMonth(p.year, p.month);
    const monthData = [...Array(lead).fill(null), ...daysFrom(first, n).map(d => (MOODS[log[d]] ? (GLASS ? [1, 0.7, 0.4][ORDER.indexOf(log[d])] : MOODS[log[d]].cap[1]) : 0))];
    const counts = ORDER.map(m => daysFrom(first, n).filter(d => log[d] === m).length);
    const monthBlock = VStack({ align: "leading", spacing: 8, width: colW },
      t(sayDay(today, ctx.locale, { month: "long" }) + " · " + ORDER.map((m, i) => counts[i] + " " + MOODS[m].word.toLowerCase()).join(", "), 15, "semibold", INK, { minScale: 0.8, privacy: true }),
      Dots({ data: monthData, columns: 7, gap: 0.35, shape: "rounded", empty: { color: INK, opacity: 0.12 }, today: lead + p.n - 1, width: colW, privacy: true, label: "Moods this month" }));

    if (f === "extraWide")
      return HStack({ ...root, spacing: 32, align: "top" }, VStack({ spacing: 20, align: "leading", maxHeight: "infinity", frameAlign: "top" }, head, weekBlock), monthBlock);
    return VStack({ ...root, spacing: 20, align: "leading", frameAlign: "top" }, head, weekBlock, xl ? monthBlock : null);
  },
};
