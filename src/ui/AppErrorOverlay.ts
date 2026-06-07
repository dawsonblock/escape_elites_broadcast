export function showBootError(error: unknown): void {
  const message = error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : String(error);
  document.body.innerHTML = `
    <main style="min-height:100vh;background:#0b0f1a;color:#f8fafc;padding:24px;font-family:system-ui">
      <h1 style="margin-top:0;color:#ff8a8a">Game failed to boot</h1>
      <p>Copy this error into the issue report.</p>
      <pre style="white-space:pre-wrap;background:#111827;border:1px solid #334155;padding:16px;border-radius:12px;overflow:auto">${escapeHtml(message)}</pre>
    </main>
  `;
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
