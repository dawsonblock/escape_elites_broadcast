# Code Health Notes v13

## Improved

- Gameplay constants are centralized in `GameplayConfig`.
- Tutorial progression is extracted into `TutorialSystem`.
- Release reports are generated automatically.
- Docs audit checks documentation completeness.
- Unit validation checks the new systems.
- Preflight is stronger.

## Still weak

- `Game.ts` remains large.
- UI is still DOM-coupled.
- Hacking puzzle lacks true isolated unit tests.
- No real art/audio pipeline.
- No automated full completion test.

## Next refactor

After playtests, split `Game.ts` into:
- `GameLoop`
- `MenuController`
- `PersistenceController` integration
- `InteractionSystem`
- `ProgressionSystem`
- `PlayerController`

Do not refactor in a vacuum.
