import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left alone, so the camera keeps its angles and
 * distance and moves by the same offset as the target does. The camera then
 * looks straight at `point`.
 *
 * The target is written in place (x, y, z). Assigning a new object to
 * `camera.target` would bypass the library's dirty tracking, so the camera
 * would not update until the next alpha/beta/radius change.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // A pan still in progress adds to target every frame, which would move the
    // camera off `point`. Drop the pending pan offset.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
