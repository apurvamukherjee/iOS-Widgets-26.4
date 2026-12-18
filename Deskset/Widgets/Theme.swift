import SwiftUI
import WidgetKit

enum Palette {
    static let ink = Color(hex: 0xF4F5F7)
    static let onBright = Color(hex: 0x101116)
    static let lime = Color(hex: 0xA6F25B)
    static let sky = Color(hex: 0x7CCBFA)
    static let green = Color(hex: 0x5CD267)
    static let coral = Color(hex: 0xFF6A55)
}

extension Color {
    init(hex: UInt32) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}

extension EnvironmentValues {
    /// True on a Clear or Tinted Home Screen or desktop. The system then swaps the ground for glass,
    /// turns all content white and keeps only its opacity, so views must not rely on colour or shadow.
    var isGlass: Bool { widgetRenderingMode != .fullColor }
}

/// The ground of the full-colour look: soft light from above and a thin lit edge.
struct CardGround<Fill: ShapeStyle>: View {
    let fill: Fill

    var body: some View {
        ZStack {
            Rectangle().fill(fill)
            ContainerRelativeShape()
                .strokeBorder(
                    LinearGradient(colors: [.white.opacity(0.2), .white.opacity(0.06)], startPoint: .top, endPoint: .bottom),
                    lineWidth: 0.7
                )
        }
    }
}

extension CardGround where Fill == LinearGradient {
    static var graphite: CardGround {
        CardGround(fill: .vertical(0x26262B, 0x131316))
    }
}

extension LinearGradient {
    static func vertical(_ top: UInt32, _ bottom: UInt32) -> LinearGradient {
        LinearGradient(colors: [Color(hex: top), Color(hex: bottom)], startPoint: .top, endPoint: .bottom)
    }
}

func twoDigits(_ value: Int) -> String {
    String(format: "%02d", value)
}

func clockTime(_ date: Date) -> String {
    let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
    return twoDigits(parts.hour ?? 0) + ":" + twoDigits(parts.minute ?? 0)
}

/// English names, because the keycap pixel font only has A-Z and 0-9.
func dateText(_ date: Date, _ format: String) -> String {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = format
    return formatter.string(from: date)
}

struct MinuteEntry: TimelineEntry {
    let date: Date
}

/// One entry per minute, an hour at a time, so the clocks stay exact on few reloads.
struct MinuteProvider: TimelineProvider {
    func placeholder(in context: Context) -> MinuteEntry {
        MinuteEntry(date: .now)
    }

    func getSnapshot(in context: Context, completion: @escaping (MinuteEntry) -> Void) {
        completion(MinuteEntry(date: .now))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<MinuteEntry>) -> Void) {
        let now = Date.now
        let start = Calendar.current.dateInterval(of: .minute, for: now)?.start ?? now
        let entries = (0..<60).map { MinuteEntry(date: start.addingTimeInterval(Double($0) * 60)) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}
