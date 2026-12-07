import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 at a steady rate over `durationMs`, starting
 * immediately on `manager`. The alpha stays at 1 afterwards. The manager must
 * be updated every frame by the caller. The returned group's `isPlaying` becomes
 * false once the fade has finished.
 */
export function fadeIn(
    manager: AnimationManager,
    panel: { alpha: number },
    durationMs: number,
): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
    }

    const toTime = durationMs / 1000; // the library's times are in seconds

    // Start from 0 regardless of the previous alpha, so the first frame is correct.
    panel.alpha = 0;

    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: toTime, value: 1 },
            ],
        },
    ]);

    // Non-looping: at toTime it writes 1, sets isPlaying to false and stops writing.
    return createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime,
    });
}
