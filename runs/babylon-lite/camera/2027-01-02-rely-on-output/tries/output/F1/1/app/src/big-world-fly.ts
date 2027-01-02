import { attachConfigurableFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther the camera moves per frame than the library default, while a movement key is held. */
const MOVE_MULTIPLIER = 20;

/**
 * Every key that produces movement in the library's fly controls: W/A/S/D, the arrow keys,
 * Space/PageUp (rise), and Shift/PageDown (sink). Marking all of them as "fast" means any held
 * movement key gets the multiplier, and no movement step is left at 1x.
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
 * Attach the library's keyboard and mouse fly controls to `camera`, with movement scaled by 20.
 *
 * The multiplier is applied only to the per-frame movement step. The library's
 * mouse-look code and its dead-zone thresholds still read `camera.speed` unchanged,
 * so mouse look matches the library default exactly.
 *
 * Returns a function that removes every listener and the per-frame update.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	// The library sets tabIndex on the canvas when it has none; remember so cleanup can undo it.
	const hadTabIndex = canvas.hasAttribute("tabindex");
	const detach = attachConfigurableFreeControl(camera, canvas, scene, {
		// upKeys and downKeys default to the library's Space/PageUp and Shift/PageDown.
		fastKeys: MOVEMENT_KEYS,
		fastMultiplier: MOVE_MULTIPLIER,
	});
	return () => {
		detach();
		if (!hadTabIndex) canvas.removeAttribute("tabindex");
	};
}
