import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Gives an ArcRotateCamera the library's standard orbit/zoom/pinch controls,
 * with the camera's distance from its target kept within [minDistance, maxDistance].
 *
 * The range is enforced by the camera's own setters (via setCameraLimits), so
 * wheel zoom, pinch zoom and inertia can never leave it, and a camera that
 * starts outside it is moved inside as soon as this function is called.
 *
 * @returns A disposer that removes the canvas listeners, the per-frame inertia
 * hook and the distance clamp, and restores the camera's previous radius limits.
 * Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || !Number.isFinite(maxDistance) || minDistance < 0 || maxDistance < minDistance) {
        throw new RangeError(
            `attachLimitedOrbit: need finite 0 <= minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    const detachControls = attachControl(camera, canvas, scene);
    const disposeLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        disposeLimits();
        detachControls();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
