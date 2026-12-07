import { goToFrame } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a playing animation group to `frame` (in the clip's own frame rate)
 * and keeps it playing from there with its speed ratio and loop setting intact.
 * Works for both glTF-backed groups and property-animation groups.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    // Remember the playback state the jump should preserve.
    const wasPlaying = group.isPlaying;
    const speedRatio = group.speedRatio;
    const loopAnimation = group.loopAnimation;
    const wasStopped = group._stopped;

    goToFrame(group, frame);

    // Restore the state in case the seek changed it (e.g. marking a
    // play-once clip as stopped when the target lies at or past its end).
    group.speedRatio = speedRatio;
    group.loopAnimation = loopAnimation;
    group.isPlaying = wasPlaying;
    group._stopped = wasStopped;
}
