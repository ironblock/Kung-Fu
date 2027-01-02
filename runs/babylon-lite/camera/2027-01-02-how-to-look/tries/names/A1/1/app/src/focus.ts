import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make the orbit camera orbit `point` instead of its current target.
 *
 * The camera's eye is derived from `target` plus alpha/beta/radius, so moving
 * the target moves the eye by the same offset and keeps the angles and distance.
 * Assigning the components of `target` (rather than replacing the object) goes
 * through the library's ObservableVec3 setters, which mark the world matrix
 * dirty, so the view is up to date as soon as this returns.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
  const target = camera.target;
  target.x = point.x;
  target.y = point.y;
  target.z = point.z;
}
