import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs`, starting at once.
 * The group is non-looping, so after the fade `alpha` stays at 1 until the
 * caller sets it. `isPlaying` becomes false when the fade is over.
 *
 * The manager must still be updated every frame (updateAnimationManager).
 */
export function fadeIn(
    manager: AnimationManager,
    panel: { alpha: number },
    durationMs: number,
): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
    }

    // Clip times are in seconds. Keys are explicit, so the starting alpha
    // does not matter: the track begins at 0 and ends at 1.
    const seconds = durationMs / 1000;
    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: seconds, value: 1 },
            ],
        },
    ]);

    return createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime: seconds,
    });
}
