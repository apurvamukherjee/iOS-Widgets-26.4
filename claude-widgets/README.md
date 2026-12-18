# Claude iPhone widgets

Six Deskset designs rebuilt as Home Screen widgets for the Claude app. No Xcode, no build step.

**Requires:** the Claude app on iPhone or iPad, **iOS 26.4 or later**. Not available on the Mac desktop; use [Deskset](../Deskset) there.

| | Widget | Folder | Data | Updates | Open in Claude |
|---|---|---|---|---|---|
| <img src="../docs/images/tick-clock-polished.png" width="160"> | **Tick Clock** | [`tick-clock/`](tick-clock) | Device clock | Every minute | [Link](https://claude.ai/artifact/D1oqKey6LxCqXTja9XPrBN) |
| <img src="../docs/images/dial-polished.png" width="90"> | **Cobalt Dial** | [`dial/`](dial) | Device clock | Every minute | [Link](https://claude.ai/artifact/8bhhqUw446trQuYc1JWWsJ) |
| <img src="../docs/images/keycaps-polished.png" width="90"> | **Keycaps** | [`keycaps/`](keycaps) | Date, tap to log mood | Daily | [Link](https://claude.ai/artifact/Q2iYtDLESHjzUUS41awiUd) |
| <img src="../docs/images/focus-polished.png" width="90"> | **Focus Timer** | [`focus/`](focus) | 25 min focus, 5 min breaks | Live countdown | [Link](https://claude.ai/artifact/5fYtzig1CD1kJEEx821rX8) |
| <img src="../docs/images/agenda-polished.png" width="160"> | **Agenda** | [`agenda/`](agenda) | Google Calendar connector | Every 30 min | [Link](https://claude.ai/artifact/E4ZqWNJZQFE9iGpYBnWy9k) |
| <img src="../docs/images/github-polished.png" width="160"> | **GitHub Streak** | [`github/`](github) | Public contributions | Hourly | [Link](https://claude.ai/artifact/EJU1xoPUw257Gfpwiuz2iB) |

Previews show the Deskset design each widget is based on.

## Install

1. Open the widget's link in the Claude app on your iPhone.
2. Hold the Home Screen, tap **Edit → Add Widget**, choose **Claude**, and pick the widget and size.
3. Agenda asks you to connect Google Calendar in Claude the first time.

The links are the owner's own widgets. To make one for yourself, ask Claude in the iPhone app for a widget and give it the folder's `widget.json` prompt, or paste its `widget.js`.

## Files

- `widget.js`: layout, data fetching and tap actions.
- `widget.json`: name, the prompt it was made from, the look, the hosts it may reach, the connector, and the update schedule.

## Make it yours

- GitHub user: `USER` at the top of [`github/widget.js`](github/widget.js).
- Focus length: `FOCUS_MIN` and `BREAK_MIN` in [`focus/widget.js`](focus/widget.js).

## Not included

Memory and Checkup read Mac system stats, so they exist only in Deskset.
