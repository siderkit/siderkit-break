# ADR-0005: Reminder cards never steal keyboard focus

- Status: accepted
- Date: 2026-12-10
- Deciders: project owner

## Context

The reminder card is a separate always-on-top HUD window. The rule from
ADR-0004 focused it whenever the timer was waiting for the user, which included
a finished countdown because the countdown completes into Idle. When that
happened while the user was typing in another program, the card became the
active window: the other program lost the foreground, its IME composition was
cancelled, and the half-typed text could disappear.

Removing `set_focus()` alone was not enough. The window was focusable, and on
Windows `show()` maps to `ShowWindow(SW_SHOW)`, which can activate a focusable
window by itself. The earlier "does not take keyboard focus" check for the
break-complete card passed only because that card reuses a window that is
already visible, so no activation happened.

## Decision

1. A reminder card may take keyboard focus only when Siderkit Break already
   owns the foreground. Being idle, having an open notice, or waiting for an
   answer no longer decides focus.
2. A card shown while another program is in front is non-focusable: Windows
   gets `WS_EX_NOACTIVATE`, GTK gets `accept-focus: false`, and AppKit refuses
   `canBecomeKeyWindow`. Showing it cannot change the active window.
3. Pointing at the card restores focusability and focus through the
   `activate_break_card` command, so buttons, Esc, and Tab stay available once
   the user engages.
4. The same rule covers every card variant: running break, focus complete,
   break complete, and countdown complete.

## Alternatives considered

### Keep the phase heuristic and exclude only the countdown

Rejected. It fixes the reported case but leaves focus complete, an idle break
complete, and the running break card able to interrupt typing in the same way.

### Do not show a card for a finished countdown

Rejected. The card carries "Run again" and matches the other boundaries; being
passive already removes the interruption.

### Add a user setting for focus behavior

Rejected for now. The safe behavior has no downside worth a setting, and every
setting adds translation and support surface.

## Consequences

Positive:

- A boundary can never cancel IME composition or move the keyboard away from
  the user's work.
- One rule replaces the phase-based special cases.

Negative:

- A passive card needs one click before it responds to the keyboard.
- A card the user ignores stays on top until dismissed; the 8-second auto-close
  still applies only to the break-complete card shown while focus runs.

## Follow-up

- Card placement still follows the card window's own monitor; multi-monitor
  placement should follow the monitor of the active window in a later release.
- Manual verification on Windows, macOS, and Linux with an IME is required
  before the next release.
