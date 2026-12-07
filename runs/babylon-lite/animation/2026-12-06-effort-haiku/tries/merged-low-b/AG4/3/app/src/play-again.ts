import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a one-shot (non-looping) animation group from its first frame.
 *
 * stopAnimation rewinds the group to its start (fromTime for property groups)
 * without writing anything; playAnimation then resumes it. Calling playAnimation
 * alone would not work once the group has finished, because it would stay at its end.
 * speedRatio and weight are left unchanged.
 */
export function playAgain(group: AnimationGroup): void {
  stopAnimation(group);
  playAnimation(group);
}
