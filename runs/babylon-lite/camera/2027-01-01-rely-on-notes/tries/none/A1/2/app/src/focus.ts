import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The eye position is derived from `target + radius * (spherical direction from alpha/beta)`,
 * so moving the target by `point - oldTarget` moves the eye by the same offset. Angles and
 * radius are left alone, and the view looks straight at `point`.
 *
 * Writes go through the `target` observable's fields (not a new object), so the camera's
 * world matrix is marked dirty and the next read sees the new pose in the same frame.
 * Any residual panning inertia is cleared, since `attachControl` would otherwise keep
 * moving the target away from `point` on the following frames.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
}
