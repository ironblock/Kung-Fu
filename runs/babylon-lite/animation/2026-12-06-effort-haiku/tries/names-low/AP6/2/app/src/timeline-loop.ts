import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `target[path]` as a looping animation.
 *
 * Keys are shifted so the first key sits at clip frame 0. This makes the clip
 * start at the first key regardless of where the timeline's first key lies,
 * and the loop wraps from the last key straight back to the first.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number
): AnimationGroup {
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack needs at least two keys");
    }

    const originFrame = keys[0].frame;
    const shiftedKeys = keys.map((key) => ({
        frame: key.frame - originFrame,
        value: key.value,
    }));

    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [
            {
                path,
                keys: shiftedKeys,
                frameRate,
                interpolation: "linear",
            },
        ],
        { frameRate }
    );

    const group = createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
    });
    playAnimation(group);
    return group;
}
