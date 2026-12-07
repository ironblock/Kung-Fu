import type { AnimationGroup } from "@babylonjs/lite";
import { goToFrame, pauseAnimation, tickAnimationCore } from "@babylonjs/lite";

/**
 * Jump a playing animation group to its final pose and hold it there.
 * The group is paused and stops looping, and currentTime is set to the
 * clip's end so progress UI reads 100%.
 */
export function skipToEnd(group: AnimationGroup): void {
    // Stop advancing time first, and don't wrap back to the start.
    pauseAnimation(group);
    group.loopAnimation = false;

    const end = group.duration;

    if (group.frameRate !== undefined) {
        // goToFrame takes a frame number; the clip ends at duration * frameRate.
        goToFrame(group, end * group.frameRate);
    } else {
        // No frame rate: set the time directly and evaluate the pose at that time.
        group.currentTime = end;
        tickAnimationCore(group, 0);
    }

    // Make sure the progress reads the end exactly and the group is not playing.
    group.currentTime = end;
    group.isPlaying = false;
}
