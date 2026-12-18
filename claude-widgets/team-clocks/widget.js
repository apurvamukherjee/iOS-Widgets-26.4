// Team Clocks: the time in 4 team cities, who is at work, and each city's working hours on a 24 hour strip with a now mark.
const CITIES = [
  { name: "Kolkata", short: "Kolkata", zone: "Asia/Kolkata" },
  { name: "London", short: "London", zone: "Europe/London" },
  { name: "New York", short: "NYC", zone: "America/New_York" },
  { name: "San Francisco", short: "SF", zone: "America/Los_Angeles" },
];
const WORK = [9, 18]; // working hours, local to each city
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const BG = "#0E0F11", INK = "#F2F3F5", GRAY = "#F2F3F5B3", MUTED = "#F2F3F58C", LIME = "#9BEA4E", SKY = "#5BB8FF";
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
// Minutes since that city's midnight, and its offset from UTC in minutes.
const clockIn = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value;
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); return { mins: p.hour * 60 + p.minute, offset: Math.round((asUtc - Math.floor(now / 60000) * 60000) / 60000) }; };
const stateOf = mins => (mins >= WORK[0] * 60 && mins < WORK[1] * 60 ? "work" : mins >= 22 * 60 || mins < 7 * 60 ? "sleep" : "off");
const WORDS = { work: "At work", off: "Off", sleep: "Asleep" };

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 360,
  // The strips and the words move on the hour; a picture each 30 minutes keeps the now mark close. The times themselves run live.
  timeline(ctx) { const step = 30 * 60000, first = Math.ceil(ctx.now / step) * step; return Array.from({ length: 26 }, (_, i) => ({ at: first + i * step + 1000, state: {} })); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("users", { font: 17, label: "At work" }), Text(String(v.atWork), { font: 20, weight: "bold" })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, ...v.rows.slice(1, 4).map(r => HStack({ spacing: 4, ...LEFT }, Text(r.short, { font: 15, weight: r === v.rows[1] ? "semibold" : "regular", lineLimit: 1, ...LEFT }), Text({ date: r.shown, style: "time" }, { font: 15 })))); },
    inline: ctx => { const v = view(ctx); return HStack(Text(v.rows[1].name + " "), Text({ date: v.rows[1].shown, style: "time" })); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, v = view(ctx);
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [BG, BG] }, tint: LIME, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    // A live clock in that city: the iPhone counts it, shifted by the gap between the zones.
    const time = (r, size, weight = "semibold") => Text({ date: r.shown, style: "time" }, { font: size, weight, color: INK, monospacedDigit: true, fixedSize: true });
    const status = (r, size) => HStack({ spacing: 4 }, Icon(r.state === "work" ? "briefcase" : r.state === "sleep" ? "moon" : "house", { font: 17, color: r.state === "work" ? LIME : MUTED, label: WORDS[r.state] }), t(WORDS[r.state], size, "regular", r.state === "work" && f !== "small" ? INK : GRAY));
    // The motif: 24 hours as a track, lime over the working hours, a white mark at now.
    const strip = (r, w, h = 8) => { const a = WORK[0] / 24 * w, b = WORK[1] / 24 * w, at = r.mins / 1440 * w;
      return ZStack({ align: "leading", width: w, height: h + 8, label: r.name + ": works " + WORK[0] + " to " + WORK[1] + ", " + WORDS[r.state] }, Capsule({ fill: { color: INK, opacity: 0.15 }, width: w, height: h }),
        Capsule({ fill: LIME, width: b - a, height: h, offset: { x: a, y: 0 } }), Capsule({ fill: INK, width: 3, height: h + 8, offset: { x: Math.min(w - 3, Math.max(0, at - 1.5)), y: 0 } })); };
    const you = v.rows[0];
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 4 }, t("Time in " + v.rows[1].name, 13, "regular", GRAY, LEFT),
      Text({ date: v.rows[1].shown, style: "time" }, { font: 28, weight: "bold", color: INK, monospacedDigit: true, minScale: 0.7, lineLimit: 1, accentable: true, ...LEFT }), status(v.rows[1], 15), Spacer({ minLength: 0 }), strip(v.rows[1], W - 40));
    const row = (r, w, pitch, withStrip) => VStack({ align: "leading", spacing: 6, height: pitch, width: w },
      HStack({ spacing: 8, ...LEFT }, t(r.name + (r === you ? " · you" : ""), 15, "semibold", INK, LEFT), status(r, 13), time(r, 15)), withStrip ? strip(r, w) : null);
    if (f === "medium") return VStack({ ...root, align: "leading", spacing: 0 }, v.rows.map(r => HStack({ spacing: 8, height: (H - 40) / 4, ...LEFT }, t(r.name, 15, r === you ? "semibold" : "regular", r === you ? INK : GRAY, LEFT), HStack({ width: 92, frameAlign: "leading" }, status(r, 13)), HStack({ width: 76, frameAlign: "trailing" }, time(r, 15)))));
    const head = VStack({ align: "leading", spacing: 2 }, t("Team at work now", 15, "regular", GRAY), t(v.atWork + " of " + v.rows.length, 34, "bold", INK, { accentable: true, contentTransition: "numericText" }));
    // Your hours that the whole team, or all but 1, has at work.
    const shared = (w, bh = 80) => { const slots = Array.from({ length: 24 }, (_, h) => CITIES.filter(c => { const m = ((h * 60 - you.offset + v.offsetOf(c)) % 1440 + 1440) % 1440; return stateOf(m) === "work"; }).length);
      const best = Math.max(...slots);
      return VStack({ align: "leading", spacing: 8, width: w }, t("Shared hours, your time", 15, "semibold", INK),
        ZStack({ label: "Most people at work at " + slots.map((n, h) => (n === best ? h + ":00" : null)).filter(Boolean).join(", ") }, HStack({ spacing: 3, align: "bottom", height: bh }, slots.map((n, h) => Capsule({ fill: n === best ? LIME : n ? { color: LIME, opacity: 0.35 } : { color: INK, opacity: 0.15 }, width: (w - 23 * 3) / 24, height: Math.max(6, n / CITIES.length * bh) })))),
        HStack({ ...LEFT }, t("0:00", 13, "regular", MUTED), Spacer(), t("12:00", 13, "regular", MUTED), Spacer(), t("23:00", 13, "regular", MUTED))); };
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, width: cw, maxHeight: "infinity", frameAlign: "top" }, head, shared(cw, 150)), VStack({ spacing: 8, width: cw, maxHeight: "infinity", frameAlign: "top" }, v.rows.map(r => row(r, cw, 72, true)))); }
    const xl = f === "extraLarge";
    return VStack({ ...root, align: "leading", spacing: 16, frameAlign: "top" }, head, VStack({ spacing: 4 }, v.rows.map(r => row(r, W - 40, xl ? 64 : 52, true))), xl ? shared(W - 40) : null, Spacer({ minLength: 0 }));
  },
};

function view(ctx) {
  const here = clockIn(ctx.now, ctx.timeZone).offset;
  const rows = CITIES.map(c => { const k = clockIn(ctx.now, c.zone); return { ...c, mins: k.mins, offset: k.offset, state: stateOf(k.mins), shown: ctx.now + (k.offset - here) * 60000 }; });
  return { rows, atWork: rows.filter(r => r.state === "work").length, offsetOf: c => clockIn(ctx.now, c.zone).offset };
}
