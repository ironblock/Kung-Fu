import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track (frame numbers at `frameRate`) on `target[path]`,
 * linearly interpolated between keys, starting at the first key and looping
 * forever from the last key back to the first. The group is started at once
 * on `manager`, which the caller updates every frame.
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
    if (!Number.isFinite(frameRate) || frameRate <= 0) {
        throw new Error(`loopKeyedTrack: invalid frameRate ${frameRate}`);
    }

    const firstFrame = keys[0].frame;
    const lastFrame = keys[keys.length - 1].frame;
    if (!(lastFrame > firstFrame)) {
        throw new Error("loopKeyedTrack: keys must span more than one frame");
    }

    // Re-base the frames so the first key sits at time 0. The loop then runs
    // over [0, span] regardless of whether the library wraps against the
    // clip start or the play range, and playback begins at the first key.
    const rebasedKeys = keys.map((key) => ({
        frame: key.frame - firstFrame,
        value: key.value,
    }));

    const clip = createPropertyAnimationClip(
        `loop:${path}`,
        [{ path, keys: rebasedKeys, frameRate }],
        { frameRate },
    );

    return createPropertyAnimationGroup(manager, target, clip, {
        loop: true,
        fromTime: 0,
        toTime: (lastFrame - firstFrame) / frameRate,
    });
}
