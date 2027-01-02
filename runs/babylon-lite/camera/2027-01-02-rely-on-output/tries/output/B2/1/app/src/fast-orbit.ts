import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls (mouse, pen and touch drag, plus
 * wheel zoom and inertia) to `camera`, with drag turns doubled.
 *
 * The library turns the camera by `pointerDelta / camera.angularSensibility`
 * (both for the drag itself and for the glide that follows, since the glide is
 * built from the same offsets). Halving `angularSensibility` therefore doubles
 * every turn. Wheel zoom uses `wheelPrecision` and is untouched.
 *
 * The camera's sensibility is restored when the returned function is called.
 * Nothing else is left running: no per-frame hook of our own is installed.
 *
 * @returns A function that removes the controls and restores the camera's
 * original `angularSensibility`. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const originalSensibility = camera.angularSensibility;
	camera.angularSensibility = originalSensibility / 2;

	const detachControls = attachControl(camera, canvas, scene);
	let detached = false;

	return () => {
		if (detached) return;
		detached = true;
		detachControls();
		camera.angularSensibility = originalSensibility;
	};
}
