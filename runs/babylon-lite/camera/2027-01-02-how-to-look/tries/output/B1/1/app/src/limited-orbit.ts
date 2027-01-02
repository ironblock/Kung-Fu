import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel and pinch
 * to zoom) to `camera`, with the camera distance held within
 * [minDistance, maxDistance] at all times.
 *
 * Enforcement happens in the camera's radius setter (via the library's
 * `setCameraLimits` hook), so every zoom path - wheel inertia, pinch, or
 * direct writes - is clamped in the same statement that changes the radius.
 * A camera that starts outside the range is moved inside it immediately.
 *
 * The returned function removes the canvas listeners, the per-frame inertia
 * hook, and the radius limit hook, and restores the camera's previous radius
 * limit fields. It is safe to call more than once.
 */
export function attachLimitedOrbit(
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  scene: SceneContext,
  minDistance: number,
  maxDistance: number,
): () => void {
  if (
    !Number.isFinite(minDistance) ||
    !Number.isFinite(maxDistance) ||
    minDistance <= 0 ||
    minDistance > maxDistance
  ) {
    throw new RangeError(
      `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
    );
  }

  const previousLower = camera.lowerRadiusLimit;
  const previousUpper = camera.upperRadiusLimit;

  // Installs the radius clamp and clamps the current pose right away.
  const removeLimits = setCameraLimits(
    camera,
    { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
    scene,
  );
  const detachControls = attachControl(camera, canvas, scene);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    detachControls();
    removeLimits();
    camera.lowerRadiusLimit = previousLower;
    camera.upperRadiusLimit = previousUpper;
  };
}
