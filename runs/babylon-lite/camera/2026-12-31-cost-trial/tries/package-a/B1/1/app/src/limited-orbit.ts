import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit controls (drag to orbit, wheel and pinch to zoom)
 * to an ArcRotateCamera, keeping the camera's radius (distance from its target)
 * within [minDistance, maxDistance].
 *
 * The radius bounds are enforced by the library's own limit hook, which clamps
 * the radius on every write: wheel inertia, pinch, and any other radius change.
 * Inertia is zeroed when the camera reaches a bound, so zooming stays responsive
 * and the camera never sits outside the range.
 *
 * If the camera starts outside the range it is moved inside immediately.
 *
 * @returns A function that removes the controls: canvas listeners, the per-frame
 * inertia hook, and the radius limits this call installed. Safe to call twice.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || minDistance <= 0) {
        throw new RangeError(`minDistance must be a finite number greater than 0 (got ${minDistance})`);
    }
    if (!Number.isFinite(maxDistance) || maxDistance < minDistance) {
        throw new RangeError(`maxDistance must be a finite number >= minDistance (got ${maxDistance})`);
    }

    // Remember any bounds the caller set before us so cleanup can put them back.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Installed first so the initial clamp happens before any input can arrive.
    const releaseLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        releaseLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
