import { createPropertyAnimationClip, createPropertyAnimationGroup, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/** The latest fade started on each panel, so a new fade on the same panel can take over from it. */
const fadeByPanel = new WeakMap<object, AnimationGroup>();

/**
 * Fades `panel.alpha` from 0 to 1 at a steady rate over `durationMs`, starting now on `manager`.
 * When the fade ends, alpha is exactly 1, the returned group's `isPlaying` turns false and the group
 * stops writing, so alpha stays at 1 until the caller changes it.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Key times are stored as float32. Rounding the end time to float32 here makes the last key's time
    // and the group's end time the same number, so the last value written is the last key's value, 1.
    const endTime = Math.fround(durationMs / 1000);
    if (!(endTime > 0 && endTime < Infinity)) {
        throw new RangeError(`fadeIn: durationMs must be a positive, finite number of milliseconds (got ${durationMs})`);
    }

    // Two linear keys with no easing give a steady rate. Each call gets its own clip and group,
    // so panels with different durations can fade on the same manager at the same time.
    const clip = createPropertyAnimationClip("fadeIn", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: endTime, value: 1 },
            ],
        },
    ]);

    // This attaches the group to the manager and starts it playing. Groups loop by default; with
    // loop: false the group writes 1 when it reaches the end, sets isPlaying to false and stops writing.
    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false, fromTime: 0, toTime: endTime });

    // If an earlier fade on this panel were still running, it would keep writing alpha after this
    // fade ends. Stop it so this new fade is the only one writing alpha.
    const previous = fadeByPanel.get(panel);
    if (previous !== undefined) {
        stopAnimation(previous);
    }
    fadeByPanel.set(panel, group);

    // The group writes nothing until the next updateAnimationManager, and that update writes the value
    // after its delta has passed. Set the starting value now so the panel never shows its old alpha.
    panel.alpha = 0;

    return group;
}
