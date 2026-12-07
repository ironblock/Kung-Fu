import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a clip to its final pose and holds it there.
 *
 * The group is paused (not stopped), so it keeps its time and keeps writing
 * its pose on every scene frame. It is not looped, so the end time does not
 * wrap back to the start. After the call, `currentTime` reads `duration`.
 */
export function skipToEnd(group: AnimationGroup): void {
    // Non-looping, so the end time is clamped to the end rather than wrapped.
    group.loopAnimation = false;

    // goToFrame pauses the group and clamps past-the-end frames to the clip end.
    // Overshoot by one frame so that float rounding in frame/frameRate
    // cannot leave currentTime just short of the end.
    const fps = group.frameRate ?? 60;
    goToFrame(group, group.duration * fps + fps);

    // Make the end time exact, and make sure nothing is advancing.
    pauseAnimation(group);
    group.currentTime = group.duration;
}
