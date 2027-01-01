import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attaches the library's standard orbit controls (drag to orbit, wheel and
 * two-finger pinch to zoom) to `camera`, and keeps the camera's distance from its
 * orbit target within `[minDistance, maxDistance]`.
 *
 * The range is enforced by the library's own radius setters (via
 * `setCameraLimits`), so it holds for wheel, pinch, and inertia input on every
 * frame. If the camera is already outside the range, it is moved inside as soon
 * as this function is called.
 *
 * @returns A cleanup function that removes the canvas listeners, the per-frame
 * inertia hook, and the radius limits this call installed. Safe to call twice.
 * @throws RangeError unless `0 < minDistance <= maxDistance` and both are finite.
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
            `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    // Remember the radius limits the camera had so cleanup can restore them.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current radius immediately and on every later radius write.
    const detachLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    // Registers the canvas input listeners and the scene's per-frame inertia hook.
    const detachControls = attachControl(camera, canvas, scene);

    let attached = true;
    return () => {
        if (!attached) {
            return;
        }
        attached = false;
        detachControls();
        detachLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
