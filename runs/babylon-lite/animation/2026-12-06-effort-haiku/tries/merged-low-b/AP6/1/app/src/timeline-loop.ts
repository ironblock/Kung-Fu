import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `target[path]`, looping forever from the first key
 * back to the last key. Keys are frame numbers at `frameRate`; they are
 * converted to seconds, so a first key after frame 0 starts at that frame.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!(frameRate > 0) || !Number.isFinite(frameRate)) {
        throw new RangeError(`frameRate must be a positive number, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack needs at least two keys");
    }

    const first = keys[0];
    const last = keys[keys.length - 1];

    const clip = createPropertyAnimationClip(
        path,
        [
            {
                path,
                interpolation: "linear",
                keys: keys.map((k) => ({ time: k.frame / frameRate, value: k.value })),
            },
        ],
        { frameRate },
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: first.frame / frameRate,
        toTime: last.frame / frameRate,
    });
}
