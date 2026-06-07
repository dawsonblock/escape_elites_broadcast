const SPRITE_NAMES = ["player", "drone", "evidence", "terminal", "door", "tower", "crate", "server"] as const;
export type SpriteName = typeof SPRITE_NAMES[number];

export class AssetManager {
  sprites = new Map<SpriteName, HTMLImageElement>();
  tileImages = new Map<string, HTMLImageElement>();

  async load(): Promise<void> {
    await Promise.all(SPRITE_NAMES.map(name => this.loadSprite(name)));
    await this.loadTileImage("/assets/tiles/neon_tiles.svg");
  }

  private async loadSprite(name: SpriteName): Promise<void> {
    await new Promise<void>(resolve => {
      const img = new Image();
      img.onload = () => { this.sprites.set(name, img); resolve(); };
      img.onerror = () => resolve();
      img.src = `/assets/sprites/${name}.svg`;
    });
  }

  private async loadTileImage(url: string): Promise<void> {
    await new Promise<void>(resolve => {
      const img = new Image();
      img.onload = () => { this.tileImages.set(url, img); resolve(); };
      img.onerror = () => resolve();
      img.src = url;
    });
  }

  sprite(name: SpriteName): HTMLImageElement | undefined {
    return this.sprites.get(name);
  }
}
