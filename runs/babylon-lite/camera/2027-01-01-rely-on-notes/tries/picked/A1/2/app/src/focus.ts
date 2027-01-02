import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make `camera` orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left alone, so the camera moves by the same offset
 * as the old target to `point`, and it still looks straight at `point`.
 *
 * Each target component is written in place. The library's ObservableVec3
 * setters mark the camera dirty, so the next read of its view or world matrix
 * already reflects the new target. Assigning a whole new target object does
 * not mark the camera dirty (see camera-notes.md), so that is avoided here.
 *
 * Pending pan inertia is cleared. Otherwise the next frame's inertia would move
 * the target away from `point`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
}
