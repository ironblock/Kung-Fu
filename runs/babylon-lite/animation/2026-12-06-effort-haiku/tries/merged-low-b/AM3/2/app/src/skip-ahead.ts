import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on an animation manager (groups, tasks and weight fades)
 * by exactly `ms` milliseconds in a single update, regardless of whether the
 * manager uses a fixed step.
 *
 * `fixedDeltaMs` is cleared for the duration of the single update so that `ms`
 * is used as the delta, then restored, so later frames step exactly as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new RangeError(`skipAhead: ms must be a finite positive number, got ${ms}`);
  }

  const fixedDeltaMs = manager.fixedDeltaMs;
  manager.fixedDeltaMs = 0;
  try {
    updateAnimationManager(manager, ms);
  } finally {
    manager.fixedDeltaMs = fixedDeltaMs;
  }
}
