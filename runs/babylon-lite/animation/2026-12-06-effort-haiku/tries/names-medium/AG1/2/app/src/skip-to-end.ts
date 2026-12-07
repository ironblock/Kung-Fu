import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// glTF clips carry no frame rate of their own, so when `frameRate` is absent we
// assume Babylon's default of 60 frames per second.
const DEFAULT_FRAME_RATE = 60;

/**
 * Jumps a clip to its final pose and holds it there.
 *
 * The group is paused first so that the scene's frame loop no longer advances it,
 * then it is evaluated at the last frame. `currentTime` is set to the exact clip
 * duration afterwards so that progress readouts show 100% despite float error
 * from the frame conversion.
 */
export function skipToEnd(group: AnimationGroup): void {
  pauseAnimation(group);

  const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
  goToFrame(group, group.duration * frameRate);

  group.currentTime = group.duration;
}
