import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Every key the library's fly controls use for movement (horizontal, forward/back, rise, sink). */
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
] as const;

/** Movement multiplier applied while any movement key is held. */
const BIG_WORLD_SPEED_MULTIPLIER = 20;

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every
 * movement key moving the camera 20x as far as the default controls do.
 * Mouse look is unchanged from the library default.
 *
 * Returns a function that removes the listeners from `canvas` and the per-frame
 * update from `scene`.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_SPEED_MULTIPLIER,
    });
}
