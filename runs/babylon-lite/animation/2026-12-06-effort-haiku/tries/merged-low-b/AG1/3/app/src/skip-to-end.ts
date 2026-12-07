import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF animation group to the end of its clip and holds the final pose.
 *
 * - loopAnimation is turned off first. A looping group wraps time by modulo,
 *   so a pose written at exactly `duration` would show the start pose instead.
 * - isPlaying is set to false so the group stops advancing but keeps writing
 *   its pose on every frame (a paused glTF group still writes its pose).
 * - currentTime is set to the clip duration, so progress reads 100%.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.loopAnimation = false;
  group.isPlaying = false;
  group.currentTime = group.duration;
}
