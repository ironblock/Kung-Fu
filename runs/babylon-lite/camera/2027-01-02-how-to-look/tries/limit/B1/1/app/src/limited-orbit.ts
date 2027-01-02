import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit/zoom/pan controls to an ArcRotateCamera,
 * with the camera's distance from its orbit target kept within
 * [minDistance, maxDistance].
 *
 * The range is enforced by the library's `setCameraLimits`, which clamps the
 * radius immediately (so a camera that starts outside the range is brought
 * inside right away) and clamps again on every write to `radius`. Wheel zoom,
 * pinch zoom and zoom inertia all write through that setter, so the range holds
 * on every frame regardless of input size.
 *
 * @returns A function that removes the canvas listeners, the per-frame inertia
 * hook and the limit hook, and restores the camera's previous radius limits.
 * Safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && minDistance > 0)) {
        throw new RangeError(`minDistance must be a finite number greater than 0, got ${minDistance}`);
    }
    if (!(Number.isFinite(maxDistance) && maxDistance >= minDistance)) {
        throw new RangeError(`maxDistance must be a finite number >= minDistance (${minDistance}), got ${maxDistance}`);
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    const detachControls = attachControl(camera, canvas, scene);
    const disposeLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        disposeLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
