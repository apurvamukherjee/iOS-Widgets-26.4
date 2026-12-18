// Tick: a clock inside a ring of minute ticks. The green tick walks round the bezel with the minutes.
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
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;

const GLASS = false;
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", GREEN = GLASS ? "#FFFFFF" : "#8FE04A";
const GROUND = GLASS ? { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] } : { linear: ["#1E1F24", "#0B0C0E"] };

// The clock in the iPhone's zone and 12 or 24 hour setting.
const clockOf = ctx => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ctx.now))) p[type] = +value;
  const h = p.hour % 24, m = p.minute, twelve = ctx.units?.hours === 12, hh = twelve ? (h % 12 || 12) : h;
  return { h, m, hour: twelve ? String(hh) : String(hh).padStart(2, "0"), min: String(m).padStart(2, "0") };
};
const partOfDay = h => (h >= 5 && h < 11 ? ["sun-horizon", "Morning"] : h >= 11 && h < 17 ? ["sun", "Afternoon"] : h >= 17 && h < 21 ? ["sun-horizon", "Evening"] : ["moon", "Night"]);

// A point on the bezel, s points along it from the top middle, clockwise, with its inward direction.
const along = (W, H, m, r, s) => {
  const w = W - 2 * m, h = H - 2 * m, arc = Math.PI * r / 2;
  const segs = [w / 2 - r, arc, h - 2 * r, arc, w - 2 * r, arc, h - 2 * r, arc, w / 2 - r];
  let x = W / 2, y = m, dir = 0;
  for (let i = 0; i < segs.length; i++) {
    const len = segs[i], isArc = i % 2 === 1;
    if (s <= len || i === segs.length - 1) {
      if (!isArc) return { x: x + Math.cos(dir) * s, y: y + Math.sin(dir) * s, nx: Math.cos(dir + Math.PI / 2), ny: Math.sin(dir + Math.PI / 2) };
      const cx = x + Math.cos(dir + Math.PI / 2) * r, cy = y + Math.sin(dir + Math.PI / 2) * r, a = dir + s / r + Math.PI / 2;
      return { x: cx - Math.cos(a) * r, y: cy - Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
    }
    s -= len;
    if (!isArc) { x += Math.cos(dir) * len; y += Math.sin(dir) * len; }
    else { const cx = x + Math.cos(dir + Math.PI / 2) * r, cy = y + Math.sin(dir + Math.PI / 2) * r; dir += Math.PI / 2; x = cx - Math.cos(dir + Math.PI / 2) * r; y = cy - Math.sin(dir + Math.PI / 2) * r; }
  }
};
const perimeter = (W, H, m, r) => 2 * (W - 2 * m - 2 * r) + 2 * (H - 2 * m - 2 * r) + 2 * Math.PI * r;
const r4 = v => Math.round(v * 1e4) / 1e4;
const ticks = (W, H, only) => {
  const m = 8, r = 18, L = perimeter(W, H, m, r), d = [];
  for (let i = 0; i < 60; i++) {
    if (only != null && i !== only) continue;
    const p = along(W, H, m, r, i * L / 60), len = only != null ? 12 : i % 5 === 0 ? 9 : 5;
    d.push(["M", r4(p.x / W), r4(p.y / H)], ["L", r4((p.x + p.nx * len) / W), r4((p.y + p.ny * len) / H)]);
  }
  return d;
};
const bezel = (W, H, minute) => [
  Path({ d: ticks(W, H), width: W, height: H, stroke: { color: INK, opacity: 0.32 }, lineWidth: 1.5, lineCap: "round" }),
  Path({ d: ticks(W, H, minute), width: W, height: H, stroke: GREEN, lineWidth: 3.5, lineCap: "round", accentable: true, shadow: { color: GREEN, radius: 5 }, label: "Minute " + minute }),
];

const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
const timeText = (s, font, o = {}) => t(s, font, "heavy", INK, { fontWidth: "expanded", contentTransition: "numericText", accentable: true, ...o });
// The three parts of the day as icons; the one we are in is lit.
const dayIcons = (h, font) => { const now = h >= 5 && h < 11 ? 0 : h >= 11 && h < 18 ? 1 : 2;
  return HStack({ spacing: font, label: ["Morning", "Afternoon", "Night"][now] }, [["sun-horizon", 0], ["sun", 1], ["moon", 2]].map(([n, i]) => Icon(n, { font, weight: i === now ? "bold" : "regular", style: i === now && i === 2 ? "fill" : undefined, color: i === now ? INK : MUTED }))); };

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 15,
  timeline(ctx) {
    const next = Math.floor(ctx.now / 60000) * 60000 + 60000;
    return Array.from({ length: 60 }, (_, i) => ({ at: next + i * 60000, state: {} }));
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, c = clockOf(ctx), today = dayOf(ctx.now, ctx.timeZone);
    const date = formatOf(ctx.locale, { timeZone: ctx.timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(ctx.now));
    const [icon, part] = partOfDay(c.h);
    const root = { fullBleed: true, padding: 0, containerBackground: GROUND, tint: GREEN, color: INK, ...FULL };
    const layer = (o, ...kids) => VStack({ padding: 20, ...FULL, ...o }, kids);
    const head = (o = {}) => HStack({ spacing: 6, ...o }, t(date, 15, "semibold", GRAY), Icon(icon, { font: 17, color: GRAY, label: part }));
    const caps = formatOf(ctx.locale, { timeZone: ctx.timeZone, weekday: "short", day: "numeric", month: "short" }).formatToParts(new Date(ctx.now)).filter(x => x.type !== "literal").map(x => x.value.replace(".", "")).join(" ");
    const hero = (font, o = {}, icons = true) => VStack({ spacing: 2, align: "center", ...o }, t(caps, 15, "semibold", GRAY, { textCase: "uppercase", tracking: 1.5 }), timeText(c.hour + ":" + c.min, font, { minScale: 0.8 }), icons ? dayIcons(c.h, 17) : null);

    if (f === "small")
      return ZStack(root, bezel(W, H, c.m), layer({ spacing: 0 }, hero(28)));
    const left = 24 * 60 - (c.h * 60 + c.m), hoursLeft = Math.floor(left / 60), minsLeft = left % 60;
    const hours = Array.from({ length: 24 }, (_, i) => (i < c.h ? 1 : i === c.h ? Math.max(0.3, c.m / 60) : 0));
    const lamps = (w, columns, o = {}) => Dots({ data: hours, columns, gap: 0.3, shape: "rounded", color: GREEN, empty: { color: INK, opacity: 0.14 }, today: c.h, width: w, label: c.h + " of 24 hours gone", ...o });
    if (f === "medium")
      return ZStack(root, bezel(W, H, c.m), layer({ spacing: 8 }, hero(48), lamps(W - 80, 24, { height: 8 })));

    // Large and up: the hours of today as lamps, the passed ones lit; extra large adds the weeks of the year.
    const yd = dayOfYear(today), yearLen = dayOfYear(dayAt(partsOf(today).year, 12, 31)), wk = Math.floor((yd - 1) / 7);
    const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const dayLabel = t(hoursLeft + " h " + minsLeft + " min left today", 15, "regular", GRAY, { ...LEFT, padding: { top: 20, bottom: 8 } });
    const yearLabel = (o = {}) => t("Day " + yd + " of " + yearLen + " · week " + (wk + 1), 15, "regular", GRAY, { ...LEFT, padding: { top: 20, bottom: 8 }, ...o });
    const weeks = (w, columns) => Dots({ data: Array.from({ length: 53 }, (_, i) => (i < wk ? 0.55 : i === wk ? 1 : 0)), columns, gap: 0.3, color: INK, empty: { color: INK, opacity: 0.12 }, today: wk, width: w, label: "Week " + (wk + 1) + " of the year" });

    if (f === "extraWide") {
      const col = (W - 40 - 32) / 2;
      return ZStack(root, bezel(W, H, c.m), HStack({ padding: 20, spacing: 32, align: "top", ...FULL },
        VStack({ align: "leading", spacing: 0, width: col, maxHeight: "infinity", frameAlign: "topLeading" }, hero(48, { maxWidth: "infinity" }, false), dayLabel, lamps(col * 0.8, 6)),
        VStack({ align: "leading", spacing: 0, width: col, maxHeight: "infinity", frameAlign: "topLeading" }, yearLabel({ padding: { bottom: 8 } }), weeks(col, 9))));
    }
    const w = W - 40;
    return ZStack(root, bezel(W, H, c.m), layer({ align: "leading", spacing: 0, frameAlign: "topLeading" },
      hero(48, { maxWidth: "infinity", padding: { top: 12 } }, f !== "extraLarge"), dayLabel, lamps(w, f === "extraLarge" ? 6 : 8), f === "extraLarge" ? yearLabel() : null, f === "extraLarge" ? weeks(w, 13) : null));
  },
};
