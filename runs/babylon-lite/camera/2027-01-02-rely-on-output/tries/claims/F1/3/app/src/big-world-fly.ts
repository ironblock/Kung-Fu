import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, FreeCameraControlOptions, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied to every movement key while it is held. */
const BIG_WORLD_MULTIPLIER = 20;

/** Every key that contributes movement: W/A/S/D, arrows, rise keys and sink keys. */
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
 * Attach the library's keyboard + mouse fly controls to a free camera, with every
 * movement key moving the camera {@link BIG_WORLD_MULTIPLIER} times as far.
 *
 * The library applies `fastMultiplier` to the per-frame movement step whenever any key in
 * `fastKeys` is held. Listing every movement key there means each key that adds movement
 * gets the 20x step, and no key moves the camera at the default rate. Mouse look is the same
 * code path as the library's default, and `camera.speed` is left alone, so the turn stop
 * threshold (speed * 0.001) is unchanged.
 *
 * @returns Cleanup that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const options: FreeCameraControlOptions = {
        upKeys: ["Space", "PageUp"],
        downKeys: ["ShiftLeft", "ShiftRight", "PageDown"],
        fastKeys: MOVEMENT_KEYS,
        fastMultiplier: BIG_WORLD_MULTIPLIER,
    };
    return attachConfigurableFreeControl(camera, canvas, scene, options);
}
