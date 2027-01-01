import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The eye position is derived as `target + spherical(alpha, beta, radius)`, so
 * moving the target by `point - oldTarget` moves the camera by that same offset
 * while keeping its angles and distance. The camera then looks straight at `point`.
 *
 * The target is updated in place through its x/y/z setters, which mark the
 * camera's world matrix dirty. The view is therefore correct as soon as this
 * returns, and later changes to alpha, beta or radius keep orbiting `point`.
 * Replacing the `target` object would detach that observer, so it is not done.
 *
 * Any residual pan momentum is cleared, because the controls' per-frame inertia
 * would otherwise keep sliding the target away from `point`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
    // Assign the fields one by one: each setter on the observable target marks the camera dirty.
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
