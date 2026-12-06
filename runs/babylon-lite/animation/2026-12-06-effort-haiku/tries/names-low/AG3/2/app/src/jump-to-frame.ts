import { goToFrame } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jump a playing animation group to `frame` (in the clip's own frame rate).
 * Playback continues from that point at the group's current speedRatio, and
 * the loop setting is left untouched.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    const wasPlaying = group.isPlaying;
    const speed = group.speedRatio;
    const loop = group.loopAnimation;

    goToFrame(group, frame);

    // Restore state in case goToFrame touched playback flags.
    group.isPlaying = wasPlaying;
    group.speedRatio = speed;
    group.loopAnimation = loop;
}
