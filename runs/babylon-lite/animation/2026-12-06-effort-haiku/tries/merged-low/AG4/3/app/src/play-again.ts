import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a finished one-shot animation group from its first frame.
 *
 * Works for both property groups (driven by an AnimationManager) and glTF
 * groups (driven by the scene). stopAnimation resets currentTime to the start
 * and clears the stopped state; playAnimation then starts it again at the
 * group's existing speedRatio. Calling it again after the group finishes
 * repeats the cycle.
 */
export function playAgain(group: AnimationGroup): void {
    stopAnimation(group);
    playAnimation(group);
}
