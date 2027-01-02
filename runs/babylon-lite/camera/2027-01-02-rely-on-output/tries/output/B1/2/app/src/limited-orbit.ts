import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit/zoom controls (drag to orbit, wheel and pinch to zoom)
 * to an ArcRotateCamera, keeping its radius (distance from the orbit target) within
 * [minDistance, maxDistance] at all times.
 *
 * The range is enforced by the library's self-clamp hook, which runs inside the
 * camera's alpha/beta/radius setters, so wheel, pinch and inertia input are all
 * clamped in the same write that would exceed the range. If the camera already
 * lies outside the range, it is moved inside immediately.
 *
 * @returns A cleanup function that removes the canvas listeners, the per-frame
 * inertia hook and the limits (restoring any limit fields that were set before).
 * Safe to call more than once.
 * @throws RangeError unless 0 < minDistance <= maxDistance and both are finite.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(Number.isFinite(minDistance) && Number.isFinite(maxDistance) && minDistance > 0 && minDistance <= maxDistance)) {
        throw new RangeError(`attachLimitedOrbit: expected 0 < minDistance <= maxDistance, got ${minDistance}..${maxDistance}`);
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Installs the self-clamp hook and clamps the current pose right away.
    const detachLimits = setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance }, scene);
    const detachControls = attachControl(camera, canvas, scene);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        detachControls();
        detachLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
