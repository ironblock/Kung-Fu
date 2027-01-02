import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Drag rotation divides pointer movement by `camera.angularSensibility`, so
 * halving that value doubles how far a drag turns the camera. Wheel zoom uses
 * `wheelPrecision` and is not affected.
 */
const DRAG_SPEED_FACTOR = 2;

/**
 * Attaches the library's standard ArcRotateCamera mouse and touch controls to
 * `canvas`, with drag rotation (including the post-release glide) running at
 * twice the default speed. Wheel zoom is unchanged.
 *
 * @returns A function that removes the controls: canvas listeners and the
 * per-frame inertia hook are removed, and `angularSensibility` is restored.
 * Safe to call more than once.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const baseSensibility = camera.angularSensibility;
    const fastSensibility = baseSensibility / DRAG_SPEED_FACTOR;
    camera.angularSensibility = fastSensibility;

    const detachControls = attachControl(camera, canvas, scene);
    let attached = true;

    return () => {
        if (!attached) return;
        attached = false;
        detachControls();
        // Restore only if the value is still the one we set. If the app changed
        // angularSensibility while attached, keep its value.
        if (camera.angularSensibility === fastSensibility) {
            camera.angularSensibility = baseSensibility;
        }
    };
}
