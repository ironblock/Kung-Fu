import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a one-shot (non-looping) animation group from its first frame.
 *
 * Works for both property groups (driven by an AnimationManager) and glTF
 * groups (driven by the scene). A finished group is left at its end: a
 * property group has isPlaying false, a glTF group keeps isPlaying true.
 * stopAnimation resets the time to the start in both cases, and
 * playAnimation then resumes it. The group's speedRatio is left untouched.
 */
export function playAgain(group: AnimationGroup): void {
    stopAnimation(group);
    playAnimation(group);
}
