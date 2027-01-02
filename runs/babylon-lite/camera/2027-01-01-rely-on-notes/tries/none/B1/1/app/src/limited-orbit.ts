import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit (drag), wheel and pinch controls to an
 * ArcRotateCamera, with its distance from the orbit target clamped to
 * [minDistance, maxDistance].
 *
 * The clamp is enforced by the camera itself (via setCameraLimits), which runs
 * on every radius write, so wheel, pinch and inertia input can never leave the
 * range, not even for a single frame. A camera that starts outside the range is
 * moved inside it before this function returns.
 *
 * @returns A function that removes the canvas listeners and the per-frame
 * inertia hook, and restores the camera's previous radius limits. Safe to call
 * more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!(minDistance > 0) || !Number.isFinite(minDistance)) {
        throw new RangeError(`minDistance must be a finite number > 0, got ${minDistance}`);
    }
    if (!(maxDistance >= minDistance)) {
        throw new RangeError(`maxDistance must be >= minDistance, got ${maxDistance} < ${minDistance}`);
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Applies the clamp immediately, so an out-of-range camera is pulled inside now.
    const detachLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    const detachControls = attachControl(camera, canvas, scene);

    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        detachControls();
        detachLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
