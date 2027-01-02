import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther a drag turns the camera than the library default. */
const TURN_FACTOR = 2;

/**
 * Attach the library's standard orbit (arc-rotate) mouse and touch controls to
 * `camera`, with drags turning the camera {@link TURN_FACTOR} times as far.
 *
 * The library turns the camera by `pointerDelta / camera.angularSensibility`
 * for both axes, and the inertial glide is built from those same offsets, so
 * dividing the sensibility by {@link TURN_FACTOR} doubles both the drag and the
 * glide. Wheel zoom and pinch do not read `angularSensibility`, so they are
 * unchanged.
 *
 * Adds no per-frame work of its own; the library's inertia hook is the only
 * one, and the returned function removes it along with the canvas listeners.
 *
 * @returns A function that detaches the controls and restores the camera's
 * original `angularSensibility`. Safe to call more than once.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const baseSensibility = camera.angularSensibility;
    const fastSensibility = baseSensibility / TURN_FACTOR;
    camera.angularSensibility = fastSensibility;

    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        // Restore only if nobody changed the value while the controls were attached.
        if (camera.angularSensibility === fastSensibility) {
            camera.angularSensibility = baseSensibility;
        }
    };
}
