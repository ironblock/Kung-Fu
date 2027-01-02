import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left untouched, so the eye moves by the same
 * offset as the target does (point - oldTarget) and the view direction is
 * unchanged apart from now pointing at `point`.
 *
 * The target is written through its existing ObservableVec3 setters, which
 * mark the camera's world matrix dirty; the new view is visible on the next
 * read of worldMatrix / worldMatrixVersion, with no extra step.
 *
 * Any pending pan inertia is cleared: the controls apply it to the target each
 * frame, and would otherwise drag the orbit centre away from `point`.
 */
export function focusOn(
  camera: ArcRotateCamera,
  point: { x: number; y: number; z: number },
): void {
  camera.inertialPanningX = 0;
  camera.inertialPanningY = 0;

  // Do not replace camera.target with a new object: the observable vector is
  // what notifies the camera when its target changes.
  camera.target.x = point.x;
  camera.target.y = point.y;
  camera.target.z = point.z;
}
