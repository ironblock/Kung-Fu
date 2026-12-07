import { createPropertyAnimationClip, createPropertyAnimationGroup } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Plays a keyed track on `target[path]`, looping forever from the first key
 * back to the last key and then straight back to the first key.
 *
 * Key frames are converted to seconds with `frameRate`. Times are shifted so
 * the first key sits at time 0: the loop then spans exactly [0, last key],
 * and the wrap from the last key goes directly to the first key's value,
 * without a hold for the time before the first key.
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
  if (!(frameRate > 0)) {
    throw new Error("loopKeyedTrack: frameRate must be a positive number");
  }

  const firstFrame = keys[0].frame;
  const trackKeys = keys.map((k) => ({
    time: (k.frame - firstFrame) / frameRate,
    value: k.value,
  }));

  const clip = createPropertyAnimationClip(
    "loopKeyedTrack",
    [{ path, keys: trackKeys, interpolation: "linear" }],
    { frameRate },
  );

  return createPropertyAnimationGroup(manager, target, clip, { loop: true });
}
