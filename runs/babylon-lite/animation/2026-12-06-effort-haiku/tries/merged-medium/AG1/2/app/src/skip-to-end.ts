import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF animation group to the end of its clip and holds the final pose.
 *
 * The group is left paused (isPlaying false) with currentTime at the clip's
 * duration. A paused glTF group keeps writing its pose at currentTime on every
 * update, so the final pose stays on screen while the scene keeps rendering.
 */
export function skipToEnd(group: AnimationGroup): void {
  // A looping group wraps time by modulo, which would move the held pose back
  // to the start. Turn looping off so the group stays at its end.
  group.loopAnimation = false;

  // Pause without touching time (same effect as pauseAnimation).
  group.isPlaying = false;

  // Set the end time. Paused groups do not advance, so the pose stays here.
  group.currentTime = group.duration;
}
