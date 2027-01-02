import { attachControl, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attaches the library's standard orbit controls (drag to orbit, wheel and
 * two-finger pinch to zoom) to `camera`, keeping the camera's distance from its
 * target within [minDistance, maxDistance].
 *
 * If the camera is outside that range when this is called, it is moved inside
 * the range immediately.
 *
 * @returns A cleanup function that removes the canvas listeners, the per-frame
 * inertia hook, and the radius limits. Safe to call more than once.
 */
export function attachLimitedOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    minDistance: number,
    maxDistance: number,
): () => void {
    if (!Number.isFinite(minDistance) || !Number.isFinite(maxDistance)) {
        throw new RangeError("attachLimitedOrbit: minDistance and maxDistance must be finite numbers");
    }
    if (minDistance <= 0 || maxDistance < minDistance) {
        throw new RangeError("attachLimitedOrbit: require 0 < minDistance <= maxDistance");
    }

    // Sets the radius bounds and clamps the current pose right away. The library
    // keeps radius inside these bounds on every later write to it, including
    // wheel and pinch zoom, until the returned disposer runs.
    const removeLimits = setCameraLimits(camera, {
        lowerRadiusLimit: minDistance,
        upperRadiusLimit: maxDistance,
    });

    const detachControls = attachControl(camera, canvas, scene);

    let disposed = false;
    return () => {
        if (disposed) {
            return;
        }
        disposed = true;
        detachControls();
        removeLimits();
    };
}
