# Claude iPhone widgets

Six Deskset designs rebuilt as Home Screen widgets for the Claude app, each in two versions: **polished** (full colour) and **glass** (gray frosted). No Xcode, no build step.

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

Each widget folder has `polished/` and `glass/`, and each of those holds:


- `widget.js`: layout, data fetching and tap actions.
- `widget.json`: name, the prompt it was made from, the look, the hosts it may reach, the connector, and the update schedule.

## Make it yours

- GitHub user: `USER` at the top of `github/polished/widget.js` and `github/glass/widget.js`.
- Focus length: `FOCUS_MIN` and `BREAK_MIN` in `focus/polished/widget.js` and `focus/glass/widget.js`.

## Not included

Memory and Checkup read system memory and storage, which an iPhone widget can't do, so they exist only in Deskset.
