import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track on `target` at `path` on `manager`, looping forever.
 *
 * `keys` are timeline frames at `frameRate`, sorted by frame. The frames are
 * rebased so the first key is at time 0: playback starts at the first key, and
 * the group's time and frame values count from that key. On reaching the last
 * key, playback jumps straight back to the first key. Values are linear
 * between keys.
 *
 * The caller updates `manager` every frame; this function does not start it.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (keys.length < 2) {
        throw new Error(`loopKeyedTrack: "${path}" needs at least two keys, got ${keys.length}`);
    }
    if (!(frameRate > 0)) {
        throw new Error(`loopKeyedTrack: frameRate must be positive, got ${frameRate}`);
    }

    const firstFrame = keys[0].frame;
    const rebasedKeys = keys.map((key) => ({ frame: key.frame - firstFrame, value: key.value }));

    // frameRate goes on both the clip and the track so frames convert to time at the timeline's rate.
    const clip = createPropertyAnimationClip(
        `timeline-loop:${path}`,
        [{ path, keys: rebasedKeys, frameRate, interpolation: "linear" }],
        { frameRate },
    );

    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });

    // Register the group only if creating it did not already register it with the manager.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
