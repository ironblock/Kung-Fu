import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs` milliseconds.
 * The fade starts immediately on `manager`; `panel.alpha` stays at 1 once
 * the fade has finished. Returns the playing group (use `isPlaying` to
 * detect completion).
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    const durationSeconds = durationMs / 1000;

    // Two keys with linear interpolation give a constant rate from 0 to 1.
    // The first key pins alpha to 0 at the start, regardless of its prior value.
    const clip = createPropertyAnimationClip(
        "fade-in",
        [
            {
                path: "alpha",
                keys: [
                    { time: 0, value: 0 },
                    { time: durationSeconds, value: 1 },
                ],
                interpolation: "linear",
            },
        ],
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false, speedRatio: 1 });

    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
