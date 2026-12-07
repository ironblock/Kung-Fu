import { createPropertyAnimationClip, createPropertyAnimationGroup } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// The latest fade started on each panel.
const latestFade = new WeakMap<object, AnimationGroup>();

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs`, starting now.
 *
 * The fade is a non-looping property group on `manager`, so it is written on
 * each updateAnimationManager call. When it ends it has written 1, its
 * isPlaying is false, and it writes nothing more, so alpha stays at 1 until
 * the caller sets it.
 */
export function fadeIn(
    manager: AnimationManager,
    panel: { alpha: number },
    durationMs: number,
): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive, finite number, got ${durationMs}`);
    }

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

    // Property groups loop by default; loop: false makes this one end at toTime.
    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
        fromTime: 0,
        toTime: seconds,
    });

    // An earlier fade on the same panel would keep writing alpha after this
    // one ends, so pause it. A paused group writes nothing.
    const previous = latestFade.get(panel);
    if (previous) {
        previous.isPlaying = false;
    }
    latestFade.set(panel, group);

    // The group writes nothing until the next update, so start the panel at 0 now.
    panel.alpha = 0;
    return group;
}
