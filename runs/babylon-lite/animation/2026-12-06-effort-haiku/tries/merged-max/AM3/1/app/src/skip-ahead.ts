import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Moves everything on `manager` (clips, tasks and weight fades) forward by `ms`
 * milliseconds in one update, as if that much time had passed at once.
 *
 * A manager with a fixed step ignores the delta it is given, so its step is
 * cleared for this one update and restored afterwards, even if the update
 * throws. Later frames therefore keep the same fixed step as before.
 *
 * `ms` must be finite and not negative. Zero does nothing.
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
