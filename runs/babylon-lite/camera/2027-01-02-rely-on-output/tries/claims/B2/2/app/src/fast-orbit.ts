import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Turn factor: a drag (and its glide) moves the camera this many times as far as the default. */
const TURN_FACTOR = 2;

/** The library's inertia step keeps beta inside [BETA_MARGIN, PI - BETA_MARGIN]. */
const BETA_MARGIN = 0.01;

type BeforeRenderList = Array<() => void>;

/**
 * Attaches the library's standard mouse and touch controls to an orbit camera,
 * with every orbit turn (the drag and the glide after release) moving the camera
 * twice as far as the library default. Wheel zoom is left exactly as the library
 * defines it.
 *
 * How it works: the library accumulates drag input into `inertialAlphaOffset` /
 * `inertialBetaOffset` and applies and decays them once per frame in its own
 * `scene._beforeRender` hook. This module leaves that untouched and adds two
 * hooks around it: one records alpha/beta just before the library's step, and
 * one, just after it, adds the change the library made a second time. The
 * library's decay and its dead-band cutoff therefore run exactly as they do by
 * default, and the total turn is exactly TURN_FACTOR times as large.
 *
 * Relies on the library pushing its inertia hook during `attachControl` (so the
 * two hooks sit immediately before and after it in `scene._beforeRender`).
 * `_beforeRender` is internal, so the list is reached through a cast.
 *
 * @returns A cleanup function that removes the canvas listeners and all per-frame
 * hooks. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const hooks = () => (scene as unknown as { _beforeRender: BeforeRenderList })._beforeRender;

	let alphaBefore = 0;
	let betaBefore = 0;

	const captureBeforeStep = () => {
		alphaBefore = camera.alpha;
		betaBefore = camera.beta;
	};

	const addExtraStep = () => {
		const dAlpha = camera.alpha - alphaBefore;
		const dBeta = camera.beta - betaBefore;
		const extra = TURN_FACTOR - 1;
		if (dAlpha !== 0) camera.alpha += extra * dAlpha;
		if (dBeta !== 0) {
			camera.beta = Math.max(BETA_MARGIN, Math.min(Math.PI - BETA_MARGIN, camera.beta + extra * dBeta));
		}
	};

	hooks().push(captureBeforeStep);
	const detachControls = attachControl(camera, canvas, scene);
	hooks().push(addExtraStep);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		detachControls();
		for (const hook of [captureBeforeStep, addExtraStep]) {
			const list = hooks();
			const idx = list.indexOf(hook);
			if (idx >= 0) list.splice(idx, 1);
		}
	};
}
