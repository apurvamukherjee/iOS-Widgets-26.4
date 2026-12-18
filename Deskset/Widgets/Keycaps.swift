import AppIntents
import SwiftUI
import WidgetKit

struct KeycapsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Keycaps", provider: KeycapsProvider()) { entry in
            KeycapsView(entry: entry)
                .containerBackground(for: .widget) {
                    CardGround(fill: RadialGradient(
                        colors: [Color(hex: 0x16171E), .black], center: .center, startRadius: 0, endRadius: 170
                    ))
                }
        }
        .configurationDisplayName("Keycaps")
        .description("Today on four keys. Press the face to change your mood.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

enum Mood: String, CaseIterable {
    case good, okay, low, tired

    private static let key = "mood"

    static var current: Mood {
        get { Mood(rawValue: UserDefaults.standard.string(forKey: key) ?? "") ?? .good }
        set { UserDefaults.standard.set(newValue.rawValue, forKey: key) }
    }

    var next: Mood {
        let all = Mood.allCases
        let index = all.firstIndex(of: self) ?? 0
        return all[(index + 1) % all.count]
    }
}

struct NextMoodIntent: AppIntent {
    static let title: LocalizedStringResource = "Change mood"

    func perform() async throws -> some IntentResult {
        Mood.current = Mood.current.next
        return .result()
    }
}

struct KeycapsEntry: TimelineEntry {
    let date: Date
    let mood: Mood
}

struct KeycapsProvider: TimelineProvider {
    func placeholder(in context: Context) -> KeycapsEntry {
        KeycapsEntry(date: .now, mood: .good)
    }

    func getSnapshot(in context: Context, completion: @escaping (KeycapsEntry) -> Void) {
        completion(KeycapsEntry(date: .now, mood: .current))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<KeycapsEntry>) -> Void) {
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: .now)
        let days = (0..<3).compactMap { calendar.date(byAdding: .day, value: $0, to: today) }
        let mood = Mood.current
        completion(Timeline(entries: days.map { KeycapsEntry(date: $0, mood: mood) }, policy: .atEnd))
    }
}

struct KeycapsView: View {
    @Environment(\.widgetFamily) private var family
    let entry: KeycapsEntry

    var body: some View {
        GeometryReader { proxy in
            let columns: CGFloat = family == .systemMedium ? 4 : 2
            let size = (min(proxy.size.width, columns == 2 ? proxy.size.height : .infinity) - 26 - 5 * (columns - 1)) / columns
            Group {
                if family == .systemMedium {
                    HStack(spacing: 5) {
                        weekday(size)
                        day(size)
                        month(size)
                        mood(size)
                    }
                } else {
                    VStack(spacing: 5) {
                        HStack(spacing: 5) {
                            weekday(size)
                            day(size)
                        }
                        HStack(spacing: 5) {
                            month(size)
                            mood(size)
                        }
                    }
                }
            }
            .frame(width: proxy.size.width, height: proxy.size.height)
        }
    }

    private func weekday(_ size: CGFloat) -> some View {
        Keycap(tone: .white, size: size, rows: pixelRows(dateText(entry.date, "EEE")), spread: 0.72 / 17, spill: KeyTone.cobalt.faceBottom)
            .accessibilityLabel(dateText(entry.date, "EEEE"))
    }

    private func day(_ size: CGFloat) -> some View {
        Keycap(tone: .cobalt, size: size, rows: pixelRows(dateText(entry.date, "d")), spread: 0.52 / 11, showsStem: true)
            .accessibilityLabel(dateText(entry.date, "d"))
    }

    private func month(_ size: CGFloat) -> some View {
        Keycap(tone: .white, size: size, rows: pixelRows(dateText(entry.date, "MMM")), spread: 0.72 / 17, spill: KeyTone(mood: entry.mood).faceTop)
            .accessibilityLabel(dateText(entry.date, "MMMM"))
    }

    private func mood(_ size: CGFloat) -> some View {
        Button(intent: NextMoodIntent()) {
            Keycap(tone: KeyTone(mood: entry.mood), size: size, rows: pixelFace(entry.mood), spread: 0.62 / 11)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Mood: \(entry.mood.rawValue)")
    }
}

struct KeyTone {
    let faceTop, faceBottom, light, middle, dark, legend: Color

    static let white = KeyTone(
        faceTop: Color(hex: 0xCFD3DF), faceBottom: Color(hex: 0xF6F7FA),
        light: .white, middle: Color(hex: 0xAEB4C4), dark: Color(hex: 0x777E92), legend: Palette.onBright
    )
    static let cobalt = KeyTone(
        faceTop: Color(hex: 0x1530D8), faceBottom: Color(hex: 0x3F5CFF),
        light: Color(hex: 0x8FA2FF), middle: Color(hex: 0x172BC2), dark: Color(hex: 0x0B1672), legend: .white
    )
    static let lime = KeyTone(
        faceTop: Color(hex: 0x97E646), faceBottom: Color(hex: 0xC2FF82),
        light: Color(hex: 0xE6FFC6), middle: Color(hex: 0x74C42E), dark: Color(hex: 0x417A15), legend: Palette.onBright
    )
    static let orange = KeyTone(
        faceTop: Color(hex: 0xF5A02C), faceBottom: Color(hex: 0xFFBE5C),
        light: Color(hex: 0xFFE0AB), middle: Color(hex: 0xD9831A), dark: Color(hex: 0x8F4F08), legend: Palette.onBright
    )
    static let sky = KeyTone(
        faceTop: Color(hex: 0x69BDF2), faceBottom: Color(hex: 0x93D6FF),
        light: Color(hex: 0xD3EEFF), middle: Color(hex: 0x4A9FD6), dark: Color(hex: 0x246791), legend: Palette.onBright
    )
    static let lilac = KeyTone(
        faceTop: Color(hex: 0xA79BFA), faceBottom: Color(hex: 0xC5BCFF),
        light: Color(hex: 0xE8E4FF), middle: Color(hex: 0x8577E0), dark: Color(hex: 0x4F4397), legend: Palette.onBright
    )

    init(faceTop: Color, faceBottom: Color, light: Color, middle: Color, dark: Color, legend: Color) {
        self.faceTop = faceTop
        self.faceBottom = faceBottom
        self.light = light
        self.middle = middle
        self.dark = dark
        self.legend = legend
    }

    init(mood: Mood) {
        switch mood {
        case .good: self = .lime
        case .okay: self = .orange
        case .low: self = .sky
        case .tired: self = .lilac
        }
    }
}

struct Keycap: View {
    @Environment(\.isGlass) private var isGlass
    let tone: KeyTone
    let size: CGFloat
    let rows: [String]
    /// Size of one legend pixel, as a share of the key's face.
    let spread: CGFloat
    /// Light that the key on the right throws on this one.
    var spill: Color = .clear
    /// The switch that shows through a translucent key.
    var showsStem = false

    var body: some View {
        let face = size * 0.76
        let outer = RoundedRectangle(cornerRadius: size * 0.19, style: .continuous)
        let inner = RoundedRectangle(cornerRadius: size * 0.17, style: .continuous)

        ZStack(alignment: .topLeading) {
            if isGlass {
                outer.fill(LinearGradient(
                    colors: [.white.opacity(0.34), .white.opacity(0.1)], startPoint: .topTrailing, endPoint: .bottomLeading
                ))
            } else {
                outer.fill(skirt).shadow(color: tone.faceBottom.opacity(0.3), radius: size * 0.11)
                outer.fill(LinearGradient(
                    stops: [.init(color: spill.opacity(0), location: 0.76), .init(color: spill.opacity(0.5), location: 1)],
                    startPoint: .leading, endPoint: .trailing
                ))
            }

            ZStack {
                if isGlass {
                    inner.fill(LinearGradient(colors: [.white.opacity(0.1), .white.opacity(0.22)], startPoint: .top, endPoint: .bottom))
                    inner.strokeBorder(.white.opacity(0.28), lineWidth: 1)
                } else {
                    inner
                        .fill(LinearGradient(colors: [tone.faceTop, tone.faceBottom], startPoint: .top, endPoint: .bottom))
                        .shadow(color: .black.opacity(0.28), radius: size * 0.025)
                    if showsStem { SwitchStem().clipShape(inner) }
                    inner.strokeBorder(
                        LinearGradient(colors: [.white.opacity(0.4), .white.opacity(0)], startPoint: .top, endPoint: .center),
                        lineWidth: 1
                    )
                }
                PixelGlyph(rows: rows, pixel: face * spread)
                    .fill(isGlass ? Color.white : tone.legend)
                    .widgetAccentable()
            }
            .frame(width: face, height: face)
            .offset(x: size * 0.095, y: size * 0.07)
        }
        .frame(width: size, height: size)
        .contentShape(Rectangle())
    }

    /// Four sides lit from the top right, with a soft turn at each corner.
    private var skirt: AngularGradient {
        func stop(_ color: Color, _ degrees: Double) -> Gradient.Stop {
            Gradient.Stop(color: color, location: degrees / 360)
        }
        return AngularGradient(
            stops: [
                stop(tone.light, 0), stop(tone.light, 84),
                stop(tone.middle, 96), stop(tone.middle, 174),
                stop(tone.dark, 186), stop(tone.dark, 264),
                stop(tone.light, 276), stop(tone.light, 360)
            ],
            center: .center,
            startAngle: .degrees(-45),
            endAngle: .degrees(315)
        )
    }
}

struct SwitchStem: View {
    private let shade = Color(hex: 0x0A1AA8)

    var body: some View {
        GeometryReader { proxy in
            let side = proxy.size.width
            ZStack {
                Rectangle().fill(shade).frame(width: side * 0.11)
                Rectangle().fill(shade).frame(height: side * 0.11)
                Circle()
                    .fill(shade)
                    .overlay(Circle().strokeBorder(Color(hex: 0x7F95FF), lineWidth: 1))
                    .frame(width: side * 0.5, height: side * 0.5)
            }
            .frame(width: side, height: side)
        }
        .opacity(0.42)
    }
}
