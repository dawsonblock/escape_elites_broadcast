export type GameMode = "title" | "playing" | "paused" | "terminal" | "transition" | "gameover" | "win";
export type Difficulty = "easy" | "normal" | "hard";

export interface Vec2 { x: number; y: number; }
export interface Rect { x: number; y: number; w: number; h: number; }
export interface Circle extends Vec2 { r: number; }

export interface Player extends Circle {
  vx: number;
  vy: number;
  maxSpeed: number;
  accel: number;
  friction: number;
}

export interface Evidence extends Circle { id: string; label: string; }
export interface Door extends Rect { id: string; requiredKey: string; label: string; }
export interface Terminal extends Rect { id: string; title: string; grantsKey: string; body: string; difficulty: number; }

export interface Drone extends Circle {
  id: string;
  speed: number;
  sight: number;
  path: Vec2[];
  target: number;
  state: "patrol" | "search" | "chase";
  angle: number;
  searchTimer: number;
  alertPulse: number;
  lastSeenX: number | null;
  lastSeenY: number | null;
}

export interface TileLayer { name: string; width: number; height: number; data: number[]; opacity: number; visible: boolean; }
export interface Tileset { firstgid: number; name: string; tilewidth: number; tileheight: number; columns: number; tilecount: number; image?: string; }

export interface Level {
  id: string;
  name: string;
  nextLevelId?: string;
  world: { width: number; height: number; tile: number };
  spawn: Vec2;
  tower: Rect;
  terminal: Rect & { id: "relay" };
  walls: Rect[];
  cover: Array<Rect & { label: string }>;
  doors: Door[];
  evidence: Evidence[];
  terminals: Terminal[];
  drones: Drone[];
  tileLayers: TileLayer[];
  tilesets: Tileset[];
}

export interface LevelManifestEntry { id: string; name: string; url: string; }
export interface LevelManifest { startLevelId: string; levels: LevelManifestEntry[]; }

export interface GameSettings {
  fogEnabled: boolean;
  muted: boolean;
  difficulty: Difficulty;
  showObjectiveArrow: boolean;
  tutorialEnabled: boolean;
  reducedMotion: boolean;
}

export interface BalanceProfile {
  suspicionSeenRate: number;
  suspicionNearRate: number;
  suspicionDecayRate: number;
  hackTimeBonus: number;
  hackPenaltyMultiplier: number;
}

export interface GameState {
  mode: GameMode;
  levelId: string;
  player: Player;
  evidenceTaken: Set<string>;
  keysOwned: Set<string>;
  doorsOpen: Set<string>;
  terminalSolved: Set<string>;
  relayHacked: boolean;
  relayHackProgress: number;
  signal: number;
  suspicion: number;
  pausedForModal: boolean;
  drones: Drone[];
  lastMessage: string;
  messageTimer: number;
  tutorialText: string;
  tutorialStep: number;
  shake: number;
  sessionTime: number;
  transitionTimer: number;
}

export interface InputSnapshot {
  x: number;
  y: number;
  action: boolean;
  actionStarted: boolean;
  sneak: boolean;
  start: boolean;
}
