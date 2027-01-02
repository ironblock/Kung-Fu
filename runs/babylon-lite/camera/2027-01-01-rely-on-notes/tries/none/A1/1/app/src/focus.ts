import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The eye position is derived from `target`, `alpha`, `beta` and `radius`, so
 * moving the target by (point - oldTarget) moves the camera by that same offset
 * and keeps its angles and distance. Pointing the target at `point` also makes
 * the camera look straight at it.
 *
 * The target is written in place, so the library's dirty tracking invalidates
 * the world and view matrices immediately; reads in the same frame see the new
 * pose. Pending pan inertia is cleared, because the controls apply it to the
 * target every frame and would otherwise drift the orbit centre away from `point`.
 */
export function focusOn(
  camera: ArcRotateCamera,
  point: { x: number; y: number; z: number },
): void {
  camera.inertialPanningX = 0;
  camera.inertialPanningY = 0;
  camera.target.x = point.x;
  camera.target.y = point.y;
  camera.target.z = point.z;
}
