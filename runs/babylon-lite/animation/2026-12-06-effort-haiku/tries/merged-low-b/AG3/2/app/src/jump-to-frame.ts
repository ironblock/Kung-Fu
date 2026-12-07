import { goToFrame, playAnimation, type AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing clip to `frame` (in the clip's own frame rate) and keeps it
 * playing from there. Speed (`speedRatio`) and looping (`loopAnimation`) are
 * left untouched.
 *
 * `goToFrame` pauses the group, so the play state is captured first and the
 * group is resumed afterwards if it was playing.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    goToFrame(group, frame);
    if (wasPlaying) {
        playAnimation(group);
    }
}
