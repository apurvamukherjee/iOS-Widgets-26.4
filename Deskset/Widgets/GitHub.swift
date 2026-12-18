import SwiftUI
import WidgetKit

private let gitHubUser = "apurvamukherjee"

struct GitHubWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "GitHub", provider: GitHubProvider()) { entry in
            GitHubView(stats: entry.stats)
                .containerBackground(for: .widget) { CardGround.graphite }
                .widgetURL(URL(string: "https://github.com/\(gitHubUser)"))
        }
        .configurationDisplayName("GitHub")
        .description("Your streak, recent days and the mix of your public work.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

struct GitHubStats: Codable {
    /// Contribution level 0...4 per day, oldest first, starting on a Sunday.
    var levels: [Int]
    var commits: Int
    var reviews: Int
    var issues: Int
    var pulls: Int

    /// Days in a row up to today. A day that has no contribution yet does not break it.
    var streak: Int {
        var past = levels
        if past.last == 0 { past.removeLast() }
        return past.reversed().prefix(while: { $0 > 0 }).count
    }

    static let sample = GitHubStats(
        levels: (0..<81).map { [0, 2, 1, 3, 4, 0, 1, 2, 3][($0 * 5) % 9] },
        commits: 3500, reviews: 1, issues: 25, pulls: 78
    )
}

enum GitHubClient {
    private static let cacheKey = "githubStats"

    static var cached: GitHubStats? {
        UserDefaults.standard.data(forKey: cacheKey).flatMap { try? JSONDecoder().decode(GitHubStats.self, from: $0) }
    }

    /// Public data only, so it needs no token.
    static func fetch() async throws -> GitHubStats {
        async let levels = contributionLevels()
        async let commits = count("commits", "author:\(gitHubUser)")
        async let reviews = count("issues", "reviewed-by:\(gitHubUser) type:pr")
        async let issues = count("issues", "author:\(gitHubUser) type:issue")
        async let pulls = count("issues", "author:\(gitHubUser) type:pr")
        let stats = try await GitHubStats(
            levels: levels, commits: commits, reviews: reviews, issues: issues, pulls: pulls
        )
        UserDefaults.standard.set(try JSONEncoder().encode(stats), forKey: cacheKey)
        return stats
    }

    private static func contributionLevels() async throws -> [Int] {
        let data = try await get("https://github.com/users/\(gitHubUser)/contributions", query: [])
        let levels = parseContributionLevels(String(decoding: data, as: UTF8.self))
        guard !levels.isEmpty else { throw URLError(.cannotParseResponse) }
        return levels
    }

    private static func count(_ kind: String, _ search: String) async throws -> Int {
        struct Reply: Decodable { let total_count: Int }
        let data = try await get("https://api.github.com/search/\(kind)", query: [
            URLQueryItem(name: "q", value: search),
            URLQueryItem(name: "per_page", value: "1")
        ])
        return try JSONDecoder().decode(Reply.self, from: data).total_count
    }

    private static func get(_ address: String, query: [URLQueryItem]) async throws -> Data {
        guard var parts = URLComponents(string: address) else { throw URLError(.badURL) }
        if !query.isEmpty { parts.queryItems = query }
        guard let url = parts.url else { throw URLError(.badURL) }
        let (data, response) = try await URLSession.shared.data(from: url)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return data
    }
}

/// Reads the day cells of the contribution calendar. GitHub lists them by weekday, so they are sorted by date.
func parseContributionLevels(_ html: String) -> [Int] {
    func matches(_ pattern: String, _ text: String) -> [String] {
        guard let regex = try? NSRegularExpression(pattern: pattern) else { return [] }
        return regex.matches(in: text, range: NSRange(text.startIndex..., in: text)).compactMap { match in
            Range(match.range(at: match.numberOfRanges - 1), in: text).map { String(text[$0]) }
        }
    }
    let days = matches("<td[^>]*data-date=[^>]*>", html).compactMap { cell -> (date: String, level: Int)? in
        guard let date = matches("data-date=\"([^\"]+)\"", cell).first,
              let level = matches("data-level=\"([0-4])\"", cell).first.flatMap({ Int($0) })
        else { return nil }
        return (date: date, level: level)
    }
    return days.sorted { $0.date < $1.date }.map { $0.level }
}

struct GitHubEntry: TimelineEntry {
    let date: Date
    let stats: GitHubStats?
}

struct GitHubProvider: TimelineProvider {
    func placeholder(in context: Context) -> GitHubEntry {
        GitHubEntry(date: .now, stats: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (GitHubEntry) -> Void) {
        completion(GitHubEntry(date: .now, stats: GitHubClient.cached ?? .sample))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<GitHubEntry>) -> Void) {
        Task {
            let fresh = try? await GitHubClient.fetch()
            let entry = GitHubEntry(date: .now, stats: fresh ?? GitHubClient.cached)
            let wait: TimeInterval = fresh == nil ? 15 * 60 : 60 * 60
            completion(Timeline(entries: [entry], policy: .after(Date.now.addingTimeInterval(wait))))
        }
    }
}

struct GitHubView: View {
    @Environment(\.widgetFamily) private var family
    let stats: GitHubStats?

    var body: some View {
        if let stats {
            HStack(spacing: 0) {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text("\(stats.streak)").font(.system(size: 24, weight: .bold)).widgetAccentable()
                        Text("day streak").font(.system(size: 11, weight: .medium)).opacity(0.62)
                    }
                    ContributionGrid(levels: stats.levels)
                }
                if family == .systemMedium {
                    ActivityRadar(stats: stats).frame(width: 142)
                }
            }
            .padding(.leading, 16)
            .padding(.trailing, family == .systemMedium ? 6 : 16)
            .padding(.vertical, 14)
            .foregroundStyle(Palette.ink)
        } else {
            Text("Can't reach GitHub. Trying again in 15 minutes.")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Palette.ink)
                .padding(16)
        }
    }
}

struct ContributionGrid: View {
    @Environment(\.isGlass) private var isGlass
    let levels: [Int]
    private let gap: CGFloat = 3
    private let blank = LinearGradient.vertical(0xF4F5F7, 0xF4F5F7)
    private let filled = LinearGradient.vertical(0x8BEF8F, 0x3DB650)

    var body: some View {
        GeometryReader { proxy in
            let cell = (proxy.size.height - 6 * gap) / 7
            let columns = max(1, Int((proxy.size.width + gap) / (cell + gap)))
            let weeks = stride(from: 0, to: levels.count, by: 7).map { start in
                Array(levels[start..<min(start + 7, levels.count)])
            }
            HStack(alignment: .top, spacing: gap) {
                ForEach(Array(weeks.suffix(columns).enumerated()), id: \.offset) { week in
                    VStack(spacing: gap) {
                        ForEach(Array(week.element.enumerated()), id: \.offset) { day in
                            RoundedRectangle(cornerRadius: 3.2, style: .continuous)
                                .fill(day.element == 0 || isGlass ? blank : filled)
                                .opacity(strength(day.element))
                                .frame(width: cell, height: cell)
                        }
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }

    private func strength(_ level: Int) -> Double {
        let steps: [Double] = isGlass ? [0.1, 0.28, 0.46, 0.7, 1] : [0.12, 0.3, 0.5, 0.74, 1]
        return steps[min(max(level, 0), 4)]
    }
}

struct ActivityRadar: View {
    @Environment(\.isGlass) private var isGlass
    let stats: GitHubStats
    private let radius: CGFloat = 49

    var body: some View {
        let color = isGlass ? Palette.ink : Palette.green
        let shares = self.shares

        ZStack {
            Circle().fill(RadialGradient(
                stops: [
                    .init(color: color.opacity(isGlass ? 0.08 : 0), location: 0),
                    .init(color: color.opacity(isGlass ? 0.08 : 0.05), location: 0.7),
                    .init(color: color.opacity(isGlass ? 0.08 : 0.28), location: 1)
                ],
                center: .center, startRadius: 0, endRadius: radius
            ))
            Circle().stroke(Palette.ink.opacity(0.34), lineWidth: 1.2)
            Circle().stroke(Palette.ink.opacity(0.14), lineWidth: 0.8).padding(radius * 0.34)
            Circle().stroke(Palette.ink.opacity(0.14), lineWidth: 0.8).padding(radius * 0.67)
            Rectangle().fill(Palette.ink.opacity(0.16)).frame(width: 0.8)
            Rectangle().fill(Palette.ink.opacity(0.16)).frame(height: 0.8)
            Diamond(shares: shares).fill(color.opacity(0.3))
            Diamond(shares: shares)
                .stroke(color, style: StrokeStyle(lineWidth: 1.8, lineJoin: .round))
                .widgetAccentable()
            DiamondDots(shares: shares).fill(color).widgetAccentable()

            ArcText(text: label(stats.commits, "COMMIT"), radius: radius + 9, angle: 0)
            ArcText(text: label(stats.reviews, "REVIEW"), radius: radius + 9, angle: 90)
            ArcText(text: label(stats.issues, "ISSUE"), radius: radius + 9, angle: 180)
            ArcText(text: label(stats.pulls, "PR"), radius: radius + 9, angle: 270)
        }
        .frame(width: radius * 2, height: radius * 2)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(stats.commits) commits, \(stats.reviews) reviews, \(stats.issues) issues, \(stats.pulls) pull requests")
    }

    /// Logarithmic, so that thousands of commits do not flatten the other three to nothing.
    private var shares: [CGFloat] {
        let counts = [stats.commits, stats.reviews, stats.issues, stats.pulls]
        let top = log10(Double(max(counts.max() ?? 1, 1)) + 1)
        return counts.map { CGFloat(0.12 + 0.88 * log10(Double($0) + 1) / top) }
    }

    private func label(_ count: Int, _ name: String) -> String {
        let number = count < 1000 ? "\(count)" : String(format: "%.1fK", Double(count) / 1000)
        return number + " " + name + (count == 1 ? "" : "S")
    }
}

/// Text along a circle. The angle runs clockwise from the top, and text at the bottom is turned to stay upright.
struct ArcText: View {
    let text: String
    let radius: CGFloat
    let angle: Double
    private let size: CGFloat = 8.4

    var body: some View {
        let letters = Array(text)
        // Every letter of a monospaced font takes the same arc.
        let step = Double(size * 0.66 / radius) * 180 / Double.pi
        let isBottom = angle == 180

        ZStack {
            ForEach(letters.indices, id: \.self) { index in
                let shift = (Double(index) - Double(letters.count - 1) / 2) * step
                Text(String(letters[index]))
                    .font(.system(size: size, weight: .semibold, design: .monospaced))
                    .fixedSize()
                    .offset(y: isBottom ? radius : -radius)
                    .rotationEffect(.degrees(isBottom ? -shift : angle + shift))
            }
        }
        .opacity(0.78)
    }
}

/// The corners of the radar shape: top, right, bottom, left.
private func diamondPoints(_ shares: [CGFloat], in rect: CGRect) -> [CGPoint] {
    let reach = rect.width / 2
    return [
        CGPoint(x: rect.midX, y: rect.midY - reach * shares[0]),
        CGPoint(x: rect.midX + reach * shares[1], y: rect.midY),
        CGPoint(x: rect.midX, y: rect.midY + reach * shares[2]),
        CGPoint(x: rect.midX - reach * shares[3], y: rect.midY)
    ]
}

struct Diamond: Shape {
    let shares: [CGFloat]

    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.addLines(diamondPoints(shares, in: rect))
        path.closeSubpath()
        return path
    }
}

struct DiamondDots: Shape {
    let shares: [CGFloat]

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for point in diamondPoints(shares, in: rect) {
            path.addEllipse(in: CGRect(x: point.x - 2.8, y: point.y - 2.8, width: 5.6, height: 5.6))
        }
        return path
    }
}
