// Deadlines: what is due, nearest first, with the days left on each and a 30 day ruler of flags. Tell Claude a new deadline in chat.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#24262B", INK = "#F2F3F5", GRAY = "#F2F3F5B3", CORAL = "#FF6A55", AMBER = "#FFB547", LIME = "#9BEA4E";
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);                                        // calendar days: 0 is today, 1 is tomorrow, below 0 is past
const sayIn = n => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago");
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };   // a birthday, a holiday: today counts. Feb 29 waits for a leap year. Feb 30: undefined
const nextWeekday = (weekday, now, zone) => { const today = dayOf(now, zone); return today + (weekday - partsOf(today).weekday + 7) % 7; };   // today counts
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  layout: 2,
  initialState: { items: [] },
  refreshMinutes: 720,
  async load(ctx) { const d = storage.get("data", null);
    ctx.state.items = (d?.items ?? []).filter(i => i && i.name && i.due).slice(0, 30).map(i => ({ name: String(i.name), due: String(i.due).slice(0, 10) })); },
  timeline(ctx) { return midnights(ctx.now); },
  lockScreen: {
    circular: ctx => { const v = view(ctx), n = v.next; return VStack({ spacing: 0 }, Icon("flag", { font: 17 }), Text(n ? (n.left < 0 ? "Late" : String(n.left)) : "–", { font: 20, weight: "bold" })); },
    rectangular: ctx => { const v = view(ctx), n = v.next; return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Deadline", { font: 15, weight: "semibold" }), Text(n ? n.name : "None set", { font: 15, lineLimit: 1 }), Text(n ? v.say(n) : "Tell Claude one", { font: 15, lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx), n = v.next; return Text(n ? "Due " + v.say(n) : "No deadlines"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale, n = v.next;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: CORAL, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    // A deadline's state: late or 3 days or less is coral with a warning, a week or less amber, later is calm.
    const tone = i => (i.left <= 3 ? CORAL : i.left <= 7 ? AMBER : GRAY);
    const tag = (i, size = 13) => HStack({ spacing: 4 }, Icon(i.left < 0 ? "warning" : i.left <= 3 ? "warning-circle" : "flag", { font: 17, color: tone(i) }),
      t(i.left < 0 ? -i.left + "d late" : i.left === 0 ? "Today" : i.left + "d", size, "semibold", tone(i), { monospacedDigit: true }));
    const row = (h, one) => i => one ? HStack({ spacing: 12, height: h, maxWidth: "infinity" }, t(i.name, 15, "semibold", INK, LEFT), t(sayDay(i.day, L, { month: "short", day: "numeric" }), 15, "regular", GRAY), HStack({ width: 84 }, Spacer({ minLength: 0 }), tag(i)))
      : HStack({ spacing: 12, height: h, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 4, ...LEFT }, t(i.name, 13, "semibold", INK), t(sayDay(i.day, L), 13, "regular", GRAY)), tag(i));
    const list = (title, h, one) => List({ id: "due", spacing: 0 }, Header({ height: 32 }, t(title, 15, "semibold", INK, { minScale: 0.8, ...LEFT })), v.items.map(row(h, one)));
    const none = VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "leading" }, Spacer({ minLength: 0 }), Icon("flag", { font: 28, color: LIME }), t("No deadlines", 15, "semibold", INK), t("Tell Claude one", 13, "regular", GRAY));
    const hero = font => n ? VStack({ align: "leading", spacing: 2 }, t("Next deadline", 15, "regular", GRAY),
      t(n.left < 0 ? count(-n.left, "day") + " late" : n.left === 0 ? "Due today" : count(n.left, "day"), font, "bold", n.left <= 3 ? CORAL : INK, { accentable: true, minScale: 0.8 }), t(n.name, 15, "semibold", INK)) : null;
    // The motif: a 30 day ruler, today at the left, a flag at each deadline.
    const ruler = (w, marks = true) => { const span = 30, x = d => Math.min(1, Math.max(0, d / span)) * (w - 12), soon = v.items.filter(i => i.left >= 0 && i.left <= span);
      return VStack({ align: "leading", spacing: 4, width: w, label: "Deadlines in the next 30 days" },
        ZStack({ align: "bottomLeading", width: w, height: 32 }, Capsule({ fill: { color: INK, opacity: 0.18 }, width: w, height: 4 }),
          daysFrom(0, 5).map(k => Capsule({ fill: { color: INK, opacity: 0.35 }, width: 2, height: 4, offset: { x: x(k * 7) + 5, y: 0 } })),
          soon.map(i => Icon("flag", { font: 17, style: "fill", color: tone(i) === GRAY ? LIME : tone(i), offset: { x: x(i.left), y: -8 } }))),
        !marks ? null : HStack({ width: w }, t("Today", 13, "regular", GRAY), Spacer({ minLength: 0 }), t("2 weeks", 13, "regular", GRAY), Spacer({ minLength: 0 }), t("30 days", 13, "regular", GRAY))); };

    if (!v.items.length) return VStack({ ...root, align: "leading" }, t("Deadlines", 15, "semibold", GRAY), none);
    if (f === "small") return VStack({ ...root, spacing: 0, align: "leading", padding: { horizontal: 4, bottom: 4 } },
      List({ id: "due", spacing: 0 }, Header({ height: 32 }, t(String(v.items.length) + " due", 15, "semibold", INK, { minScale: 0.8, ...LEFT })),
        v.items.map(i => VStack({ align: "leading", spacing: 6, height: (H - 32 - 32 - 8), maxWidth: "infinity" }, t(i.name, 17, "bold", INK, { lineLimit: 3 }), Spacer({ minLength: 0 }), tag(i, 15)))));
    if (f === "medium") return VStack({ ...root, spacing: 0, margin: { vertical: -4 } }, list(count(v.items.length, "deadline"), (H - 32 - 32) / 2, false));
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity" }, hero(34), Spacer({ minLength: 0 }), ruler(cw)),
        VStack({ width: cw, maxHeight: "infinity", margin: { vertical: -4 } }, list("All deadlines", 52, false))); }
    const xl = f === "extraLarge", wide = n ? HStack({ spacing: 12, width: W - 40 }, t(n.left < 0 ? -n.left + "d late" : n.left === 0 ? "Today" : count(n.left, "day"), 34, "bold", n.left <= 3 ? CORAL : INK, { accentable: true }),
      VStack({ align: "leading", spacing: 6, ...LEFT }, t("Next deadline", 15, "regular", GRAY), t(n.name, 15, "semibold", INK, { minScale: 0.8 }))) : null;
    return VStack({ ...root, align: "leading", spacing: xl ? 16 : 12 }, xl ? hero(48) : wide, ruler(W - 40, xl), VStack({ ...FULL, margin: { bottom: -4 } }, list("All deadlines", 48, false)));
  },
};

function view(ctx) {
  const today = dayOf(ctx.now, ctx.timeZone);
  const items = (ctx.state.items || []).map(i => ({ ...i, day: dayOf(i.due, ctx.timeZone) })).filter(i => !isNaN(i.day)).map(i => ({ ...i, left: i.day - today }));
  // Late by a week or more goes last; the rest by date.
  items.sort((a, b) => (a.left < -7) - (b.left < -7) || a.day - b.day);
  return { items, next: items.find(i => i.left >= -7) ?? items[0], say: i => (i.left < 0 ? -i.left + "d late" : i.left === 0 ? "today" : "in " + count(i.left, "day")) };
}
