import type { AnimationGroup } from "@babylonjs/lite";
import { goToFrame, playAnimation } from "@babylonjs/lite";

/**
 * Moves a playing animation group to `frame` (in the clip's own frame rate)
 * and keeps it playing from there with its existing speed and loop settings.
 *
 * Works for both glTF-loaded groups (driven by the scene) and property groups
 * (driven by an AnimationManager); the manager's engine is passed when present.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    const speedRatio = group.speedRatio;
    const loopAnimation = group.loopAnimation;
    const engine = group._animationManager?.engine;

    goToFrame(group, frame, engine);

    // Keep the group's speed and loop mode exactly as they were before the jump.
    group.speedRatio = speedRatio;
    group.loopAnimation = loopAnimation;

    // Make sure it is still playing afterwards, without restarting it otherwise.
    if (wasPlaying && !group.isPlaying) {
        playAnimation(group);
    }
}
