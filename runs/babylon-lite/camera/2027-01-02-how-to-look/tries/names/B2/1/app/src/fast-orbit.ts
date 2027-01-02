import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library default a drag (and its glide) turns the camera. */
const TURN_MULTIPLIER = 2;

/** The library keeps beta inside these bounds while it applies inertia. */
const BETA_MIN = 0.01;
const BETA_MAX = Math.PI - 0.01;

type FrameHook = (deltaMs: number) => void;

/**
 * The library applies orbit inertia from `scene._beforeRender`, the same seam
 * `attachControl` uses. `onBeforeRender` is not usable here: it puts callbacks at the
 * front of the list, so it would run ahead of the library's hook, and it cannot be removed.
 */
function frameHooks(scene: SceneContext): FrameHook[] {
	return (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
}

function removeHook(hooks: FrameHook[], hook: FrameHook): void {
	const index = hooks.indexOf(hook);
	if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's standard orbit controls to an ArcRotateCamera, with mouse and
 * touch drags (and their glide after release) turning the camera twice as far as the
 * defaults. Wheel zoom and pinch are left as the library defines them.
 *
 * How it works: the library's inertia step is bracketed by two per-frame hooks. The
 * first records alpha and beta. The second takes the change that step just applied and
 * adds one more identical change. The library's own offsets, decay and cutoff are left
 * alone, so the glide is exactly twice the default rather than approximately twice.
 *
 * The returned function detaches the controls: it removes every canvas listener and
 * both per-frame hooks. It is safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	let alphaBefore = 0;
	let betaBefore = 0;

	const captureBeforeInertia: FrameHook = () => {
		alphaBefore = camera.alpha;
		betaBefore = camera.beta;
	};

	const doubleAppliedTurn: FrameHook = () => {
		const dAlpha = camera.alpha - alphaBefore;
		const dBeta = camera.beta - betaBefore;
		if (dAlpha !== 0) camera.alpha = alphaBefore + dAlpha * TURN_MULTIPLIER;
		if (dBeta !== 0) {
			const beta = betaBefore + dBeta * TURN_MULTIPLIER;
			camera.beta = Math.max(BETA_MIN, Math.min(BETA_MAX, beta));
		}
	};

	const hooks = frameHooks(scene);
	hooks.push(captureBeforeInertia);
	const detachLibraryControls = attachControl(camera, canvas, scene);
	hooks.push(doubleAppliedTurn);

	let attached = true;
	return () => {
		if (!attached) return;
		attached = false;
		detachLibraryControls();
		removeHook(frameHooks(scene), captureBeforeInertia);
		removeHook(frameHooks(scene), doubleAppliedTurn);
	};
}
