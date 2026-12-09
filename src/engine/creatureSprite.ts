/**
 * Procedural creature art: every Eidolon species is invented, so there is no real sprite that
 * could ever match it. Instead of one flat circle + a 2-letter abbreviation, each species gets a
 * deterministic (same look every time, keyed off its id) layered silhouette: a body archetype
 * chosen from its id hash, type-tinted shading, and a small accent shape drawn per primary type
 * (a flame tuft for Flame, a fin for Tide, wings for Sky, and so on).
 */
import { TYPE_COLORS } from "./typeColors";

type Rng = () => number;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): Rng {
  let a = seed;
  return function (): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** amt in [-1,1]: negative darkens toward black, positive lightens toward white. */
function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (amt >= 0) {
    return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  }
  const f = 1 + amt;
  return rgbToHex(r * f, g * f, b * f);
}

type Point = [number, number];

interface BodyPlan {
  /** Draws the base silhouette (filled + outlined) and returns the head center for eye placement. */
  draw(ctx: CanvasRenderingContext2D, s: number, rng: Rng, fill: string, outline: string, belly: string): Point;
}

const ARCHETYPES: BodyPlan[] = [
  // Round: a simple blob body, friendly starter-creature silhouette.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.1, s * 0.62, s * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.strokeStyle = outline;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.3, s * 0.34, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      return [0, -s * 0.08];
    },
  },
  // Quadruped: four-legged animal body, head up front.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.strokeStyle = outline;
      for (const lx of [-s * 0.32, -s * 0.1, s * 0.1, s * 0.32]) {
        ctx.fillStyle = shade(fill, -0.25);
        ctx.fillRect(lx - s * 0.06, s * 0.2, s * 0.12, s * 0.38);
        ctx.strokeRect(lx - s * 0.06, s * 0.2, s * 0.12, s * 0.38);
      }
      ctx.beginPath();
      ctx.ellipse(0, s * 0.05, s * 0.5, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.14, s * 0.3, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      const headX = s * 0.46;
      const headY = -s * 0.22;
      ctx.beginPath();
      ctx.ellipse(headX, headY, s * 0.26, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      return [headX, headY];
    },
  },
  // Biped: upright humanoid-ish creature.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.strokeStyle = outline;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.18, s * 0.34, s * 0.46, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      for (const ax of [-s * 0.42, s * 0.42]) {
        ctx.beginPath();
        ctx.ellipse(ax, s * 0.1, s * 0.13, s * 0.3, 0, 0, Math.PI * 2);
        ctx.fillStyle = shade(fill, -0.15);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, s * 0.38, s * 0.22, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      const headY = -s * 0.42;
      ctx.beginPath();
      ctx.ellipse(0, headY, s * 0.28, s * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      return [0, headY];
    },
  },
  // Serpent: a curving chain of shrinking segments.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.strokeStyle = outline;
      const segments: Array<[number, number, number]> = [
        [-s * 0.45, s * 0.42, 0.26],
        [-s * 0.2, s * 0.24, 0.3],
        [s * 0.08, s * 0.14, 0.32],
        [s * 0.36, -s * 0.02, 0.3],
      ];
      for (const [x, y, r] of segments) {
        ctx.beginPath();
        ctx.ellipse(x, y, s * r, s * r * 0.85, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(-s * 0.05, s * 0.2, s * 0.14, s * 0.08, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      const headX = s * 0.62;
      const headY = -s * 0.14;
      ctx.beginPath();
      ctx.ellipse(headX, headY, s * 0.24, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      return [headX, headY];
    },
  },
  // Avian: winged body with a small beak.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.strokeStyle = outline;
      for (const sideSign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.05);
        ctx.quadraticCurveTo(sideSign * s * 0.7, -s * 0.1, sideSign * s * 0.62, s * 0.32);
        ctx.quadraticCurveTo(sideSign * s * 0.3, s * 0.22, 0, s * 0.1);
        ctx.closePath();
        ctx.fillStyle = shade(fill, sideSign < 0 ? -0.15 : -0.05);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, s * 0.05, s * 0.32, s * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.22, s * 0.16, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      const headY = -s * 0.36;
      ctx.beginPath();
      ctx.ellipse(0, headY, s * 0.24, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, headY + s * 0.06);
      ctx.lineTo(s * 0.1, headY + s * 0.06);
      ctx.lineTo(0, headY + s * 0.22);
      ctx.closePath();
      ctx.fillStyle = "#e0a634";
      ctx.fill();
      ctx.stroke();
      return [0, headY];
    },
  },
  // Insectoid: segmented body with thin legs and antennae.
  {
    draw(ctx, s, _rng, fill, outline, belly) {
      ctx.lineWidth = Math.max(1.2, s * 0.03);
      ctx.strokeStyle = outline;
      for (const [lx, ly, ang] of [
        [-s * 0.3, s * 0.1, 0.5],
        [-s * 0.3, s * 0.32, 0.9],
        [s * 0.3, s * 0.1, -0.5],
        [s * 0.3, s * 0.32, -0.9],
      ] as Array<[number, number, number]>) {
        ctx.beginPath();
        ctx.moveTo(lx * 0.4, ly - s * 0.1);
        ctx.lineTo(lx + Math.cos(ang) * s * 0.3, ly + Math.sin(ang) * s * 0.3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, s * 0.22, s * 0.38, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.22, s * 0.2, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      const headY = -s * 0.18;
      ctx.beginPath();
      ctx.ellipse(0, headY, s * 0.26, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const sideSign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sideSign * s * 0.08, headY - s * 0.18);
        ctx.quadraticCurveTo(sideSign * s * 0.3, headY - s * 0.44, sideSign * s * 0.2, headY - s * 0.5);
        ctx.stroke();
      }
      return [0, headY];
    },
  },
];

type AccentFn = (ctx: CanvasRenderingContext2D, s: number, head: Point, rng: Rng, color: string) => void;

const ACCENTS: Record<string, AccentFn> = {
  Flame(ctx, s, [hx, hy], rng, color) {
    const flicker = 0.85 + rng() * 0.3;
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.12, hy - s * 0.2);
    ctx.quadraticCurveTo(hx, hy - s * 0.55 * flicker, hx + s * 0.12, hy - s * 0.2);
    ctx.quadraticCurveTo(hx, hy - s * 0.3, hx - s * 0.12, hy - s * 0.2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = shade(color, 0.4);
    ctx.beginPath();
    ctx.ellipse(hx, hy - s * 0.3, s * 0.06, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  Tide(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.moveTo(hx + s * 0.2, hy + s * 0.1);
    ctx.quadraticCurveTo(hx + s * 0.55, hy - s * 0.05, hx + s * 0.4, hy + s * 0.4);
    ctx.quadraticCurveTo(hx + s * 0.3, hy + s * 0.2, hx + s * 0.2, hy + s * 0.1);
    ctx.fillStyle = color;
    ctx.fill();
  },
  Verdant(ctx, s, [hx, hy], _rng, color) {
    ctx.save();
    ctx.translate(hx, hy - s * 0.3);
    ctx.rotate(-0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.1, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  },
  Storm(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.moveTo(hx + s * 0.1, hy - s * 0.3);
    ctx.lineTo(hx + s * 0.02, hy - s * 0.1);
    ctx.lineTo(hx + s * 0.16, hy - s * 0.12);
    ctx.lineTo(hx + s * 0.06, hy + s * 0.08);
    ctx.lineTo(hx + s * 0.26, hy - s * 0.22);
    ctx.lineTo(hx + s * 0.12, hy - s * 0.2);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  },
  Frost(ctx, s, [hx, hy], _rng, color) {
    for (const dx of [-s * 0.18, 0, s * 0.18]) {
      ctx.beginPath();
      ctx.moveTo(hx + dx, hy - s * 0.2);
      ctx.lineTo(hx + dx - s * 0.05, hy - s * 0.4);
      ctx.lineTo(hx + dx + s * 0.05, hy - s * 0.4);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  },
  Valor(ctx, s, [hx, hy], _rng, color) {
    for (let i = -2; i <= 2; i++) {
      const a = (i / 2) * 0.9;
      ctx.beginPath();
      ctx.moveTo(hx + Math.sin(a) * s * 0.2, hy - Math.cos(a) * s * 0.1);
      ctx.lineTo(hx + Math.sin(a) * s * 0.5, hy - Math.cos(a) * s * 0.5 - s * 0.1);
      ctx.lineTo(hx + Math.sin(a + 0.3) * s * 0.26, hy - Math.cos(a + 0.3) * s * 0.18);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  },
  Venom(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.06, hy + s * 0.15);
    ctx.quadraticCurveTo(hx - s * 0.12, hy + s * 0.4, hx - s * 0.02, hy + s * 0.5);
    ctx.quadraticCurveTo(hx + s * 0.08, hy + s * 0.4, hx - s * 0.06, hy + s * 0.15);
    ctx.fillStyle = color;
    ctx.fill();
  },
  Stone(ctx, s, [hx, hy], rng, color) {
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + rng();
      const px = hx + Math.cos(ang) * s * 0.3;
      const py = hy + s * 0.25 + Math.sin(ang) * s * 0.15;
      ctx.beginPath();
      ctx.arc(px, py, s * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  },
  Sky(ctx, s, [hx, hy], _rng, color) {
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + sideSign * s * 0.4, hy - s * 0.1, hx + sideSign * s * 0.45, hy + s * 0.15);
      ctx.quadraticCurveTo(hx + sideSign * s * 0.2, hy + s * 0.08, hx, hy);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  Mind(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.moveTo(hx, hy - s * 0.2);
    ctx.lineTo(hx, hy - s * 0.44);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, s * 0.03);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy - s * 0.48, s * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  },
  Chitin(ctx, s, [hx, hy], _rng, color) {
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + sideSign * s * 0.1, hy + s * 0.12);
      ctx.lineTo(hx + sideSign * s * 0.3, hy + s * 0.2);
      ctx.lineTo(hx + sideSign * s * 0.12, hy + s * 0.22);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  },
  Obsidian(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.moveTo(hx + s * 0.1, hy - s * 0.1);
    ctx.lineTo(hx + s * 0.4, hy - s * 0.3);
    ctx.lineTo(hx + s * 0.22, hy + s * 0.05);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  },
  Shade(ctx, s, [hx, hy], _rng, color) {
    ctx.globalAlpha = 0.5;
    for (const dx of [-s * 0.3, 0, s * 0.3]) {
      ctx.beginPath();
      ctx.ellipse(hx + dx, hy + s * 0.5, s * 0.1, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  Light(ctx, s, [hx, hy], _rng, color) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(hx, hy, s * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  },
  Forge(ctx, s, [hx, hy], _rng, color) {
    ctx.fillStyle = color;
    ctx.fillRect(hx - s * 0.16, hy + s * 0.08, s * 0.32, s * 0.2);
    ctx.strokeStyle = shade(color, -0.3);
    ctx.strokeRect(hx - s * 0.16, hy + s * 0.08, s * 0.32, s * 0.2);
  },
  Abyss(ctx, s, [hx, hy], _rng, color) {
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + sideSign * s * 0.2, hy + s * 0.4);
      ctx.quadraticCurveTo(hx + sideSign * s * 0.4, hy + s * 0.6, hx + sideSign * s * 0.15, hy + s * 0.7);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, s * 0.04);
      ctx.stroke();
    }
  },
  Mythic(ctx, s, [hx, hy], rng, color) {
    for (let i = 0; i < 4; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = s * (0.4 + rng() * 0.3);
      drawStar(ctx, hx + Math.cos(ang) * dist, hy + Math.sin(ang) * dist, s * 0.05, color);
    }
  },
  Mortal(ctx, s, [hx, hy], _rng, color) {
    ctx.beginPath();
    ctx.ellipse(hx, hy + s * 0.4, s * 0.1, s * 0.04, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  },
};

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    const ha = a + Math.PI / 4;
    ctx.lineTo(cx + Math.cos(ha) * r * 0.35, cy + Math.sin(ha) * r * 0.35);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawEyes(ctx: CanvasRenderingContext2D, s: number, [hx, hy]: Point, spread: number): void {
  for (const sideSign of [-1, 1]) {
    const ex = hx + sideSign * s * spread;
    const ey = hy;
    ctx.beginPath();
    ctx.arc(ex, ey, s * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + sideSign * s * 0.015, ey + s * 0.01, s * 0.04, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1a1a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - sideSign * s * 0.01, ey - s * 0.015, s * 0.014, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
}

/** Draws a deterministic procedural creature centered at (cx, cy); `size` is roughly its radius. */
export function drawCreatureSprite(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, speciesId: string, typeIds: string[]): void {
  const seed = hashString(speciesId);
  const rng = mulberry32(seed);
  const archetype = ARCHETYPES[seed % ARCHETYPES.length];

  const primaryType = typeIds[0] ?? "Mortal";
  const secondaryType = typeIds[1];
  const primaryColor = TYPE_COLORS[primaryType] ?? "#8a8a8a";
  const outline = shade(primaryColor, -0.55);
  const belly = shade(secondaryType ? TYPE_COLORS[secondaryType] ?? primaryColor : primaryColor, 0.35);

  // Ground shadow.
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.56, size * 0.5, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  const head = archetype.draw(ctx, size, rng, primaryColor, outline, belly);

  const accent = ACCENTS[primaryType];
  if (accent) accent(ctx, size, head, rng, shade(primaryColor, -0.1));
  if (secondaryType && secondaryType !== primaryType) {
    const secondaryAccent = ACCENTS[secondaryType];
    if (secondaryAccent) secondaryAccent(ctx, size * 0.75, [head[0], head[1]], rng, shade(TYPE_COLORS[secondaryType] ?? primaryColor, -0.1));
  }

  drawEyes(ctx, size, head, 0.1);
  ctx.restore();
}
