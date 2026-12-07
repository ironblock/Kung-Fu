import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Plays a finished one-shot (non-looping) group again from its first frame, at
 * its own speedRatio, so it runs to its end once more. Works for property groups
 * (updated by an AnimationManager) and glTF groups (advanced by the scene).
 */
export function playAgain(group: AnimationGroup): void {
    // stopAnimation rewinds to the start (fromTime for property groups) and writes
    // nothing; playAnimation then clears the stop. Both run in this call, so no
    // frame draws the stopped state. playAnimation alone would resume at the end,
    // where the group already is, and setting isPlaying = true does not restart a
    // group that stopped at its end.
    stopAnimation(group);

    // A negative speedRatio plays backward, so starting at the start would stop at
    // once. Start from the end of the clip instead.
    if (group.speedRatio < 0) {
        group.currentTime = group.duration;
    }

    playAnimation(group);
}
