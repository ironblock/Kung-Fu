import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied while any movement key is held. */
const FAST_MULTIPLIER = 20;

/**
 * Every key that moves the camera: W/A/S/D, the arrows, and the rise/sink keys
 * (Space/PageUp rise, ShiftLeft/ShiftRight/PageDown sink, the library defaults).
 * Listing all of them as fast keys makes each movement key move 20x as far.
 * Mouse look is not affected: the library only applies the multiplier to movement.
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
];

/**
 * Attach the library's keyboard and mouse fly controls to a free camera, with
 * movement keys moving the camera 20x as far as the default controls.
 * Returns a cleanup function that removes the listeners and the per-frame update.
 */
export function attachBigWorldFly(
  camera: FreeCamera,
  canvas: HTMLCanvasElement,
  scene: SceneContext,
): () => void {
  return attachConfigurableFreeControl(camera, canvas, scene, {
    fastKeys: MOVEMENT_KEYS,
    fastMultiplier: FAST_MULTIPLIER,
  });
}
