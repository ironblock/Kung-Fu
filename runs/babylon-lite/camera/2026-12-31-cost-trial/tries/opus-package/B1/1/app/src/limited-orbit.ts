import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Internal self-clamp slot the camera's alpha/beta/radius setters call (set by `setCameraLimits`). */
type ClampHookCamera = ArcRotateCamera & { _clampToLimits?: () => void };

/**
 * Attach the library's standard arc-rotate mouse/touch controls (drag to orbit,
 * wheel and pinch to zoom) and keep `camera.radius` within
 * `[minDistance, maxDistance]` at all times.
 *
 * The clamp uses the library's own `setCameraLimits`, which installs a hook that
 * the camera's `radius` setter runs on every write. So wheel inertia, pinch
 * (which writes `radius` directly from the touch handler) and any other code that
 * sets the radius are all pulled back to the limit in the same statement, before
 * any frame can render the camera out of range. Momentum that reaches a limit is
 * zeroed, so zooming back the other way responds at once. If the camera starts
 * outside the range, it is clamped immediately.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, removes the clamp hook, and puts back the camera's previous radius limits
 * (and any clamp hook that was there before). Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || !Number.isFinite(maxDistance) || minDistance < 0 || minDistance > maxDistance) {
        throw new RangeError(`attachLimitedOrbit: invalid distance range [${minDistance}, ${maxDistance}]`);
    }

    const cam = camera as ClampHookCamera;
    const previousLower = cam.lowerRadiusLimit;
    const previousUpper = cam.upperRadiusLimit;
    const previousHook = cam._clampToLimits;

    // Sets the limits, clamps the current radius now, and installs the setter hook.
    const removeLimits = setCameraLimits(cam, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });
    const ourHook = cam._clampToLimits;
    const detachControls = attachControl(cam, canvas, scene);

    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        detachControls();
        const stillOurs = cam._clampToLimits === ourHook;
        removeLimits();
        if (stillOurs) {
            // Nobody changed the limits after us: put back what was there before.
            cam.lowerRadiusLimit = previousLower;
            cam.upperRadiusLimit = previousUpper;
            if (previousHook) cam._clampToLimits = previousHook;
        }
    };
}
