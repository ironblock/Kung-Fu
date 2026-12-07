import { goToFrame, playAnimation, type AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing clip to `frame` (in the clip's frame rate) and keeps it playing
 * from there. goToFrame pauses the group and playAnimation resumes it, so the
 * group's speedRatio and loopAnimation are left as they were.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  const wasPlaying = group.isPlaying;
  goToFrame(group, frame);
  if (wasPlaying) {
    playAnimation(group);
  }
}
