import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The camera's eye position is derived from target + (alpha, beta, radius), so moving
 * the target by the offset to `point` keeps the angles and distance and moves the eye
 * by the same offset. The view then looks straight at `point`.
 *
 * Safe to call repeatedly. The change is visible to reads of `camera.worldMatrix`
 * immediately after this returns.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Panning inertia writes into the target every frame. Drop any pan still decaying
    // from earlier input, or the orbit centre would drift off `point` on the next frame.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    // Mutate the existing target in place. Its x/y/z setters mark the camera's world
    // matrix dirty. Assigning a new object to `camera.target` would skip that and leave
    // the view stale.
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
