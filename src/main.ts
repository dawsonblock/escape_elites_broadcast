import "./styles.css";
import { AssetManager } from "./render/Assets";
import { Game } from "./game/Game";
import { loadManifest, loadTiledLevel } from "./loaders/TiledLoader";
import { loadBuildInfo } from "./systems/BuildInfo";
import { showBootError } from "./ui/AppErrorOverlay";

async function main(): Promise<void> {
  const canvas = document.getElementById("game") as HTMLCanvasElement | null;
  if (!canvas) throw new Error("Missing #game canvas");

  const buildInfo = await loadBuildInfo();
  console.info("Escape the Elites build", buildInfo);

  const assets = new AssetManager();
  await assets.load();

  const manifest = await loadManifest();
  const startEntry = manifest.levels.find(level => level.id === manifest.startLevelId) ?? manifest.levels[0];
  if (!startEntry) throw new Error("Level manifest contains no levels.");

  const level = await loadTiledLevel(startEntry.url);
  const game = new Game(canvas, manifest, level, assets);
  game.start();
}

main().catch(err => {
  showBootError(err);
});
