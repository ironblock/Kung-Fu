import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current centre.
 *
 * The camera's eye is `target + radius * spherical(alpha, beta)`, so moving the
 * target by the same offset moves the eye by that offset too: angles and radius
 * are kept, and the camera looks straight at `point`.
 *
 * The target is updated in place. Its `ObservableVec3` setters mark the camera's
 * world matrix dirty, so the new view is visible on the next read (same frame).
 * Pending pan momentum is cleared, otherwise it would keep pulling the orbit
 * centre off `point` on the following frames.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;

    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
}
