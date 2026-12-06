import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a one-shot (non-looping) animation group from its first frame.
 * Works for both property clips (driven by an animation manager) and glTF clips.
 * speedRatio and loopAnimation are left untouched, so the group keeps its own speed
 * and still runs to its end once more.
 */
export function playAgain(group: AnimationGroup): void {
  goToFrame(group, 0);
  playAnimation(group);
}
