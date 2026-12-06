import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a playing animation group to its final pose and holds it there.
 * The group is paused, so the scene keeps rendering frames but the clip
 * does not advance.
 */
export function skipToEnd(group: AnimationGroup): void {
  // Pause first so no further ticks advance the clip past its end.
  pauseAnimation(group);

  // goToFrame takes a frame number. Convert the clip's duration to frames.
  // Assumes duration is in seconds; falls back to duration as-is if no frameRate.
  const endFrame = group.frameRate !== undefined
    ? group.duration * group.frameRate
    : group.duration;
  goToFrame(group, endFrame);

  // Make the progress readout show 100% regardless of how goToFrame sets it.
  group.currentTime = group.duration;
}
