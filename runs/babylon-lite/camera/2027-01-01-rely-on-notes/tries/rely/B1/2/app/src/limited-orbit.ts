import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit/zoom controls to an ArcRotateCamera, with the
 * camera's distance from its orbit target held between `minDistance` and
 * `maxDistance` (the radius) at all times.
 *
 * The radius limits are enforced by the camera's own setters, so wheel, pinch
 * and inertia can never leave the range. A camera that starts outside the range
 * is moved inside it before this function returns. No per-frame hook is added
 * by this module.
 *
 * Returns a cleanup function that removes the canvas listeners and the
 * per-frame inertia hook, stops the radius clamp, and restores the camera's
 * previous radius limit fields. Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && minDistance > 0)) {
        throw new RangeError(`minDistance must be a finite number > 0, got ${minDistance}`);
    }
    if (!(Number.isFinite(maxDistance) && maxDistance >= minDistance)) {
        throw new RangeError(
            `maxDistance must be a finite number >= minDistance (${minDistance}), got ${maxDistance}`,
        );
    }

    // Remember the radius limit fields so cleanup can put them back.
    const prevLower = camera.lowerRadiusLimit;
    const prevUpper = camera.upperRadiusLimit;

    // Limits first, so the clamp is in place before any input can reach the camera.
    const disposeClamp = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    const detachControls = attachControl(camera, canvas, scene);

    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        detachControls();
        disposeClamp();
        // Restore the previous radius limits, but only if they are still the ones we set.
        if (camera.lowerRadiusLimit === minDistance) camera.lowerRadiusLimit = prevLower;
        if (camera.upperRadiusLimit === maxDistance) camera.upperRadiusLimit = prevUpper;
    };
}
