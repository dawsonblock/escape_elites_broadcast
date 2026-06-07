export const STORAGE_NAMESPACE = "escape_elites_broadcast";
export const STORAGE_VERSION = 11;

export const StorageKeys = {
  settings: `${STORAGE_NAMESPACE}_v${STORAGE_VERSION}_settings`,
  telemetry: `${STORAGE_NAMESPACE}_v${STORAGE_VERSION}_telemetry`,
  feedback: `${STORAGE_NAMESPACE}_v${STORAGE_VERSION}_feedback`,
  saveSlot(slot: number): string {
    return `${STORAGE_NAMESPACE}_v${STORAGE_VERSION}_slot_${slot}`;
  }
} as const;

export function isValidSlot(slot: number): boolean {
  return Number.isInteger(slot) && slot >= 1 && slot <= 3;
}
