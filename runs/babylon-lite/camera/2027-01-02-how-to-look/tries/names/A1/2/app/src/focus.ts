import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left alone, so the camera moves by the same offset
 * as from the old target to `point`, and it looks straight at `point`.
 *
 * The target's fields are assigned one at a time instead of replacing the
 * `target` object: the camera's target is an ObservableVec3 whose write hook
 * marks the camera's world matrix dirty, and replacing it would drop that hook.
 * Each write marks the matrix dirty, so the next read (in the same frame) sees
 * the new pose.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;

    // A pan still in flight would keep moving the target off `point` on the
    // following frames, so cancel it.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
}
