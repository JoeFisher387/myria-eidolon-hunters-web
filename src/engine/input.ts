/** Tracks currently-held keys and fires a callback on each discrete "press" (keydown edge, not repeat). */

export type Direction = "Up" | "Down" | "Left" | "Right";

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  w: "Up",
  s: "Down",
  a: "Left",
  d: "Right",
  W: "Up",
  S: "Down",
  A: "Left",
  D: "Right",
};

export class InputManager {
  private held = new Set<string>();
  private pressListeners: ((key: string) => void)[] = [];

  constructor() {
    window.addEventListener("keydown", (e) => {
      this.press(e.key);
      if (DIRECTION_KEYS[e.key] || e.key === " " || e.key === "Escape" || e.key.startsWith("Arrow")) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.release(e.key);
    });
    window.addEventListener("blur", () => this.held.clear());
  }

  onPress(listener: (key: string) => void): void {
    this.pressListeners.push(listener);
  }

  /** Marks a key held and fires the press edge - shared by real keydown events and synthetic on-screen touch controls. */
  press(key: string): void {
    if (!this.held.has(key)) {
      for (const listener of this.pressListeners) listener(key);
    }
    this.held.add(key);
  }

  release(key: string): void {
    this.held.delete(key);
  }

  isHeld(key: string): boolean {
    return this.held.has(key);
  }

  /** The current movement direction from held arrow/WASD keys, or null if none/conflicting. */
  getDirection(): Direction | null {
    const dirs = new Set<Direction>();
    for (const key of this.held) {
      const d = DIRECTION_KEYS[key];
      if (d) dirs.add(d);
    }
    if (dirs.has("Up") && !dirs.has("Down")) return "Up";
    if (dirs.has("Down") && !dirs.has("Up")) return "Down";
    if (dirs.has("Left") && !dirs.has("Right")) return "Left";
    if (dirs.has("Right") && !dirs.has("Left")) return "Right";
    return null;
  }

  isConfirmPressed(): boolean {
    return this.held.has(" ") || this.held.has("Enter") || this.held.has("z") || this.held.has("Z");
  }

  isCancelPressed(): boolean {
    return this.held.has("Escape") || this.held.has("x") || this.held.has("X");
  }
}
