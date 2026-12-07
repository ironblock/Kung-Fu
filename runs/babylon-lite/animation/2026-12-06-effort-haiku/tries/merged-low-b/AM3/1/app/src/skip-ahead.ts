import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on an animation manager (clips, tasks and weight fades)
 * by exactly `ms` milliseconds in a single update.
 *
 * A manager with fixedDeltaMs above 0 ignores the delta passed to
 * updateAnimationManager, so its fixed step is cleared for the one update and
 * restored afterwards, even if the update throws.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
  if (!(Number.isFinite(ms) && ms > 0)) {
    throw new RangeError(`skipAhead: ms must be a finite number above 0, got ${ms}`);
  }

  const fixedDeltaMs = manager.fixedDeltaMs;
  manager.fixedDeltaMs = 0;
  try {
    updateAnimationManager(manager, ms);
  } finally {
    manager.fixedDeltaMs = fixedDeltaMs;
  }
}
