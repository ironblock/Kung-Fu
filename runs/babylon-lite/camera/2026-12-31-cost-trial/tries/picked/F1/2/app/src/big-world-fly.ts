import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Multiplier applied to every movement key (WASD, arrows, rise/sink keys). */
export const BIG_WORLD_FLY_MULTIPLIER = 20;

/**
 * Every key that moves the camera in the library's fly controls:
 * forward/back/strafe (WASD and arrows), rise (Space, PageUp) and sink (Shift, PageDown).
 * Listing them all as "fast" keys makes any of them trigger the multiplier.
 */
const MOVEMENT_KEYS = [
    "KeyW", "KeyA", "KeyS", "KeyD",
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "Space", "PageUp",
    "ShiftLeft", "ShiftRight", "PageDown",
] as const;

/**
 * Attach the library's fly controls to `canvas`, with movement scaled by 20.
 *
 * The library's configurable controls apply `fastMultiplier` only to the movement
 * input. Mouse look (angularSensitivity, rotation inertia and its stop threshold,
 * which depends on `camera.speed`) is untouched, so a drag turns the camera by the
 * same total amount as the default controls. `camera.speed` is deliberately not
 * changed for the same reason.
 *
 * @returns Cleanup that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    return attachConfigurableFreeControl(camera, canvas, scene, {
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_FLY_MULTIPLIER,
    });
}
