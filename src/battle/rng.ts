/** A tiny RNG seam mirroring Roblox's Random:NextNumber()/NextInteger(min,max) calls in the ported Luau math, so battle code reads the same on both sides. */

export interface Rng {
  next(): number; // [0, 1)
  nextInt(min: number, max: number): number; // inclusive both ends
}

export function makeRng(): Rng {
  return {
    next: () => Math.random(),
    nextInt: (min, max) => min + Math.floor(Math.random() * (max - min + 1)),
  };
}
