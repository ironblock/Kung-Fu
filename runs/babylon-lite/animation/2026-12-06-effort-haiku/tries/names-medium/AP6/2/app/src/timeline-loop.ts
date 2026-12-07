import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed scalar track on `target[path]` (dotted path, e.g. "position.x")
 * on `manager`, looping forever: linear between keys, and on reaching the last
 * key it jumps straight back to the first key.
 *
 * `keys` must be sorted by `frame` with at least two entries. Frames and
 * `frameRate` are in the timeline's units; the first key may sit at any frame.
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

    // Rebase so the first key sits at frame 0. The loop then runs from the
    // first key's frame to the last key's frame, independent of where the
    // track starts on the timeline.
    const origin = keys[0].frame;
    const rebased = keys.map((k) => ({ frame: k.frame - origin, value: k.value }));

    const clip = createPropertyAnimationClip(
        `timeline:${path}`,
        [{ path, keys: rebased, frameRate }],
        { frameRate },
    );
    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });

    addAnimationGroup(manager, group);
    playAnimation(group);
    return group;
}
