import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Every key that produces movement in the library's fly controls:
 *  W/A/S/D, the arrow keys, and the rise (Space, PageUp) and sink (Shift, PageDown) keys. */
const MOVEMENT_KEYS: readonly string[] = [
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

/** Movement multiplier applied while any movement key is held. */
const BIG_WORLD_SPEED_MULTIPLIER = 20;

/**
 * Attach the library's keyboard + mouse fly controls to a free camera, with movement
 * keys moving the camera {@link BIG_WORLD_SPEED_MULTIPLIER} times as far per frame.
 *
 * Uses the library's configurable free-camera controls. Every movement key is listed
 * as a "fast" key, and only movement keys contribute movement, so each one gets the
 * multiplier. Mouse look, inertia and the rest of the behavior are unchanged.
 *
 * @returns A cleanup function that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_SPEED_MULTIPLIER,
    });
}
