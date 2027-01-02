import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current target.
 *
 * alpha, beta and radius are left untouched, so the eye moves by exactly
 * (point - oldTarget) and the camera keeps its angles and distance. The target
 * is updated in place: the library only observes writes to the existing target
 * object (assigning a new object would not be tracked). Each component write
 * invalidates the camera's world matrix, and it is recomputed lazily on the next
 * read of `worldMatrix`, so the new pose is visible in the same frame. Later
 * alpha/beta/radius changes keep orbiting `point`, since the target stays the
 * same object.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
}
