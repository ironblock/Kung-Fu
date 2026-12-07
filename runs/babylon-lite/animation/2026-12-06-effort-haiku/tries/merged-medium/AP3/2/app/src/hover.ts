import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const CYCLE_S = 1; // one full up-and-down bob per second
const HALF_CYCLE_S = 0.5; // rise over the first half, fall over the second
const RISE = 0.5; // height above rest at full strength

/**
 * Bobs `node` up and down on `manager` from its current height (the rest height).
 * Returns a setter for the bob strength (0..1). A new strength applies at the next update.
 */
export function startHover(
  manager: AnimationManager,
  node: { position: { y: number } },
): (strength: number) => void {
  const rest = node.position.y;
  let strength = 1;
  let phase = 0; // seconds into the current cycle, in [0, CYCLE_S)

  const task = createAnimationTask((m, deltaMs) => {
    // With a fixed delta, the manager uses fixedDeltaMs for every update.
    const dtMs = m.fixedDeltaMs > 0 ? m.fixedDeltaMs : deltaMs;
    phase = (phase + dtMs / 1000) % CYCLE_S;

    // Triangle wave: 0 -> 1 over the first half cycle, 1 -> 0 over the second.
    const tri =
      phase < HALF_CYCLE_S ? phase / HALF_CYCLE_S : (CYCLE_S - phase) / HALF_CYCLE_S;

    node.position.y = rest + RISE * strength * tri;
  });
  addAnimationTask(manager, task);

  return (s: number) => {
    strength = s;
  };
}
