import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (mouse, touch, wheel, inertia)
 * with one change: drags turn the camera twice as far as the default controls.
 *
 * The library's drag handler adds `delta / camera.angularSensibility` to the
 * inertial offsets, where a HIGHER value means slower rotation. Halving the
 * value while attached doubles every drag step, for both axes and for touch.
 * The inertial glide after release is built from those same offsets, so it
 * doubles too. Wheel zoom and keyboard input do not read `angularSensibility`
 * and are unchanged.
 *
 * The sensitivity in effect when this is called is the base: drags are twice
 * as fast as that value gives. The original value is restored by the returned
 * cleanup. If the caller changes `angularSensibility` while attached, that new
 * value is kept on cleanup instead of the original.
 *
 * @returns A cleanup function that removes every canvas listener and the
 * inertia hook added by the controls, and restores `angularSensibility`.
 * Calling it more than once is safe.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const baseSensibility = camera.angularSensibility;
	const fastSensibility = baseSensibility / 2;
	camera.angularSensibility = fastSensibility;

	const detachControls = attachControl(camera, canvas, scene);
	let attached = true;

	return () => {
		if (!attached) return;
		attached = false;
		detachControls();
		// Only restore if the caller has not changed the value in the meantime.
		if (camera.angularSensibility === fastSensibility) {
			camera.angularSensibility = baseSensibility;
		}
	};
}
