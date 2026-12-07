import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Seeks a playing animation group to `frame` (in the clip's own frame rate)
 * and resumes playback from there at the group's current speedRatio.
 *
 * goToFrame pauses the group, so playAnimation is called afterwards to resume.
 * loopAnimation and speedRatio are not changed, so looping and one-shot clips
 * keep their behaviour. Works for both glTF groups and property groups.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    goToFrame(group, frame);
    playAnimation(group);
}
