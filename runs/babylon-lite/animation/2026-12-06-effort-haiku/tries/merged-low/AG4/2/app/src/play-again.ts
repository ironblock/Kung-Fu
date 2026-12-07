import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a non-looping one-shot group from its first frame at its own speed.
 *
 * stopAnimation resets currentTime to the start and clears the stopped state
 * (a finished group keeps its end time, and playAnimation alone would leave it
 * there). playAnimation then resumes from the start. speedRatio and the other
 * settings of the group are left as they are.
 */
export function playAgain(group: AnimationGroup): void {
  stopAnimation(group);
  playAnimation(group);
}
