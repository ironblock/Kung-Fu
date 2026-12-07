import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a frame-keyed track on `manager` as a looping property animation.
 *
 * The keys are shifted so the first key sits at time 0. The group then loops
 * over [0, last key time], which does not depend on how the library treats
 * fromTime when it wraps. Values are linear between keys, and the last key
 * jumps straight back to the first.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (keys.length < 2) {
        throw new RangeError("loopKeyedTrack needs at least two keys");
    }
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new RangeError(`loopKeyedTrack: invalid frameRate ${frameRate}`);
    }

    const firstFrame = keys[0].frame;
    const span = keys[keys.length - 1].frame - firstFrame;
    if (!(span > 0)) {
        throw new RangeError("loopKeyedTrack: keys must span more than one frame");
    }

    const shiftedKeys = keys.map((key) => ({ frame: key.frame - firstFrame, value: key.value }));

    const clip = createPropertyAnimationClip(
        "timeline-loop",
        [{ path, keys: shiftedKeys, frameRate, interpolation: "linear" }],
        { frameRate },
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: span / frameRate,
    });
}
