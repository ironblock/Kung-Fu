import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied to every movement key (WASD, arrows, rise/sink keys). */
const BIG_WORLD_MOVE_MULTIPLIER = 20;

/** Every key that moves the camera: the library's default movement and rise/sink keys. */
const MOVEMENT_KEYS = [
    "KeyW",
    "ArrowUp",
    "KeyS",
    "ArrowDown",
    "KeyA",
    "ArrowLeft",
    "KeyD",
    "ArrowRight",
    "Space",
    "PageUp",
    "ShiftLeft",
    "ShiftRight",
    "PageDown",
];

/**
 * Attach the library's keyboard and mouse fly controls to a free camera, with movement
 * keys moving the camera 20x as fast. Mouse look is the library's own, unchanged.
 * Returns a function that removes all listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // The configurable controls apply fastMultiplier only to the movement step. Their
    // rotation and inertia-cutoff code still reads camera.speed unscaled, so mouse look
    // is identical to attachFreeControl's.
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_MOVE_MULTIPLIER,
    });
}
