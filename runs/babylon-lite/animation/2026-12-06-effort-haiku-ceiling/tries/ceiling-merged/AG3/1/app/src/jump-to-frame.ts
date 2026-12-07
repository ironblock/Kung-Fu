import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing clip to `frame` (counted in the clip's own frame rate) and lets
 * it carry on playing from there, at its own speed and with its own loop setting.
 *
 * Works for both kinds of clip without touching what drives them:
 * - glTF clips are advanced by the scene's render frames,
 * - property clips are advanced by their AnimationManager's updates,
 * so the next frame / update simply adds its delta to the new time.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    if (!Number.isFinite(frame)) {
        throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
    }

    const speedRatio = group.speedRatio;
    const loopAnimation = group.loopAnimation;

    // goToFrame turns the frame into seconds with the group's own frameRate
    // (60 if it has none), wraps it on a looping glTF clip and clamps it on a
    // non-looping one, writes a property clip's value at once, and leaves the
    // group paused.
    goToFrame(group, frame);

    // Resume from the new time. Unlike `isPlaying = true`, playAnimation also
    // clears a stop (e.g. a play-once property clip that had reached its end),
    // and after a seek it continues from the seek rather than restarting.
    playAnimation(group);

    // The notes don't say whether seeking/resuming touches these; keep the
    // clip's own speed (including a negative one) and its loop/play-once mode.
    group.speedRatio = speedRatio;
    group.loopAnimation = loopAnimation;
}
