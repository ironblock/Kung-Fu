import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { expDampFactor, runFrameInterpolation } from "@babylonjs/lite";

/** Smoothing time constant, matching the library's default ArcRotateCamera transition factor. */
const SmoothingFactor = 0.1;

/** Time the orbit goal takes to advance one full turn, in seconds. */
const SecondsPerTurn = 2;

/**
 * Longest frame step the animation will integrate, in seconds. Longer gaps (tab switched away,
 * a stalled frame) are clamped so the camera cannot leap across the orbit in a single frame.
 */
const MaxStepSeconds = 1 / 20;

/** Remaining alpha distance (radians) below which the camera is snapped onto its exact end angle. */
const ArrivalEpsilon = 1e-6;

/**
 * Orbit the camera around its target by `turns` full turns in the direction of increasing `alpha`.
 *
 * Only `alpha` changes. Beta, radius and target keep their current values. The goal angle advances
 * at a constant rate and the camera follows it with the library's exponential damping, so the
 * motion starts and ends smoothly and does not stop at intermediate points.
 *
 * `alpha` is not wrapped, so the final value is exactly `start + 2 * Math.PI * turns`.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the animation.
 * @param turns - Number of full turns to travel. Must be finite and non-negative.
 * @returns A promise that resolves once the camera has arrived at its end angle. It rejects if the
 *   requested span would cross the camera's alpha limits.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
  if (!Number.isFinite(turns) || turns < 0) {
    return Promise.reject(new RangeError(`spinAround: turns must be a finite, non-negative number (got ${turns})`));
  }

  const start = camera.alpha;
  const span = 2 * Math.PI * turns;
  const end = start + span;

  if (span === 0) {
    return Promise.resolve();
  }

  // Alpha moves monotonically from start to end, so checking both endpoints covers the whole path.
  const low = Math.min(start, end);
  const high = Math.max(start, end);
  if (
    (camera.lowerAlphaLimit !== undefined && low < camera.lowerAlphaLimit) ||
    (camera.upperAlphaLimit !== undefined && high > camera.upperAlphaLimit)
  ) {
    return Promise.reject(new RangeError("spinAround: the requested turns would cross the camera's alpha limits"));
  }

  const duration = turns * SecondsPerTurn;
  let elapsed = 0;
  let started = false;

  const step = (deltaSeconds: number): boolean => {
    if (!started) {
      // Drop any leftover inertia so nothing else moves the camera during the spin.
      started = true;
      camera.inertialAlphaOffset = 0;
      camera.inertialBetaOffset = 0;
      camera.inertialRadiusOffset = 0;
      camera.inertialPanningX = 0;
      camera.inertialPanningY = 0;
    }

    const dt = Math.min(deltaSeconds, MaxStepSeconds);
    elapsed += dt;
    const progress = Math.min(elapsed / duration, 1);
    const goal = start + span * progress;

    camera.alpha += (goal - camera.alpha) * expDampFactor(dt, SmoothingFactor);

    if (progress === 1 && Math.abs(end - camera.alpha) < ArrivalEpsilon) {
      camera.alpha = end;
      return false;
    }
    return true;
  };

  return runFrameInterpolation(scene, step);
}
