import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs` milliseconds.
 *
 * The fade starts immediately: `panel.alpha` is set to 0 now, and the fade is
 * added to `manager` and played. The caller must update `manager` every frame.
 * The group does not loop. When the fade ends, `isPlaying` is false and
 * `panel.alpha` stays at 1.
 *
 * Throws a RangeError if `durationMs` is not a positive, finite number.
 */
export function fadeIn(
    manager: AnimationManager,
    panel: { alpha: number },
    durationMs: number,
): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive, finite number (got ${durationMs})`);
    }

    panel.alpha = 0;

    // Keyframe times are in seconds.
    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            keys: [
                { time: 0, value: 0 },
                { time: durationMs / 1000, value: 1 },
            ],
            interpolation: "linear",
        },
    ]);

    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
    });

    // Only add the group if creating it did not already register it with the manager.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
