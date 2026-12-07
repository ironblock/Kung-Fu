import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track (keys in frames) on `target[path]` as an endless loop.
 *
 * Keys are converted to seconds (frame / frameRate) and the group's range is
 * set to the first and last key, so playback starts at the first key and, on
 * reaching the last key, wraps straight back to the first one.
 * The group is attached to `manager` and plays immediately; the caller is
 * responsible for calling updateAnimationManager every frame.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (keys.length < 2) {
        throw new Error("loopKeyedTrack needs at least two keys");
    }
    if (!(frameRate > 0) || !Number.isFinite(frameRate)) {
        throw new Error("loopKeyedTrack needs a positive, finite frameRate");
    }

    const timedKeys = keys.map((k) => ({ time: k.frame / frameRate, value: k.value }));
    const firstTime = timedKeys[0].time;
    const lastTime = timedKeys[timedKeys.length - 1].time;

    const clip = createPropertyAnimationClip(
        `loop:${path}`,
        [{ path, keys: timedKeys, interpolation: "linear" }],
        { frameRate },
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: firstTime,
        toTime: lastTime,
    });
}
