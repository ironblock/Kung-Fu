import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs`, starting now.
 * The fade is driven by `manager`, which the caller must update every frame.
 * After the fade ends, alpha stays at 1 until the caller sets it again.
 *
 * Returns the playing group; `group.isPlaying` becomes false when the fade is over.
 */
export function fadeIn(
  manager: AnimationManager,
  panel: { alpha: number },
  durationMs: number,
): AnimationGroup {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(`fadeIn: durationMs must be a finite number greater than 0, got ${durationMs}`);
  }

  // Animation time is in seconds. Its toTime must be greater than fromTime (0).
  const durationSec = durationMs / 1000;

  // The group writes nothing until the manager's next update, so set the
  // starting value now so the fade begins from 0 whatever alpha was before.
  panel.alpha = 0;

  const clip = createPropertyAnimationClip("fade-in", [
    {
      path: "alpha",
      keys: [
        { time: 0, value: 0 },
        { time: durationSec, value: 1 },
      ],
    },
  ]);

  // Non-looping: at the end it writes 1, sets isPlaying to false and stops writing.
  return createPropertyAnimationGroup(manager, panel, clip, {
    loop: false,
    fromTime: 0,
    toTime: durationSec,
  });
}
