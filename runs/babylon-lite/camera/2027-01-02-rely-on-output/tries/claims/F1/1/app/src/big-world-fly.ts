import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther each movement key moves the camera than the library default. */
const BIG_WORLD_MOVE_MULTIPLIER = 20;

const UP_KEYS = ["Space", "PageUp"] as const;
const DOWN_KEYS = ["ShiftLeft", "ShiftRight", "PageDown"] as const;
const HORIZONTAL_KEYS = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
] as const;

/**
 * Attach the library's free-camera keyboard and mouse fly controls to `canvas`,
 * with every movement key moving the camera BIG_WORLD_MOVE_MULTIPLIER times as far.
 *
 * Mouse look is the library's own: the multiplier only scales the per-frame
 * key increment, so drag rotation (angularSensitivity, inertia, rest threshold
 * based on camera.speed) is unchanged.
 *
 * Every movement key is listed as a "fast" key, so the multiplier is active
 * exactly while any movement key is held, which is the only time the library
 * adds a movement increment.
 *
 * Returns a cleanup function that removes the canvas listeners and the
 * per-frame update hook.
 */
export function attachBigWorldFly(
    camera: FreeCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const movementKeys = [...HORIZONTAL_KEYS, ...UP_KEYS, ...DOWN_KEYS];
    return attachConfigurableFreeControl(camera, canvas, scene, {
        upKeys: UP_KEYS,
        downKeys: DOWN_KEYS,
        fastKeys: movementKeys,
        fastMultiplier: BIG_WORLD_MOVE_MULTIPLIER,
    });
}
