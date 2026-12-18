import Darwin
import SwiftUI
import WidgetKit

struct CheckupWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Checkup", provider: CheckupProvider()) { entry in
            CheckupView(checkup: entry.checkup)
                .containerBackground(for: .widget) {
                    CardGround(fill: entry.checkup.issues.isEmpty
                        ? LinearGradient.vertical(0x26262B, 0x14251A)
                        : LinearGradient.vertical(0x26262B, 0x3A1A17))
                }
        }
        .configurationDisplayName("Checkup")
        .description("Free storage and uptime, with a warning when this device needs a look.")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

struct Checkup {
    let freeBytes: Double
    let totalBytes: Double
    let uptime: TimeInterval
    let isHot: Bool

    var issues: [String] {
        var found: [String] = []
        if totalBytes > 0, freeBytes / totalBytes < 0.1 { found.append("Storage low") }
        if uptime > 14 * 86_400 { found.append("Restart due") }
        if isHot { found.append("Running hot") }
        return found
    }

    static let sample = Checkup(freeBytes: 212e9, totalBytes: 512e9, uptime: 3 * 86_400, isHot: false)

    static func current() -> Checkup {
        let home = URL(fileURLWithPath: NSHomeDirectory())
        let values = try? home.resourceValues(forKeys: [
            .volumeAvailableCapacityForImportantUsageKey, .volumeAvailableCapacityKey, .volumeTotalCapacityKey
        ])
        // The first figure counts space that the system can clear, as Settings does. Some volumes report 0 for it.
        let clearable = values?.volumeAvailableCapacityForImportantUsage ?? 0
        let free = clearable > 0 ? Double(clearable) : Double(values?.volumeAvailableCapacity ?? 0)
        let process = ProcessInfo.processInfo
        return Checkup(
            freeBytes: free,
            totalBytes: Double(values?.volumeTotalCapacity ?? 0),
            uptime: timeSinceBoot(),
            isHot: process.thermalState == .serious || process.thermalState == .critical
        )
    }

    /// ProcessInfo.systemUptime stops during sleep, so this counts from the boot time instead.
    private static func timeSinceBoot() -> TimeInterval {
        var boot = timeval()
        var size = MemoryLayout<timeval>.stride
        guard sysctlbyname("kern.boottime", &boot, &size, nil, 0) == 0 else { return 0 }
        return Date.now.timeIntervalSince1970 - Double(boot.tv_sec)
    }
}

struct CheckupEntry: TimelineEntry {
    let date: Date
    let checkup: Checkup
}

struct CheckupProvider: TimelineProvider {
    func placeholder(in context: Context) -> CheckupEntry {
        CheckupEntry(date: .now, checkup: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (CheckupEntry) -> Void) {
        completion(CheckupEntry(date: .now, checkup: .current()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<CheckupEntry>) -> Void) {
        let entry = CheckupEntry(date: .now, checkup: .current())
        completion(Timeline(entries: [entry], policy: .after(Date.now.addingTimeInterval(30 * 60))))
    }
}

struct CheckupView: View {
    @Environment(\.isGlass) private var isGlass
    let checkup: Checkup

    var body: some View {
        let issues = checkup.issues
        let color = isGlass ? Palette.ink : issues.isEmpty ? Palette.green : Palette.coral
        let storage = amount(checkup.freeBytes)

        VStack(alignment: .leading, spacing: 0) {
            WarningStripes()
                .fill(color.opacity(issues.isEmpty ? 0 : isGlass ? 0.4 : 0.5))
                .frame(height: 17)
            VStack(alignment: .leading, spacing: 0) {
                Text(issues.isEmpty ? "All good" : "Needs a look")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(color)
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text(storage.number)
                        .font(.system(size: 32, weight: .bold))
                        .fontWidth(.expanded)
                        .monospacedDigit()
                        .widgetAccentable()
                    Text(storage.unit + " free").font(.system(size: 12, weight: .medium)).opacity(0.62)
                }
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                Text(uptime).font(.system(size: 11, weight: .medium)).opacity(0.62)
                Spacer(minLength: 4)
                verdict(issues, color)
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 15)
        }
        .foregroundStyle(Palette.ink)
    }

    private func verdict(_ issues: [String], _ color: Color) -> some View {
        HStack(spacing: 8) {
            Image(systemName: issues.isEmpty ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(color)
                .widgetAccentable()
            VStack(alignment: .leading, spacing: 0) {
                ForEach(lines(issues), id: \.self) { Text($0) }
            }
            .font(.system(size: 10.5, weight: .semibold))
            .lineLimit(1)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12)
        .frame(height: 38)
        .background(CutCorners(cut: 9).fill(color.opacity(0.2)))
        .overlay(CutCorners(cut: 9).stroke(color, style: StrokeStyle(lineWidth: 1.6, lineJoin: .round)))
    }

    /// Two lines fit.
    private func lines(_ issues: [String]) -> [String] {
        if issues.isEmpty { return ["Nothing to fix"] }
        if issues.count <= 2 { return issues }
        return [issues[0], "and \(issues.count - 1) more"]
    }

    private var uptime: String {
        let days = Int(checkup.uptime / 86_400)
        if days == 0 { return "Started today" }
        return days == 1 ? "Up 1 day" : "Up \(days) days"
    }

    /// Decimal units, as Apple shows storage.
    private func amount(_ bytes: Double) -> (number: String, unit: String) {
        bytes < 1e12 ? (String(format: "%.0f", bytes / 1e9), "GB") : (String(format: "%.1f", bytes / 1e12), "TB")
    }
}

struct WarningStripes: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        var x = rect.minX - 20
        while x < rect.maxX {
            path.addLines([
                CGPoint(x: x, y: rect.maxY), CGPoint(x: x + 12, y: rect.minY),
                CGPoint(x: x + 20, y: rect.minY), CGPoint(x: x + 8, y: rect.maxY)
            ])
            path.closeSubpath()
            x += 17
        }
        return path
    }
}

/// A rectangle with its four corners cut off.
struct CutCorners: Shape {
    let cut: CGFloat

    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.addLines([
            CGPoint(x: rect.minX + cut, y: rect.minY), CGPoint(x: rect.maxX - cut, y: rect.minY),
            CGPoint(x: rect.maxX, y: rect.minY + cut), CGPoint(x: rect.maxX, y: rect.maxY - cut),
            CGPoint(x: rect.maxX - cut, y: rect.maxY), CGPoint(x: rect.minX + cut, y: rect.maxY),
            CGPoint(x: rect.minX, y: rect.maxY - cut), CGPoint(x: rect.minX, y: rect.minY + cut)
        ])
        path.closeSubpath()
        return path
    }
}
