import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centres an orbit camera on `point`.
 *
 * The eye position is computed as target + radius * (angles), so moving the
 * target by an offset moves the eye by the same offset. Alpha, beta and radius
 * are left untouched, and the view always looks at the target, so the camera
 * ends up looking straight at `point`.
 *
 * The target is updated in place, not replaced: assigning a new object to
 * `target` does not mark the camera dirty. Writing the components of the
 * existing target does, and the world matrix is recomputed on the next read,
 * so the new view is visible immediately.
 */
export function focusOn(
    camera: ArcRotateCamera,
    point: { x: number; y: number; z: number },
): void {
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
