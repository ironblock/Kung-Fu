import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jump a playing animation group to `frame` (in the clip's frame rate) and keep it
 * playing from there at its current speedRatio. loopAnimation is left unchanged.
 *
 * goToFrame pauses the group and, for property groups, writes the value at once.
 * Resuming with playAnimation clears that pause and keeps the new current time.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;

    // goToFrame converts the frame to seconds with the group's frame rate and
    // sets currentTime. It also pauses the group.
    goToFrame(group, frame, group._animationManager?.engine);

    if (wasPlaying) {
        playAnimation(group);
    }
}
