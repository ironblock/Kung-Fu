import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (mouse drag, touch drag, pinch,
 * wheel zoom, and inertia) to `camera`, with drag turning the camera twice as far.
 *
 * The library converts pointer movement into camera rotation as
 * `inertialAlphaOffset -= dx / angularSensibility` (and likewise for beta). The
 * inertial glide reuses those same offsets, so halving `angularSensibility`
 * doubles both the direct drag and the glide. Pinch and wheel zoom do not read
 * `angularSensibility`, so they behave exactly as the library's defaults.
 *
 * While attached, `camera.angularSensibility` reads as half of its original
 * value. Cleanup restores the original value unless the app has assigned a
 * different value in the meantime.
 *
 * @returns A cleanup function that removes the canvas listeners and the per-frame
 * inertia hook, and restores `angularSensibility`. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const originalSensibility = camera.angularSensibility;
	const fastSensibility = originalSensibility / 2;
	camera.angularSensibility = fastSensibility;

	const detachControls = attachControl(camera, canvas, scene);
	let detached = false;

	return () => {
		if (detached) return;
		detached = true;
		detachControls();
		if (camera.angularSensibility === fastSensibility) {
			camera.angularSensibility = originalSensibility;
		}
	};
}
