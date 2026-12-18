# Deskset

Eight widgets for macOS 14+ and iOS 17+, from one SwiftUI codebase: Tick clock, Dial, Keycaps, GitHub, Memory, Focus, Agenda, Checkup.

Each one has two looks. The full-colour look is the default. The glass look switches on by itself on iOS 26 and macOS 26 when icons and widgets are set to Clear or Tinted:

- iPhone: hold the Home Screen, tap Edit, then Customize, and choose Clear.
- Mac: System Settings, Appearance, Icon & widget style, Clear.

## Run it

Needs Xcode 16 or later.

1. Open `Deskset.xcodeproj`. Under Signing & Capabilities, pick your team for both targets, `Deskset` and `WidgetsExtension`.
2. Mac: choose My Mac as the destination and press Run. Then right-click the desktop, choose Edit Widgets, and search for Deskset.
3. iPhone: connect it, choose it as the destination and press Run. Developer Mode must be on (Settings, Privacy & Security). Then hold the Home Screen, tap Edit, Add Widget, and search for Deskset.
4. Press "Allow calendar access" in the app on each device for the Agenda widget.

With a free Apple ID, the iPhone build stops opening after 7 days. Press Run again to renew it.

## Change it

- GitHub user: first lines of `Widgets/GitHub.swift`. It reads public data only and needs no token.
- Colours: `Widgets/Theme.swift`, `KeyTone` in `Widgets/Keycaps.swift`, and the gradients in each widget's file.
- Glass look: every view reads `isGlass` from the environment. There, only white and opacity survive.
- Dial numerals: `numeralSteps` in `Widgets/Dial.swift`, as pen strokes in a 100 x 100 square.

## Limits that come from WidgetKit

- Real glass exists only in the Clear and Tinted styles. With full-colour icons, the system does not let the wallpaper through a widget.
- Widgets are snapshots, so the dial has no second hand and Memory is a reading every 15 minutes or so, or when you press refresh.
- Focus and mood are saved per device. They do not sync between the Mac and the iPhone.
