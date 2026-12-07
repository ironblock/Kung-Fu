import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track (frame numbers + values) forever on `target[path]`.
 *
 * Keys are shifted so the first key sits at time 0. This makes playback start
 * at the first key even when its frame is well past 0, and lets the loop wrap
 * straight from the last key back to the first.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (keys.length < 2) {
        throw new Error("loopKeyedTrack: at least two keys are required");
    }
    if (!(frameRate > 0)) {
        throw new Error("loopKeyedTrack: frameRate must be positive");
    }

    const firstFrame = keys[0].frame;
    const clipKeys = keys.map((k) => ({
        time: (k.frame - firstFrame) / frameRate,
        value: k.value,
    }));

    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [{ path, keys: clipKeys, frameRate, interpolation: "linear" }],
        { frameRate },
    );

    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });
    playAnimation(group);
    return group;
}
