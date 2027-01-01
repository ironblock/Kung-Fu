import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The camera's alpha, beta and radius are left alone, so the eye moves by the
 * same offset as from the old target to `point`, and the camera looks straight
 * at `point`. Lite's arc-rotate camera derives its world matrix (and so its view
 * matrix) from `target` through an observable vector, so writing the components
 * in place invalidates the cached matrices and the new pose is visible to the
 * next read, in the same frame. Later changes to alpha, beta or radius keep
 * orbiting `point`, because they never touch `target`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Write the components in place rather than replacing `camera.target`: the
    // observable vector's setters are what mark the camera's matrices dirty.
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
