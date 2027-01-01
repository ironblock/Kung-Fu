import { ObservableVec3 } from "@babylonjs/lite";
import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current centre.
 *
 * Angles and radius are left alone, and the target moves to `point`. The eye
 * is `target + radius * direction(alpha, beta)`, so the camera moves by the
 * same offset as the target and still looks straight at `point`.
 *
 * The target is written in place. The camera's eye is derived from it on every
 * read, and the camera's dirty hook fires on each change, so the new view is
 * visible immediately (for example to label code that runs right after this call).
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    if (target instanceof ObservableVec3) {
        // Notifies the camera, so worldMatrix is recomputed on the next read.
        target.set(point.x, point.y, point.z);
        return;
    }

    // Fallback: the app has replaced `target` with a plain object. Writes to a
    // plain object do not notify the camera. Writing alpha (to a slightly
    // different value, then back) is a real change, so it marks the camera dirty.
    // The final alpha is restored exactly.
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;
    const alpha = camera.alpha;
    camera.alpha = alpha + 1e-9;
    camera.alpha = alpha;
}
