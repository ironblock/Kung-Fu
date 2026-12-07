import { goToFrame, playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a one-shot (non-looping) animation group from its first frame.
 *
 * Works for both property clips (driven by an AnimationManager) and glTF clips
 * (driven by the scene's render loop). The group's speedRatio is left unchanged,
 * so the clip plays at its own speed.
 */
export function playAgain(group: AnimationGroup): void {
  // Clear any finished/stopped state so the group can be started again.
  stopAnimation(group);
  // Move to the first frame and evaluate the pose there.
  goToFrame(group, 0);
  // Run to the end once more; the group is non-looping, so it stops at its end.
  playAnimation(group);
}
