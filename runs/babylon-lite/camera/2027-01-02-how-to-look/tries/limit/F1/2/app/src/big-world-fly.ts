import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a held movement key moves the camera than the library default. */
const FLY_SPEED_MULTIPLIER = 20;

/** Rise keys, same codes the library uses by default. */
const UP_KEYS = ["Space", "PageUp"] as const;

/** Sink keys, same codes the library uses by default. */
const DOWN_KEYS = ["ShiftLeft", "ShiftRight", "PageDown"] as const;

/** Every key that moves the camera: W/A/S/D, the arrows, and the rise/sink keys. */
const MOVEMENT_KEYS = [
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

/**
 * Attach the library's keyboard and mouse fly controls to a free camera, with
 * movement keys boosted by {@link FLY_SPEED_MULTIPLIER}.
 *
 * Uses the library's configurable controls, which multiply only the movement
 * increment (`fastMultiplier`) while a `fastKeys` code is held. Mouse look is
 * not touched, so its rotation and rest angle match the default controls.
 *
 * @returns A cleanup function that removes the canvas listeners and the
 * per-frame update hook. Safe to call more than once.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        upKeys: UP_KEYS,
        downKeys: DOWN_KEYS,
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: FLY_SPEED_MULTIPLIER,
    });
}
