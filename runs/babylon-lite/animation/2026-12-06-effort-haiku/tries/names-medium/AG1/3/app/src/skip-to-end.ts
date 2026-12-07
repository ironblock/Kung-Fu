import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jump a clip to its final pose and hold it there.
 *
 * - pauseAnimation stops the group from advancing, so the pose stays put
 *   while the scene keeps rendering. stopAnimation is deliberately not used,
 *   since it is expected to reset the clip rather than hold it.
 * - goToFrame evaluates the clip at the given frame, which is the last frame
 *   (duration * frameRate), so the pose is the values of the last keyframes.
 * - currentTime is set to duration afterwards so progress UIs read 100%.
 *
 * Assumption: goToFrame takes frames (not seconds) and group.frameRate is set.
 * Falls back to 60 fps when frameRate is absent.
 */
export function skipToEnd(group: AnimationGroup): void {
  const fps = group.frameRate ?? 60;
  const endFrame = group.duration * fps;

  pauseAnimation(group);
  goToFrame(group, endFrame);
  group.currentTime = group.duration;
}
