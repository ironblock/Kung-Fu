import { goToFrame, playAnimation, type AnimationGroup } from "@babylonjs/lite";

/**
 * Seeks a playing animation group to `frame` (in the clip's own frame rate)
 * and keeps it playing from there.
 *
 * goToFrame pauses the group, so the group is resumed afterwards if it was
 * playing. Speed (speedRatio) and looping (loopAnimation) are not changed.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    goToFrame(group, frame);
    if (wasPlaying) {
        playAnimation(group);
    }
}
