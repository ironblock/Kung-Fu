import { createPropertyAnimationClip, createPropertyAnimationGroup, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// The fade currently driving each panel's alpha. Two groups writing the same
// property would fight each other, so a new fade on a panel replaces the old one.
const fadeByPanel = new WeakMap<object, AnimationGroup>();

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs`, counted in the
 * deltas passed to updateAnimationManager. The fade is playing when this returns
 * and stops itself at alpha 1, so `isPlaying` going false means it is over.
 * Throws a RangeError unless durationMs is a positive, finite number.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive, finite number (got ${durationMs})`);
    }

    // The library stores key times as float32. Using the float32 value as the end time too
    // means the group ends exactly on the last key, where alpha is exactly 1.
    const endTime = Math.fround(durationMs / 1000);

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

    // loop must be false: a looping group wraps back to 0 and never reports isPlaying === false.
    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime: endTime,
    });

    const previous = fadeByPanel.get(panel);
    if (previous) {
        stopAnimation(previous);
    }
    fadeByPanel.set(panel, group);

    // The group writes nothing until the next manager update, so set the start value now.
    panel.alpha = 0;
    return group;
}
