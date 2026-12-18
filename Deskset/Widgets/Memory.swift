import AppIntents
import Darwin
import SwiftUI
import WidgetKit

struct MemoryWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Memory", provider: MemoryProvider()) { entry in
            MemoryView(usage: entry.usage)
                .containerBackground(for: .widget) { CardGround.graphite }
        }
        .configurationDisplayName("Memory")
        .description("Memory in use on this device, by type.")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

/// Sizes in GB.
struct MemoryUsage {
    let apps, wired, compressed, total: Double

    var used: Double { apps + wired + compressed }

    static let sample = MemoryUsage(apps: 9.1, wired: 2.9, compressed: 3.2, total: 24)

    static func current() -> MemoryUsage? {
        var info = vm_statistics64_data_t()
        var count = mach_msg_type_number_t(
            MemoryLayout<vm_statistics64_data_t>.stride / MemoryLayout<integer_t>.stride
        )
        let result = withUnsafeMutablePointer(to: &info) { pointer in
            pointer.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
                host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &count)
            }
        }
        guard result == KERN_SUCCESS else { return nil }

        let page = Double(getpagesize())
        func gigabytes(_ pages: Double) -> Double { max(pages, 0) * page / 1_073_741_824 }
        return MemoryUsage(
            apps: gigabytes(Double(info.internal_page_count) - Double(info.purgeable_count)),
            wired: gigabytes(Double(info.wire_count)),
            compressed: gigabytes(Double(info.compressor_page_count)),
            total: Double(ProcessInfo.processInfo.physicalMemory) / 1_073_741_824
        )
    }
}

struct RefreshMemoryIntent: AppIntent {
    static let title: LocalizedStringResource = "Refresh memory"

    /// WidgetKit reloads the timeline after any intent, and that takes the new reading.
    func perform() async throws -> some IntentResult {
        .result()
    }
}

struct MemoryEntry: TimelineEntry {
    let date: Date
    let usage: MemoryUsage?
}

struct MemoryProvider: TimelineProvider {
    func placeholder(in context: Context) -> MemoryEntry {
        MemoryEntry(date: .now, usage: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (MemoryEntry) -> Void) {
        completion(MemoryEntry(date: .now, usage: MemoryUsage.current()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<MemoryEntry>) -> Void) {
        let entry = MemoryEntry(date: .now, usage: MemoryUsage.current())
        completion(Timeline(entries: [entry], policy: .after(Date.now.addingTimeInterval(15 * 60))))
    }
}

/// The three kinds of used memory. On glass they differ by opacity instead of hue.
enum MemoryPart: CaseIterable {
    case apps, wired, compressed

    var name: String {
        switch self {
        case .apps: return "Apps"
        case .wired: return "Wired"
        case .compressed: return "Compressed"
        }
    }

    var gradient: LinearGradient {
        switch self {
        case .apps: return .vertical(0x8C7FFF, 0x5A4BE0)
        case .wired: return .vertical(0xD07BF2, 0xA24BD0)
        case .compressed: return .vertical(0x5FA4FF, 0x2D6FE6)
        }
    }

    var textColor: Color {
        switch self {
        case .apps: return Color(hex: 0xA79DFF)
        case .wired: return Color(hex: 0xDB9CF8)
        case .compressed: return Color(hex: 0x8BBCFF)
        }
    }

    var glassOpacity: Double {
        switch self {
        case .apps: return 1
        case .wired: return 0.66
        case .compressed: return 0.38
        }
    }

    func size(in usage: MemoryUsage) -> Double {
        switch self {
        case .apps: return usage.apps
        case .wired: return usage.wired
        case .compressed: return usage.compressed
        }
    }
}

struct MemoryView: View {
    @Environment(\.isGlass) private var isGlass
    let usage: MemoryUsage?

    var body: some View {
        if let usage {
            VStack(alignment: .leading, spacing: 7) {
                header(usage)
                MemoryGrid(usage: usage)
                HStack(spacing: 0) {
                    legend(.apps, usage)
                    Spacer(minLength: 2)
                    legend(.wired, usage)
                    Spacer(minLength: 2)
                    legend(.compressed, usage)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 13)
            .foregroundStyle(Palette.ink)
        } else {
            Text("Memory can't be read on this device.")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Palette.ink)
                .padding(16)
        }
    }

    private func header(_ usage: MemoryUsage) -> some View {
        HStack(alignment: .center, spacing: 4) {
            VStack(alignment: .leading, spacing: -3) {
                Text(String(format: "%.1f", usage.used)).font(.system(size: 27, weight: .bold)).widgetAccentable()
                Text(String(format: "of %.0f GB", usage.total)).font(.system(size: 11, weight: .medium)).opacity(0.62)
            }
            .lineLimit(1)
            Spacer(minLength: 0)
            Button(intent: RefreshMemoryIntent()) {
                ZStack {
                    Circle().fill(Palette.ink.opacity(0.08))
                    Circle().stroke(Palette.ink.opacity(0.16), lineWidth: 3.4)
                    Circle()
                        .trim(from: 0, to: min(usage.used / usage.total, 1))
                        .stroke(
                            isGlass ? LinearGradient.vertical(0xF4F5F7, 0xF4F5F7) : MemoryPart.apps.gradient,
                            style: StrokeStyle(lineWidth: 3.4, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))
                        .widgetAccentable()
                    Image(systemName: "arrow.clockwise").font(.system(size: 11, weight: .bold))
                }
                .frame(width: 32, height: 32)
                .contentShape(Circle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Refresh")
        }
    }

    private func legend(_ part: MemoryPart, _ usage: MemoryUsage) -> some View {
        VStack(alignment: .leading, spacing: -1) {
            HStack(spacing: 3) {
                Text(String(format: "%.1f", part.size(in: usage)))
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(isGlass ? Palette.ink : part.textColor)
                if isGlass {
                    RoundedRectangle(cornerRadius: 1.9, style: .continuous)
                        .opacity(part.glassOpacity)
                        .frame(width: 6, height: 6)
                }
            }
            Text(part.name).font(.system(size: 9.5, weight: .medium)).opacity(0.62)
        }
        .lineLimit(1)
        .fixedSize()
    }
}

/// 16 x 7 cells, filled column by column.
struct MemoryGrid: View {
    @Environment(\.isGlass) private var isGlass
    let usage: MemoryUsage
    private let columns = 16
    private let rows = 7
    private let gap: CGFloat = 2.6

    var body: some View {
        GeometryReader { proxy in
            let cell = max(1, min(
                (proxy.size.width - gap * CGFloat(columns - 1)) / CGFloat(columns),
                (proxy.size.height - gap * CGFloat(rows - 1)) / CGFloat(rows)
            ))
            // The columns spread over the full width, so the grid lines up with the text.
            let columnGap = (proxy.size.width - cell * CGFloat(columns)) / CGFloat(columns - 1)
            HStack(spacing: columnGap) {
                ForEach(0..<columns, id: \.self) { column in
                    VStack(spacing: gap) {
                        ForEach(0..<rows, id: \.self) { row in
                            RoundedRectangle(cornerRadius: cell * 0.32, style: .continuous)
                                .fill(fill(part(at: column * rows + row)))
                                .frame(width: cell, height: cell)
                        }
                    }
                }
            }
            .frame(width: proxy.size.width, height: proxy.size.height)
        }
        .accessibilityHidden(true)
    }

    private func fill(_ part: MemoryPart?) -> AnyShapeStyle {
        guard let part else { return AnyShapeStyle(Palette.ink.opacity(0.13)) }
        return isGlass ? AnyShapeStyle(Palette.ink.opacity(part.glassOpacity)) : AnyShapeStyle(part.gradient)
    }

    private func part(at index: Int) -> MemoryPart? {
        let perGigabyte = Double(columns * rows) / usage.total
        var edge = 0.0
        for part in MemoryPart.allCases {
            edge += part.size(in: usage) * perGigabyte
            if Double(index) + 0.5 < edge { return part }
        }
        return nil
    }
}
