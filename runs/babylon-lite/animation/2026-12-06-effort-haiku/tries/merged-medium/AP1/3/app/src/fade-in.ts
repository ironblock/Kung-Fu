import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 at a constant rate over `durationMs`,
 * then leaves it at 1. The fade starts immediately on `manager`; the caller
 * must call updateAnimationManager(manager, deltaMs) every frame.
 *
 * The returned group stops playing (`isPlaying === false`) once the fade is done.
 */
export function fadeIn(
  manager: AnimationManager,
  panel: { alpha: number },
  durationMs: number,
): AnimationGroup {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(
      `fadeIn: durationMs must be a finite number greater than 0, got ${durationMs}`,
    );
  }

  const durationSeconds = durationMs / 1000;

  // Set the start value now, so the panel's previous alpha is never shown
  // before the first manager update.
  panel.alpha = 0;

  const clip = createPropertyAnimationClip("fade-in", [
    {
      path: "alpha",
      interpolation: "linear",
      keys: [
        { time: 0, value: 0 },
        { time: durationSeconds, value: 1 },
      ],
    },
  ]);

  return createPropertyAnimationGroup(manager, panel, clip, {
    loop: false,
    fromTime: 0,
    toTime: durationSeconds,
  });
}
