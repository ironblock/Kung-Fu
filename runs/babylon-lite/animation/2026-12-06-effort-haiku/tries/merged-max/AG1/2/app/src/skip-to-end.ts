import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a glTF animation group to the end of its clip and holds the final pose.
 *
 * Pause first: a playing looping group would wrap back to its start on the next
 * update. A paused glTF group still writes its pose at currentTime every update,
 * so the last keyframes stay on screen. goToFrame is not used because on a
 * looping group it wraps the end frame back to the start.
 *
 * For glTF groups only: a paused property group stops writing, so its pose
 * would not hold.
 */
export function skipToEnd(group: AnimationGroup): void {
    group.isPlaying = false;
    group.currentTime = group.duration;
}
