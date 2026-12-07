import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track (frame/value pairs at `frameRate`) on `target[path]`,
 * looping forever from the first key back to the first key after the last.
 *
 * The keys are shifted so the first key sits at time 0. That way the clip and
 * the loop range both start at 0, and a first key well after frame 0 needs no
 * special handling.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number
): AnimationGroup {
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new RangeError(`loopKeyedTrack: frameRate must be a positive finite number, got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError(`loopKeyedTrack: need at least two keys, got ${keys.length}`);
    }

    const firstFrame = keys[0].frame;
    const lastFrame = keys[keys.length - 1].frame;
    if (!(lastFrame > firstFrame)) {
        throw new RangeError(
            `loopKeyedTrack: the last key (frame ${lastFrame}) must be after the first key (frame ${firstFrame})`
        );
    }

    const trackKeys = keys.map((key) => ({
        time: (key.frame - firstFrame) / frameRate,
        value: key.value,
    }));
    const duration = (lastFrame - firstFrame) / frameRate;

    const clip = createPropertyAnimationClip(
        `${path}-loop`,
        [{ path, keys: trackKeys }],
        { frameRate }
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: duration,
    });
}
