import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centre an orbit camera on `point` without changing its angles or radius.
 *
 * The camera's eye is computed as target + radius * (spherical direction from
 * alpha/beta), so moving the target by (point - oldTarget) moves the camera by
 * the same offset, and the view still looks at the target, i.e. at `point`.
 *
 * The target's x/y/z are written in place on the existing ObservableVec3.
 * Replacing the `target` object would not mark the camera dirty. Each write
 * calls the camera's dirty hook, and the world matrix is recomputed lazily on
 * the next read (worldMatrix / getViewMatrix), so the change is visible in the
 * same frame.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
