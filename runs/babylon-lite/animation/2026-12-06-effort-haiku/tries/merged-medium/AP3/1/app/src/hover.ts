import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000;
const HOVER_HEIGHT = 0.5;

/**
 * Makes a node bob up and down on `manager`. The height at call time is the rest height.
 * Each second the node rises linearly to rest + 0.5 * strength over the first half, then
 * falls linearly back to rest over the second half. Returns a setter for the strength (0..1).
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
  const restY = node.position.y;
  let strength = 1;
  let elapsedMs = 0;

  // A custom task (not a property group) so the strength is read on every update
  // and each pickup keeps its own clock.
  const task = createAnimationTask((_manager, deltaMs) => {
    elapsedMs += deltaMs;
    const phase = (elapsedMs % PERIOD_MS) / PERIOD_MS; // 0..1
    // Triangle wave: 0 at phase 0, 1 at phase 0.5, 0 at phase 1.
    const rise = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    node.position.y = restY + strength * HOVER_HEIGHT * rise;
  });

  addAnimationTask(manager, task);

  return (s: number) => {
    strength = s;
  };
}
