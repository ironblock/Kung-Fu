import { goToFrame } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing animation group to `frame` (in the clip's own frame rate)
 * and keeps it playing from there at its current speed and loop setting.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    const speedRatio = group.speedRatio;
    const loop = group.loopAnimation;

    goToFrame(group, frame);

    // Restore the playback state in case the seek changed it.
    group.speedRatio = speedRatio;
    group.loopAnimation = loop;
    group.isPlaying = wasPlaying;
}
