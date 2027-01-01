import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Internal self-clamp hook that `setCameraLimits` installs on the camera (not in the public typings). */
type ClampHookHolder = { _clampToLimits?: () => void };

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel / pinch to
 * zoom) and keep the camera's orbit distance (`radius`) within
 * `[minDistance, maxDistance]`.
 *
 * The range is enforced with `setCameraLimits`, which makes the camera clamp
 * `radius` in the very setter that writes it, so wheel inertia, pinch and any
 * other write can never leave the camera out of range, even for one frame. The
 * current pose is clamped immediately.
 *
 * The returned function removes the canvas listeners and the per-frame inertia
 * hook, stops our clamping and restores the camera's previous radius limits
 * (and any earlier limit hook). It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (Number.isNaN(minDistance) || Number.isNaN(maxDistance) || minDistance < 0 || minDistance > maxDistance) {
        throw new RangeError(`attachLimitedOrbit: invalid distance range [${minDistance}, ${maxDistance}]`);
    }

    const holder = camera as ArcRotateCamera & ClampHookHolder;

    // Remember what was there before so detaching leaves the camera as we found it.
    const hadLower = "lowerRadiusLimit" in camera;
    const hadUpper = "upperRadiusLimit" in camera;
    const prevLower = camera.lowerRadiusLimit;
    const prevUpper = camera.upperRadiusLimit;
    const prevHook = holder._clampToLimits;

    // Sets the limit fields, installs the self-clamp hook and clamps the current
    // radius right away (zeroing radius inertia if it hits a bound). Existing
    // alpha/beta limit fields are untouched and still enforced by the hook.
    setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });
    const ourHook = holder._clampToLimits;

    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;

        detachControls();

        // Only undo the limits if nobody has replaced them since.
        if (holder._clampToLimits === ourHook) {
            if (hadLower) camera.lowerRadiusLimit = prevLower;
            else delete camera.lowerRadiusLimit;
            if (hadUpper) camera.upperRadiusLimit = prevUpper;
            else delete camera.upperRadiusLimit;
            holder._clampToLimits = prevHook;
        }
    };
}
