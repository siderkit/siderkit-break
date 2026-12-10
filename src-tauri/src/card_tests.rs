use super::*;

#[test]
fn the_reminder_card_only_takes_focus_when_the_app_already_has_it() {
    // A countdown can end while the user types in another program; being idle
    // or having an open notice must never pull the keyboard away from it.
    assert!(should_activate_card(true));
    assert!(!should_activate_card(false));
}
