import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// Clip keys are frames. At 1000 frames per second one frame is one millisecond,
// so keys can be written in milliseconds without depending on whether the
// library's internal time unit is seconds or milliseconds.
const FRAMES_PER_SECOND = 1000;

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs` milliseconds.
 *
 * The fade starts immediately on `manager`; the caller updates the manager each frame.
 * The fade does not loop: when it ends, `panel.alpha` stays at 1 and the returned
 * group's `isPlaying` becomes false.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
    }

    // Start from 0 now rather than from the previous alpha, so the panel does not
    // show its old alpha before the first manager update.
    panel.alpha = 0;

    const clip = createPropertyAnimationClip(
        "fade-in",
        [
            {
                path: "alpha",
                frameRate: FRAMES_PER_SECOND,
                interpolation: "linear",
                keys: [
                    { frame: 0, value: 0 },
                    { frame: durationMs, value: 1 },
                ],
            },
        ],
        { frameRate: FRAMES_PER_SECOND },
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false });

    // Creating the group may already register it with the manager; don't register it twice.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
