import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard orbit controls to `camera`, with drag rotation
 * running at twice the default speed.
 *
 * The library turns the camera by `-dx / camera.angularSensibility` per pointer
 * move (mouse and single-finger touch alike), so halving `angularSensibility`
 * for the lifetime of the attachment doubles the drag, including the glide,
 * which is built from the same offsets. Wheel zoom, pinch zoom and panning do
 * not read that property and are unaffected.
 *
 * The returned function detaches the controls and restores the original
 * `angularSensibility`. It is idempotent.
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
