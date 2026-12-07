import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a non-looping one-shot clip from its first frame.
 *
 * Works for both kinds of group:
 * - property groups (createPropertyAnimationGroup, driven by updateAnimationManager);
 * - glTF groups (driven by scene frames).
 *
 * stopAnimation rewinds currentTime to the group's start (fromTime for property
 * groups) and clears the stop state that a finished group is left in. playAnimation
 * then starts it again. speedRatio and weight are left as they are, so the clip
 * runs at its own speed.
 */
export function playAgain(group: AnimationGroup): void {
    stopAnimation(group);
    playAnimation(group);
}
