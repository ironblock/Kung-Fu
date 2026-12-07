import type { AnimationGroup } from "@babylonjs/lite";
import { getAnimationGroupOwner, goToFrame, pauseAnimation } from "@babylonjs/lite";

// Used when the group has no frameRate. 60 is an assumption, not checked against the library.
const FALLBACK_FRAME_RATE = 60;

/**
 * Pauses `group` and moves it to its end: the model shows the final keyframe pose,
 * the clip stays paused there, and `currentTime` reads `duration`.
 */
export function skipToEnd(group: AnimationGroup): void {
    // Paused first, so nothing advances the clip after this call.
    pauseAnimation(group);

    // Round up so the sample is at or after the last key. A step track sampled a hair
    // early would show the previous key's value.
    const frameRate = group.frameRate || FALLBACK_FRAME_RATE;
    const endFrame = Math.ceil(group.duration * frameRate);

    // A looping clip can wrap an end-of-clip time back to the start, which would show the
    // first pose. Turn looping off for this seek only, then restore it.
    const loop = group.loopAnimation;
    group.loopAnimation = false;
    try {
        // Same engine the owning manager plays with, if the group belongs to one.
        goToFrame(group, endFrame, getAnimationGroupOwner(group)?.engine);
    } finally {
        group.loopAnimation = loop;
    }

    // Set exactly, so float error in the frame conversion can't leave the progress bar short of 100%.
    group.currentTime = group.duration;
}
