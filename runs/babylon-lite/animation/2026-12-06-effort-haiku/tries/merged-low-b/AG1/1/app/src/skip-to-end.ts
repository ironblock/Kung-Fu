import { pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF animation group to the end of its clip and holds the final pose.
 *
 * The group is set to non-looping so that the end time is not wrapped back to
 * the start, then paused. A paused glTF group keeps writing its pose at
 * currentTime on every update, so the model stays at the final pose while the
 * scene keeps rendering, and currentTime reads the clip's end.
 */
export function skipToEnd(group: AnimationGroup): void {
    group.loopAnimation = false;
    group.currentTime = group.duration;
    pauseAnimation(group);
}
