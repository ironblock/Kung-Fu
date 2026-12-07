import { pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF animation group to the end of its clip and holds the final pose.
 *
 * - The group is paused, so it no longer advances.
 * - loopAnimation is turned off first, so the end time is not wrapped back to
 *   the start of the clip when the pose is sampled.
 * - A paused glTF group keeps writing its pose at currentTime on every frame,
 *   so the final pose stays on screen while the scene keeps rendering.
 */
export function skipToEnd(group: AnimationGroup): void {
    group.loopAnimation = false;
    pauseAnimation(group);
    group.currentTime = group.duration;
}
