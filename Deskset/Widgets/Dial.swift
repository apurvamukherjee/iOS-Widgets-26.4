import SwiftUI
import WidgetKit

struct DialWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Dial", provider: MinuteProvider()) { entry in
            DialView(date: entry.date)
                .containerBackground(for: .widget) { DialGround() }
        }
        .configurationDisplayName("Dial")
        .description("An analog clock with numerals that run off the edge.")
        .supportedFamilies([.systemSmall, .systemLarge])
        .contentMarginsDisabled()
    }
}

struct DialGround: View {
    var body: some View {
        GeometryReader { proxy in
            CardGround(fill: RadialGradient(
                stops: [
                    .init(color: Color(hex: 0x3F5BFF), location: 0),
                    .init(color: Color(hex: 0x1E36EE), location: 0.55),
                    .init(color: Color(hex: 0x0B1795), location: 1)
                ],
                center: UnitPoint(x: 0.5, y: 0.46),
                startRadius: 0,
                endRadius: proxy.size.width * 0.75
            ))
        }
    }
}

struct DialView: View {
    @Environment(\.isGlass) private var isGlass
    let date: Date

    var body: some View {
        let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
        let minute = Double(parts.minute ?? 0)
        let hour = Double((parts.hour ?? 0) % 12) + minute / 60

        GeometryReader { proxy in
            let unit = min(proxy.size.width, proxy.size.height) / 100
            ZStack {
                numerals(unit)
                minuteHand(unit)
                    .rotationEffect(.degrees(minute * 6))
                    .shadow(color: shade, radius: 1.5 * unit, y: 1.6 * unit)
                hourHand(unit)
                    .rotationEffect(.degrees(hour * 30))
                    .shadow(color: shade, radius: 1.5 * unit, y: 1.6 * unit)
                if !isGlass {
                    Circle().fill(Palette.onBright).frame(width: 3.8 * unit, height: 3.8 * unit)
                }
            }
            .frame(width: proxy.size.width, height: proxy.size.height)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(clockTime(date))
    }

    /// On glass a shadow would turn into a white haze.
    private var shade: Color {
        isGlass ? .clear : Color(hex: 0x050A38).opacity(0.55)
    }

    @ViewBuilder
    private func numerals(_ unit: CGFloat) -> some View {
        if isGlass {
            Numerals().fill(Palette.ink.opacity(0.34))
        } else {
            Numerals().fill(RadialGradient(
                stops: [
                    .init(color: .white, location: 0.3),
                    .init(color: Color(hex: 0xE9ECFF), location: 0.72),
                    .init(color: Color(hex: 0x8FA0FF), location: 1)
                ],
                center: .center, startRadius: 0, endRadius: 66 * unit
            ))
        }
    }

    private func minuteHand(_ unit: CGFloat) -> some View {
        ZStack {
            Capsule()
                .fill(isGlass ? Palette.ink : Palette.onBright)
                .frame(width: 5 * unit, height: 43 * unit)
                .offset(y: -19.5 * unit)
            if !isGlass {
                Capsule()
                    .fill(.white.opacity(0.9))
                    .frame(width: 1.6 * unit, height: 18 * unit)
                    .offset(y: -29 * unit)
            }
        }
        .widgetAccentable()
    }

    private func hourHand(_ unit: CGFloat) -> some View {
        ZStack {
            Capsule().frame(width: 8 * unit, height: 29 * unit).offset(y: -11.5 * unit)
            Circle().frame(width: 11.2 * unit, height: 11.2 * unit)
        }
        .foregroundStyle(isGlass ? Palette.ink : Palette.lime)
        .widgetAccentable()
    }
}

private enum PenStep {
    case move(CGFloat, CGFloat)
    case line(CGFloat, CGFloat)
    case curve(CGFloat, CGFloat, CGFloat, CGFloat, CGFloat, CGFloat)
}

/// 12, 3, 6 and 9 as pen strokes in a 100 x 100 square.
private let numeralSteps: [PenStep] = [
    .move(34, -8), .line(34, 27),
    .move(48, 12), .curve(48, -2, 69, -2, 69, 10), .curve(69, 17, 49, 20, 49, 27), .line(69, 27),
    .move(76, 37), .curve(80, 32, 95, 32, 95, 41), .curve(95, 47, 90, 49.5, 83, 49.5),
    .curve(91, 49.5, 96, 53, 96, 59), .curve(96, 69, 80, 69, 75, 63),
    .move(61, 71), .curve(46, 70, 38, 78, 38, 87), .curve(38, 101, 62, 101, 62, 87), .curve(62, 76, 42, 76, 38, 86),
    .move(25, 45), .curve(25, 58, 4, 58, 4, 45), .curve(4, 32, 25, 32, 25, 45), .curve(25, 58, 18, 66, 5, 66)
]

/// The strokes as an outline with a thin channel cut along their middle. Built once, then scaled.
private let numeralOutline: Path = {
    var pen = Path()
    for step in numeralSteps {
        switch step {
        case let .move(x, y):
            pen.move(to: CGPoint(x: x, y: y))
        case let .line(x, y):
            pen.addLine(to: CGPoint(x: x, y: y))
        case let .curve(ax, ay, bx, by, x, y):
            pen.addCurve(to: CGPoint(x: x, y: y), control1: CGPoint(x: ax, y: ay), control2: CGPoint(x: bx, y: by))
        }
    }
    let body = pen.strokedPath(StrokeStyle(lineWidth: 9.4, lineCap: .round, lineJoin: .round))
    let channel = pen.strokedPath(StrokeStyle(lineWidth: 1.5, lineCap: .round, lineJoin: .round))
    return body.subtracting(channel)
}()

struct Numerals: Shape {
    func path(in rect: CGRect) -> Path {
        numeralOutline.applying(
            CGAffineTransform(translationX: rect.minX, y: rect.minY).scaledBy(x: rect.width / 100, y: rect.height / 100)
        )
    }
}
