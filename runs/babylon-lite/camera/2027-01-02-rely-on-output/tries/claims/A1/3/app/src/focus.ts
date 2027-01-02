import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centre an ArcRotateCamera on `point` without changing its angles or radius.
 *
 * The camera position is derived from `target` plus the alpha/beta/radius offset,
 * so moving the target moves the camera by the same offset and keeps it looking at `point`.
 *
 * The target is written in place. The camera's world matrix is invalidated on each
 * change, so reads right after this call (position, view matrix) are up to date.
 * Can be called repeatedly.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const versionBefore = camera.worldMatrixVersion;

    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;

    // Fallback: if no change was recorded, the target object is not wired to the camera
    // (for example, the app assigned a plain object to `target`). Force a real dirty
    // write through the radius setter; the final value equals the original radius.
    if (camera.worldMatrixVersion === versionBefore) {
        const r = camera.radius;
        camera.radius = r + 1;
        camera.radius = r;
    }
}
