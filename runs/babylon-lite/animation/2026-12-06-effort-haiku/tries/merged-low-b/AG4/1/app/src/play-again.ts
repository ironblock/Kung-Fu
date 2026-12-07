import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a non-looping one-shot clip (property or glTF) from its first frame.
 *
 * stopAnimation rewinds the group to its start (fromTime for property groups,
 * 0 for glTF groups) and clears its stopped state; playAnimation then starts it
 * again. Both keep speedRatio, so the clip runs at its own speed. Setting
 * isPlaying alone would not restart a group that has ended, so this pair is used.
 */
export function playAgain(group: AnimationGroup): void {
  stopAnimation(group);
  playAnimation(group);
}
