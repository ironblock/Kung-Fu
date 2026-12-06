import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a finished one-shot AnimationGroup from its first frame.
 * Works for both property clips (driven by the AnimationManager) and glTF clips
 * (driven by scene rendering). speedRatio and loopAnimation are left untouched.
 */
export function playAgain(group: AnimationGroup): void {
    goToFrame(group, 0);
    playAnimation(group);
}
