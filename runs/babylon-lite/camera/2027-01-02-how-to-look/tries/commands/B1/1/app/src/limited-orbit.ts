import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit/zoom controls (drag to orbit, wheel and
 * two-finger pinch to zoom) to `camera`, keeping the camera's distance from its
 * target between `minDistance` and `maxDistance`.
 *
 * The range is enforced by the camera's radius setter (via `setCameraLimits`),
 * so wheel, pinch and inertia cannot leave it, even within a single frame. If the
 * camera starts outside the range it is moved inside as soon as this is called.
 *
 * @returns A function that removes the canvas listeners, the per-frame inertia
 * hook and the radius limits. Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (
        !Number.isFinite(minDistance) ||
        !Number.isFinite(maxDistance) ||
        minDistance <= 0 ||
        maxDistance < minDistance
    ) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Sets the limits and clamps the current radius into range right away.
    const detachLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        detachLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
