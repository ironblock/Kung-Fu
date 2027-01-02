import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied while any movement key is held. */
const FLY_MULTIPLIER = 20;

/** Keys that rise (same as the library's default up keys). */
const UP_KEYS = ["Space", "PageUp"];

/** Keys that sink (same as the library's default down keys). */
const DOWN_KEYS = ["ShiftLeft", "ShiftRight", "PageDown"];

/** Every key that moves the camera: W/A/S/D, the arrows, and the rise/sink keys. */
const MOVEMENT_KEYS = [
    "KeyW", "KeyA", "KeyS", "KeyD",
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    ...UP_KEYS,
    ...DOWN_KEYS,
];

/**
 * Library fly controls (keyboard + mouse) with movement sped up 20x on a big world.
 *
 * The library's configurable controls multiply only the movement input by
 * `fastMultiplier` while a fast key is held. Mouse look (angularSensitivity,
 * inertia, and the rotation cutoff) is the same code path as the default controls,
 * so drag-to-look is unchanged.
 *
 * Returns the library's cleanup, which removes the canvas listeners and the
 * per-frame update hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        upKeys: UP_KEYS,
        downKeys: DOWN_KEYS,
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: FLY_MULTIPLIER,
    });
}
