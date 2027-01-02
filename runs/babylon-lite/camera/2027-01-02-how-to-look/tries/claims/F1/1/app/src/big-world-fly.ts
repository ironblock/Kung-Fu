import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied while any movement key is held. */
const FLY_MULTIPLIER = 20;

/** Every key that moves the camera: forward/back/strafe, up, and down. */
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
 * Attach the library's keyboard and mouse fly controls to a FreeCamera, with
 * movement scaled by 20 while a movement key is held. Mouse look is unchanged.
 *
 * Returns a cleanup function that removes the canvas listeners and the
 * per-frame update.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        upKeys: ["Space", "PageUp"],
        downKeys: ["ShiftLeft", "ShiftRight", "PageDown"],
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: FLY_MULTIPLIER,
    });
}
