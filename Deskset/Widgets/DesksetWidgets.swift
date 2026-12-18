import SwiftUI
import WidgetKit

@main
struct DesksetWidgets: WidgetBundle {
    var body: some Widget {
        TickClockWidget()
        DialWidget()
        KeycapsWidget()
        GitHubWidget()
        MemoryWidget()
        FocusWidget()
        AgendaWidget()
        CheckupWidget()
    }
}
