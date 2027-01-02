import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther a drag turns the camera than the library default. */
const DRAG_SPEED_FACTOR = 2;

/**
 * Attach the library's standard orbit controls to `camera`, with drag turning
 * the camera {@link DRAG_SPEED_FACTOR} times as far for the same mouse or touch
 * movement.
 *
 * The library converts a drag to rotation as `delta / angularSensibility`, and
 * the inertial glide after release is built from the same offsets. Halving
 * `angularSensibility` while the controls are attached therefore doubles both the
 * drag and the glide. Wheel zoom uses `wheelPrecision`, so it is unchanged.
 *
 * @returns A function that detaches the controls and restores the camera's
 * original `angularSensibility`. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const originalSensibility = camera.angularSensibility;
    const fastSensibility = originalSensibility / DRAG_SPEED_FACTOR;

    camera.angularSensibility = fastSensibility;
    const detachControls = attachControl(camera, canvas, scene);

    let detached = false;
    return () => {
        if (detached) {
            return;
        }
        detached = true;
        detachControls();
        // Restore only if nothing else has changed the value since we set it.
        if (camera.angularSensibility === fastSensibility) {
            camera.angularSensibility = originalSensibility;
        }
    };
}
