import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit/zoom/pinch controls to `camera`, with the
 * camera's distance from its target clamped to [minDistance, maxDistance].
 *
 * The radius limits are enforced by the camera's own setters (via
 * `setCameraLimits`), so every write — wheel inertia, pinch, or direct
 * assignment — is clamped in the same statement. The camera is therefore never
 * outside the range, and if it starts outside the range it is moved inside
 * immediately.
 *
 * Returns a function that removes the canvas listeners, the per-frame inertia
 * hook on `scene`, and the radius clamp. Safe to call more than once.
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
            `attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance}..${maxDistance}`,
        );
    }

    // Clamps the current radius right away and keeps clamping on every later write.
    const releaseLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    // Passing the scene registers the inertia hook on scene._beforeRender.
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        releaseLimits();
        // Only clear the radius fields if they still hold our values, so we
        // don't wipe limits that someone else set after us.
        if (camera.lowerRadiusLimit === minDistance) camera.lowerRadiusLimit = undefined;
        if (camera.upperRadiusLimit === maxDistance) camera.upperRadiusLimit = undefined;
    };
}
