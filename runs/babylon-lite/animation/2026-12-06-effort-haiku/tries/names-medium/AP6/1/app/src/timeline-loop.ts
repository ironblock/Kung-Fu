import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `target[path]` as an endless loop.
 *
 * Keys are timeline frames at `frameRate`. The first key is rebased to time 0,
 * so the motion starts at the first key regardless of where it sits on the
 * timeline. Values interpolate linearly between keys, and on reaching the last
 * key playback wraps straight back to the first key.
 *
 * The group is started immediately. The caller is responsible for updating
 * `manager` each frame.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new RangeError(`loopKeyedTrack: frameRate must be a positive number, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError(`loopKeyedTrack: need at least 2 keys, got ${keys.length}`);
    }

    const firstFrame = keys[0].frame;
    const lastFrame = keys[keys.length - 1].frame;
    if (!(lastFrame > firstFrame)) {
        throw new RangeError("loopKeyedTrack: last key must be after first key");
    }

    // Rebase to the first key and convert frames to seconds, so the loop
    // runs from 0 to (lastFrame - firstFrame) / frameRate.
    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [
            {
                path,
                interpolation: "linear",
                keys: keys.map((k) => ({
                    time: (k.frame - firstFrame) / frameRate,
                    value: k.value,
                })),
            },
        ],
        { frameRate },
    );

    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });

    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
    playAnimation(group);

    return group;
}
