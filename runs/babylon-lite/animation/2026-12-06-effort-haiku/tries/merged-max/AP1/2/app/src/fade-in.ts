import { createPropertyAnimationClip, createPropertyAnimationGroup } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs`, then leaves it at 1.
 *
 * The fade advances when the caller runs `updateAnimationManager(manager, deltaMs)`.
 * The returned group's `isPlaying` turns false when the fade ends. The group then stops
 * writing, so `panel.alpha` stays at 1 until the caller sets it.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Key times are stored as float32, so round the end time the same way. Otherwise the
    // end can fall just short of the last key and leave alpha a hair under 1.
    const endTime = Math.fround(durationMs / 1000);
    if (!Number.isFinite(endTime) || endTime <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive, finite number (got ${durationMs})`);
    }

    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: endTime, value: 1 },
            ],
        },
    ]);

    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
        fromTime: 0,
        toTime: endTime,
    });

    // The group writes nothing until the next update, so set the start value now.
    panel.alpha = 0;
    return group;
}
