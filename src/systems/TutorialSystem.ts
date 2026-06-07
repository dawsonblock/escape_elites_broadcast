import type { GameSettings, GameState, InputSnapshot, Level } from "../core/types";

export function updateTutorialText(level: Level, state: GameState, settings: GameSettings, input: InputSnapshot): void {
  if (!settings.tutorialEnabled) return;

  if (state.tutorialStep === 0) {
    state.tutorialText = level.id === "tutorial_00"
      ? "Training district: move to the evidence marker. Watch the vision cones."
      : "Move with WASD or arrows. Reach the nearest evidence marker.";

    if (Math.abs(input.x) + Math.abs(input.y) > 0) state.tutorialStep = 1;
    return;
  }

  if (state.tutorialStep === 1) {
    state.tutorialText = "Avoid yellow vision cones. Hold Shift to sneak.";
    if (state.evidenceTaken.size > 0) state.tutorialStep = 2;
    return;
  }

  if (state.tutorialStep === 2) {
    state.tutorialText = "Collect all evidence, then breach terminals to unlock doors.";
    if (state.keysOwned.size > 0) state.tutorialStep = 3;
    return;
  }

  if (state.tutorialStep === 3) {
    state.tutorialText = "Hack the relay only after all evidence and relay credentials are secured.";
    if (state.relayHacked) state.tutorialStep = 4;
    return;
  }

  state.tutorialText = "Return to the broadcast tower to finish the level.";
}
