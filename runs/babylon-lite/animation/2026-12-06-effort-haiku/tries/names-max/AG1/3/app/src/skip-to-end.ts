import {
    getAnimationGroupOwner,
    pauseAnimation,
    tickAnimationCore,
    type AnimationGroup,
} from "@babylonjs/lite";

/**
 * Jumps a playing clip to its final pose and holds it.
 *
 * Afterwards the clip is paused with `currentTime` equal to `duration`, so the
 * model keeps showing the values of the last keyframes.
 */
export function skipToEnd(group: AnimationGroup): void {
    const engine = getAnimationGroupOwner(group)?.engine;

    // Looping is switched off only while the clip is moved to its end: a looping
    // clip can wrap a tick that lands exactly on `duration` back to the first frame.
    // The setting is restored in `finally`, so the clip still loops when played again.
    const wasLooping = group.loopAnimation;
    group.loopAnimation = false;
    try {
        group.currentTime = group.duration;
        // A zero-length tick advances nothing; it applies the pose for the current time.
        tickAnimationCore(group, 0, engine);
        // Pause after the tick, not before, so the tick still runs on a playing clip.
        pauseAnimation(group);
    } finally {
        group.loopAnimation = wasLooping;
    }
}
