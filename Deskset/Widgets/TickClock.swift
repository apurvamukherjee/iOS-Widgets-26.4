import SwiftUI
import WidgetKit

struct TickClockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "TickClock", provider: MinuteProvider()) { entry in
            TickClockView(date: entry.date)
                .containerBackground(for: .widget) {
                    CardGround(fill: RadialGradient(
                        colors: [Color(hex: 0x2B2C33), Color(hex: 0x0C0C0F)],
                        center: .topLeading, startRadius: 0, endRadius: 300
                    ))
                }
        }
        .configurationDisplayName("Tick clock")
        .description("The time, framed by the minutes of the hour.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}

struct TickClockView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.isGlass) private var isGlass
    let date: Date

    var body: some View {
        let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
        let hour = parts.hour ?? 0
        let minute = parts.minute ?? 0

        ZStack {
            TickRing(minute: minute).padding(11)
            if family == .systemMedium {
                wide(hour, minute)
            } else {
                stacked(hour, minute, size: family == .systemLarge ? 120 : 47)
            }
        }
        .foregroundStyle(Palette.ink)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(clockTime(date))
    }

    private func wide(_ hour: Int, _ minute: Int) -> some View {
        VStack(spacing: 0) {
            day(size: 11)
            Text(twoDigits(hour) + ":" + twoDigits(minute))
                .font(.system(size: 64, weight: .bold))
                .fontWidth(.expanded)
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .foregroundStyle(digits)
                .widgetAccentable()
            HStack(spacing: 18) {
                phase("sunrise.fill", on: (5..<11).contains(hour))
                phase("sun.max.fill", on: (11..<17).contains(hour))
                phase("moon.fill", on: hour >= 17 || hour < 5)
            }
            .font(.system(size: 12))
        }
        .padding(.horizontal, 34)
    }

    private func stacked(_ hour: Int, _ minute: Int, size: CGFloat) -> some View {
        VStack(spacing: -size * 0.18) {
            day(size: max(9.5, size * 0.13)).padding(.bottom, size * 0.2)
            Text(twoDigits(hour)).foregroundStyle(digits).widgetAccentable()
            Text(twoDigits(minute)).opacity(0.55)
        }
        .font(.system(size: size, weight: .bold))
        .fontWidth(.expanded)
        .monospacedDigit()
    }

    private func day(size: CGFloat) -> some View {
        Text(dateText(date, "EEE d MMM").uppercased())
            .font(.system(size: size, weight: .semibold))
            .fontWidth(.standard)
            .tracking(size * 0.1)
            .opacity(0.62)
    }

    private func phase(_ symbol: String, on: Bool) -> some View {
        Image(systemName: symbol).opacity(on ? 1 : 0.28)
    }

    private var digits: LinearGradient {
        isGlass ? .vertical(0xFFFFFF, 0xFFFFFF) : .vertical(0xFFFFFF, 0xA9ADBB)
    }
}

/// The minutes of the hour. Elapsed ticks brighten towards the current one.
struct TickRing: View {
    @Environment(\.isGlass) private var isGlass
    let minute: Int

    var body: some View {
        GeometryReader { proxy in
            let rect = CGRect(origin: .zero, size: proxy.size)
            let spot = perimeterSpot(in: rect, radius: 20, fraction: CGFloat(minute) / 60)
            let tip = isGlass ? Palette.ink : Palette.lime
            let line = StrokeStyle(lineWidth: 2, lineCap: .round)

            TickMarks(minutes: (minute + 1)..<60).stroke(Palette.ink.opacity(0.16), style: line)
            TickMarks(minutes: 0..<minute).stroke(
                AngularGradient(
                    stops: [
                        .init(color: Palette.ink.opacity(0.36), location: 0),
                        .init(color: Palette.ink, location: turn(to: spot.point, in: rect)),
                        .init(color: Palette.ink, location: 1)
                    ],
                    center: .center,
                    startAngle: .degrees(-90),
                    endAngle: .degrees(270)
                ),
                style: line
            )
            if !isGlass {
                Circle()
                    .fill(RadialGradient(
                        colors: [Palette.lime.opacity(0.55), Palette.lime.opacity(0)],
                        center: .center, startRadius: 0, endRadius: 13
                    ))
                    .frame(width: 26, height: 26)
                    .position(x: spot.point.x - spot.normal.dx * 6, y: spot.point.y - spot.normal.dy * 6)
            }
            TickMarks(minutes: minute..<(minute + 1), extra: 3)
                .stroke(tip, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                .widgetAccentable()
        }
    }

    /// Share of a full clockwise turn from the top centre to a point, 0...1.
    private func turn(to point: CGPoint, in rect: CGRect) -> CGFloat {
        let angle = atan2(point.x - rect.midX, rect.midY - point.y)
        return (angle < 0 ? angle + 2 * CGFloat.pi : angle) / (2 * CGFloat.pi)
    }
}

struct TickMarks: Shape {
    let minutes: Range<Int>
    var extra: CGFloat = 0

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for minute in minutes {
            let spot = perimeterSpot(in: rect, radius: 20, fraction: CGFloat(minute) / 60)
            let length: CGFloat = (minute % 5 == 0 ? 10 : 6.5) + extra
            path.move(to: spot.point)
            path.addLine(to: CGPoint(
                x: spot.point.x - spot.normal.dx * length,
                y: spot.point.y - spot.normal.dy * length
            ))
        }
        return path
    }
}

struct PerimeterSpot {
    let point: CGPoint
    let normal: CGVector
}

/// A spot on a rounded rectangle's outline, clockwise from the top centre, with its outward normal.
func perimeterSpot(in rect: CGRect, radius: CGFloat, fraction: CGFloat) -> PerimeterSpot {
    let width = rect.width - 2 * radius
    let height = rect.height - 2 * radius
    let arc = CGFloat.pi * radius / 2
    var rest = fraction * (2 * width + 2 * height + 4 * arc)

    func corner(_ x: CGFloat, _ y: CGFloat, from start: CGFloat) -> PerimeterSpot {
        let angle = start + rest / radius
        let normal = CGVector(dx: cos(angle), dy: sin(angle))
        return PerimeterSpot(point: CGPoint(x: x + radius * normal.dx, y: y + radius * normal.dy), normal: normal)
    }

    if rest <= width / 2 {
        return PerimeterSpot(point: CGPoint(x: rect.midX + rest, y: rect.minY), normal: CGVector(dx: 0, dy: -1))
    }
    rest -= width / 2
    if rest <= arc { return corner(rect.maxX - radius, rect.minY + radius, from: -CGFloat.pi / 2) }
    rest -= arc
    if rest <= height {
        return PerimeterSpot(point: CGPoint(x: rect.maxX, y: rect.minY + radius + rest), normal: CGVector(dx: 1, dy: 0))
    }
    rest -= height
    if rest <= arc { return corner(rect.maxX - radius, rect.maxY - radius, from: 0) }
    rest -= arc
    if rest <= width {
        return PerimeterSpot(point: CGPoint(x: rect.maxX - radius - rest, y: rect.maxY), normal: CGVector(dx: 0, dy: 1))
    }
    rest -= width
    if rest <= arc { return corner(rect.minX + radius, rect.maxY - radius, from: CGFloat.pi / 2) }
    rest -= arc
    if rest <= height {
        return PerimeterSpot(point: CGPoint(x: rect.minX, y: rect.maxY - radius - rest), normal: CGVector(dx: -1, dy: 0))
    }
    rest -= height
    if rest <= arc { return corner(rect.minX + radius, rect.minY + radius, from: CGFloat.pi) }
    rest -= arc
    return PerimeterSpot(point: CGPoint(x: rect.minX + radius + rest, y: rect.minY), normal: CGVector(dx: 0, dy: -1))
}
