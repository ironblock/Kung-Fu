import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther a drag turns the camera than the library's default does. */
const DRAG_SCALE = 2;

/** Same beta bounds the library's inertia step clamps to. */
const BETA_EPSILON = 0.01;

/**
 * Per-frame render hooks. The library's own inertia step is registered here by
 * `attachControl` and runs once per frame in array order. It is not part of the
 * public typings, so it is reached through a narrow cast.
 */
type BeforeRenderHooks = Array<() => void>;

function hooksOf(scene: SceneContext): BeforeRenderHooks {
	return (scene as unknown as { _beforeRender: BeforeRenderHooks })._beforeRender;
}

function removeHook(scene: SceneContext, hook: () => void): void {
	const hooks = hooksOf(scene);
	const index = hooks.indexOf(hook);
	if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's standard orbit controls (mouse, touch, wheel, pinch, pan,
 * inertia) to an ArcRotateCamera, with drags turning the camera twice as far.
 *
 * The library's controls are used unchanged. The library applies drag and glide
 * as per-frame changes to alpha and beta. Each frame this function records alpha
 * and beta just before the library's inertia step and scales the change it makes
 * by {@link DRAG_SCALE} just after. Scaling the realized change, rather than the
 * sensitivity, keeps the glide exactly twice the default: the library's decay
 * cutoff is absolute, so a larger input would stop at a different point.
 * Zoom (wheel and pinch) and pan are not touched.
 *
 * @returns A cleanup function that removes the library's controls and both
 * per-frame hooks. Safe to call more than once.
 */
export function attachFastOrbit(
	camera: ArcRotateCamera,
	canvas: HTMLCanvasElement,
	scene: SceneContext,
): () => void {
	let alphaBefore = 0;
	let betaBefore = 0;

	const captureBefore = (): void => {
		alphaBefore = camera.alpha;
		betaBefore = camera.beta;
	};

	const scaleAfter = (): void => {
		const dAlpha = camera.alpha - alphaBefore;
		const dBeta = camera.beta - betaBefore;
		if (dAlpha !== 0) {
			camera.alpha = alphaBefore + dAlpha * DRAG_SCALE;
		}
		if (dBeta !== 0) {
			const beta = betaBefore + dBeta * DRAG_SCALE;
			camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, beta));
		}
	};

	// Order matters: capture runs before the library's inertia hook, scale after it.
	hooksOf(scene).push(captureBefore);
	const detachControls = attachControl(camera, canvas, scene);
	hooksOf(scene).push(scaleAfter);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		detachControls();
		removeHook(scene, captureBefore);
		removeHook(scene, scaleAfter);
	};
}
