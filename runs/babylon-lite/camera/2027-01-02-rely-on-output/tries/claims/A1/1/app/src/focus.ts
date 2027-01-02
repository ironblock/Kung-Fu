import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centre an orbit camera on `point` without changing its angles or distance.
 *
 * The camera's eye is computed from `target` plus the spherical offset
 * (alpha, beta, radius), so moving the target by (point - oldTarget) moves the
 * eye by the same amount and keeps the view direction pointing at `point`.
 *
 * The target is written in place (x/y/z) rather than replaced with a new object,
 * because the library only tracks dirty state for writes to the original target
 * object. Each changed component marks the camera dirty immediately, so the
 * world matrix and view are up to date on the next read.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
