import {
  attachControl,
  setCameraLimits,
  type ArcRotateCamera,
  type SceneContext,
} from "@babylonjs/lite";

/**
 * Attach the library's mouse/touch orbit, wheel and pinch controls to an
 * ArcRotateCamera, with the camera's distance from its target clamped to
 * [minDistance, maxDistance].
 *
 * Enforcement: `setCameraLimits` installs a hook that runs inside the camera's
 * radius setter, so every write (wheel inertia, pinch, or anything else) is
 * clamped in the same statement that produced it. If the camera already lies
 * outside the range, it is moved inside immediately.
 *
 * Returns a cleanup function. It removes the canvas listeners, the per-frame
 * inertia hook, and the limit hook, and restores the camera's previous radius
 * limits. It is safe to call more than once.
 */
export function attachLimitedOrbit(
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  scene: SceneContext,
  minDistance: number,
  maxDistance: number,
): () => void {
  // NaN fails both comparisons, so it is rejected too.
  if (!(minDistance > 0) || !(maxDistance >= minDistance)) {
    throw new RangeError(
      `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance}..${maxDistance}`,
    );
  }

  const previousLower = camera.lowerRadiusLimit;
  const previousUpper = camera.upperRadiusLimit;

  // Set limits first so the initial clamp happens before any input is handled.
  const removeLimitHook = setCameraLimits(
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
    removeLimitHook();
    camera.lowerRadiusLimit = previousLower;
    camera.upperRadiusLimit = previousUpper;
    // Drop any zoom momentum so nothing keeps moving the camera after detach.
    camera.inertialRadiusOffset = 0;
  };
}
