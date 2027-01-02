import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit/zoom controls to `camera` with the camera's
 * distance from its target kept within [minDistance, maxDistance].
 *
 * The range is enforced by the library's radius setter (via setCameraLimits),
 * so every write to the radius - wheel inertia, pinch, or anything else - is
 * clamped in the same statement that produced it. If the camera is already
 * outside the range, it is moved inside immediately.
 *
 * Returns a cleanup function that removes the canvas listeners, the per-frame
 * inertia hook, and the zoom limits. It is safe to call more than once.
 */
export function attachLimitedOrbit(
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  scene: SceneContext,
  minDistance: number,
  maxDistance: number,
): () => void {
  if (!(minDistance > 0) || !(maxDistance >= minDistance)) {
    throw new RangeError(
      `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
    );
  }

  // Sets the limits, clamps the current radius into range, and installs the
  // setter-level enforcement hook. Returns a disposer for that hook only.
  const releaseLimits = setCameraLimits(
    camera,
    { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
    scene,
  );
  // Passing the scene registers the per-frame inertia hook; it is removed by
  // the disposer returned from attachControl.
  const detachControls = attachControl(camera, canvas, scene);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    detachControls();
    releaseLimits();
    camera.lowerRadiusLimit = undefined;
    camera.upperRadiusLimit = undefined;
  };
}
