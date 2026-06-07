# v11 Plan

Do not build v11 until after at least three cold playtests.

## v11 should be evidence-driven

Use exported Z bundles and player notes.

Fix, in order:

1. Tutorial failures.
2. Objective confusion.
3. Unfair drone detection.
4. Hacking puzzle confusion.
5. Level layout dead zones.
6. Art readability.
7. Audio clarity.

## Technical refactor after playtest fixes

Split `Game.ts` into:

- `GameLoop`
- `MenuController`
- `PersistenceController`
- `InteractionSystem`
- `ProgressionSystem`
- `PlayerController`

Do not refactor before fixing proven gameplay problems.
