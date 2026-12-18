import EventKit
import SwiftUI
import WidgetKit

struct AgendaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Agenda", provider: AgendaProvider()) { entry in
            AgendaView(entry: entry)
                .containerBackground(for: .widget) { CardGround.graphite }
        }
        .configurationDisplayName("Agenda")
        .description("Your calendar as a moving timeline around now.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

struct AgendaEvent {
    let title: String
    let start: Date
    let end: Date
    let color: Color
}

struct AgendaEntry: TimelineEntry {
    let date: Date
    /// nil without access to the calendar.
    let events: [AgendaEvent]?
}

struct AgendaProvider: TimelineProvider {
    func placeholder(in context: Context) -> AgendaEntry {
        AgendaEntry(date: .now, events: [])
    }

    func getSnapshot(in context: Context, completion: @escaping (AgendaEntry) -> Void) {
        completion(AgendaEntry(date: .now, events: loadEvents(around: .now)))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<AgendaEntry>) -> Void) {
        let now = Date.now
        let events = loadEvents(around: now)
        let entries = (0..<12).map { AgendaEntry(date: now.addingTimeInterval(Double($0) * 300), events: events) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }

    private func loadEvents(around now: Date) -> [AgendaEvent]? {
        guard EKEventStore.authorizationStatus(for: .event) == .fullAccess else { return nil }
        let store = EKEventStore()
        let range = store.predicateForEvents(
            withStart: now.addingTimeInterval(-3600), end: now.addingTimeInterval(12 * 3600), calendars: nil
        )
        return store.events(matching: range)
            .filter { !$0.isAllDay }
            .sorted { $0.startDate < $1.startDate }
            .map { event in
                AgendaEvent(
                    title: event.title ?? "Busy",
                    start: event.startDate,
                    end: event.endDate,
                    color: event.calendar.map { Color(cgColor: $0.cgColor) } ?? Palette.sky
                )
            }
    }
}

struct AgendaView: View {
    @Environment(\.widgetFamily) private var family
    let entry: AgendaEntry

    var body: some View {
        if let events = entry.events {
            VStack(spacing: 9) {
                HStack(alignment: .firstTextBaseline) {
                    Text(dateText(entry.date, "EEE d")).font(.system(size: 18, weight: .bold)).fixedSize()
                    Spacer(minLength: 6)
                    Text(next(events)).font(.system(size: 11, weight: .medium)).opacity(0.6).lineLimit(1)
                }
                .padding(.horizontal, 16)
                AgendaTimeline(
                    now: entry.date,
                    events: events,
                    minutes: family == .systemMedium ? 190 : 95,
                    lead: family == .systemMedium ? 35 : 25
                )
            }
            .padding(.top, 15)
            .foregroundStyle(Palette.ink)
        } else {
            Text("Open Deskset and allow calendar access to see your day here.")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Palette.ink)
                .padding(16)
        }
    }

    private func next(_ events: [AgendaEvent]) -> String {
        guard let event = events.first(where: { $0.start > entry.date }) else { return "Clear ahead" }
        let time = clockTime(event.start)
        return family == .systemMedium ? "\(event.title) at \(time)" : "next \(time)"
    }
}

struct AgendaTimeline: View {
    @Environment(\.isGlass) private var isGlass
    let now: Date
    let events: [AgendaEvent]
    let minutes: Double
    /// Minutes shown before now.
    let lead: Double

    private let footer: CGFloat = 26
    private let laneHeight: CGFloat = 25

    var body: some View {
        let left = now.addingTimeInterval(-lead * 60)
        let right = left.addingTimeInterval(minutes * 60)
        let shown = events.filter { $0.end > left && $0.start < right }

        GeometryReader { proxy in
            let scale = proxy.size.width / CGFloat(minutes * 60)
            let grid = proxy.size.height - footer
            let nowX = CGFloat(lead * 60) * scale
            ZStack(alignment: .topLeading) {
                Color.clear
                // What has passed lies in shade. On glass that has to be a veil of white.
                Rectangle()
                    .fill(isGlass ? Palette.ink.opacity(0.05) : Color.black.opacity(0.22))
                    .frame(width: nowX)
                Rectangle().fill(Palette.ink.opacity(0.12)).frame(height: 1)
                ruler(from: left, to: right, scale: scale, grid: grid)
                Rectangle().fill(.white)
                    .frame(width: 1.6, height: grid)
                    .offset(x: nowX - 0.8)
                    .widgetAccentable()
                ForEach(Array(placed(shown).enumerated()), id: \.offset) { item in
                    bar(item.element.event, lane: item.element.lane, left: left, right: right, scale: scale)
                }
                NowMarker().fill(.white)
                    .frame(width: 10, height: 6.5)
                    .offset(x: nowX - 5, y: -1)
                    .widgetAccentable()
            }
        }
    }

    private func ruler(from left: Date, to right: Date, scale: CGFloat, grid: CGFloat) -> some View {
        ForEach(marks(from: left, to: right), id: \.self) { mark in
            let x = CGFloat(mark.timeIntervalSince(left)) * scale
            let isHalfHour = Calendar.current.component(.minute, from: mark) % 30 == 0
            Rectangle()
                .fill(Palette.ink.opacity(isHalfHour ? 0.14 : 0.24))
                .frame(width: 1, height: isHalfHour ? grid : 4)
                .offset(x: x, y: isHalfHour ? 0 : grid - 4)
            if isHalfHour {
                Text(clockTime(mark))
                    .font(.system(size: 9.5, weight: .medium))
                    .opacity(0.6)
                    .fixedSize()
                    .offset(x: x + 4, y: grid + 3)
            }
        }
    }

    /// The event that is on now is solid. The others are tinted panes with a lit edge.
    private func bar(_ event: AgendaEvent, lane: Int, left: Date, right: Date, scale: CGFloat) -> some View {
        // Cut to the visible span, so that a title stays readable after its event has begun.
        let start = max(event.start, left)
        let end = min(event.end, right)
        let width = max(CGFloat(end.timeIntervalSince(start)) * scale - 2, 4)
        let isLive = event.start <= now && now < event.end
        let pane = RoundedRectangle(cornerRadius: 6.5, style: .continuous)
        let fill = isGlass ? Palette.ink.opacity(isLive ? 0.42 : 0.17) : event.color.opacity(isLive ? 1 : 0.24)
        let edge = isLive ? Color.clear : isGlass ? Palette.ink.opacity(0.3) : event.color.opacity(0.85)

        return pane
            .fill(fill)
            .overlay(pane.strokeBorder(edge, lineWidth: isGlass ? 0.6 : 1.2))
            .overlay(alignment: .leading) {
                if width > 26 {
                    Text(event.title)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(isLive && !isGlass ? Palette.onBright : Palette.ink)
                        .lineLimit(1)
                        .padding(.horizontal, 8)
                }
            }
            .frame(width: width, height: 21)
            .offset(x: CGFloat(start.timeIntervalSince(left)) * scale, y: 5 + CGFloat(lane) * laneHeight)
    }

    /// Overlapping events go to the next free lane. Three lanes fit; what overlaps beyond that is left out.
    private func placed(_ events: [AgendaEvent]) -> [(event: AgendaEvent, lane: Int)] {
        var laneEnds: [Date] = [.distantPast, .distantPast, .distantPast]
        var result: [(event: AgendaEvent, lane: Int)] = []
        for event in events {
            guard let lane = laneEnds.firstIndex(where: { $0 <= event.start }) else { continue }
            laneEnds[lane] = event.end
            result.append((event: event, lane: lane))
        }
        return result
    }

    /// Every ten minutes of the visible span.
    private func marks(from left: Date, to right: Date) -> [Date] {
        let hour = Calendar.current.dateInterval(of: .hour, for: left)?.start ?? left
        return (0..<30).map { hour.addingTimeInterval(Double($0) * 600) }.filter { $0 >= left && $0 < right }
    }
}

struct NowMarker: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.minX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}
