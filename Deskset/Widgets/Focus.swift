import AppIntents
import SwiftUI
import WidgetKit

struct FocusWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Focus", provider: FocusProvider()) { entry in
            FocusView(entry: entry)
                .containerBackground(for: .widget) { CardGround.graphite }
        }
        .configurationDisplayName("Focus")
        .description("Start and stop focus time. The strip is your day so far.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

enum FocusKind: String, Codable {
    case focus, rest
}

struct FocusSegment: Codable {
    let kind: FocusKind
    let start: Date
    var end: Date?
}

/// Today's segments, oldest first. At most the last one is still running.
struct FocusLog: Codable {
    private(set) var segments: [FocusSegment] = []

    private static let key = "focusLog"

    var running: FocusSegment? {
        segments.last.flatMap { $0.end == nil ? $0 : nil }
    }

    /// Pressing the running kind stops it. Pressing the other one switches over.
    mutating func press(_ kind: FocusKind, at now: Date) {
        let wasRunning = running?.kind
        if wasRunning != nil { segments[segments.count - 1].end = now }
        if wasRunning != kind { segments.append(FocusSegment(kind: kind, start: now, end: nil)) }
    }

    func focused(at now: Date) -> TimeInterval {
        segments.filter { $0.kind == .focus }.reduce(0) { $0 + ($1.end ?? now).timeIntervalSince($1.start) }
    }

    static func load(now: Date) -> FocusLog {
        guard let data = UserDefaults.standard.data(forKey: key),
              var log = try? JSONDecoder().decode(FocusLog.self, from: data)
        else { return FocusLog() }
        let today = Calendar.current.startOfDay(for: now)
        log.segments.removeAll { ($0.end ?? now) < today }
        return log
    }

    func save() {
        UserDefaults.standard.set(try? JSONEncoder().encode(self), forKey: Self.key)
    }
}

struct PressFocusIntent: AppIntent {
    static let title: LocalizedStringResource = "Start or stop focus"

    @Parameter(title: "Break")
    var isBreak: Bool

    init() {}

    init(_ kind: FocusKind) {
        isBreak = kind == .rest
    }

    func perform() async throws -> some IntentResult {
        let now = Date.now
        var log = FocusLog.load(now: now)
        log.press(isBreak ? .rest : .focus, at: now)
        log.save()
        return .result()
    }
}

struct FocusEntry: TimelineEntry {
    let date: Date
    let log: FocusLog
}

struct FocusProvider: TimelineProvider {
    func placeholder(in context: Context) -> FocusEntry {
        FocusEntry(date: .now, log: FocusLog())
    }

    func getSnapshot(in context: Context, completion: @escaping (FocusEntry) -> Void) {
        completion(FocusEntry(date: .now, log: .load(now: .now)))
    }

    /// The timer text runs by itself. The entries only move the strip and the total.
    func getTimeline(in context: Context, completion: @escaping (Timeline<FocusEntry>) -> Void) {
        let now = Date.now
        let log = FocusLog.load(now: now)
        if log.running != nil {
            let entries = (0..<24).map { FocusEntry(date: now.addingTimeInterval(Double($0) * 300), log: log) }
            completion(Timeline(entries: entries, policy: .atEnd))
        } else {
            let tomorrow = Calendar.current.startOfDay(for: now).addingTimeInterval(86_400)
            completion(Timeline(entries: [FocusEntry(date: now, log: log)], policy: .after(tomorrow)))
        }
    }
}

struct FocusView: View {
    @Environment(\.isGlass) private var isGlass
    let entry: FocusEntry

    var body: some View {
        let running = entry.log.running
        let total = duration(entry.log.focused(at: entry.date))

        VStack(alignment: .leading, spacing: 0) {
            HStack {
                badge(running?.kind)
                Spacer(minLength: 4)
                Text(running == nil ? "today" : total)
                    .font(.system(size: 11, weight: .semibold))
                    .opacity(0.62)
                    .lineLimit(1)
            }

            Group {
                if let running {
                    Text(timerInterval: running.start...running.start.addingTimeInterval(86_400), countsDown: false)
                } else {
                    Text(total)
                }
            }
            .font(.system(size: 31, weight: .bold))
            .fontWidth(.expanded)
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, minHeight: 38, maxHeight: 38, alignment: .leading)
            .widgetAccentable()

            FocusStrip(entry: entry)
            StripRuler().frame(height: 3).padding(.top, 4).padding(.bottom, 7)

            HStack(spacing: 8) {
                FocusButton(kind: .focus, isRunning: running?.kind == .focus)
                FocusButton(kind: .rest, isRunning: running?.kind == .rest)
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
        .foregroundStyle(Palette.ink)
    }

    private func badge(_ kind: FocusKind?) -> some View {
        let color = kind == .focus && !isGlass ? Palette.sky : Palette.ink
        return HStack(spacing: 4) {
            Image(systemName: kind == .rest ? "cup.and.saucer.fill" : "target").font(.system(size: 10, weight: .semibold))
            Text(title(kind)).font(.system(size: 11, weight: .semibold))
        }
        .lineLimit(1)
        .fixedSize()
        .foregroundStyle(color)
        .padding(.horizontal, 8)
        .frame(height: 22)
        .background(color.opacity(0.18), in: Capsule())
    }

    private func title(_ kind: FocusKind?) -> String {
        switch kind {
        case .focus: return "Focusing"
        case .rest: return "On a break"
        case nil: return "Focused"
        }
    }

    private func duration(_ seconds: TimeInterval) -> String {
        let minutes = Int(seconds / 60)
        return minutes < 60 ? "\(minutes)m" : "\(minutes / 60)h \(minutes % 60)m"
    }
}

private let focusGradient = LinearGradient.vertical(0xA9E0FF, 0x57B4F2)

struct FocusButton: View {
    @Environment(\.isGlass) private var isGlass
    let kind: FocusKind
    let isRunning: Bool

    var body: some View {
        // Focus is the bright button. Break turns bright while a break runs.
        let isBright = kind == .focus || isRunning
        Button(intent: PressFocusIntent(kind)) {
            Text(isRunning ? "Stop" : kind == .focus ? "Focus" : "Break")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(isBright && !isGlass ? Palette.onBright : Palette.ink)
                .frame(maxWidth: .infinity)
                .frame(height: 32)
                .background(ground(isBright), in: RoundedRectangle(cornerRadius: 11, style: .continuous))
        }
        .buttonStyle(.plain)
    }

    private func ground(_ isBright: Bool) -> AnyShapeStyle {
        guard isBright else { return AnyShapeStyle(Palette.ink.opacity(0.14)) }
        if isGlass { return AnyShapeStyle(Palette.ink.opacity(0.34)) }
        return kind == .focus ? AnyShapeStyle(focusGradient) : AnyShapeStyle(Palette.ink)
    }
}

/// Today's segments to scale, at least an hour wide so the first minutes do not fill the whole strip.
struct FocusStrip: View {
    @Environment(\.isGlass) private var isGlass
    let entry: FocusEntry

    var body: some View {
        GeometryReader { proxy in
            let start = entry.log.segments.first?.start ?? entry.date
            let span = max(entry.date.timeIntervalSince(start), 3600)
            let scale = proxy.size.width / CGFloat(span)
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: 5, style: .continuous).fill(Palette.ink.opacity(0.1))
                ForEach(Array(entry.log.segments.enumerated()), id: \.offset) { item in
                    let segment = item.element
                    let length = (segment.end ?? entry.date).timeIntervalSince(segment.start)
                    RoundedRectangle(cornerRadius: 3.5, style: .continuous)
                        .fill(fill(segment.kind))
                        .frame(width: max(CGFloat(length) * scale - 1.5, 1.5))
                        .offset(x: CGFloat(segment.start.timeIntervalSince(start)) * scale)
                }
            }
        }
        .accessibilityHidden(true)
    }

    private func fill(_ kind: FocusKind) -> AnyShapeStyle {
        guard kind == .focus else { return AnyShapeStyle(Palette.ink.opacity(0.38)) }
        return isGlass ? AnyShapeStyle(Palette.ink.opacity(0.95)) : AnyShapeStyle(focusGradient)
    }
}

/// A ruler under the strip: 24 steps, every sixth one stronger.
struct StripRuler: View {
    var body: some View {
        HStack(spacing: 0) {
            ForEach(0..<25, id: \.self) { index in
                let isMajor = index % 6 == 0
                Circle()
                    .fill(Palette.ink.opacity(isMajor ? 0.7 : 0.3))
                    .frame(width: isMajor ? 2.2 : 1.4, height: isMajor ? 2.2 : 1.4)
                if index < 24 { Spacer(minLength: 0) }
            }
        }
        .accessibilityHidden(true)
    }
}
