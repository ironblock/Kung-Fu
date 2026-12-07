import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a one-shot (non-looping) clip that has run to its end, from its
 * first frame and at its own speed.
 *
 * Works for both kinds of one-shot in the app:
 * - property groups driven by our animation manager, which end with
 *   isPlaying false and stay stopped;
 * - glTF groups played by the scene, which end parked at their last frame
 *   with isPlaying still true.
 *
 * In both cases playAnimation alone would leave currentTime at the end, so the
 * group would just end again on the next update. stopAnimation first puts
 * currentTime back at the start (fromTime for property groups), and
 * playAnimation then clears the stop. The group is not moved to a different
 * manager or scene, so whatever drove it before keeps driving it, and it can
 * be replayed again the same way once it ends.
 */
export function playAgain(group: AnimationGroup): void {
    // The notes don't say whether stop/play touch these, so keep the clip's
    // own speed setting and its one-shot (non-looping) setting as they were.
    const { speedRatio, loopAnimation } = group;

    stopAnimation(group);
    playAnimation(group);

    group.speedRatio = speedRatio;
    group.loopAnimation = loopAnimation;
}
