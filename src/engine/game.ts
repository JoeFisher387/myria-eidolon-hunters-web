import { InputManager } from "./input";

export interface Scene {
  onEnter?(): void;
  onExit?(): void;
  update(dt: number, input: InputManager): void;
  render(ctx: CanvasRenderingContext2D, width: number, height: number): void;
}

/** Owns the canvas, input, and the current Scene; drives the requestAnimationFrame loop. */
export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly input = new InputManager();

  private currentScene: Scene | null = null;
  private lastTime = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
  }

  setScene(scene: Scene): void {
    this.currentScene?.onExit?.();
    this.currentScene = scene;
    scene.onEnter?.();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.currentScene?.update(dt, this.input);

    this.ctx.imageSmoothingEnabled = false;
    this.currentScene?.render(this.ctx, this.canvas.width, this.canvas.height);

    requestAnimationFrame(this.tick);
  };
}
