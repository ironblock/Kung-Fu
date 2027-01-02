import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `canvas`,
 * but with orbit drags turning the camera twice as far for the same pointer movement.
 *
 * The library turns the camera by `dx / camera.angularSensibility` per pointer move,
 * and the post-release glide uses those same inertial offsets. Halving the sensibility
 * while the controls are attached therefore doubles both the drag and the glide.
 * Wheel zoom reads `wheelPrecision`, not `angularSensibility`, so it is unchanged.
 *
 * Returns a function that detaches the controls and restores the original sensibility.
 * The library registers its per-frame inertia hook on `scene` and removes it on detach,
 * so nothing of ours runs each frame.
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
