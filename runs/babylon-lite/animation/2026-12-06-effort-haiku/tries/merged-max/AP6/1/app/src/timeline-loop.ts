import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track on `target`'s property at `path` (for example "position.x") and loops it forever.
 * Values change linearly between keys. On reaching the last key, the value jumps straight back to the
 * first key and the track repeats.
 *
 * `keys` are `{ frame, value }` at `frameRate`, sorted by frame, at least two of them.
 * The returned group is already attached to `manager` and playing; the caller updates the manager.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new RangeError(`frameRate must be a positive finite number, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack needs at least two keys");
    }
    const first = keys[0];
    const last = keys[keys.length - 1];
    if (!(last.frame > first.frame)) {
        throw new RangeError("loopKeyedTrack needs keys spanning more than one frame");
    }

    // Times are seconds from the first key, so the loop runs from the first key to the last
    // and wraps back to the first key, not to timeline frame 0.
    const clipKeys = keys.map((key) => ({
        time: (key.frame - first.frame) / frameRate,
        value: key.value,
    }));
    const clip = createPropertyAnimationClip(
        `timeline:${path}`,
        [{ path, keys: clipKeys, interpolation: "linear" }],
        { frameRate },
    );
    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: clip.duration,
    });
}
