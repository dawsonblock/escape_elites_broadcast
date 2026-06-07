import { StorageKeys } from "./StorageKeys";

export interface FeedbackPayload {
  timestamp: number;
  text: string;
}

export class FeedbackStore {
  save(text: string): void {
    const existing = this.list();
    existing.push({ timestamp: Date.now(), text });
    localStorage.setItem(StorageKeys.feedback, JSON.stringify(existing.slice(-20)));
  }

  list(): FeedbackPayload[] {
    try {
      const raw = localStorage.getItem(StorageKeys.feedback);
      if (!raw) return [];
      return JSON.parse(raw) as FeedbackPayload[];
    } catch {
      return [];
    }
  }

  download(): void {
    const payload = {
      version: 11,
      exportedAt: Date.now(),
      feedback: this.list()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `escape-elites-feedback-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  clear(): void {
    localStorage.removeItem(StorageKeys.feedback);
  }
}
