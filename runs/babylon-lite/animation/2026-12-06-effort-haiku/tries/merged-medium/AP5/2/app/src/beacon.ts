import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  enablePropertyAnimationBlending,
  type AnimationManager,
} from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager` (which the caller updates every frame).
 *
 * Each period: intensity rises linearly 0 -> 1 over 0.1 s, falls back to 0 over
 * the next 0.1 s, and stays at 0 for the rest of the period. Periods repeat forever.
 *
 * The returned function sets the flash strength (> 0 and <= 1, default 1). It is
 * applied as a group weight, so flashes peak at that strength, the timing is
 * unchanged, and the new value takes effect at the next manager update.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number
): (strength: number) => void {
  // Weights only take effect when property blending is enabled on the manager.
  enablePropertyAnimationBlending(manager);

  const clip = createPropertyAnimationClip("beacon-flash", [
    {
      path: "intensity",
      keys: [
        { time: 0, value: 0 },
        { time: RISE_SECONDS, value: 1 },
        { time: RISE_SECONDS + FALL_SECONDS, value: 0 },
        { time: periodSeconds, value: 0 },
      ],
      interpolation: "linear",
    },
  ]);

  const group = createPropertyAnimationGroup(manager, lamp, clip, {
    loop: true,
    fromTime: 0,
    toTime: periodSeconds,
  });

  return (strength: number) => {
    group.weight = strength;
  };
}
