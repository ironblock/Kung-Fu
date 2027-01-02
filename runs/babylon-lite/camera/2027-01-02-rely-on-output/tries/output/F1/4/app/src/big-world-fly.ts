import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther than the library's default a movement key moves the camera. */
const BIG_WORLD_SPEED_MULTIPLIER = 20;

/**
 * Every key the library's free-camera controls use for movement: forward/back/strafe,
 * and up/down (Space/PageUp to rise, Shift/PageDown to sink). Marking all of them as
 * "fast" makes the multiplier apply to every movement key and nothing else.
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
] as const;

/**
 * Attach the library's keyboard and mouse fly controls to a free camera, with movement
 * keys moving the camera 20x as far as the defaults. Mouse look is unchanged.
 *
 * Returns a cleanup function that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_SPEED_MULTIPLIER,
    });
}
