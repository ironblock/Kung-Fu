import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const AMPLITUDE = 0.5;
const PERIOD_MS = 1000;

/**
 * Makes a node bob up and down on `manager`, starting at its current height as rest.
 * Each 1 s cycle rises linearly to rest + 0.5 over the first half and falls back to rest over the second half.
 * Returns a setter for the bob strength (0..1, starts at 1); a new value takes effect on the next update.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
  const rest = node.position.y;
  let strength = 1;
  let elapsedMs = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    elapsedMs = (elapsedMs + deltaMs) % PERIOD_MS;
    const phase = elapsedMs / PERIOD_MS;
    const triangle = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    node.position.y = rest + AMPLITUDE * strength * triangle;
  });

  addAnimationTask(manager, task);

  return (s: number) => {
    strength = Math.min(1, Math.max(0, s));
  };
}
