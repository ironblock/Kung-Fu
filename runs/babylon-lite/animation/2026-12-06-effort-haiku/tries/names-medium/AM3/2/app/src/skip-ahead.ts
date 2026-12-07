import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on an animation manager (clips, tasks, weight fades)
 * by exactly `ms` milliseconds in a single update.
 *
 * The manager's fixed step is suspended for the duration of the call, so an
 * arbitrary `ms` is not quantized to whole fixed steps. The original
 * `fixedDeltaMs` is restored afterwards (even if the update throws), so later
 * frames stepped by the game loop behave as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a finite positive number, got ${ms}`);
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0; // 0 = variable step: consume the whole delta at once
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
