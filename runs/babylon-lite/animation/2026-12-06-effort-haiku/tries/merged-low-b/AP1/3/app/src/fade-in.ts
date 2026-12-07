import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs`, starting now.
 * The group is non-looping, so alpha stays at 1 once the fade completes.
 * The caller must call updateAnimationManager(manager, deltaMs) every frame.
 * Returns the group; `isPlaying` becomes false when the fade is over.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
  }

  const durationSec = durationMs / 1000;

  // Start from 0 immediately so the previous alpha is never shown.
  panel.alpha = 0;

  const clip = createPropertyAnimationClip("fade-in", [
    {
      path: "alpha",
      keys: [
        { time: 0, value: 0 },
        { time: durationSec, value: 1 },
      ],
      interpolation: "linear",
    },
  ]);

  return createPropertyAnimationGroup(manager, panel, clip, {
    loop: false,
    fromTime: 0,
    toTime: durationSec,
  });
}
