import { goToFrame, playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a one-shot (non-looping) animation group from its first frame.
 *
 * Works for both property clips (driven by an AnimationManager) and glTF clips
 * (driven by the scene's render loop). The group's own speedRatio is preserved.
 */
export function playAgain(group: AnimationGroup): void {
    const speedRatio = group.speedRatio;

    // Clear any finished/stopped state, then move to frame 0 before playing.
    stopAnimation(group);
    goToFrame(group, 0);

    group.speedRatio = speedRatio;
    playAnimation(group);
}
