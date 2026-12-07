import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track on `target` at `path` on `manager`, looping forever.
 *
 * `keys` are frame numbers at `frameRate` frames per second, sorted, at least two.
 * Values are linear between keys. The motion starts at the first key and, on
 * reaching the last key, jumps straight back to the first and carries on.
 *
 * Times are shifted so the first key sits at 0 and the loop runs over
 * [0, last - first]. That makes the wrap land on the first key whether the
 * library wraps to 0 or to the range start. Because of the shift, the group's
 * time (currentTime, goToFrame) counts from the first key, not from timeline frame 0.
 */
export function loopKeyedTrack(
    manager: AnimationManager,
    target: object,
    path: string,
    keys: readonly { frame: number; value: number }[],
    frameRate: number,
): AnimationGroup {
    if (!(frameRate > 0) || !Number.isFinite(frameRate)) {
        throw new RangeError(`frameRate must be a positive, finite number; got ${frameRate}`);
    }
    if (keys.length < 2) {
        throw new RangeError(`loopKeyedTrack needs at least two keys; got ${keys.length}`);
    }
    for (let i = 0; i < keys.length; i++) {
        const { frame, value } = keys[i];
        if (!Number.isFinite(frame) || !Number.isFinite(value)) {
            throw new RangeError(`key ${i} needs a finite frame and value`);
        }
        if (i > 0 && frame <= keys[i - 1].frame) {
            throw new RangeError(`key ${i} must come after key ${i - 1}; frames must be strictly increasing`);
        }
    }

    const firstFrame = keys[0].frame;
    const clip = createPropertyAnimationClip(
        `timeline-loop:${path}`,
        [
            {
                path,
                interpolation: "linear",
                keys: keys.map(({ frame, value }) => ({ time: (frame - firstFrame) / frameRate, value })),
            },
        ],
        { frameRate },
    );

    // createPropertyAnimationGroup attaches the group to the manager and starts it playing.
    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: clip.duration,
    });
}
