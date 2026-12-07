import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `manager`, forever. Values are linear between keys. On reaching the
 * last key the track jumps straight back to the first key and carries on.
 *
 * `keys` must be sorted by frame, with at least two entries. Frames are at `frameRate`, and the
 * first key need not be at frame 0. The returned group's time 0 is the first key.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    // Rebase the frames so the first key is frame 0. The clip then starts at the first key and
    // loops over exactly first key to last key, so the wrap returns to the first key.
    const origin = keys[0].frame;
    const clipKeys = keys.map(({ frame, value }) => ({ frame: frame - origin, value }));

    const clip = createPropertyAnimationClip(
        `${path} loop`,
        [{ path, keys: clipKeys, frameRate, interpolation: "linear", quaternion: false }],
        { frameRate },
    );
    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });

    // createPropertyAnimationGroup may already have registered the group with the manager.
    // Add it only if it is not registered yet, so it is never registered twice.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
    playAnimation(group);
    return group;
}
