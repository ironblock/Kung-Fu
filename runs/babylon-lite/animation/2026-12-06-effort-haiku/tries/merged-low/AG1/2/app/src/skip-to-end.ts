import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a clip to its final pose and holds it.
 *
 * - loopAnimation is turned off first, so the end time is not wrapped back to the start.
 * - isPlaying is set to false (same as pauseAnimation), so time stops advancing.
 * - currentTime is set to the clip's duration. A paused glTF group keeps writing its pose
 *   at currentTime on every frame, so the final pose stays on screen while the scene renders.
 */
export function skipToEnd(group: AnimationGroup): void {
    group.loopAnimation = false;
    group.isPlaying = false;
    group.currentTime = group.duration;
}
