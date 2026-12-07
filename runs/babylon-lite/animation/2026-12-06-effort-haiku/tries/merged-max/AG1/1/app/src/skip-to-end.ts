import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a glTF animation group to its end and holds the final pose.
 *
 * Looping is turned off first, because a looping group wraps back to the start
 * at the end of its range. The group is then paused, and a paused glTF group
 * keeps writing its pose at currentTime on every frame.
 *
 * loopAnimation is left false, so set it back to true before replaying a looping clip.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.loopAnimation = false;
  group.isPlaying = false;
  group.currentTime = group.duration;
}
