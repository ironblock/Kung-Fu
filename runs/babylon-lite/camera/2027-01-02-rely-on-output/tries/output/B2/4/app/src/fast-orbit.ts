import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** The library's inertia stop threshold for rotation (ROTATION_EPSILON inside attachControl). */
const STOCK_ROTATION_EPSILON = 0.001;

/**
 * Attach the library's standard orbit controls to `camera`, but make drags turn
 * the camera twice as far, including the glide after release.
 *
 * How it works:
 * - The library turns the camera by `dx / camera.angularSensibility` (and `dy` for
 *   beta) per pointer move. Halving `angularSensibility` while attached doubles the
 *   drag, for mouse and touch alike. Wheel zoom and right-button panning read other
 *   properties, so they are unchanged.
 * - The library stops the glide once an offset decays below a fixed threshold. Doubling
 *   the offsets alone would shift that stopping point, so the glide would not be exactly
 *   twice as long. A per-frame step runs right after the library's inertia step and
 *   zeroes any offset below twice the threshold. That is the stock stopping point,
 *   measured in the doubled units. The result is exactly twice the stock glide.
 *
 * Returns a function that detaches the controls (canvas listeners, the library's
 * inertia hook and this correction hook) and restores the camera's original sensitivity.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const originalSensibility = camera.angularSensibility;
	const fastSensibility = originalSensibility / 2;
	camera.angularSensibility = fastSensibility;

	const detachControls = attachControl(camera, canvas, scene);

	// Pushed after attachControl's inertia hook, so it runs right after each inertia step.
	const beforeRender = (scene as unknown as { _beforeRender: Array<() => void> })._beforeRender;
	const stopBelow = 2 * STOCK_ROTATION_EPSILON;
	const snapTinyOffsets = (): void => {
		if (camera.inertialAlphaOffset !== 0 && Math.abs(camera.inertialAlphaOffset) < stopBelow) {
			camera.inertialAlphaOffset = 0;
		}
		if (camera.inertialBetaOffset !== 0 && Math.abs(camera.inertialBetaOffset) < stopBelow) {
			camera.inertialBetaOffset = 0;
		}
	};
	beforeRender.push(snapTinyOffsets);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		const idx = beforeRender.indexOf(snapTinyOffsets);
		if (idx >= 0) beforeRender.splice(idx, 1);
		detachControls();
		// Restore only if nobody changed the sensitivity while the controls were attached.
		if (camera.angularSensibility === fastSensibility) {
			camera.angularSensibility = originalSensibility;
		}
	};
}
