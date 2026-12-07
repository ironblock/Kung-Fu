import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed number track on `target` at the dotted `path`, forever.
 *
 * `keys` are timeline frames at `frameRate`, sorted by frame, at least two.
 * Playback starts at the first key, whatever its frame number. Values are
 * linear between keys. On reaching the last key, the track jumps straight back
 * to the first key and repeats.
 *
 * The group is started at once. The caller updates `manager` every frame.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    // Key times in seconds from the first key, so time 0 is the first key.
    const firstFrame = keys[0].frame;
    const trackKeys = keys.map((key) => ({
        time: (key.frame - firstFrame) / frameRate,
        value: key.value,
    }));

    const clip = createPropertyAnimationClip(
        `keyed-track:${path}`,
        [{ path, keys: trackKeys, interpolation: "linear" }],
        { frameRate },
    );
    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });

    // createPropertyAnimationGroup may already have added the group to the manager.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
    playAnimation(group);
    return group;
}
