import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** One full bob cycle (up and back down), in milliseconds. */
const PERIOD_MS = 1000;
/** Height above rest at full strength. */
const AMPLITUDE = 0.5;

/**
 * Makes `node` bob up and down above its current height (its rest height).
 * The bob runs as a task on `manager`, which the caller updates every frame.
 * Returns a setter for the strength (0..1); a new value takes effect on the
 * next manager update without restarting the bob.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
  const restY = node.position.y;
  let strength = 1;
  // Position within the current cycle, in [0, PERIOD_MS).
  let phaseMs = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
    const p = phaseMs / PERIOD_MS;
    // Linear triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second.
    const tri = p < 0.5 ? 2 * p : 2 * (1 - p);
    node.position.y = restY + AMPLITUDE * strength * tri;
  });
  task.active = true;
  addAnimationTask(manager, task);

  return (s: number) => {
    strength = s;
  };
}
