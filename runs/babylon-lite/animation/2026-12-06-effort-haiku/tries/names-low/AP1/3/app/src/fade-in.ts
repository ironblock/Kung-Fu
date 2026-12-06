import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 at a steady (linear) rate over `durationMs`,
 * then leaves it at 1. The fade starts immediately on `manager`; the caller is
 * responsible for updating the manager each frame. Returns the playing group so
 * callers can check `isPlaying` to know when the fade has finished.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Start from 0 regardless of the previous alpha value.
    panel.alpha = 0;

    // Frame rate of 1000 makes one frame equal one millisecond, so the keyframe
    // times below are expressed directly in milliseconds.
    const clip = createPropertyAnimationClip(
        "fade-in",
        [
            {
                path: "alpha",
                keys: [
                    { frame: 0, value: 0 },
                    { frame: durationMs, value: 1 },
                ],
                interpolation: "linear",
            },
        ],
        { frameRate: 1000 },
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false });
    playAnimation(group);
    return group;
}
