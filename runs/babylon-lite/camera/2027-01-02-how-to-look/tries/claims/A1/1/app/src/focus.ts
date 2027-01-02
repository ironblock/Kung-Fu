import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centre an orbit camera on `point` without changing its angles or distance.
 *
 * The camera's eye is `target + radius * (spherical offset from alpha/beta)`, so
 * moving the target by `point - oldTarget` moves the eye by the same amount and
 * keeps the view direction fixed; the camera then looks straight at `point`.
 *
 * The target object is written in place (x/y/z). Replacing `camera.target` with a
 * new object would not mark the camera dirty, and later writes to that new object
 * would not either. In-place writes go through the target's dirty callback, so the
 * new pose is visible immediately and later alpha/beta/radius changes keep orbiting
 * `point`.
 */
export function focusOn(
    camera: ArcRotateCamera,
    point: { x: number; y: number; z: number },
): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
