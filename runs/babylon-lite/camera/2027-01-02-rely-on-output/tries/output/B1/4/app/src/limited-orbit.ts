import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * The library floors the radius at 0.01 in its pinch and inertia code. If the
 * maximum were below that floor, the floor could push the camera past it.
 */
const MIN_RADIUS_FLOOR = 0.01;

/**
 * Attach the library's orbit controls (drag to orbit, wheel and pinch to zoom)
 * to `camera`, keeping the camera's radius (distance from its orbit target)
 * within [minDistance, maxDistance] at all times.
 *
 * The range is enforced by the library's own limit hook, which runs inside the
 * radius setter, so every zoom write is clamped in the same statement that
 * produced it. A camera that starts outside the range is moved inside it before
 * this function returns.
 *
 * @returns A function that removes the listeners from `canvas`, the per-frame
 * inertia hook, and the radius limits this call set. Calling it more than once
 * is safe.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || minDistance <= 0) {
        throw new RangeError(`minDistance must be a positive finite number, got ${minDistance}`);
    }
    if (!Number.isFinite(maxDistance) || maxDistance < minDistance) {
        throw new RangeError(`maxDistance must be a finite number >= minDistance, got ${maxDistance}`);
    }
    if (maxDistance < MIN_RADIUS_FLOOR) {
        throw new RangeError(`maxDistance must be at least ${MIN_RADIUS_FLOOR}, got ${maxDistance}`);
    }

    // Remember any limits the caller already set so cleanup can put them back.
    const previousLower = camera.lowerRadiusLimit;
    const previousUpper = camera.upperRadiusLimit;

    // Sets the bounds, installs the self-clamp hook, and clamps the current pose now.
    const removeLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    // Registers the wheel/pinch/drag listeners and the per-frame inertia hook on `scene`.
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        removeLimits();
        camera.lowerRadiusLimit = previousLower;
        camera.upperRadiusLimit = previousUpper;
    };
}
