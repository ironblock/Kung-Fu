import type { AnimationGroup } from "@babylonjs/lite";

// Matches the default the library uses when a group has no frameRate.
const DEFAULT_FRAME_RATE = 60;

/**
 * Moves a playing animation group to `frame`, counted in the group's own frame rate.
 *
 * Only `currentTime` is written. `isPlaying`, `speedRatio` and `loopAnimation` are left
 * alone, so a playing group keeps playing from the new time at its own speed and loop
 * setting, for both glTF groups and property groups. The new time takes effect on the
 * next update. goToFrame is not used because it pauses the group and, for property
 * groups, clamps to the clip duration instead of the play range.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }
  const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
  group.currentTime = frame / frameRate;
}
