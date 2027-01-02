import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `camera`, but with
 * orbit drags turning the camera twice as far for the same pointer movement.
 *
 * The library turns the camera by `dx / camera.angularSensibility` (and `dy` likewise) on each
 * drag move, accumulating into the inertial offsets that also drive the glide after release.
 * Halving `angularSensibility` for exactly the duration of that library handler doubles both the
 * drag and the glide. The property is restored straight afterwards, so the camera's value is
 * unchanged between events. Wheel zoom, pinch zoom and panning are not touched.
 *
 * Ordering: the scaling listener is a capture listener on `canvas`, which runs before the
 * library's non-capture `pointermove` listener on the same element (capture listeners at the
 * target fire first, per the DOM spec). The restoring listener is a non-capture listener
 * registered after `attachControl`, so it runs after the library's.
 *
 * @returns A cleanup function that removes every canvas listener this call added, including the
 *   library's, and its per-frame inertia hook. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	// Only the library's pointer-move handler reads angularSensibility, so scaling around it is exact.
	let baseSensibility = 0;
	let scaled = false;

	const scaleForDrag = (): void => {
		if (scaled) return;
		baseSensibility = camera.angularSensibility;
		camera.angularSensibility = baseSensibility / 2;
		scaled = true;
	};

	const restore = (): void => {
		if (!scaled) return;
		camera.angularSensibility = baseSensibility;
		scaled = false;
	};

	const detachLibrary = attachControl(camera, canvas, scene);
	canvas.addEventListener("pointermove", scaleForDrag, { capture: true });
	canvas.addEventListener("pointermove", restore);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		canvas.removeEventListener("pointermove", scaleForDrag, { capture: true });
		canvas.removeEventListener("pointermove", restore);
		restore();
		detachLibrary();
	};
}
