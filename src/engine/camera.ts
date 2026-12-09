/** Centers the viewport on a pixel position (the player's smoothed world position). */
export class Camera {
  x = 0;
  y = 0;

  centerOn(worldX: number, worldY: number): void {
    this.x = worldX;
    this.y = worldY;
  }

  /** Top-left world pixel corresponding to screen (0,0) for a viewport of this size. */
  topLeft(viewportWidth: number, viewportHeight: number): { x: number; y: number } {
    return { x: this.x - viewportWidth / 2, y: this.y - viewportHeight / 2 };
  }
}
