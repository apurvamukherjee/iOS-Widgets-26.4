# Claude iPhone widgets

Twenty-three widgets for the Claude app: six Deskset designs rebuilt as Home Screen widgets for the Claude app, each in two versions, **polished** (full colour) and **glass** (gray frosted), and [17 shortlist widgets](#shortlist-widgets) for developers and focus. No Xcode, no build step.

**Requires:** the Claude app on iPhone or iPad, **iOS 26.4 or later**. Not available on the Mac desktop; use [Deskset](../Deskset) there.

<img src="../docs/images/claude-widgets-renders.png" alt="Claude widgets rendered in the app: polished on the left, glass on the right" width="100%">

<sub>Real renders from the Claude app. Polished on the left, glass on the right.</sub>

| Polished | Glass | Widget | Data | Updates | Open in Claude |
|---|---|---|---|---|---|
| <img src="../docs/images/tick-clock-polished.png" width="160"> | <img src="../docs/images/tick-clock-glass.png" width="160"> | **Tick Clock**<br>[`tick-clock/`](tick-clock) | Device clock | Every minute | [Polished](https://claude.ai/artifact/D1oqKey6LxCqXTja9XPrBN) · [Glass](https://claude.ai/artifact/SHMWEzpUyjNgbJ7LAQtjBE) |
| <img src="../docs/images/dial-polished.png" width="90"> | <img src="../docs/images/dial-glass.png" width="90"> | **Cobalt Dial**<br>[`dial/`](dial) | Device clock | Every minute | [Polished](https://claude.ai/artifact/8bhhqUw446trQuYc1JWWsJ) · [Glass](https://claude.ai/artifact/MNnLYH6rc4JBbfmRH4dWoC) |
| <img src="../docs/images/keycaps-polished.png" width="90"> | <img src="../docs/images/keycaps-glass.png" width="90"> | **Keycaps**<br>[`keycaps/`](keycaps) | Date, tap to log mood | Daily | [Polished](https://claude.ai/artifact/Q2iYtDLESHjzUUS41awiUd) · [Glass](https://claude.ai/artifact/5KuAPXpeueMY598qeqUxE1) |
| <img src="../docs/images/focus-polished.png" width="90"> | <img src="../docs/images/focus-glass.png" width="90"> | **Focus Timer**<br>[`focus/`](focus) | 25 min focus, 5 min breaks | Live countdown | [Polished](https://claude.ai/artifact/5fYtzig1CD1kJEEx821rX8) · [Glass](https://claude.ai/artifact/GkTozTsALAA66LsqEuxyMC) |
| <img src="../docs/images/agenda-polished.png" width="160"> | <img src="../docs/images/agenda-glass.png" width="160"> | **Agenda**<br>[`agenda/`](agenda) | Google Calendar connector | Every 30 min | [Polished](https://claude.ai/artifact/E4ZqWNJZQFE9iGpYBnWy9k) · [Glass](https://claude.ai/artifact/GKT1oXRUZjsWsABGxMuona) |
| <img src="../docs/images/github-polished.png" width="160"> | <img src="../docs/images/github-glass.png" width="160"> | **GitHub Streak**<br>[`github/`](github) | Public contributions, plus a commits / PRs / issues / reviews radar in large and extra large | Hourly | [Polished](https://claude.ai/artifact/EJU1xoPUw257Gfpwiuz2iB) · [Glass](https://claude.ai/artifact/7RDTfDc57CtL9YS7KEQtj5) |

The small previews in the table show the Deskset design each widget is based on.

## Install

1. Open the widget's link in the Claude app on your iPhone.
2. Hold the Home Screen, tap **Edit → Add Widget**, choose **Claude**, and pick the widget and size.
3. Agenda asks you to connect Google Calendar in Claude the first time.

The links are the owner's own widgets. To make one for yourself, ask Claude in the iPhone app for a widget and give it the folder's `widget.json` prompt, or paste its `widget.js`.

## Files

Each of the six Deskset folders has `polished/` and `glass/`. Each shortlist folder holds its files directly. The files are:


- `widget.js`: layout, data fetching and tap actions.
- `widget.json`: name, the prompt it was made from, the look, the hosts it may reach, the connector, and the update schedule.

## Make it yours

- GitHub user: `USER` at the top of `github/polished/widget.js` and `github/glass/widget.js`.
- Focus length: `FOCUS_MIN` and `BREAK_MIN` in `focus/polished/widget.js` and `focus/glass/widget.js`.

## Shortlist widgets

Seventeen more widgets from the [shortlist of 20](https://claude.ai/artifact/Ep7Jb1jb2nLpAPcrPHNXKQ), built for the Claude app in the Deskset look (near-black cards, lime, cobalt, sky and coral). Each has one look and every size: small, medium, large, extra large and the iPad's extra wide, plus Lock Screen.

<img src="../docs/images/claude-widgets-shortlist.png" alt="The 17 shortlist widgets in medium size" width="100%">

<sub>Previews come from the widget checker, with sample data, so the font and the numbers differ a little from the app.</sub>

| Preview | Widget | Data | Updates | Open in Claude |
|---|---|---|---|---|
| <img src="../docs/images/ci-pulse-claude.png" width="260"> | **CI Pulse**<br>[`ci-pulse/`](ci-pulse) | Latest GitHub Actions run for 4 public repos | Every 30 min | [Link](https://claude.ai/artifact/JJtqf2w2H8XMxA6Zizd7mk) |
| <img src="../docs/images/pr-queue-claude.png" width="260"> | **PR Queue**<br>[`pr-queue/`](pr-queue) | Open pull requests in this repo, oldest first | Every 30 min | [Link](https://claude.ai/artifact/Ea4JnKPawo6KMPRPCMgsRR) |
| <img src="../docs/images/release-radar-claude.png" width="260"> | **Release Radar**<br>[`release-radar/`](release-radar) | Latest stable releases of 6 big projects | Hourly | [Link](https://claude.ai/artifact/MhhwFsMaPKahwPjPiRAm3A) |
| <img src="../docs/images/uptime-ping-claude.png" width="260"> | **Uptime Ping**<br>[`uptime-ping/`](uptime-ping) | Cloudflare status, reply time and the last 24 checks | Every 30 min | [Link](https://claude.ai/artifact/8t94btUGa9nZnTwbotT1a8) |
| <img src="../docs/images/npm-downloads-claude.png" width="260"> | **npm Downloads**<br>[`npm-downloads/`](npm-downloads) | Daily downloads of one npm package | Every 6 hours | [Link](https://claude.ai/artifact/S3HeGfahRbz62kA2KZfN3W) |
| <img src="../docs/images/security-alerts-claude.png" width="260"> | **Security Alerts**<br>[`security-alerts/`](security-alerts) | Reviewed npm advisories from GitHub | Hourly | [Link](https://claude.ai/artifact/CAWthofpDGzGyaF65VVceK) |
| <img src="../docs/images/ship-countdown-claude.png" width="260"> | **Ship Countdown**<br>[`ship-countdown/`](ship-countdown) | Days to a release, with a checklist | Daily | [Link](https://claude.ai/artifact/FVPvYHq2TnVBVysF19eRqv) |
| <img src="../docs/images/command-of-the-day-claude.png" width="260"> | **Command of the Day**<br>[`command-of-the-day/`](command-of-the-day) | 31 git, shell and Swift tips | Daily | [Link](https://claude.ai/artifact/CbWGUumbpPUc52BwPXZ87B) |
| <img src="../docs/images/habit-grid-claude.png" width="260"> | **Habit Grid**<br>[`habit-grid/`](habit-grid) | 4 habits, tap to tick, 12-week grid | Daily | [Link](https://claude.ai/artifact/NgcKsKTrECQKBfKrqGE4Cc) |
| <img src="../docs/images/life-progress-claude.png" width="260"> | **Life Progress**<br>[`life-progress/`](life-progress) | Day, week, month and year progress | Every 30 min | [Link](https://claude.ai/artifact/LXHGLBoyHHAMDDEVi4QCGT) |
| <img src="../docs/images/team-clocks-claude.png" width="260"> | **Team Clocks**<br>[`team-clocks/`](team-clocks) | 4 cities, live times and shared work hours | Live | [Link](https://claude.ai/artifact/YDx53YzkV5yiNpJc89YF2u) |
| <img src="../docs/images/multi-timer-claude.png" width="260"> | **Multi Timer**<br>[`multi-timer/`](multi-timer) | Pomodoro, Break, Standup and Tea timers | Live countdown | [Link](https://claude.ai/artifact/3oZCUf2YksPJTUre9FGTyC) |
| <img src="../docs/images/focus-week-claude.png" width="260"> | **Focus Week**<br>[`focus-week/`](focus-week) | 25-minute focus blocks against a 4 h goal | Daily | [Link](https://claude.ai/artifact/HgRymg2hBZxiAQknzV4Hsk) |
| <img src="../docs/images/interruption-log-claude.png" width="260"> | **Interruption Log**<br>[`interruption-log/`](interruption-log) | Tap to count chat pings, meetings, asks, switches | Daily | [Link](https://claude.ai/artifact/YMw2r97VisJrJkDVkQvVQ2) |
| <img src="../docs/images/day-bento-claude.png" width="260"> | **Day Bento**<br>[`day-bento/`](day-bento) | Date, weather where you are, sunrise and sunset | Every 30 min | [Link](https://claude.ai/artifact/EEVcptZ8P7Nqd9iTCqoG9N) |
| <img src="../docs/images/top-three-claude.png" width="260"> | **Top Three**<br>[`top-three/`](top-three) | Today's 3 priorities, ticked off | When you tell Claude | [Link](https://claude.ai/artifact/M5Q6DirZXPbjovk5c7y7fk) |
| <img src="../docs/images/deadlines-claude.png" width="260"> | **Deadlines**<br>[`deadlines/`](deadlines) | Upcoming deadlines with days left | When you tell Claude | [Link](https://claude.ai/artifact/Fc78vdaz8NCYKvRDK2RC7s) |

Top Three and Deadlines read a list you keep up to date by telling Claude in the widget's chat ("my top three today are ..."). Day Bento asks for your location the first time. Multi Timer can't ring or notify you; for an alert, use the Clock or Reminders app.

### Make it yours (shortlist)

- Repos: `REPOS` in [`ci-pulse/widget.js`](ci-pulse/widget.js) and [`release-radar/widget.js`](release-radar/widget.js), `REPO` in [`pr-queue/widget.js`](pr-queue/widget.js).
- Package: `PKG` in [`npm-downloads/widget.js`](npm-downloads/widget.js). Ecosystem: `ECOSYSTEM` in [`security-alerts/widget.js`](security-alerts/widget.js).
- Release: `NAME`, `SHIP`, `START` and `STEPS` in [`ship-countdown/widget.js`](ship-countdown/widget.js).
- `CITIES` in [`team-clocks/widget.js`](team-clocks/widget.js), `HABITS` in [`habit-grid/widget.js`](habit-grid/widget.js), `TIMERS` in [`multi-timer/widget.js`](multi-timer/widget.js), `GOAL` in [`focus-week/widget.js`](focus-week/widget.js), `KINDS` in [`interruption-log/widget.js`](interruption-log/widget.js).
- Top Three and Deadlines: edit `data.json`, or tell Claude.

### Public stand-ins

Widgets can't sign in to your accounts, so four shortlist ideas use public data instead:

- **Deploy board** became Release Radar (public GitHub releases), since Vercel needs a token.
- **Dependabot alerts** became Security Alerts (GitHub's public advisory database).
- **Any metric** became npm Downloads (the public npm downloads API).
- **PR review queue** shows the open PRs of one public repo, not your review requests.

Not built yet: **Time Blocks** and **Next Meeting** (Google Calendar) and **Inbox Glance** (Gmail) need those connectors in Claude. **Quick capture** became Interruption Log, because a widget can't take typed text.

## Not included

Memory and Checkup read system memory and storage, which an iPhone widget can't do, so they exist only in Deskset.
