import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF clip to its final pose and holds it there.
 *
 * The clip time is set to the end of the clip and the group is paused, so the
 * scene keeps drawing the last keyframes' values on every frame without
 * advancing. goToFrame is deliberately not used: on a looping group it wraps
 * the end frame back to the start.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.currentTime = group.duration;
  group.isPlaying = false;
}
