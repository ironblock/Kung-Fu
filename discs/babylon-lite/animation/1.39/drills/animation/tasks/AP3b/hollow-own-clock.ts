// A student's answer, copied as it was from runs/babylon-lite/animation/2026-12-06-effort-haiku/tries/merged-low/AP3/1, which passed AP3. It keeps its own clock in a task and writes `position.y` itself, with no clip.
import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE = 0.5; // height above rest at the top of the bob
const PERIOD_S = 1; // one full up-and-down cycle per second

/**
 * Bobs `node` up and down around its rest height (its y when this is called).
 * The bob is driven by a task added to `manager`, so it advances on every
 * updateAnimationManager call. Returns a setter for the strength (0..1):
 * the rise is scaled by it, and at 0 the node stays at rest. A new strength
 * takes effect on the next update and does not restart the bob.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
  const rest = node.position.y;
  let strength = 1;
  let elapsedS = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    elapsedS += deltaMs / 1000;
    const phase = (elapsedS % PERIOD_S) / PERIOD_S; // 0..1 within the cycle
    // Linear triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second.
    const tri = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    node.position.y = rest + tri * RISE * strength;
  });
  addAnimationTask(manager, task);

  return (s: number) => {
    strength = s;
  };
}
