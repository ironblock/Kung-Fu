import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update to `onStep`.
 *
 * The report goes through the manager's own `onUpdate` option. The type
 * declares that property readonly, so later blending or weight-fade setup on
 * this manager should not replace it. Each manager gets its own callback, so
 * one manager's updates are never reported by another.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
  return createAnimationManager({
    onUpdate: (deltaMs: number) => {
      onStep(deltaMs);
    },
  });
}
