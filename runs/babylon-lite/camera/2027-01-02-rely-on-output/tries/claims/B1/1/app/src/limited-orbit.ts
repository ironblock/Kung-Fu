import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachControl, setCameraLimits } from "@babylonjs/lite";

/**
 * Attach the library's orbit/zoom controls to `camera`, with the camera's
 * distance from its orbit target held within [minDistance, maxDistance].
 *
 * The range is applied immediately (a camera outside it is moved inside before
 * this returns) and is enforced on every later change to the radius, including
 * wheel and pinch zoom and inertia.
 *
 * The returned function removes the canvas listeners, stops the radius clamp,
 * and restores the camera's radius limit fields to the values they had before
 * this call. It is safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    // Written as positive comparisons so NaN is rejected too.
    if (!(minDistance >= 0) || !(maxDistance >= minDistance)) {
        throw new RangeError(
            `attachLimitedOrbit: expected 0 <= minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
        );
    }

    // Keep whatever radius bounds the caller had, so teardown can put them back.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current pose right away and re-clamps on every radius write.
    const stopClamping = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        stopClamping();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
