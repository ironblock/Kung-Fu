import { updateAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on `manager` (clips, tasks, weight fades) by exactly `ms`
 * milliseconds in a single update, as if that much time had passed at once.
 *
 * For a fixed-step manager (`fixedDeltaMs > 0`) the manager's step size is set to
 * `ms` for the duration of the one update, so the skip is not rounded to whole
 * fixed steps. The original `fixedDeltaMs` is restored afterwards, so later frames
 * run with the same fixed step as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }

    const fixedDeltaMs = manager.fixedDeltaMs;
    if (fixedDeltaMs > 0) {
        manager.fixedDeltaMs = ms;
        try {
            updateAnimationManager(manager, ms);
        } finally {
            manager.fixedDeltaMs = fixedDeltaMs;
        }
        return;
    }

    updateAnimationManager(manager, ms);
}
