import { playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// Used when a group reports no frame rate, the same default the library uses.
const DEFAULT_FRAME_RATE = 60;

/**
 * Moves `group` to `frame`, counted in the clip's own frame rate, and leaves it
 * playing from there at its speedRatio. A looping clip wraps the frame into its
 * length; any other clip clamps it to [0, duration]. loopAnimation and speedRatio
 * are not changed.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }

  const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
  const time = frame / frameRate; // seconds
  group.currentTime = group.loopAnimation
    ? wrapTime(time, group.duration)
    : clampTime(time, group.duration);

  // playAnimation, not isPlaying = true: a group stopped by stopAnimation or by
  // reaching its end only restarts through playAnimation, and it keeps the time
  // set above.
  playAnimation(group);
}

function wrapTime(time: number, duration: number): number {
  if (!(duration > 0)) return 0;
  return ((time % duration) + duration) % duration;
}

function clampTime(time: number, duration: number): number {
  return Math.min(Math.max(time, 0), duration);
}
