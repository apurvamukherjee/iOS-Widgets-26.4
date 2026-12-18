<div align="center">

<img src="docs/images/hero.png" alt="Widgets by Apurva: two iPhones showing the polished and glass looks" width="100%">

# iPhone Widgets for iOS 26.4

**A small library of Home Screen widgets, each drawn twice: a full-colour polished look and a Clear glass look.**

![iOS 26.4+](https://img.shields.io/badge/iOS-26.4%2B-0A84FF?style=flat-square&logo=apple&logoColor=white)
![macOS 14+](https://img.shields.io/badge/macOS-14%2B-555?style=flat-square&logo=apple&logoColor=white)
![Xcode 16+](https://img.shields.io/badge/Xcode-16%2B-147EFB?style=flat-square&logo=xcode&logoColor=white)
![SwiftUI](https://img.shields.io/badge/SwiftUI-WidgetKit-F05138?style=flat-square&logo=swift&logoColor=white)

[Widgets](#the-widgets) · [Two ways to install](#two-ways-to-install) · [Deskset in Xcode](#deskset-xcode-project) · [Claude widgets](#claude-iphone-widgets) · [Limits](#limits) · [Screenshots](#screenshots)

</div>

---

## What's inside

| | Path | What it is | Runs on |
|---|---|---|---|
| 🧱 | [`Deskset/`](Deskset) | SwiftUI + WidgetKit Xcode project with ten widget layouts | iPhone (iOS 17+, glass on iOS 26) and Mac (macOS 14+) |
| ✳️ | [`claude-widgets/`](claude-widgets) | Six of the designs plus 17 developer and focus widgets for the Claude app, no Xcode needed | iPhone and iPad on iOS 26.4+ |
| 🎨 | [`design/`](design) | The scripts that draw the design sheets | Any machine with Python |
| 🖼️ | [`docs/images/`](docs/images) | Every preview used in this README | |

## The widgets

Every widget has two looks. **Polished** is the default full-colour version. **Glass** turns on by itself when the Home Screen is set to Clear or Tinted on iOS 26, where only white and opacity survive and the wallpaper shows through.

### Tick clock
A digital clock ringed by 60 minute ticks. Ticks you've passed brighten towards the current minute, which glows lime. The sun and moon row shows the part of the day.

<img src="docs/images/tick-clock-compare.png" alt="Tick clock, polished and glass" width="100%">

<details><summary>Stacked small version</summary>

<img src="docs/images/tick-clock-stacked-compare.png" alt="Tick clock stacked, polished and glass" width="70%">
</details>

### Dial
An analogue face with oversized, outlined 12, 3, 6 and 9 on cobalt, and a lime hour hand.

<img src="docs/images/dial-compare.png" alt="Dial, polished and glass" width="70%">

### Keycaps
The day, date, month and your mood as chunky mechanical keycaps in a pixel font. Tap the mood key to change it.

<img src="docs/images/keycaps-compare.png" alt="Keycaps, polished and glass" width="70%">
<img src="docs/images/keycaps-wide-compare.png" alt="Keycaps wide, polished and glass" width="100%">

### GitHub streak
Your current streak, a contribution grid for recent weeks, and a radar of commits, pull requests, reviews and issues. Reads public data only, no token.

<img src="docs/images/github-compare.png" alt="GitHub streak, polished and glass" width="100%">

### Memory
Used memory out of the total, as a dot grid split into apps, wired and compressed, with a refresh button.

<img src="docs/images/memory-compare.png" alt="Memory, polished and glass" width="70%">

### Focus
A focus timer with today's total, a bar of focus and break blocks, and Stop and Break buttons.

<img src="docs/images/focus-compare.png" alt="Focus, polished and glass" width="70%">

### Agenda
Today's calendar as a timeline with a now line and the next event in the corner.

<img src="docs/images/agenda-compare.png" alt="Agenda, polished and glass" width="100%">

### Checkup
A health check for the device: free storage, uptime, and a warning strip when something needs a look.

<img src="docs/images/checkup-compare.png" alt="Checkup, polished and glass" width="70%">

<details><summary>All widgets side by side</summary>

<img src="docs/images/overview.png" alt="All Deskset widgets, polished and glass" width="70%">
</details>

<details><summary>Full design sheets</summary>

| Polished | Glass |
|---|---|
| <img src="docs/images/sheet-polished.png" width="380"> | <img src="docs/images/sheet-glass.png" width="380"> |
</details>

## Two ways to install

| | Claude widgets | Deskset Xcode project |
|---|---|---|
| Needs | The Claude app on iOS 26.4 or later | A Mac with Xcode 16+, an Apple ID |
| iPhone / iPad | ✅ | ✅ (iOS 17+, glass on iOS 26) |
| Mac desktop | ❌ | ✅ (macOS 14+) |
| Build step | None | Build and run from Xcode |
| Free Apple ID | Not needed | iPhone build expires after 7 days |

## Deskset Xcode project

1. Clone the repo and open `Deskset/Deskset.xcodeproj` in Xcode 16 or later.
   ```sh
   git clone https://github.com/apurvamukherjee/iPhone-Widgets-IOS-26.4-.git
   open iPhone-Widgets-IOS-26.4-/Deskset/Deskset.xcodeproj
   ```
2. Under **Signing & Capabilities**, pick your team for both targets, `Deskset` and `WidgetsExtension`. If the bundle ID is taken, change `com.apurvamukherjee` to your own prefix.
3. **Mac:** choose *My Mac* and press Run. Right-click the desktop, choose **Edit Widgets**, and search for Deskset.
4. **iPhone:** connect it, choose it as the destination and press Run. Developer Mode must be on (Settings → Privacy & Security). Then hold the Home Screen, tap **Edit → Add Widget**, and search for Deskset.
5. Open the app on each device and press **Allow calendar access** for Agenda.

**Turn on the glass look**
- iPhone: hold the Home Screen, tap **Edit → Customize**, choose **Clear**.
- Mac: **System Settings → Appearance → Icon & widget style → Clear**.

**Make it yours**
- GitHub user: `gitHubUser` at the top of [`Widgets/GitHub.swift`](Deskset/Widgets/GitHub.swift).
- Colours: [`Widgets/Theme.swift`](Deskset/Widgets/Theme.swift), `KeyTone` in [`Widgets/Keycaps.swift`](Deskset/Widgets/Keycaps.swift), and the gradients in each widget's file.
- Glass: every view reads `isGlass` from the environment.
- Dial numerals: `numeralSteps` in [`Widgets/Dial.swift`](Deskset/Widgets/Dial.swift), as pen strokes in a 100 × 100 square.

## Claude iPhone widgets

Six of the designs rebuilt as widgets for the Claude app, each in a polished and a glass version, so they install straight from the app with no Xcode.

**Requirements:** the Claude app on an iPhone or iPad running **iOS 26.4 or later**. They don't run on the Mac desktop; use Deskset there.

<img src="docs/images/claude-widgets-renders.png" alt="Claude widgets rendered in the app: polished on the left, glass on the right" width="80%">

<sub>Real renders from the Claude app. Polished on the left, glass on the right.</sub>

| Widget | Data | Updates | Open in Claude |
|---|---|---|---|
| [Tick Clock](claude-widgets/tick-clock) | Device clock | Every minute | [Polished](https://claude.ai/artifact/D1oqKey6LxCqXTja9XPrBN) · [Glass](https://claude.ai/artifact/SHMWEzpUyjNgbJ7LAQtjBE) |
| [Cobalt Dial](claude-widgets/dial) | Device clock | Every minute | [Polished](https://claude.ai/artifact/8bhhqUw446trQuYc1JWWsJ) · [Glass](https://claude.ai/artifact/MNnLYH6rc4JBbfmRH4dWoC) |
| [Keycaps](claude-widgets/keycaps) | Date, tap to log mood | Daily | [Polished](https://claude.ai/artifact/Q2iYtDLESHjzUUS41awiUd) · [Glass](https://claude.ai/artifact/5KuAPXpeueMY598qeqUxE1) |
| [Focus Timer](claude-widgets/focus) | 25 min focus, 5 min breaks | Live countdown | [Polished](https://claude.ai/artifact/5fYtzig1CD1kJEEx821rX8) · [Glass](https://claude.ai/artifact/GkTozTsALAA66LsqEuxyMC) |
| [Agenda](claude-widgets/agenda) | Google Calendar connector | Every 30 min | [Polished](https://claude.ai/artifact/E4ZqWNJZQFE9iGpYBnWy9k) · [Glass](https://claude.ai/artifact/GKT1oXRUZjsWsABGxMuona) |
| [GitHub Streak](claude-widgets/github) | Public contributions, plus a commits / PRs / issues / reviews radar in large and extra large | Hourly | [Polished](https://claude.ai/artifact/EJU1xoPUw257Gfpwiuz2iB) · [Glass](https://claude.ai/artifact/7RDTfDc57CtL9YS7KEQtj5) |

**Install**
1. Open the widget's Polished or Glass link in the Claude app.
2. Hold the Home Screen, tap **Edit → Add Widget**, choose **Claude**, and pick the widget and size.
3. Agenda asks you to connect Google Calendar in Claude the first time.

### Shortlist widgets

Seventeen more widgets for developers and focus, in the Deskset look, each in every size. Details, previews and the public-data notes are in [`claude-widgets/`](claude-widgets#shortlist-widgets).

<img src="docs/images/claude-widgets-shortlist.png" alt="The 17 shortlist widgets in medium size" width="80%">

| Widget | Data | Updates | Open in Claude |
|---|---|---|---|
| [CI Pulse](claude-widgets/ci-pulse) | Latest GitHub Actions run for 4 public repos | Every 30 min | [Link](https://claude.ai/artifact/JJtqf2w2H8XMxA6Zizd7mk) |
| [PR Queue](claude-widgets/pr-queue) | Open pull requests in this repo, oldest first | Every 30 min | [Link](https://claude.ai/artifact/Ea4JnKPawo6KMPRPCMgsRR) |
| [Release Radar](claude-widgets/release-radar) | Latest stable releases of 6 big projects | Hourly | [Link](https://claude.ai/artifact/MhhwFsMaPKahwPjPiRAm3A) |
| [Uptime Ping](claude-widgets/uptime-ping) | Cloudflare status, reply time and the last 24 checks | Every 30 min | [Link](https://claude.ai/artifact/8t94btUGa9nZnTwbotT1a8) |
| [npm Downloads](claude-widgets/npm-downloads) | Daily downloads of one npm package | Every 6 hours | [Link](https://claude.ai/artifact/S3HeGfahRbz62kA2KZfN3W) |
| [Security Alerts](claude-widgets/security-alerts) | Reviewed npm advisories from GitHub | Hourly | [Link](https://claude.ai/artifact/CAWthofpDGzGyaF65VVceK) |
| [Ship Countdown](claude-widgets/ship-countdown) | Days to a release, with a checklist | Daily | [Link](https://claude.ai/artifact/FVPvYHq2TnVBVysF19eRqv) |
| [Command of the Day](claude-widgets/command-of-the-day) | 31 git, shell and Swift tips | Daily | [Link](https://claude.ai/artifact/CbWGUumbpPUc52BwPXZ87B) |
| [Habit Grid](claude-widgets/habit-grid) | 4 habits, tap to tick, 12-week grid | Daily | [Link](https://claude.ai/artifact/NgcKsKTrECQKBfKrqGE4Cc) |
| [Life Progress](claude-widgets/life-progress) | Day, week, month and year progress | Every 30 min | [Link](https://claude.ai/artifact/LXHGLBoyHHAMDDEVi4QCGT) |
| [Team Clocks](claude-widgets/team-clocks) | 4 cities, live times and shared work hours | Live | [Link](https://claude.ai/artifact/YDx53YzkV5yiNpJc89YF2u) |
| [Multi Timer](claude-widgets/multi-timer) | Pomodoro, Break, Standup and Tea timers | Live countdown | [Link](https://claude.ai/artifact/3oZCUf2YksPJTUre9FGTyC) |
| [Focus Week](claude-widgets/focus-week) | 25-minute focus blocks against a 4 h goal | Daily | [Link](https://claude.ai/artifact/HgRymg2hBZxiAQknzV4Hsk) |
| [Interruption Log](claude-widgets/interruption-log) | Tap to count chat pings, meetings, asks, switches | Daily | [Link](https://claude.ai/artifact/YMw2r97VisJrJkDVkQvVQ2) |
| [Day Bento](claude-widgets/day-bento) | Date, weather where you are, sunrise and sunset | Every 30 min | [Link](https://claude.ai/artifact/EEVcptZ8P7Nqd9iTCqoG9N) |
| [Top Three](claude-widgets/top-three) | Today's 3 priorities, ticked off | When you tell Claude | [Link](https://claude.ai/artifact/M5Q6DirZXPbjovk5c7y7fk) |
| [Deadlines](claude-widgets/deadlines) | Upcoming deadlines with days left | When you tell Claude | [Link](https://claude.ai/artifact/Fc78vdaz8NCYKvRDK2RC7s) |

## Limits

These come from WidgetKit and iOS, not from the designs.

- **Real glass needs Clear or Tinted.** With full-colour icons the system doesn't let the wallpaper through a widget, so you get the polished look.
- **Widgets are snapshots.** There's no ticking second hand. Clocks update each minute; Memory and GitHub refresh about every 15 minutes or when you tap refresh.
- **No sync between devices.** Focus sessions and mood are stored per device.
- **Free Apple ID builds expire.** A Deskset build on iPhone stops opening after 7 days; press Run again to renew it.
- **Claude widgets are iPhone and iPad only**, on iOS 26.4 or later. Memory and Checkup read system stats, so they exist only in Deskset.

## Screenshots

Real Home Screen screenshots go here.

<!-- screenshots: add files to docs/screenshots/ and list them below -->

## Regenerating the previews

The previews are cropped from the two design sheets:

```sh
python3 tools/previews.py "<folder with Deskset polished.png and Deskset glass.png>" docs/images
```

To redraw the sheets themselves, see [`design/`](design).

## Repo layout

```
Deskset/            Xcode project (app + WidgetsExtension)
  App/              host app, calendar permission
  Widgets/          one Swift file per widget + Theme, PixelFont
claude-widgets/     widgets for the Claude app (iOS 26.4+): 6 Deskset designs + 17 shortlist widgets
design/             sheet generators (build.py, v2.py)
tools/previews.py   crops and composes README images
tools/hero/         draws the hero image
docs/images/        README images
```
