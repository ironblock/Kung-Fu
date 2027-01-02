import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an arc-rotate camera orbit `point` instead of its current centre.
 *
 * The camera keeps its alpha, beta and radius, so its eye moves by the same
 * offset as the target does. The view then looks straight at `point`.
 *
 * `camera.target` is an ObservableVec3 at runtime, so each component write
 * marks the camera dirty. The world matrix and the view/projection caches
 * therefore refresh immediately, and later reads in the same frame see the
 * new pose. The `point` values are copied, not kept by reference.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Pending pan momentum writes into target on every frame. Clear it so the
    // camera stays on `point` after this call.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
