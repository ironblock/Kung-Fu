import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";

/** Smoothing time constant, the same default the library uses for ArcRotateCamera transitions. */
const SmoothingFactor = 0.1;
/**
 * Remaining alpha distance (radians) at which the glide lands exactly on its goal.
 * Kept far smaller than the library's own 1e-3 so the final snap is not visible.
 */
const TerminationEpsilon = 1e-6;
const TwoPi = Math.PI * 2;

/**
 * Glide an ArcRotateCamera around its target by `turns` full turns, in the direction
 * in which alpha grows. Distance, beta and target are left untouched.
 *
 * This is driven by one frame-interpolation with the library's exponential easing,
 * on an unwrapped alpha. It is not built on `interpolateArcRotateCamera`: that
 * function moves along the shortest arc mod 2π, so a goal of `alpha + 2π` resolves
 * on the first frame, and chaining it would stop and restart the camera at every
 * segment boundary.
 *
 * @returns A promise that resolves once alpha equals its starting value plus `2π · turns`.
 *   It rejects if the camera is moved by something else mid-glide, or if the goal lies
 *   beyond `upperAlphaLimit`.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
  if (!Number.isFinite(turns) || turns < 0) {
    return Promise.reject(new RangeError(`turns must be a finite number >= 0, got ${turns}`));
  }

  let first = true;
  let goalAlpha = 0;
  let alpha = 0;
  let lastAlpha = 0;
  let lastBeta = 0;
  let lastRadius = 0;
  const lastTarget = { x: 0, y: 0, z: 0 };

  const step = (deltaSeconds: number): boolean => {
    if (first) {
      first = false;
      // Discard leftover inertia so the glide starts from the pose as it is now.
      camera.inertialAlphaOffset = 0;
      camera.inertialBetaOffset = 0;
      camera.inertialRadiusOffset = 0;
      camera.inertialPanningX = 0;
      camera.inertialPanningY = 0;
      goalAlpha = camera.alpha + TwoPi * turns;
      if (camera.upperAlphaLimit !== undefined && goalAlpha > camera.upperAlphaLimit) {
        throw new RangeError("spinAround: goal alpha is beyond upperAlphaLimit");
      }
      alpha = camera.alpha;
    } else if (
      camera.alpha !== lastAlpha ||
      camera.beta !== lastBeta ||
      camera.radius !== lastRadius ||
      camera.target.x !== lastTarget.x ||
      camera.target.y !== lastTarget.y ||
      camera.target.z !== lastTarget.z
    ) {
      throw new Error("turntable: camera was moved during the tour");
    }

    alpha = dampScalar(alpha, goalAlpha, expDampFactor(deltaSeconds, SmoothingFactor));
    if (Math.abs(goalAlpha - alpha) < TerminationEpsilon) {
      camera.alpha = goalAlpha;
      return false;
    }

    camera.alpha = alpha;
    lastAlpha = camera.alpha;
    lastBeta = camera.beta;
    lastRadius = camera.radius;
    lastTarget.x = camera.target.x;
    lastTarget.y = camera.target.y;
    lastTarget.z = camera.target.z;
    return true;
  };

  return runFrameInterpolation(scene, step);
}
