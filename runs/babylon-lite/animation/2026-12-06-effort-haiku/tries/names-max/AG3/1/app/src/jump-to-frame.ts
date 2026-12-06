import { goToFrame } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves `group` to `frame`, counted in the clip's own frame rate.
 *
 * Only the position changes: the clip keeps its playing state, its loop setting
 * and its speed ratio, so the following frames carry on from the new position.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }

  // A frame number only means a time when the clip has a frame rate. Refuse to
  // seek rather than guess one. This check runs before anything is changed.
  const frameRate = group.frameRate;
  if (frameRate === undefined || !(frameRate > 0)) {
    throw new Error(`jumpToFrame: clip "${group.name}" has no usable frame rate (${frameRate})`);
  }

  const { isPlaying, loopAnimation, speedRatio } = group;
  goToFrame(group, frame);

  // Put back the playback settings in case the seek changed them.
  group.isPlaying = isPlaying;
  group.loopAnimation = loopAnimation;
  group.speedRatio = speedRatio;
}
