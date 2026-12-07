import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays `keys` on `target` at `path` on `manager`, looping forever.
 *
 * Values are linear between keys. Playback starts at the first key, and on
 * reaching the last key it jumps straight back to the first key.
 *
 * @param frameRate Frames per second that the key frames are measured in.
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
    if (!(frameRate > 0) || !Number.isFinite(frameRate)) {
        throw new RangeError(`loopKeyedTrack needs a positive, finite frameRate, got ${frameRate}`);
    }

    const sorted = [...keys].sort((a, b) => a.frame - b.frame);
    const firstFrame = sorted[0].frame;
    const lastFrame = sorted[sorted.length - 1].frame;
    if (!(lastFrame > firstFrame)) {
        throw new RangeError("loopKeyedTrack needs keys that span more than one frame");
    }

    // Times are measured from the first key, so the loop runs over [0, duration]
    // and starts at the first key, however late in the timeline the track begins.
    const clip = createPropertyAnimationClip(
        `loopKeyedTrack:${path}`,
        [
            {
                path,
                interpolation: "linear",
                keys: sorted.map((key) => ({
                    time: (key.frame - firstFrame) / frameRate,
                    value: key.value,
                })),
            },
        ],
        { frameRate },
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: clip.duration,
    });
}
