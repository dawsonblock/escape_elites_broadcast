export interface BuildInfo {
  name: string;
  version: string;
  commit: string;
  builtAt: string;
}

export async function loadBuildInfo(): Promise<BuildInfo> {
  try {
    const response = await fetch("/build-info.json", { cache: "no-store" });
    if (!response.ok) throw new Error("build-info unavailable");
    return await response.json() as BuildInfo;
  } catch {
    return {
      name: "escape-elites-broadcast",
      version: "dev",
      commit: "local",
      builtAt: new Date(0).toISOString()
    };
  }
}
