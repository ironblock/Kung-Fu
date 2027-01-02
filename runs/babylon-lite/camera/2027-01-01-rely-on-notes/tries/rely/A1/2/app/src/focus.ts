import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make the camera orbit `point`.
 *
 * The eye position is derived from `target` plus the current alpha/beta/radius,
 * so moving `target` by (point - oldTarget) moves the camera by that same offset
 * and keeps its angles and distance. The view then looks straight at `point`.
 *
 * `target` is written component by component, in place. Replacing the object
 * would not mark the camera dirty. Reading `worldMatrix` after this call gives the
 * new pose in the same frame, because the matrix is recomputed lazily.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
