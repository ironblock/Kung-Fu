import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a playing animation group to `frame` (in the clip's own frame rate)
 * and keeps it playing from there.
 *
 * goToFrame pauses the group and, for property groups, writes the value at
 * once. Its time is converted with the clip's frame rate (60 when none), and
 * looping is left as it was, so a looping clip wraps and a one-shot clip
 * clamps. speedRatio is not touched. playAnimation then resumes the group.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    goToFrame(group, frame);
    if (wasPlaying) {
        playAnimation(group);
    }
}
