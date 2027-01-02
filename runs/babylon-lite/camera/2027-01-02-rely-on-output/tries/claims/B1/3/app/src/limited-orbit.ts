import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Gives an ArcRotateCamera the library's standard mouse/touch orbit and zoom
 * controls on `canvas`, with the camera's radius (distance from its target)
 * kept within [minDistance, maxDistance] at all times.
 *
 * - The radius is clamped immediately, so a camera that starts outside the
 *   range is brought inside as soon as this is called.
 * - The library's setters re-clamp the radius on every write, so wheel and
 *   pinch zoom, including inertia, cannot leave the range.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, stops the radius clamp, and restores the radius limits the camera had
 * before this call. It is safe to call more than once.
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
            `attachLimitedOrbit: expected 0 <= minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current pose now and keeps radius writes inside the range.
    setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });
    const detachControls = attachControl(camera, canvas, scene);

    let disposed = false;
    return () => {
        if (disposed) {
            return;
        }
        disposed = true;

        // Stop input and the inertia hook first, so nothing writes the radius during cleanup.
        detachControls();

        // Restore the previous radius bounds. Passing undefined removes a bound.
        // The disposer of this latest call stops the clamp.
        const stopClamp = setCameraLimits(camera, {
            lowerRadiusLimit: previousLower,
            upperRadiusLimit: previousUpper,
        });
        stopClamp();
    };
}
