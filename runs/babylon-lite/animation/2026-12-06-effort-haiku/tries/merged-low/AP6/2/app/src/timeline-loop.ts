import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

/**
 * Plays a keyed track (keys given in timeline frames) on `target` at the dotted `path`,
 * looping forever from the first key to the last key.
 *
 * The clip's frame rate is given explicitly, and the play range is set in seconds
 * (frame / frameRate) so that a first key well after frame 0 starts the motion at that key.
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
    throw new Error("loopKeyedTrack: last key must be after first key");
  }

  const trackKeys = keys.map((k) => ({ frame: k.frame, value: k.value }));

  const clip = createPropertyAnimationClip(
    `loop:${path}`,
    [{ path, keys: trackKeys, frameRate }],
    { frameRate },
  );

  return createPropertyAnimationGroup(manager, target, clip, {
    loop: true,
    fromTime: firstFrame / frameRate,
    toTime: lastFrame / frameRate,
  });
}
