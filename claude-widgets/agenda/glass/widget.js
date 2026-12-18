// Agenda: today's events from Google Calendar like a departure board. Time chips lead the rows; large adds an hour rail with a now line.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000, TEN = 600000, HOUR = 3600000, EVERY = 30, LATE = (EVERY - 1) * 60000;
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
const iso = day => { const p = partsOf(day); return p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.n).padStart(2, "0") + "T00:00:00"; };

// Glass: frosted graphite, the next event on a white chip.
const BG = "#1C1D21", INK = "#F4F5F7", GRAY = "#F4F5F7B3", MUTED = "#F4F5F78C", AMBER = "#ECEDF0", AMBER_INK = "#17181B", WELL = "#33353B";
const EVENT = /^https:\/\/www\.google\.com\/calendar\/event\?/, safe = u => (typeof u === "string" && EVENT.test(u) && !/[\\\s]/.test(u) ? u : "");

// With no event Google leaves the list out. Another shape is a failure. Focus time, out of office and cancelled events are left out.
const rowsOf = ({ data: d }, zone, today) => {
  if (d && d.timeZone && d.events === undefined && !d.nextPageToken) return [];
  if (!d || !Array.isArray(d.events)) throw new Error("list_events gave another shape");
  return d.events.filter(e => e && e.status !== "cancelled" && /^default$/i.test(e.eventType || "default"))
    .map(e => {
      const all = !e.start?.dateTime && !!e.start?.date;
      return { id: String(e.id || ""), title: String(e.summary || "Busy").slice(0, 120), all, a: all ? 0 : Date.parse(e.start?.dateTime), b: all ? 0 : Date.parse(e.end?.dateTime), open: safe(e.htmlLink),
        on: all ? dayOf(e.start.date, zone) <= today && dayOf(e.end?.date || e.start.date, zone) > today : true };
    })
    .filter(e => e.on && (e.all || e.b > e.a)).sort((x, y) => x.a - y.a).slice(0, 30);
};
// The one under way stays. The next takes its place 10 min before it begins, but not in the first 10 min of the one under way.
const pick = (list, now) => { const timed = list.filter(e => !e.all), on = timed.findLast(e => e.a <= now && e.b > now), next = timed.find(e => e.a > now); return on && !(next && next.a - now <= TEN && now - on.a >= TEN) ? on : next; };

widget = {
  layout: 2,
  initialState: { events: [], at: 0 },
  refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const today = dayOf(ctx.now, ctx.timeZone);
    const r = await connector.call("list_events", { calendarId: "primary", startTime: iso(today), endTime: iso(today + 1), timeZone: ctx.timeZone, orderBy: "startTime", pageSize: 30 });
    ctx.state.events = rowsOf(r, ctx.timeZone, today);
    ctx.state.day = today;
    ctx.state.at = ctx.now;
  },
  timeline(ctx) {
    const at = (ctx.state.events || []).filter(e => !e.all && e.b > ctx.now).slice(0, 6).flatMap(e => [e.a - TEN, e.a, e.a + TEN, e.b]);
    return [...new Set([...at, new Date(ctx.now).setHours(24, 0, 1), ctx.loadError ? ctx.state.at + LATE + 1000 : 0])].filter(x => x > ctx.now).sort((x, y) => x - y).slice(0, 30).map(at => ({ at, state: {} }));
  },
  relevantNow(ctx) { return (ctx.state.events || []).some(e => !e.all && ctx.now >= e.a - TEN && ctx.now < e.b); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  lockScreen: {
    circular: ctx => { const it = pick(fresh(ctx), ctx.now); return VStack({ spacing: 0 }, Icon("calendar", { font: 17, label: "Next event" }), Text(it ? hm(ctx, it.a <= ctx.now ? it.b : it.a) : "Free", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const it = pick(fresh(ctx), ctx.now); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(it ? (it.a <= ctx.now ? "Now" : "Next at " + hm(ctx, it.a)) : "Agenda", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(it ? it.title : "Nothing more today", { font: 15, lineLimit: 2 })); },
    inline: ctx => { const it = pick(fresh(ctx), ctx.now); return Text(it ? hm(ctx, it.a) + " " + it.title : "Nothing more today", { lineLimit: 1 }); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, now = ctx.now, W = ctx.width, list = fresh(ctx), it = pick(list, now), today = dayOf(now, ctx.timeZone);
    const t = (str, font, weight, color, o = {}) => Text(String(str), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { mesh: ["#44464D", "#2A2C31", "#3A3C42", "#2C2E33", "#1D1E22", "#2E3035", "#383A40", "#222327", "#40424A"] }, tint: AMBER, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const P = { privacy: true }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const refresh = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: f === "medium" ? "trailing" : "topTrailing" }));
    const dayTitle = sayDay(today, ctx.locale, { weekday: "short", day: "numeric" });
    // The item that needs the person comes first: under way, then what is next, then all day, then what is over.
    const rows = [...list.filter(e => !e.all && e.b > now), ...list.filter(e => e.all), ...list.filter(e => !e.all && e.b <= now)];
    const left = list.filter(e => !e.all && e.b > now).length;
    const state = e => (e.all ? "All day" : e.b <= now ? "Done" : "Ends " + hm(ctx, e.b));
    // The chip holds the start time; the one under way says Now; the lead one is amber with a rim, so it shows on a tinted Home Screen too.
    const chipOf = (e, w, h, font) => {
      const lead = e === it, over = !e.all && e.b <= now, word = e.all ? "All day" : !over && e.a <= now ? "Now" : hm(ctx, e.a);
      return t(word, font, "bold", lead ? AMBER_INK : over ? MUTED : INK, { width: w, height: h, background: lead ? AMBER : WELL, cornerRadius: 10, textAlign: "center", border: lead ? { color: INK, width: 2 } : undefined });
    };
    const head = (word, font) => Header({ height: 32, padding: { trailing: f === "small" ? 0 : 32 } }, t(word, font, "semibold", INK, { ...LEFT, minScale: 0.8 }));
    const wrap = body => (f === "small" ? body : ZStack({ align: "topTrailing", ...FULL }, body, refresh));
    const count = left ? left + (left === 1 ? " event left" : " events left") : "Nothing more today";

    if (!rows.length) {
      const [big, note, icon] = ctx.loadError && now - s.at > LATE ? ["No events now", "Not loaded", "cloud-slash"] : !s.at ? ["Opening", "One moment", "calendar"] : ["All clear", "Nothing on today", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 2 }, HStack({ align: "top", maxWidth: "infinity" }, t(dayTitle, 17, "semibold", INK, LEFT), f === "small" ? null : refresh),
        Spacer(), Icon(icon, { font: 28, style: "duotone", color: AMBER, fill: WELL, label: note }), t(note, f === "small" ? 13 : 15, "regular", GRAY), t(big, f === "small" || f === "medium" ? 17 : 28, "bold", INK, { minScale: 0.8 }));
    }
    if (f === "small")
      return List({ ...root, id: "events", spacing: 0 }, head(dayTitle, 15),
        rows.map(e => VStack({ align: "leading", spacing: 4, height: ctx.height - 72, ...LEFT },
          chipOf(e, 80, 28, 15), t(e.title, 15, "semibold", INK, { ...P, lineLimit: 2 }), t(state(e), 13, "regular", GRAY, P))));

    // Board rows: a time chip, then the title in up to 2 lines.
    const rowH = f === "medium" ? (ctx.height - 72) / 2 : 48;
    const row = e => {
      const over = !e.all && e.b <= now, body = HStack({ spacing: 12, height: rowH, ...LEFT },
        chipOf(e, 80, 32, 15),
        t(e.title, f === "medium" ? 13 : 15, "semibold", over ? MUTED : INK, { ...P, ...LEFT, lineLimit: 2 }));
      return e.open ? Link(e.open, body) : body;
    };
    const board = List({ id: "events", spacing: 0 }, head(f === "medium" ? dayTitle + " · " + count : count, f === "medium" ? 15 : 17), rows.map(row));
    if (f === "medium") return VStack({ ...root, spacing: 0 }, wrap(board));

    // Large and up: the day and the next event, the hour rail, then the board.
    const colW = f === "extraWide" ? (W - 40 - 32) / 2 : W - 40;
    const from = Math.floor(now / HOUR) * HOUR - HOUR, span = 6 * HOUR, rail = railOf(ctx, list, it, from, span, colW, f === "extraLarge" ? 72 : 52);
    const top = VStack({ align: "leading", spacing: 6, width: colW },
      HStack({ spacing: 8 }, t(sayDay(today, ctx.locale, { weekday: "long", day: "numeric", month: "long" }), 17, "semibold", INK, { ...LEFT, minScale: 0.8 }), f === "extraWide" ? null : Spacer({ minLength: 32 })),
      f === "large" ? null : t(it ? (it.a <= now ? "Now: " : hm(ctx, it.a) + " · ") + it.title : "Nothing more today", 15, "regular", it ? AMBER : GRAY, { ...P, ...LEFT }),
      rail);
    if (f === "extraWide") return ZStack({ align: "topTrailing", ...FULL, ...root }, HStack({ spacing: 32, align: "top", ...FULL }, VStack({ width: colW, maxHeight: "infinity", frameAlign: "top" }, top, Spacer()), VStack({ width: colW, ...FULL }, board)), refresh);
    if (f === "extraLarge") {
      const busy = list.filter(e => !e.all).reduce((a, e) => a + (e.b - e.a), 0), free = list.filter(e => !e.all && e.b > now).length;
      return ZStack({ align: "topTrailing", ...root }, VStack({ spacing: 16, align: "leading", ...FULL },
        top, board,
        t(fmtDur(busy) + " booked · " + free + " to come · " + list.filter(e => e.all).length + " all day", 15, "semibold", GRAY, { ...P, ...LEFT })), refresh);
    }
    return ZStack({ align: "topTrailing", ...root }, VStack({ spacing: 16, align: "leading", ...FULL }, top, board), refresh);
  },
};

function fresh(ctx) { const today = dayOf(ctx.now, ctx.timeZone); return ctx.state.day === today ? ctx.state.events || [] : (ctx.state.events || []).filter(e => !e.all && dayOf(e.a, ctx.timeZone) === today); }
function hm(ctx, ms) { return formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms)); }
function fmtDur(ms) { const m = Math.round(ms / 60000); return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m"; }
// The hour rail: 6 hours from an hour ago, events as blocks in 2 lanes, a white line at now, hours under it.
function railOf(ctx, list, it, from, span, w, h) {
  const x = ms => Math.max(0, Math.min(1, (ms - from) / span)) * w, lanes = [[], []];
  const blocks = list.filter(e => !e.all && e.b > from && e.a < from + span).map(e => {
    const lane = lanes[0].some(o => o.a < e.b && o.b > e.a) ? 1 : 0; lanes[lane].push(e);
    const x0 = x(e.a), x1 = Math.max(x0 + 10, x(e.b)), bh = (h - 24 - 6) / 2;
    return RoundedRectangle({ radius: 6, fill: e === it ? AMBER : e.b <= ctx.now ? { color: INK, opacity: 0.25 } : { color: INK, opacity: 0.6 }, width: x1 - x0, height: bh, offset: { x: x0, y: lane * (bh + 6) }, privacy: true });
  });
  const hours = Array.from({ length: 6 }, (_, i) => Text(formatOf(ctx.locale, { hour: "numeric", hour12: ctx.units?.hours === 12, timeZone: ctx.timeZone }).format(new Date(from + i * HOUR)), { font: 13, color: MUTED, lineLimit: 1, fixedSize: true, offset: { x: Math.min(w - 24, i * w / 6), y: h - 18 } }));
  return ZStack({ align: "topLeading", width: w, height: h, label: "Hours of today with events" },
    Rectangle({ fill: { color: INK, opacity: 0.12 }, width: w, height: 1, offset: { x: 0, y: h - 22 } }),
    blocks, Rectangle({ fill: INK, width: 2, height: h - 22, offset: { x: x(ctx.now) - 1, y: 0 } }), hours);
}
