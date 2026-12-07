import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroupOwner,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track (frame numbers + values) on `target` at `path`, looping forever.
 *
 * The first key is treated as time 0, so tracks that begin well after frame 0 start
 * immediately. Values are interpolated linearly between keys. On reaching the last key,
 * playback jumps straight back to the first key and repeats.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!(frameRate > 0)) {
        throw new RangeError(`loopKeyedTrack: frameRate must be positive, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack: at least two keys are required");
    }

    // Re-base to the first key and convert frames to seconds.
    const firstFrame = keys[0].frame;
    const timedKeys = keys.map((key) => ({
        time: (key.frame - firstFrame) / frameRate,
        value: key.value,
    }));

    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [{ path, keys: timedKeys, interpolation: "linear" }],
        { frameRate },
    );

    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });
    if (getAnimationGroupOwner(group) !== manager) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
