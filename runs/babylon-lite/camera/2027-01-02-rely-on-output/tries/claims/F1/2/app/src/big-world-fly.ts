import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement-speed multiplier applied while any movement key is held. */
const FLY_MULTIPLIER = 20;

/**
 * Every key that moves the camera in the library's free-camera controls:
 * W/A/S/D and the arrows (horizontal), Space/PageUp (up), Shift/PageDown (down).
 */
const MOVEMENT_KEYS = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "PageUp",
    "ShiftLeft",
    "ShiftRight",
    "PageDown",
];

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every
 * movement key moving the camera 20 times as far as the default controls do.
 *
 * Only movement is scaled: the library's fast-key multiplier scales the per-frame
 * move speed and leaves `camera.speed` untouched. Mouse look therefore uses the
 * same sensitivity, inertia and rest threshold as the library default, and a drag
 * still turns the camera by the same total amount.
 *
 * Returns a cleanup function that removes all listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: FLY_MULTIPLIER,
    });
}
