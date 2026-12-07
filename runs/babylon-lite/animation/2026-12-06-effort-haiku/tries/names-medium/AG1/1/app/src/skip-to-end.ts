import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jump a playing animation group to its final pose and hold it there.
 *
 * The group is paused so the scene stops advancing it, the pose is evaluated
 * at the last frame, and currentTime is set to the end of the clip so a
 * progress bar reads 100%.
 */
export function skipToEnd(group: AnimationGroup): void {
  pauseAnimation(group);

  const end = group.duration;

  // goToFrame takes a frame number. When the clip has a frame rate, convert
  // the end time to frames. Without one, the duration is used as-is.
  // (Unit assumptions are not confirmed by the type declarations; see notes.)
  const endFrame = group.frameRate !== undefined ? end * group.frameRate : end;
  goToFrame(group, endFrame);

  group.currentTime = end;
}
