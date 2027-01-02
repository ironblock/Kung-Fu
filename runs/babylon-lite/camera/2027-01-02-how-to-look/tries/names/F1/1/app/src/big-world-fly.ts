import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Speed multiplier applied to every movement key. */
const BIG_WORLD_SPEED_MULTIPLIER = 20;

/**
 * Every key that moves the camera. Holding any one of them counts as a "fast"
 * key, so the library applies the multiplier to that frame's movement increment.
 * The library only applies the multiplier to movement (not mouse look or the
 * rest thresholds), so mouse look stays identical to the default controls.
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
 * Attach the library's keyboard and mouse fly controls to `canvas`, with all
 * movement keys moving the camera 20 times as far per held frame.
 * Returns a cleanup function that removes every listener and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	return attachConfigurableFreeControl(camera, canvas, scene, {
		upKeys: ["Space", "PageUp"],
		downKeys: ["ShiftLeft", "ShiftRight", "PageDown"],
		fastKeys: MOVEMENT_KEYS,
		fastMultiplier: BIG_WORLD_SPEED_MULTIPLIER,
	});
}
