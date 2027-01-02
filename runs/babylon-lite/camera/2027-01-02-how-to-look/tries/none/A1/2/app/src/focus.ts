import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * The camera keeps its alpha, beta and radius, so it moves by the same offset
 * as the old target to `point`, and it still looks straight at `point`.
 *
 * The change is visible immediately: the camera's world matrix is recomputed
 * lazily on read, and writing the target marks it dirty, so reading
 * `camera.worldMatrix` or the view right after this call gives the new pose.
 * Later changes to alpha, beta or radius keep orbiting `point`, because the
 * target stays at `point` until the next call.
 *
 * Safe to call repeatedly. Each call sets the target to an absolute position,
 * so calls do not accumulate.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    // Pending pan momentum would move the target on the next frame and pull the
    // camera off `point`, so drop it. Rotation and zoom momentum are left alone.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    // Write the components rather than replacing `camera.target`. The target is
    // an ObservableVec3 whose setters mark the camera dirty; assigning a new
    // object would drop that observer and leave the cached view stale.
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
