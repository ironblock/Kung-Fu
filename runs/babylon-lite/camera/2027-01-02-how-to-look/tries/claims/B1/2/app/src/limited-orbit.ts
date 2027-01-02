import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attaches the library's standard orbit controls to `camera` (drag to orbit,
 * wheel and pinch to zoom) and keeps the camera's radius between
 * `minDistance` and `maxDistance`.
 *
 * If the camera is already outside that range, it is moved inside it before
 * this function returns.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, stops the radius clamping, and restores the radius bounds the camera
 * had before this call. It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(minDistance >= 0) || !(maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 <= minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current pose into range now, and keeps radius writes inside it.
    setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });

    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) {
            return;
        }
        detached = true;

        detachControls();

        // Only the disposer of the latest setCameraLimits call stops the clamping,
        // and that call leaves its limit fields set. So restore the previous bounds
        // (undefined removes a bound) and stop clamping with the disposer of that call.
        const stopClamping = setCameraLimits(camera, {
            lowerRadiusLimit: previousLower,
            upperRadiusLimit: previousUpper,
        });
        stopClamping();
    };
}
