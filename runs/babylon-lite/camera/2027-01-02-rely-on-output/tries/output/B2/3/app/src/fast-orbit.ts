import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Same beta bounds the library's own inertia step keeps the camera inside. */
const BETA_EPSILON = 0.01;

/**
 * Attach the library's standard arc-rotate mouse/touch controls to `canvas`, with
 * orbit rotation running at twice the library's default speed. That covers the drag
 * and the post-release glide, because both reach the camera through the same
 * per-frame inertia step. Wheel and pinch zoom are left as the library does them.
 *
 * Implementation: the library applies its inertia step in a frame hook. A hook
 * registered just before it records alpha/beta, and one registered just after it
 * adds the same alpha/beta change again. The library's own step, its decay, and its
 * stop threshold are unchanged, so the total turn is exactly twice the default.
 *
 * @returns A cleanup function that removes the canvas listeners and both frame hooks.
 * Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	let beforeAlpha = 0;
	let beforeBeta = 0;

	// Must run before the library's inertia hook, which attachControl registers below.
	const captureBefore = (): void => {
		beforeAlpha = camera.alpha;
		beforeBeta = camera.beta;
	};

	// Runs after the library's inertia hook. Add the library's step for this frame once more.
	const applyExtraStep = (): void => {
		const dAlpha = camera.alpha - beforeAlpha;
		const dBeta = camera.beta - beforeBeta;
		if (dAlpha !== 0) {
			camera.alpha += dAlpha;
		}
		if (dBeta !== 0) {
			camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + dBeta));
		}
	};

	const hooks = (scene as unknown as { _beforeRender: Array<() => void> })._beforeRender;
	hooks.push(captureBefore);
	const detachLibraryControls = attachControl(camera, canvas, scene);
	hooks.push(applyExtraStep);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		const i = hooks.indexOf(applyExtraStep);
		if (i >= 0) hooks.splice(i, 1);
		const j = hooks.indexOf(captureBefore);
		if (j >= 0) hooks.splice(j, 1);
		detachLibraryControls();
	};
}
