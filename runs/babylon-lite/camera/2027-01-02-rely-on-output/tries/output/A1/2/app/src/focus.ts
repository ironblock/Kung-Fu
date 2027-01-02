import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * The eye position is derived from target + spherical offset (alpha, beta, radius),
 * so moving the target by the same amount moves the eye by that amount too: the
 * camera keeps its angles and distance and now looks straight at `point`.
 *
 * Assigning the target fields goes through the library's ObservableVec3 setters,
 * which mark the camera's world matrix dirty. The matrix is rebuilt lazily on the
 * next read of `camera.worldMatrix`, so callers see the new pose immediately.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
  camera.target.x = point.x;
  camera.target.y = point.y;
  camera.target.z = point.z;
}
