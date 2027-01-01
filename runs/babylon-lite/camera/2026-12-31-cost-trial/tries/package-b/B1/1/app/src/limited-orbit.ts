import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit (drag), wheel and pinch controls to `camera`, with the
 * camera's distance from its orbit target clamped to [minDistance, maxDistance].
 *
 * The distance limits are enforced by the library's `setCameraLimits`, which clamps
 * inside the radius setter, so every write (wheel inertia, pinch, interpolation) is
 * bounded immediately. If the camera is already outside the range, it is moved
 * inside as soon as this function is called.
 *
 * Returns a function that removes the controls and the per-frame inertia hook and
 * restores the camera's previous radius limits. Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    // Written so that NaN fails validation too.
    if (!(minDistance > 0) || !(maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current radius immediately and installs the clamp hook.
    const removeLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });
    // Passing the scene registers the inertia hook that applies wheel zoom each frame.
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        removeLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
