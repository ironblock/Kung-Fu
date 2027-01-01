import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make the orbit camera turn around `point`, keeping its alpha, beta and radius.
 * The eye therefore moves by the same offset as the target does.
 *
 * In Babylon Lite 1.39.0, `camera.target` is an ObservableVec3 tied to the
 * camera's dirty flag. Each in-place x/y/z write that changes a value marks the
 * world matrix dirty right away, so `worldMatrix`, `getCameraPosition` and
 * `getViewMatrix` show the new pose as soon as this returns. Later alpha, beta
 * and radius changes keep orbiting the same target object.
 * Never replace the object (`camera.target = {...}`): that drops the observable
 * and the camera stops noticing target changes.
 *
 * `point` is in the camera's parent space, which is world space when the camera
 * has no parent (the normal case).
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Read first, in case `point` is the target object itself or shares storage with it.
    const x = point.x;
    const y = point.y;
    const z = point.z;
    const target = camera.target;
    target.x = x;
    target.y = y;
    target.z = z;
}
