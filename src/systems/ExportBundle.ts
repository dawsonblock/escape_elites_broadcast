import type { GameSettings, LevelManifest } from "../core/types";
import type { FeedbackPayload } from "./Feedback";
import type { SavePayload } from "./SaveSlots";
import type { TelemetrySnapshot } from "./Telemetry";

export interface PlaytestBundle {
  version: 11;
  exportedAt: number;
  settings: GameSettings;
  manifest: LevelManifest;
  telemetry: TelemetrySnapshot;
  feedback: FeedbackPayload[];
  saves: Array<SavePayload | null>;
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadPlaytestBundle(bundle: Omit<PlaytestBundle, "version" | "exportedAt">): void {
  downloadJson(
    `escape-elites-playtest-bundle-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    {
      version: 11,
      exportedAt: Date.now(),
      ...bundle
    } satisfies PlaytestBundle
  );
}
