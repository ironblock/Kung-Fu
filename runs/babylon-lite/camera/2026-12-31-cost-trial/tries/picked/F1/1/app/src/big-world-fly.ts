import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied to every movement key. */
const BIG_WORLD_MULTIPLIER = 20;

/**
 * Every key the library's free-fly controls read for movement: W/A/S/D, the arrows, and the
 * rise/sink keys (Space and PageUp rise; ShiftLeft, ShiftRight and PageDown sink, which are the
 * library's default up/down keys).
 *
 * The library's configurable controls scale movement by `fastMultiplier` whenever any key in
 * `fastKeys` is held. Listing every movement key here therefore scales each key's own movement by
 * the multiplier. Look (mouse drag) does not read the multiplier, so it is unchanged.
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
 * Attach the library's keyboard and mouse fly controls to a FreeCamera, with movement keys moving
 * the camera 20 times as far per frame. Returns a function that removes the listeners and the
 * per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	return attachConfigurableFreeControl(camera, canvas, scene, {
		fastKeys: MOVEMENT_KEYS,
		fastMultiplier: BIG_WORLD_MULTIPLIER,
	});
}
