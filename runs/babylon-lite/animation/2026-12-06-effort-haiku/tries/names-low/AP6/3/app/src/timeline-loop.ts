import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track on `target[path]`, looping forever from the first key
 * back to the first key once the last key is reached.
 *
 * Keys are rebased so the first key sits at time 0. The loop period is
 * therefore (lastFrame - firstFrame) / frameRate, and the group starts at the
 * first key regardless of the frame the timeline began at.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    const firstFrame = keys[0].frame;
    const rebased = keys.map((k) => ({ frame: k.frame - firstFrame, value: k.value }));

    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [{ path, keys: rebased, frameRate, interpolation: "linear" }],
        { frameRate },
    );

    const group = createPropertyAnimationGroup(manager, target, clip, { loop: true });
    playAnimation(group);
    return group;
}
