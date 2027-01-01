import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's orbit controls to `camera`, keeping its distance from the
 * orbit target between `minDistance` and `maxDistance`.
 *
 * The range is enforced by the camera's radius setter (via `setCameraLimits`), so
 * every write that the wheel, the pinch, or inertia makes is clamped in the same
 * statement. A camera that starts outside the range is moved inside it before this
 * function returns.
 *
 * The returned function detaches the canvas listeners and the per-frame inertia
 * hook, and restores the camera's radius limit fields to the values they had before.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || !Number.isFinite(maxDistance) || minDistance <= 0 || maxDistance < minDistance) {
        throw new RangeError(`attachLimitedOrbit: need 0 < minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`);
    }

    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Clamps the current radius into range immediately, then on every radius write.
    const releaseLimits = setCameraLimits(
        camera,
        { lowerRadiusLimit: minDistance, upperRadiusLimit: maxDistance },
        scene,
    );
    const detachControls = attachControl(camera, canvas, scene);

    // The setter clamp cannot see NaN: NaN compares false against both bounds. Two
    // opposite wheel events in one frame can make inertialRadiusOffset NaN, and then
    // the radius too. This step runs after the library's inertia step, in the same
    // frame, and before render, so it repairs that value before anything reads it.
    const beforeRender = (scene as unknown as { _beforeRender: Array<() => void> })._beforeRender;
    const repairRadius = () => {
        if (!Number.isFinite(camera.inertialRadiusOffset)) camera.inertialRadiusOffset = 0;
        const r = camera.radius;
        if (!(r >= minDistance && r <= maxDistance)) {
            camera.radius = Number.isNaN(r) ? maxDistance : Math.min(maxDistance, Math.max(minDistance, r));
        }
    };
    beforeRender.push(repairRadius);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        const idx = beforeRender.indexOf(repairRadius);
        if (idx >= 0) beforeRender.splice(idx, 1);
        detachControls();
        releaseLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
