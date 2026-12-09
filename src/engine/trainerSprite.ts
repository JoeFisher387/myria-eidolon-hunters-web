/** A small procedural top-down trainer sprite (no real human-character art could be sourced in this
 * environment under a clean license), facing-aware, replacing the old flat circle + arrow glyph. */
import type { Direction } from "./input";

const SKIN = "#e8b084";
const SHIRT = "#2f6fb0";
const SHIRT_SHADE = "#244f80";
const PANTS = "#3a3a44";
const HAIR = "#4a2f20";

export interface TrainerPalette {
  shirt: string;
  shirtShade: string;
}

const DEFAULT_PALETTE: TrainerPalette = { shirt: SHIRT, shirtShade: SHIRT_SHADE };

/** `palette` lets NPCs (shopkeeper/nurse/gym leader) reuse this same sprite with a different shirt color. */
export function drawTrainerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  facing: Direction,
  palette: TrainerPalette = DEFAULT_PALETTE,
): void {
  const s = size;

  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.46, s * 0.34, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);

  // Legs
  ctx.fillStyle = PANTS;
  ctx.fillRect(-s * 0.16, s * 0.18, s * 0.13, s * 0.26);
  ctx.fillRect(s * 0.03, s * 0.18, s * 0.13, s * 0.26);

  // Body / shirt
  ctx.fillStyle = facing === "Left" ? palette.shirtShade : palette.shirt;
  ctx.beginPath();
  ctx.moveTo(-s * 0.26, s * 0.2);
  ctx.lineTo(-s * 0.22, -s * 0.12);
  ctx.quadraticCurveTo(0, -s * 0.22, s * 0.22, -s * 0.12);
  ctx.lineTo(s * 0.26, s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#1a1a22";
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.stroke();

  // Arms
  ctx.fillStyle = facing === "Left" ? palette.shirtShade : palette.shirt;
  ctx.fillRect(-s * 0.32, -s * 0.05, s * 0.1, s * 0.22);
  ctx.fillRect(s * 0.22, -s * 0.05, s * 0.1, s * 0.22);

  // Head
  ctx.beginPath();
  ctx.arc(0, -s * 0.32, s * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = SKIN;
  ctx.fill();
  ctx.strokeStyle = "#1a1a22";
  ctx.stroke();

  // Hair (cap-like, shifts slightly with facing)
  const hairDx = facing === "Left" ? -s * 0.04 : facing === "Right" ? s * 0.04 : 0;
  ctx.beginPath();
  ctx.ellipse(hairDx, -s * 0.42, s * 0.22, s * 0.14, 0, Math.PI, 0);
  ctx.fillStyle = HAIR;
  ctx.fill();

  // Face: eyes only when not facing away from the camera.
  if (facing !== "Up") {
    const eyeOffset = facing === "Left" ? -s * 0.06 : facing === "Right" ? s * 0.06 : 0;
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sideSign * s * 0.08 + eyeOffset, -s * 0.32, s * 0.025, 0, Math.PI * 2);
      ctx.fillStyle = "#1a1a22";
      ctx.fill();
    }
  }

  ctx.restore();
}
