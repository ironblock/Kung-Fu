import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit/zoom controls to an ArcRotateCamera and
 * keep its distance from the orbit target within [minDistance, maxDistance].
 *
 * The radius bounds are enforced by the camera's own setter clamp (installed by
 * setCameraLimits), so every wheel, pinch and inertia write is clamped at once.
 * Clamping is active until the returned function is called.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, and restores the radius bounds that were set on the camera before this
 * call. Call it once; further calls do nothing.
 *
 * Do not call setCameraLimits on the same camera while this is attached: a later
 * call replaces the clamp installed here, and the radius range would no longer hold.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(minDistance >= 0) || !Number.isFinite(minDistance)) {
        throw new RangeError(`minDistance must be a finite number >= 0 (got ${minDistance})`);
    }
    if (!(maxDistance >= minDistance)) {
        throw new RangeError(`maxDistance must be >= minDistance (got ${maxDistance} < ${minDistance})`);
    }

    // Remember the radius bounds that were already on the camera so cleanup can put them back.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamp the current pose into range right away, and keep it clamped on every radius write.
    setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });

    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;

        // Stop input and the per-frame inertia hook first.
        detachControls();

        // Restore the previous radius bounds. The disposer returned by this call
        // is the latest one, so calling it stops the clamp installed above.
        const stopClamp = setCameraLimits(camera, {
            lowerRadiusLimit: previousLower,
            upperRadiusLimit: previousUpper,
        });
        stopClamp();
    };
}
