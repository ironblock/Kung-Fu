import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther every movement key moves the camera than the library default. */
const FLY_MULTIPLIER = 20;

const UP_KEYS = ["Space", "PageUp"];
const DOWN_KEYS = ["ShiftLeft", "ShiftRight", "PageDown"];

/**
 * Every key that produces movement. All of them are marked as "fast" so the
 * multiplier applies to whichever movement key is held.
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
	...UP_KEYS,
	...DOWN_KEYS,
];

/**
 * Attach the library's keyboard and mouse fly controls to a FreeCamera, with
 * movement keys scaled by {@link FLY_MULTIPLIER}.
 *
 * Mouse look is not scaled. The library's look inertia stops once it falls
 * below `camera.speed * 0.001`, so changing `camera.speed` would change how far
 * a drag glides. This uses the library's multiplier option instead, which scales
 * only the movement increment and leaves `camera.speed` alone.
 *
 * Returns a cleanup function that removes the canvas listeners and the per-frame
 * update hook.
 */
export function attachBigWorldFly(
	camera: FreeCamera,
	canvas: HTMLCanvasElement,
	scene: SceneContext,
): () => void {
	return attachConfigurableFreeControl(camera, canvas, scene, {
		upKeys: UP_KEYS,
		downKeys: DOWN_KEYS,
		fastKeys: MOVEMENT_KEYS,
		fastMultiplier: FLY_MULTIPLIER,
	});
}
