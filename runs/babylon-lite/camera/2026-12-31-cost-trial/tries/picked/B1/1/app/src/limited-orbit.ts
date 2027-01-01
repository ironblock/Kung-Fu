import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel and
 * two-finger pinch to zoom) to `camera`, with the camera's distance from its
 * target held within [minDistance, maxDistance].
 *
 * The range is enforced by `setCameraLimits`, which clamps inside the camera's
 * radius setter, so no write (wheel inertia, pinch, or anything else) can leave
 * the range, even between frames. If the camera already lies outside the range,
 * it is moved inside before this function returns.
 *
 * @returns A cleanup function that removes every canvas listener and per-frame
 *   hook this call added and drops the radius limits. Safe to call more than once.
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
            `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    // Remember the previous bounds so cleanup can restore them.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current radius into range right away and installs the
    // per-write clamp hook.
    const stopLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );

    // Mouse/touch/wheel controls plus the per-frame inertia hook on `scene`.
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        stopLimits();
        // Only restore a bound that is still the one we set, so that a limit
        // set by someone else in the meantime is left alone.
        if (camera.lowerRadiusLimit === minDistance) camera.lowerRadiusLimit = previousLower;
        if (camera.upperRadiusLimit === maxDistance) camera.upperRadiusLimit = previousUpper;
    };
}
