import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an arc-rotate camera orbit `point`.
 *
 * The library places the eye at target + radius * direction(alpha, beta), so moving
 * the target by (point - oldTarget) moves the eye by that same offset. Alpha, beta
 * and radius are left alone, and the view looks straight at `point`.
 *
 * The target is written in place. The library's target object notifies the camera
 * on every component write, so the world matrix (and the view cache keyed on it)
 * is rebuilt on the next read, which means the change is visible in the same frame.
 * Assigning a new object to `camera.target` would not notify the camera.
 *
 * Assumes the camera has no parent: `point` is taken to be in the camera's target space.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
