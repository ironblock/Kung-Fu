import { createPropertyAnimationClip, createPropertyAnimationGroup } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `target` at `path`, looping forever.
 *
 * Keys are frame numbers at `frameRate`. The motion starts at the first key,
 * moves linearly between keys, and on reaching the last key jumps straight back
 * to the first key. The keys are shifted so the first key sits at time 0, which
 * makes the loop range [0, last - first] explicit instead of relying on the
 * clip's start time.
 */
export function loopKeyedTrack(
  manager: AnimationManager,
  target: object,
  path: string,
  keys: readonly { frame: number; value: number }[],
  frameRate: number,
): AnimationGroup {
  if (!Number.isFinite(frameRate) || frameRate <= 0) {
    throw new RangeError(`frameRate must be a positive finite number, got ${frameRate}`);
  }
  if (keys.length < 2) {
    throw new RangeError("loopKeyedTrack needs at least two keys");
  }

  const firstFrame = keys[0].frame;
  const lastFrame = keys[keys.length - 1].frame;
  if (!(lastFrame > firstFrame)) {
    throw new RangeError("the last key must be at a later frame than the first key");
  }

  // Key times are in seconds: frame offset from the first key, divided by the frame rate.
  const trackKeys = keys.map((key) => ({
    time: (key.frame - firstFrame) / frameRate,
    value: key.value,
  }));

  const clip = createPropertyAnimationClip(
    "timeline-loop",
    [{ path, keys: trackKeys, interpolation: "linear" }],
    { frameRate },
  );

  return createPropertyAnimationGroup(manager, target, clip, {
    loop: true,
    fromTime: 0,
    toTime: (lastFrame - firstFrame) / frameRate,
  });
}
