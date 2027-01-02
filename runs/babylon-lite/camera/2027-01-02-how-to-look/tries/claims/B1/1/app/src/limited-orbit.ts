import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (drag to orbit, wheel and pinch
 * to zoom) to `camera`, keeping its radius between `minDistance` and
 * `maxDistance` at all times.
 *
 * The returned function removes the controls and the radius limits.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (
        !Number.isFinite(minDistance) ||
        !Number.isFinite(maxDistance) ||
        minDistance < 0 ||
        minDistance > maxDistance
    ) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 <= minDistance <= maxDistance, got ${minDistance}..${maxDistance}`,
        );
    }

    const detachControls = attachControl(camera, canvas, scene);

    // Clamps the current radius into range immediately, and keeps clamping
    // radius writes until the disposer of the latest setCameraLimits call runs.
    setCameraLimits(camera, { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance });

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;

        detachControls();

        // The latest call's disposer stops the clamping. Clearing the radius
        // fields in the same call means the camera is left without our bounds.
        const stopClamping = setCameraLimits(camera, {
            lowerRadiusLimit: undefined,
            upperRadiusLimit: undefined,
        });
        stopClamping();
    };
}
