// Day Bento: today in four tiles. The date, the weather where you are (now, high and low), sunrise and sunset, and the temperature through the day.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", WELL = "#1C1E22", INK = "#F2F3F5", GRAY = "#F2F3F5B3", COBALT = "#2340E6", SKY = "#5BB8FF", AMBER = "#FFB547", WHITE = "#FFFFFF";
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);   // a line on a grid of 20 x 20
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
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
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const white = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const word = c => (c === 0 ? "Clear" : c === 1 ? "Fair" : c === 2 ? "Some clouds" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Flurries" : "Storms");
const skyOf = (c, day, size = 17) => skyGlyph(c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain", size, INK, AMBER, SKY, !day);
const deg = v => Math.round(v) + "°";

widget = {
  layout: 2,
  initialState: { w: null, place: "" },
  refreshMinutes: 30,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.place = ""; return; }
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2)
      + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset"
      + "&forecast_days=7&timezone=auto&timeformat=unixtime&temperature_unit=" + ctx.units.temperature);
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    ctx.state.w = { zone: d.timezone, at: ctx.now, temp: d.current.temperature_2m, code: d.current.weather_code,
      hours: d.hourly.time.map((t, i) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] === 1 })),
      days: d.daily.time.map((t, i) => ({ at: t * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i], rise: d.daily.sunrise[i] * 1000, set: d.daily.sunset[i] * 1000 })) };
    ctx.state.place = here.place?.city ?? here.place?.name ?? "";
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * 3600000, state: {} })); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Text(sayDay(v.day, ctx.locale, { weekday: "short" }), { font: 13, weight: "semibold" }), Text(v.w ? deg(v.temp) : String(partsOf(v.day).n), { font: 20, weight: "bold" })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(sayDay(v.day, ctx.locale, { weekday: "long", month: "short", day: "numeric" }), { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(v.w ? deg(v.temp) + " " + word(v.code) : "Weather soon", { font: 15, lineLimit: 1 }), Text(v.w ? "Sunset " + v.hour(v.today.set) : "", { font: 15, lineLimit: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(sayDay(v.day, ctx.locale) + (v.w ? " · " + deg(v.temp) : "")); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx), L = ctx.locale, w = v.w;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: SKY, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    const tile = (tw, th, bg, ...kids) => VStack({ align: "leading", spacing: 3, width: tw, height: th, padding: 12, background: bg, cornerRadius: 10 }, kids);
    const refresh = Button({ action: "refresh" }, Icon("arrow-clockwise", { font: 17, color: GRAY, width: 32, height: 32, label: "Refresh" }));
    const wait = (tw, th) => tile(tw, th, WELL, Icon("cloud-sun", { font: 28, color: SKY }), Spacer({ minLength: 0 }), t("Weather soon", 15, "semibold", INK), t("Needs your location", 13, "regular", GRAY));
    // The date tile: cobalt, with the day of the month large.
    const dateTile = (tw, th, big) => tile(tw, th, COBALT, t(sayDay(v.day, L, { weekday: "long" }), 15, "semibold", WHITE, { minScale: 0.8 }), Spacer({ minLength: 0 }),
      t(String(partsOf(v.day).n), big, "bold", WHITE, { accentable: true }), t(sayDay(v.day, L, { month: "long" }), 15, "regular", WHITE, { minScale: 0.8 }));
    const nowTile = (tw, th, big, corner = true) => !w ? wait(tw, th) : ZStack({ align: "topTrailing", width: tw, height: th },
      tile(tw, th, WELL, HStack({ spacing: 6 }, skyOf(v.code, v.isDay, 17), t(word(v.code), 15, "regular", GRAY, { maxWidth: tw - 24 - 23 - (corner ? 32 : 0), frameAlign: "leading" })), Spacer({ minLength: 0 }),
        HStack({ spacing: 10, align: "center" }, t(deg(v.temp), big, "bold", INK, { contentTransition: "numericText", monospacedDigit: true, accentable: true }),
          VStack({ align: "leading", spacing: 4 }, t("H " + deg(v.today.hi), 15, "semibold", INK, { monospacedDigit: true }), t("L " + deg(v.today.lo), 15, "regular", GRAY, { monospacedDigit: true }))),
        t(v.sunNext.what + " " + v.hour(v.sunNext.at), 15, "regular", GRAY)),
      corner ? HStack({ padding: { top: 4, trailing: 4 } }, refresh) : null);
    const sunTile = (tw, th) => !w ? wait(tw, th) : tile(tw, th, WELL, Icon("sun-horizon", { font: 17, color: AMBER }), Spacer({ minLength: 0 }),
      t(v.hour(v.sunNext.at), 20, "bold", INK), t(v.sunNext.what, 13, "regular", GRAY), t(v.light, 13, "regular", GRAY));
    // Through the day: the temperature for the next 12 hours, now marked.
    const hoursTile = (tw, th) => { if (!w) return wait(tw, th); const hs = v.next(12), lo = Math.min(...hs.map(h => h.temp)), hi = Math.max(...hs.map(h => h.temp));
      return tile(tw, th, WELL, HStack({ width: tw - 24 }, t("Next 12 hours", 15, "semibold", INK, LEFT), t(deg(lo) + " – " + deg(hi), 13, "regular", GRAY, { monospacedDigit: true })),
        Chart({ type: "line", data: hs.map(h => h.temp), color: SKY, smooth: true, lineWidth: 2.5, fill: { from: 0.3, to: 0 }, mark: { at: 0, dot: 8 }, xAxis: false, yAxis: false, domain: [lo - 2, hi + 1], maxWidth: "infinity", maxHeight: "infinity", label: "Temperature, next 12 hours" }),
        HStack({ width: tw - 24 }, [0, 4, 8, 11].map((i, k) => [k ? Spacer({ minLength: 0 }) : null, t(i ? v.hour(hs[i].at) : "Now", 13, "regular", GRAY, { monospacedDigit: true })]))); };
    const daysTile = (tw, th) => { if (!w) return wait(tw, th); const ds = w.days.filter(d => v.dayOfMs(d.at) > v.day).slice(0, 5), low = Math.min(...ds.map(d => d.lo)), high = Math.max(...ds.map(d => d.hi)), bar = tw - 24 - 48 - 30 - 36 - 36 - 32;
      return tile(tw, th, WELL, t("Next days", 15, "semibold", INK), Spacer({ minLength: 4 }), VStack({ spacing: 0, maxHeight: "infinity" }, ds.map(d => HStack({ spacing: 8, maxHeight: "infinity" },
        t(sayDay(v.dayOfMs(d.at), L, { weekday: "short" }), 15, "semibold", INK, { width: 48, frameAlign: "leading" }), HStack({ width: 30 }, skyOf(d.code, true, 17)),
        t(deg(d.lo), 15, "regular", GRAY, { width: 36, frameAlign: "trailing", monospacedDigit: true }),
        ZStack({ align: "leading", width: bar, height: 6 }, Capsule({ fill: { color: INK, opacity: 0.15 }, width: bar, height: 6 }), Capsule({ fill: { linear: [SKY, AMBER], from: "leading", to: "trailing" }, width: Math.max(6, (d.hi - d.lo) / Math.max(1, high - low) * bar), height: 6, offset: { x: (d.lo - low) / Math.max(1, high - low) * bar, y: 0 } })),
        t(deg(d.hi), 15, "semibold", INK, { width: 36, frameAlign: "trailing", monospacedDigit: true }))))); };

    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 }, t(sayDay(v.day, L, { weekday: "short", month: "short", day: "numeric" }), 15, "semibold", SKY),
      Spacer({ minLength: 0 }), w ? HStack({ spacing: 8 }, skyOf(v.code, v.isDay, 28), t(deg(v.temp), 34, "bold", INK, { accentable: true, contentTransition: "numericText" })) : Icon("cloud-sun", { font: 28, color: SKY }),
      VStack({ align: "leading", spacing: 6 }, t(w ? word(v.code) : "Weather soon", 15, "regular", GRAY), t(w ? v.sunNext.what + " " + v.hour(v.sunNext.at) : "Needs location", 13, "regular", GRAY, { minScale: 0.8 })));
    const G = 8, iw = W - 32, ih = H - 32;
    const placeTile = (tw, th) => !w ? wait(tw, th) : ZStack({ align: "topTrailing", width: tw, height: th }, tile(tw, th, WELL, Icon("map-pin", { font: 17, color: SKY }), Spacer({ minLength: 0 }),
      t(v.place || "Here", 20, "bold", INK, { minScale: 0.7 }), t(v.zoneWord, 13, "regular", GRAY)), HStack({ padding: { top: 4, trailing: 4 } }, refresh));
    if (f === "medium") { const a = 112;
      return HStack({ ...root, spacing: G, margin: -4 }, dateTile(a, ih, 34), nowTile(iw - a - G, ih, 34)); }
    if (f === "extraWide") { const cw = (iw - G) / 2, a = (cw - G) / 2, top = 150;
      return HStack({ ...root, spacing: G, margin: -4, align: "top" }, VStack({ spacing: G, width: cw }, HStack({ spacing: G }, dateTile(a, top, 48), nowTile(a, top, 34, false)), hoursTile(cw, ih - top - G)),
        VStack({ spacing: G, width: cw }, HStack({ spacing: G }, sunTile(a, top), placeTile(a, top)), daysTile(cw, ih - top - G))); }
    const xl = f === "extraLarge", a = (iw - G) / 2, top = 150, hrs = xl ? 150 : ih - top - G;
    return VStack({ ...root, spacing: G, margin: -4, align: "leading" }, HStack({ spacing: G }, dateTile(120, top, 48), nowTile(iw - 120 - G, top, 34)), hoursTile(iw, hrs),
      xl ? daysTile(iw, ih - top - hrs - 2 * G) : null);
  },
};

function view(ctx) {
  const w = ctx.state.w, zone = w?.zone ?? ctx.timeZone, day = dayOf(ctx.now, zone), is12 = ctx.units.hours === 12;
  const hour = ms => new Intl.DateTimeFormat(is12 ? ctx.locale : "en-GB", { ...(is12 ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), timeZone: zone }).format(new Date(ms)).replace(":00", is12 ? "" : ":00").replace(/\s/g, " ");
  const dayOfMs = ms => dayOf(ms, zone);
  if (!w) return { w, day, hour, dayOfMs };
  const at = w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0], fresh = ctx.now - at.at < 3600000;
  const today = w.days.find(d => dayOfMs(d.at) === day) ?? w.days[0], tomorrow = w.days.find(d => dayOfMs(d.at) === day + 1) ?? today;
  const sunNext = ctx.now < today.rise ? { at: today.rise, what: "Sunrise" } : ctx.now < today.set ? { at: today.set, what: "Sunset" } : { at: tomorrow.rise, what: "Sunrise" };
  const len = Math.round((today.set - today.rise) / 60000), left = Math.round((today.set - ctx.now) / 60000), hm = m => Math.floor(m / 60) + "h " + (m % 60) + "m";
  return { w, day, hour, dayOfMs, today, sunNext, temp: fresh ? at.temp : w.temp, code: fresh ? at.code : w.code, isDay: fresh ? at.day : true, place: ctx.state.place,
    light: left > 0 && ctx.now > today.rise ? hm(left) + " of light left" : hm(len) + " of daylight", next: n => w.hours.filter(h => h.at > ctx.now - 3600000).slice(0, n),
    zoneWord: new Intl.DateTimeFormat(ctx.locale, { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(ctx.now)).find(p => p.type === "timeZoneName")?.value ?? zone };
}
