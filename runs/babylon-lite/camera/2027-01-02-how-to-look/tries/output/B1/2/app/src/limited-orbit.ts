import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit controls (drag to orbit, wheel and pinch to zoom)
 * to `camera`, with the camera's distance from its target clamped to
 * [minDistance, maxDistance].
 *
 * The clamp is installed through `setCameraLimits`, which enforces the bounds
 * inside the camera's radius setter, so the radius is within range after every
 * write (wheel inertia, pinch, or anything else). It also clamps the current
 * radius immediately, so a camera that starts outside the range is brought in
 * before this function returns.
 *
 * Returns a cleanup function that removes the canvas listeners, the per-frame
 * inertia hook, and the radius limits this call installed. It is idempotent.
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
      `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
    );
  }

  // Remember the caller's radius limits so teardown can restore them.
  const previousLower = camera.lowerRadiusLimit;
  const previousUpper = camera.upperRadiusLimit;

  // Install the radius clamp first. It clamps the current radius right away.
  const removeLimits = setCameraLimits(camera, {
    lowerRadiusLimit: minDistance,
    upperRadiusLimit: maxDistance,
  });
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
