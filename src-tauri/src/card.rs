//! The reminder card window. It is passive by default: a phase boundary never
//! pulls the keyboard away from whatever the user is typing in.

use log::warn;
use tauri::{AppHandle, Manager, PhysicalPosition, WebviewWindow};

/// Shows the reminder card. It takes keyboard focus only when Siderkit Break
/// already owns the foreground; otherwise it stays a passive always-on-top
/// card and the user has to point at it before it answers the keyboard.
pub fn show(app: &AppHandle) {
    let Some(window) = app.get_webview_window("break") else {
        return;
    };
    position(&window);
    let activate = should_activate_card(app_owns_foreground(app));
    // A passive card must not activate. Windows reveals the window with
    // SW_SHOW, which only leaves the foreground alone while the window is not
    // focusable (WS_EX_NOACTIVATE); GTK and AppKit follow the same flag.
    if let Err(error) = window.set_focusable(activate) {
        warn!("failed to set break card focusability: {error}");
    }
    if let Err(error) = window.show() {
        warn!("failed to show the break card: {error}");
        return;
    }
    // X11 ignores pre-map positioning, so repeat it once the card is visible.
    #[cfg(target_os = "linux")]
    position(&window);
    if activate {
        if let Err(error) = window.set_focus() {
            warn!("failed to focus the break card: {error}");
        }
    }
}

pub fn hide(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("break") {
        let _ = window.hide();
    }
}

/// Restores keyboard access after the user points at a passive card.
pub fn activate(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("break")
        .ok_or_else(|| "the break window is missing".to_owned())?;
    window
        .set_focusable(true)
        .map_err(|error| error.to_string())?;
    window.set_focus().map_err(|error| error.to_string())
}

fn position(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let work_area = monitor.work_area();
    let Ok(size) = window.outer_size() else {
        return;
    };
    let x = work_area.position.x + (work_area.size.width as i32 - size.width as i32) / 2;
    let y = work_area.position.y + 48;
    let _ = window.set_position(PhysicalPosition::new(x, y));
}

/// A reminder card may only take keyboard focus when Siderkit Break already
/// owns the foreground. A finished countdown leaves the timer idle, but it ran
/// while the user was working in another program, so "waiting for an answer"
/// is not a reason to grab the keyboard.
fn should_activate_card(app_is_foreground: bool) -> bool {
    app_is_foreground
}

/// True when one of the windows the user can be typing in is the active one.
/// The overlay is deliberately excluded: it is never focusable.
fn app_owns_foreground(app: &AppHandle) -> bool {
    ["main", "break"].iter().any(|label| {
        app.get_webview_window(label)
            .and_then(|window| window.is_focused().ok())
            .unwrap_or(false)
    })
}

#[cfg(test)]
#[path = "card_tests.rs"]
mod tests;
