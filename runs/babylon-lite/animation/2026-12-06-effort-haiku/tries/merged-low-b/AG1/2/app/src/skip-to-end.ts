import { pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jump a glTF animation group to the end of its clip and hold the final pose.
 *
 * The group is paused, not stopped, so the scene keeps writing its pose at
 * currentTime on every frame. loopAnimation is turned off first so that the
 * end time is not wrapped back to the start (a looping group treats the end
 * of the range as the start value). Note that this leaves loopAnimation false
 * on the group; set it back to true yourself if you want the clip to loop
 * again, but a paused group at the end may then wrap.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.loopAnimation = false;
  pauseAnimation(group);
  group.currentTime = group.duration;
}
