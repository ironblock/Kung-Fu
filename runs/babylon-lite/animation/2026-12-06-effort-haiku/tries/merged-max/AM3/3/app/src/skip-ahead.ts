import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Moves every group, task and weight fade on `manager` forward by `ms`
 * milliseconds in a single update, as if that much time had passed at once.
 *
 * A manager with a fixed step ignores the delta it is given, so its
 * fixedDeltaMs is cleared for this one update and put back afterwards.
 * Managers without a fixed step are not changed at all. `ms` must be finite
 * and not negative; 0 does nothing.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`skipAhead: ms must be a finite, non-negative number, got ${ms}`);
  }
  if (ms === 0) {
    return;
  }

  const fixedDeltaMs = manager.fixedDeltaMs;
  const hasFixedStep = fixedDeltaMs > 0;
  if (hasFixedStep) {
    manager.fixedDeltaMs = 0;
  }
  try {
    updateAnimationManager(manager, ms);
  } finally {
    if (hasFixedStep) {
      manager.fixedDeltaMs = fixedDeltaMs;
    }
  }
}
