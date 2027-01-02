import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel and pinch to zoom)
 * to an ArcRotateCamera, keeping its radius (distance from the orbit target) within
 * [minDistance, maxDistance] at all times.
 *
 * - If the camera is already outside the range, it is moved inside immediately.
 * - The bounds are enforced by the library's radius setter, which every zoom path
 *   (wheel inertia, pinch, per-frame inertia) writes through, so they hold on every frame.
 *
 * The returned function detaches the controls (canvas listeners and the per-frame inertia
 * hook) and restores the camera's radius limits to what they were before this call.
 * It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && minDistance > 0)) {
        throw new RangeError(`minDistance must be a finite number greater than 0 (got ${minDistance})`);
    }
    if (!(Number.isFinite(maxDistance) && maxDistance >= minDistance)) {
        throw new RangeError(
            `maxDistance must be a finite number >= minDistance (got ${maxDistance}, minDistance ${minDistance})`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    const detachControls = attachControl(camera, canvas, scene);
    const detachLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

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
