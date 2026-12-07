import type { AnimationGroup } from "@babylonjs/lite";

/** Frame rate used when a clip does not declare one (matches Babylon Lite's default). */
const DEFAULT_FRAME_RATE = 60;

/**
 * Moves a playing animation group to `frame` (counted in the clip's own frame rate).
 *
 * Only `currentTime` is written. The group keeps its playing state, speedRatio and
 * loopAnimation, so it continues from the new time at its own speed and keeps
 * looping or playing once as before. The new time is applied on the next
 * animation update.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
    if (!Number.isFinite(frame)) {
        throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
    }
    const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
    group.currentTime = frame / frameRate;
}
