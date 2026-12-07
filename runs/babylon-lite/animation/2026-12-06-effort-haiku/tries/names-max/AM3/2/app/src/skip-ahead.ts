import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Moves everything on `manager` (clips, tasks and weight fades) forward by exactly
 * `ms` milliseconds in a single update, as if that much time had passed at once.
 *
 * A fixed-step manager advances in whole steps of `fixedDeltaMs`, which an arbitrary
 * `ms` does not fit. So for this one update its fixed step is set to 0 (variable step)
 * and put back afterwards, even if the update throws. A manager that is not fixed-step
 * is updated as it is.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`skipAhead: ms must be a finite number >= 0, got ${ms}`);
  }
  if (ms === 0) {
    return;
  }

  const fixedDeltaMs = manager.fixedDeltaMs;

  // Not a positive step means the manager is already variable-step.
  if (!(fixedDeltaMs > 0)) {
    updateAnimationManager(manager, ms);
    return;
  }

  manager.fixedDeltaMs = 0;
  try {
    updateAnimationManager(manager, ms);
  } finally {
    manager.fixedDeltaMs = fixedDeltaMs;
  }
}
