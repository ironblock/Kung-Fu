import type { AnimationGroup } from "@babylonjs/lite";
import {
    getAnimationGroupOwner,
    goToFrame,
    pauseAnimation,
    playAnimation,
} from "@babylonjs/lite";

/**
 * Moves `group` to `frame`, counted in the clip's own frame rate by goToFrame.
 * Playing state, speed and loop setting are kept, so the clip carries on from `frame`.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    if (!Number.isFinite(frame)) {
        throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
    }

    const wasPlaying = group.isPlaying;
    const speedRatio = group.speedRatio;
    const loopAnimation = group.loopAnimation;

    // goToFrame takes an optional engine. Use the owning manager's engine when
    // the group has one; otherwise pass undefined.
    goToFrame(group, frame, getAnimationGroupOwner(group)?.engine);

    // The declarations do not say what goToFrame does to playback state,
    // so put back what this jump must not change.
    group.speedRatio = speedRatio;
    group.loopAnimation = loopAnimation;
    if (group.isPlaying !== wasPlaying) {
        if (wasPlaying) {
            playAnimation(group);
        } else {
            pauseAnimation(group);
        }
    }
}
