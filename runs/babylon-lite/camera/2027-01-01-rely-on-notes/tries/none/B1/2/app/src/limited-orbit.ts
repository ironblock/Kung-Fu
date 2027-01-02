import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attaches the library's standard orbit controls (drag to orbit, mouse wheel and
 * two-finger pinch to zoom) to `camera`, and keeps the camera's distance from its
 * orbit target (its radius) within `[minDistance, maxDistance]`.
 *
 * The range is enforced by the library's own limit hook (installed by
 * `setCameraLimits`), which runs inside the radius setter. So it holds for every
 * radius write: wheel inertia, pinch, and anything else that sets `camera.radius`,
 * with no per-frame clamp of ours. If the camera starts outside the range it is
 * moved inside as soon as this function is called.
 *
 * @returns A cleanup function that removes the canvas listeners, the per-frame
 * inertia hook, and the radius limits. Calling it more than once is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || minDistance <= 0 || !(maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    const previousLowerRadius = camera.lowerRadiusLimit;
    const previousUpperRadius = camera.upperRadiusLimit;

    // Installs the radius clamp and clamps the current pose right away.
    const detachLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });
    const detachControls = attachControl(camera, canvas, scene);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        detachControls();
        detachLimits();
        camera.lowerRadiusLimit = previousLowerRadius;
        camera.upperRadiusLimit = previousUpperRadius;
    };
}
