import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an arc-rotate camera orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left alone, and the eye moves by the same offset
 * as the target, so the camera keeps its angles and distance and looks straight
 * at `point`. The target is written component by component on the existing
 * observable, which marks the camera's world matrix dirty, so the new pose is
 * visible on the next read of `camera.worldMatrix`. Later changes to alpha,
 * beta or radius keep orbiting `point`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Pending pan inertia would keep moving the target after this call, so drop it.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    // Assign the components rather than replacing `camera.target`. The camera's
    // target is an observable whose setters notify the camera; a plain object
    // would bypass that and leave the cached view stale.
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
