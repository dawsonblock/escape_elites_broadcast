import type { Drone, Level, LevelManifest, Rect, TileLayer, Tileset } from "../core/types";

type TiledProperty = { name: string; type?: string; value: string | number | boolean };
type TiledObject = { id: number; name?: string; type?: string; x: number; y: number; width?: number; height?: number; properties?: TiledProperty[] };
type TiledLayer = { id: number; name: string; type: "objectgroup" | "tilelayer"; objects?: TiledObject[]; width?: number; height?: number; data?: number[]; opacity?: number; visible?: boolean };
type TiledTileset = { firstgid: number; name: string; tilewidth: number; tileheight: number; columns: number; tilecount: number; image?: string };
type TiledMap = { type: "map"; width: number; height: number; tilewidth: number; tileheight: number; properties?: TiledProperty[]; layers: TiledLayer[]; tilesets?: TiledTileset[] };

export async function loadManifest(url = "/levels/manifest.json"): Promise<LevelManifest> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Failed to load level manifest: ${url}`);
  return await response.json() as LevelManifest;
}

export async function loadTiledLevel(url: string): Promise<Level> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Failed to load Tiled map: ${url}`);
  const map = await response.json() as TiledMap;
  const level = normalizeTiledMap(map);
  const errors = validateLevel(level);
  if (errors.length) throw new Error(`Invalid map ${url}:\n${errors.join("\n")}`);
  return level;
}

export function normalizeTiledMap(map: TiledMap): Level {
  const level: Level = {
    id: getMapProp(map, "id", "district"),
    name: getMapProp(map, "name", "District"),
    nextLevelId: getMapProp(map, "nextLevelId", ""),
    world: { width: map.width * map.tilewidth, height: map.height * map.tileheight, tile: map.tilewidth },
    spawn: { x: 80, y: 80 },
    tower: { x: 70, y: 70, w: 88, h: 88 },
    terminal: { id: "relay", x: 0, y: 0, w: 76, h: 54 },
    walls: [],
    cover: [],
    doors: [],
    evidence: [],
    terminals: [],
    drones: [],
    tileLayers: [],
    tilesets: (map.tilesets ?? []).map(ts => ({ ...ts })) as Tileset[]
  };

  for (const layer of map.layers || []) {
    if (layer.type === "tilelayer") {
      level.tileLayers.push({
        name: layer.name,
        width: layer.width ?? map.width,
        height: layer.height ?? map.height,
        data: layer.data ?? [],
        opacity: layer.opacity ?? 1,
        visible: layer.visible ?? true
      } satisfies TileLayer);
      continue;
    }

    if (layer.type !== "objectgroup") continue;

    for (const obj of layer.objects || []) {
      const p = props(obj);
      const base: Rect = { x: obj.x, y: obj.y, w: obj.width || 1, h: obj.height || 1 };

      switch (obj.type) {
        case "spawn": level.spawn = { x: obj.x, y: obj.y }; break;
        case "tower": level.tower = base; break;
        case "wall": level.walls.push(base); break;
        case "cover": level.cover.push({ ...base, label: obj.name || "cover" }); break;
        case "door": level.doors.push({ ...base, id: String(p.id || obj.name || `door_${obj.id}`), requiredKey: String(p.requiredKey || "key"), label: String(p.label || obj.name || "Door") }); break;
        case "evidence": level.evidence.push({ id: String(p.id || obj.name || `evidence_${obj.id}`), x: obj.x, y: obj.y, r: Math.max(12, Math.min(obj.width || 28, obj.height || 28) / 2), label: String(p.label || obj.name || "Evidence") }); break;
        case "terminal": level.terminals.push({ ...base, id: String(p.id || obj.name || `terminal_${obj.id}`), title: String(p.title || obj.name || "Terminal"), grantsKey: String(p.grantsKey || "key"), body: String(p.body || "Terminal node."), difficulty: Number(p.difficulty || 1) }); break;
        case "relay": level.terminal = { ...base, id: "relay" }; break;
        case "drone": level.drones.push({
          id: obj.name || `drone_${obj.id}`,
          x: obj.x, y: obj.y,
          r: Math.max(12, Math.min(obj.width || 28, obj.height || 28) / 2),
          speed: Number(p.speed || 80),
          sight: Number(p.sight || 150),
          path: parsePath(String(p.path || ""), obj.x, obj.y),
          target: 1, state: "patrol", angle: 0, searchTimer: 0, alertPulse: 0, lastSeenX: null, lastSeenY: null
        } satisfies Drone);
        break;
      }
    }
  }

  if (!level.nextLevelId) delete level.nextLevelId;
  return level;
}

export function validateLevel(level: Level): string[] {
  const errors: string[] = [];
  if (!level.id) errors.push("Map missing id property.");
  if (!level.name) errors.push("Map missing name property.");
  if (!Number.isFinite(level.spawn.x) || !Number.isFinite(level.spawn.y)) errors.push("Map must contain one valid spawn object.");
  if (!level.terminal || level.terminal.w <= 1 || level.terminal.h <= 1) errors.push("Map must contain a valid relay object.");
  if (!level.tower || level.tower.w <= 1 || level.tower.h <= 1) errors.push("Map must contain a valid tower object.");
  if (!level.evidence.length) errors.push("Map should contain at least one evidence object.");
  if (!level.terminals.length) errors.push("Map should contain at least one terminal object.");

  const doorIds = new Set<string>();
  for (const door of level.doors) {
    if (!door.id) errors.push("Door missing id.");
    if (!door.requiredKey) errors.push(`Door ${door.id || "unknown"} missing requiredKey.`);
    if (doorIds.has(door.id)) errors.push(`Duplicate door id: ${door.id}`);
    doorIds.add(door.id);
  }

  const terminalIds = new Set<string>();
  for (const terminal of level.terminals) {
    if (!terminal.id) errors.push("Terminal missing id.");
    if (!terminal.title) errors.push(`Terminal ${terminal.id || "unknown"} missing title.`);
    if (!terminal.grantsKey) errors.push(`Terminal ${terminal.id || "unknown"} missing grantsKey.`);
    if (terminalIds.has(terminal.id)) errors.push(`Duplicate terminal id: ${terminal.id}`);
    terminalIds.add(terminal.id);
  }

  for (const drone of level.drones) if (drone.path.length < 2) errors.push(`Drone ${drone.id} path must contain at least two points.`);
  for (const layer of level.tileLayers) if (layer.data.length !== layer.width * layer.height) errors.push(`Tile layer ${layer.name} data length mismatch.`);
  return errors;
}

function props(obj: TiledObject): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const p of obj.properties || []) result[p.name] = p.value;
  return result;
}

function getMapProp(map: TiledMap, name: string, fallback: string): string {
  const found = (map.properties || []).find(p => p.name === name);
  return found ? String(found.value) : fallback;
}

function parsePath(raw: string, startX: number, startY: number): Array<{ x: number; y: number }> {
  if (!raw) return [{ x: startX, y: startY }];
  return raw.split(";").map(pair => {
    const [x, y] = pair.split(",").map(Number);
    return { x, y };
  }).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
}
