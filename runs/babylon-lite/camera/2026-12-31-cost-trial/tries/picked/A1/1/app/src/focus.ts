import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The camera keeps its alpha, beta and radius, so it moves by the same offset
 * as from the old centre to `point`, and it looks straight at `point`.
 *
 * The target is written in place (x, y, z). The library only marks the camera
 * dirty on writes to the target's components; assigning a new target object
 * would not update the camera until the next angle or radius change.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;

    // Pan momentum moves the target every frame. Clear it so the camera stays
    // on `point` instead of drifting away from it.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
}
