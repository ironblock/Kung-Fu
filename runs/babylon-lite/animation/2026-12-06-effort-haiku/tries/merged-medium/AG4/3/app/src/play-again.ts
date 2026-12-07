import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a one-shot (non-looping) animation group that has run to its end.
 *
 * Works for both property groups (on an AnimationManager) and glTF groups:
 * stopAnimation rewinds currentTime to the start of the range without
 * writing anything, and playAnimation clears the stop and resumes playback.
 * playAnimation alone would leave a finished group at its end, and assigning
 * isPlaying = true does not restart a stopped group. speedRatio is left as is.
 */
export function playAgain(group: AnimationGroup): void {
    stopAnimation(group);
    playAnimation(group);
}
