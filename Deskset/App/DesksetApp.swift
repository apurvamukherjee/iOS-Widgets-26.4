import EventKit
import SwiftUI
import WidgetKit

@main
struct DesksetApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

struct ContentView: View {
    @State private var access = EKEventStore.authorizationStatus(for: .event)

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text("Deskset").font(.largeTitle.bold())
            Text(placement)
            VStack(alignment: .leading, spacing: 4) {
                Text("Glass look").font(.headline)
                Text(glass)
            }

            if access == .notDetermined {
                Button("Allow calendar access") {
                    Task {
                        _ = try? await EKEventStore().requestFullAccessToEvents()
                        access = EKEventStore.authorizationStatus(for: .event)
                        WidgetCenter.shared.reloadAllTimelines()
                    }
                }
                .buttonStyle(.borderedProminent)
            } else if access == .fullAccess {
                Label("The Agenda widget can read your calendar.", systemImage: "checkmark.circle.fill")
            } else {
                Label("Calendar access is off. Turn it on under Privacy in Settings.", systemImage: "calendar.badge.exclamationmark")
            }

            Button("Reload all widgets") {
                WidgetCenter.shared.reloadAllTimelines()
            }
        }
        .padding(28)
        .frame(maxWidth: 440, maxHeight: .infinity, alignment: .topLeading)
    }

    private var placement: String {
        #if os(macOS)
        return "Right-click the desktop, choose Edit Widgets, and search for Deskset."
        #else
        return "Hold an empty spot on the Home Screen, tap Edit, then Add Widget, and search for Deskset."
        #endif
    }

    private var glass: String {
        #if os(macOS)
        return "In System Settings, open Appearance and set Icon & widget style to Clear. The widgets switch by themselves."
        #else
        return "Hold the Home Screen, tap Edit, then Customize, and choose Clear. The widgets switch by themselves."
        #endif
    }
}
