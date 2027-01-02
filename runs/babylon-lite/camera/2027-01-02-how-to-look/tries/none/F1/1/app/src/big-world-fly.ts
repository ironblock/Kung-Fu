import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement keys that are 20x faster while held (W/A/S/D, arrows, up/down keys). */
const UP_KEYS = ["Space", "PageUp"] as const;
const DOWN_KEYS = ["ShiftLeft", "ShiftRight", "PageDown"] as const;
const MOVE_KEYS = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    ...UP_KEYS,
    ...DOWN_KEYS,
] as const;

/** Movement multiplier applied while any movement key is held. Mouse look is not affected. */
const BIG_WORLD_SPEED_MULTIPLIER = 20;

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with movement keys
 * moving the camera 20x as far as the default controls while held.
 *
 * Uses the library's configurable controls with `fastKeys` set to every movement key, so only
 * the per-frame movement increment is scaled. Mouse drag rotation, and its rest threshold, are
 * unchanged from the library's default behaviour.
 *
 * Returns a cleanup function that removes the canvas listeners and the per-frame update hook.
 */
export function attachBigWorldFly(
    camera: FreeCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        upKeys: UP_KEYS,
        downKeys: DOWN_KEYS,
        fastKeys: MOVE_KEYS,
        fastMultiplier: BIG_WORLD_SPEED_MULTIPLIER,
    });
}
