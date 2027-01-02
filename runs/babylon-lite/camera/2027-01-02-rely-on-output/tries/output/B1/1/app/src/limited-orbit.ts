import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel and pinch to
 * zoom) to an ArcRotateCamera, with the camera's distance from its target kept
 * within [minDistance, maxDistance].
 *
 * The radius limits are enforced by the camera's own setters, so the distance is
 * clamped on every write, not once per frame. A camera that starts outside the
 * range is moved inside it before this function returns.
 *
 * @returns A function that removes the canvas listeners and the per-frame inertia
 * hook, and the radius limit hook. Safe to call more than once.
 */
export function attachLimitedOrbit(
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  scene: SceneContext,
  minDistance: number,
  maxDistance: number,
): () => void {
  if (!(minDistance > 0) || !Number.isFinite(minDistance)) {
    throw new RangeError(`minDistance must be a positive finite number, got ${minDistance}`);
  }
  if (!(maxDistance >= minDistance) || !Number.isFinite(maxDistance)) {
    throw new RangeError(`maxDistance must be a finite number >= minDistance, got ${maxDistance}`);
  }

  // Set the limits first so the current pose is clamped before input starts.
  const detachLimits = setCameraLimits(
    camera,
    { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
    scene,
  );
  const detachControls = attachControl(camera, canvas, scene);

  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    detachControls();
    detachLimits();
  };
}
