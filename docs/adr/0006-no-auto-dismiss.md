# ADR-0006: Reminder cards stay until the user acts

- Status: accepted
- Date: 2026-12-11
- Deciders: project owner

## Context

ADR-0004 gave the break-complete card an 8-second auto-close when the next
focus had already started. The owner asked for cards that never disappear on
their own: a reminder that closes itself can be missed, and the timer snapshot
that decides the auto-close can lag the notice, so it could fire even when
focus had not started. Since ADR-0005 removed focus stealing, an open card no
longer needs to get out of the way to protect typing.

## Decision

1. No reminder card closes itself. Every card stays visible until the user
   closes it, chooses an action, or a new phase replaces it.
2. The auto-close progress bar and its animation are removed.

## Alternatives considered

### Keep the 8-second rule only when focus auto-started

Rejected. It can misfire on a stale snapshot, and the owner wants no
auto-close at all.

### Make it a setting

Rejected for now. It adds translation and support surface for a behavior the
owner already decided against.

## Consequences

Positive:

- A reminder cannot be missed because it closed while the user looked away.
- One rule covers every card.

Negative:

- A card the user ignores stays on top until dismissed; it remains passive, so
  it cannot interrupt typing, and Esc or the close button ends it.
