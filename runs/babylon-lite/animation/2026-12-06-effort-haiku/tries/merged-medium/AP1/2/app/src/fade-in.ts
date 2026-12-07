import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs` milliseconds.
 *
 * The fade starts immediately on `manager`; the caller must keep calling
 * updateAnimationManager(manager, deltaMs) every frame. After the fade ends,
 * alpha stays at 1 until the caller changes it.
 *
 * Returns the playing group: its `isPlaying` becomes false once the fade is over.
 */
export function fadeIn(
    manager: AnimationManager,
    panel: { alpha: number },
    durationMs: number
): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a finite number > 0, got ${durationMs}`);
    }

    // Start from 0 right away, whatever alpha was before. The group only writes
    // on the next manager update, so set the first value here too.
    panel.alpha = 0;

    // Times are in seconds; durationMs is in milliseconds.
    const durationSeconds = durationMs / 1000;

    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            keys: [
                { time: 0, value: 0 },
                { time: durationSeconds, value: 1 },
            ],
        },
    ]);

    return createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime: durationSeconds,
    });
}
