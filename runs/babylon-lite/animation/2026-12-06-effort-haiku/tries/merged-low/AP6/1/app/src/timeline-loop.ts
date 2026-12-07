import { createPropertyAnimationClip, createPropertyAnimationGroup } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track forever on `target` at `path`, starting at the first key
 * and wrapping from the last key straight back to the first.
 *
 * Keys are given in timeline frames. They are converted to seconds relative to
 * the first key, so the clip runs from time 0 to the last key. That keeps the
 * loop wrap exact whatever the first key's frame is (see notes 8, 10, 14).
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new RangeError(`frameRate must be a positive number, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack needs at least two keys");
    }

    const firstFrame = keys[0].frame;
    const lastFrame = keys[keys.length - 1].frame;
    const toTime = (lastFrame - firstFrame) / frameRate;
    if (!(toTime > 0)) {
        throw new RangeError("the last key must be at a later frame than the first");
    }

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

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime,
    });
}
