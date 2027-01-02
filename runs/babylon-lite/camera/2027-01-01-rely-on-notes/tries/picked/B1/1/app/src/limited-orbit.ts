import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit/zoom controls to an ArcRotateCamera and keep
 * the camera's distance from its target (`radius`) within [minDistance, maxDistance].
 *
 * The range is enforced by the camera's own radius setter (via `setCameraLimits`),
 * so every zoom path (wheel, pinch, inertia) is clamped in the same write that
 * changes the radius. If the camera is already outside the range, it is moved
 * inside immediately.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, stops the clamp, and restores the camera's radius limit fields to the
 * values they had before this call. It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && Number.isFinite(maxDistance) && minDistance > 0 && minDistance <= maxDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    const detachControls = attachControl(camera, canvas, scene);
    const releaseLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        releaseLimits();
        detachControls();
        // Restore the fields only if they still hold what this call set. If another
        // caller has changed them since, leave their values alone.
        if (camera.lowerRadiusLimit === minDistance && camera.upperRadiusLimit === maxDistance) {
            camera.lowerRadiusLimit = previousLower;
            camera.upperRadiusLimit = previousUpper;
        }
    };
}
