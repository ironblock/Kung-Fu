import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit (drag), wheel zoom and two-finger pinch
 * zoom controls to an ArcRotateCamera, with the camera's radius (its distance
 * from the orbit target) kept within `[minDistance, maxDistance]`.
 *
 * The radius bounds are enforced by the camera's radius setter, so every write
 * (wheel, pinch, inertia) is clamped at the moment it happens. If the camera
 * starts outside the range it is moved inside as soon as this function is called.
 *
 * @returns A function that removes the canvas listeners, the per-frame inertia
 * hook and the radius bounds. Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(minDistance > 0) || !(maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Sets the bounds, clamps the current radius into them right away and
    // installs the setter-level clamp.
    const detachLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    // Standard mouse/touch controls plus the per-frame inertia hook on `scene`.
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        detachLimits();
        // Restore the previous bounds, unless someone else has changed them since.
        if (camera.lowerRadiusLimit === minDistance) camera.lowerRadiusLimit = previousLower;
        if (camera.upperRadiusLimit === maxDistance) camera.upperRadiusLimit = previousUpper;
    };
}
