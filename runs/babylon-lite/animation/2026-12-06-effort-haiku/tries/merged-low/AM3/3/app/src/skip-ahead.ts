import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on `manager` (clips, tasks, weight fades) by exactly `ms`
 * milliseconds in a single update.
 *
 * A manager with a fixed step ignores the delta passed to updateAnimationManager
 * and always steps by fixedDeltaMs, so it cannot skip an arbitrary amount that way.
 * We therefore clear fixedDeltaMs for the one update and restore the original value
 * afterwards (also on error), so later frames use the fixed step again as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
