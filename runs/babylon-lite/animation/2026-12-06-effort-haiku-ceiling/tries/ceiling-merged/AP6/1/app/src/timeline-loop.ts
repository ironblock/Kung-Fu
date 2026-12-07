import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a track exported from the motion designer's timeline on `target` at the
 * dotted `path`, interpolating linearly between keys, and loops it forever: on
 * reaching the last key it jumps straight back to the first key.
 *
 * The keys are shifted so the first key sits at time 0. A track holds its first
 * key's value before that key, so without the shift every loop would also replay
 * the timeline's lead-in from frame 0. As a result the group's currentTime (and
 * any goToFrame frame) counts from the first key, not from timeline frame 0.
 *
 * The group is attached to `manager` and playing on return; it writes to the
 * target on the next updateAnimationManager call.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    const firstFrame = keys[0].frame;
    const lastFrame = keys[keys.length - 1].frame;
    if (!(lastFrame > firstFrame)) {
        throw new RangeError(
            `loopKeyedTrack: the last key (frame ${lastFrame}) must come after the first key (frame ${firstFrame})`,
        );
    }

    const clip = createPropertyAnimationClip(
        `loop:${path}`,
        [
            {
                path,
                keys: keys.map((key) => ({ frame: key.frame - firstFrame, value: key.value })),
                // Without a frameRate, frames would be read at 60 fps.
                frameRate,
                interpolation: "linear",
            },
        ],
        { frameRate },
    );

    // Loops over the whole clip, first key to last. Wrapping is by modulo, so
    // landing exactly on the last key's time already gives the first key's value.
    return createPropertyAnimationGroup(manager, target, clip, { loop: true });
}
