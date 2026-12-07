import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs`, then leaves it at 1.
 * The fade starts immediately on `manager`; the caller must update the manager each frame.
 * Returns the group playing the fade (`isPlaying` becomes false when the fade is over).
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
  }

  const durationSec = durationMs / 1000;

  // Start from 0 right away, whatever alpha was before. The group writes nothing
  // until the manager's next update.
  panel.alpha = 0;

  const clip = createPropertyAnimationClip("fadeIn", [
    {
      path: "alpha",
      interpolation: "linear",
      keys: [
        { time: 0, value: 0 },
        { time: durationSec, value: 1 },
      ],
    },
  ]);

  // loop: false so the group stops at toTime and leaves alpha at its end value (1).
  return createPropertyAnimationGroup(manager, panel, clip, {
    loop: false,
    fromTime: 0,
    toTime: durationSec,
  });
}
