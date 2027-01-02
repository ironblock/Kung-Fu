import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit controls (drag to orbit, wheel and pinch to zoom)
 * to `camera`, keeping its radius (distance from the orbit target) within
 * `[minDistance, maxDistance]`.
 *
 * The bounds are enforced by the library's `setCameraLimits`: the camera's radius
 * setter clamps every write, including wheel inertia and pinch, so the radius is
 * in range at every point a frame can read it. A camera that starts outside the
 * range is moved inside it before this function returns.
 *
 * The returned function removes the canvas listeners, the per-frame inertia hook,
 * and the radius limits this call set (restoring any radius limits that were
 * present before). It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && Number.isFinite(maxDistance))) {
        throw new RangeError("attachLimitedOrbit: minDistance and maxDistance must be finite numbers");
    }
    if (!(minDistance > 0 && maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Sets the bounds and clamps the current radius right away.
    const releaseLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        // Stop input first so nothing writes the camera during teardown.
        detachControls();
        releaseLimits();
        // Restore the radius bounds to what they were before this call.
        if (camera.lowerRadiusLimit === minDistance) camera.lowerRadiusLimit = previousLower;
        if (camera.upperRadiusLimit === maxDistance) camera.upperRadiusLimit = previousUpper;
    };
}
