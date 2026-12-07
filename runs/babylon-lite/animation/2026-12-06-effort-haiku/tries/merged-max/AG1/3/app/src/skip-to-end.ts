import { pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a clip to its last frame and holds that pose.
 *
 * The clip is paused, so its time stops advancing. A paused glTF group keeps
 * writing its pose at currentTime on every frame, so the final pose stays on screen.
 * The pose is applied by the next rendered frame, not inside this call.
 *
 * loopAnimation is turned off first. A looping clip wraps its time at the end,
 * which would sample the first pose instead of the last. It is left off here, so
 * the clip will not loop again on play until loopAnimation is set back to true.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.loopAnimation = false;
  pauseAnimation(group);
  group.currentTime = group.duration;
}
