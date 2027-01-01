import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's mouse and touch orbit controls to `camera`, keeping the
 * camera's distance from its orbit target between `minDistance` and `maxDistance`.
 *
 * Drag orbits, the wheel and two-finger pinch zoom. The radius is clamped by the
 * camera's own setters, so it is in range after every write (wheel inertia, pinch
 * and drag included), and it is brought into range as soon as this is called.
 *
 * @returns A function that removes the canvas listeners, the per-frame inertia
 * hook and the radius limits this call set. Calling it more than once is safe.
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

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    const detachControls = attachControl(camera, canvas, scene);
    const releaseLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        releaseLimits();
        // Put back whatever radius bounds the camera had before this call. Plain
        // assignment does not clamp, and the limit hook is already gone.
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
