import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement-speed multiplier applied while any movement key is held. */
const FLY_MULTIPLIER = 20;

/**
 * Every key that moves the camera: forward/back/strafe (W/A/S/D and arrows),
 * rise (Space, PageUp) and sink (Shift, PageDown). Listing them all as fast
 * keys makes each one move FLY_MULTIPLIER times as far as the default controls.
 *
 * Mouse look is not affected: the library applies its rotation rest threshold
 * from camera.speed, which is left unchanged here.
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
 * Attach the library's keyboard and mouse fly controls to `camera`, with all
 * movement keys moving the camera 20 times as far as the defaults.
 *
 * Returns a cleanup function that removes the canvas listeners and the
 * per-frame update.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	return attachConfigurableFreeControl(camera, canvas, scene, {
		fastKeys: MOVEMENT_KEYS,
		fastMultiplier: FLY_MULTIPLIER,
	});
}
