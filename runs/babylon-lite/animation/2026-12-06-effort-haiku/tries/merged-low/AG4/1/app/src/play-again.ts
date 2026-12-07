import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a finished, non-looping one-shot clip from its first frame.
 *
 * Works for both property groups (driven by an AnimationManager) and glTF
 * groups (driven by the scene). stopAnimation rewinds the group to its start
 * and clears its stopped state, which playAnimation alone does not do once a
 * group has reached its end. The group keeps its speedRatio.
 */
export function playAgain(group: AnimationGroup): void {
  stopAnimation(group);
  playAnimation(group);
}
