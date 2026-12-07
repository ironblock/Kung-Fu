import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Moves everything on `manager` (clips, tasks and weight fades) forward by `ms`
 * milliseconds in one update, as if that much time had passed at once. `ms` does not
 * need to be a whole number of fixed steps. A value of 0 does nothing.
 *
 * While fixedDeltaMs is above 0, updateAnimationManager ignores the delta it is given,
 * so the fixed step is switched off for this one update. It is put back afterwards,
 * even if the update throws, so later frames use it as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite number >= 0, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const fixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = fixedDeltaMs;
    }
}
