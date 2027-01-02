import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a drag turns the camera than the library's default controls turn it. */
const DRAG_GAIN = 2;

/*
 * Constants copied from the library's arc-rotate inertia (they are not exported).
 * The library applies rotation glide with a cutoff of ROTATION_EPSILON; the cutoff is
 * scaled together with the offsets here, so the glide matches the default exactly, times DRAG_GAIN.
 */
const ROTATION_EPSILON = 0.001;
const BETA_MARGIN = 0.01;

/**
 * Sign of the alpha step. The library's default (left-handed) build applies
 * `alpha += offset`; the right-handed build (`babylon-lite-rh` condition) uses
 * `alpha -= offset`. The handedness flag is internal, so this assumes the default build.
 */
const ALPHA_SIGN = 1;

/** Per-frame hook list that the library itself pushes to and splices from (`SceneContext._beforeRender`). */
type BeforeRenderHooks = Array<() => void>;

/**
 * Attach the library's standard mouse and touch orbit controls to an ArcRotateCamera, with drags
 * turning the camera twice as far (including the glide after release). Wheel zoom, panning and
 * limits are unchanged.
 *
 * @returns A cleanup function that removes the canvas listeners and the per-frame hooks. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const hooks = (): BeforeRenderHooks => (scene as unknown as { _beforeRender: BeforeRenderHooks })._beforeRender;

	/** Rotation glide carried over from earlier frames (already at DRAG_GAIN scale). */
	let residualAlpha = 0;
	let residualBeta = 0;

	/** Same as the library's decay: multiply, and drop the value once it falls below epsilon. */
	const decay = (offset: number, factor: number, epsilon: number): number => {
		const next = offset * factor;
		return Math.abs(next) < epsilon ? 0 : next;
	};

	/**
	 * Runs before the library's per-frame hook (registered first, so it is earlier in the list).
	 * It takes this frame's drag input off the camera, applies it at DRAG_GAIN, and leaves the
	 * library's rotation step with nothing to do. The library's radius and panning steps still run after it.
	 */
	const applyRotation = (): void => {
		const alphaOffset = residualAlpha + DRAG_GAIN * camera.inertialAlphaOffset;
		const betaOffset = residualBeta + DRAG_GAIN * camera.inertialBetaOffset;
		camera.inertialAlphaOffset = 0;
		camera.inertialBetaOffset = 0;

		let alphaBlocked = false;
		let betaBlocked = false;
		if (alphaOffset !== 0 || betaOffset !== 0) {
			const alphaTarget = camera.alpha + ALPHA_SIGN * alphaOffset;
			camera.alpha = alphaTarget;
			// A limit clamp inside the setter moves the value off the target. The library zeroes the glide when that happens, so do the same.
			alphaBlocked = camera.alpha !== alphaTarget;

			const betaTarget = camera.beta + betaOffset;
			camera.beta = betaTarget;
			betaBlocked = camera.beta !== betaTarget;
			camera.beta = Math.max(BETA_MARGIN, Math.min(Math.PI - BETA_MARGIN, camera.beta));
		}

		const epsilon = DRAG_GAIN * ROTATION_EPSILON;
		residualAlpha = alphaBlocked ? 0 : decay(alphaOffset, camera.inertia, epsilon);
		residualBeta = betaBlocked ? 0 : decay(betaOffset, camera.inertia, epsilon);
	};

	// Register before attachControl so this hook runs before the library's inertia hook.
	hooks().push(applyRotation);
	const detachControls = attachControl(camera, canvas, scene);

	let attached = true;
	return () => {
		if (!attached) return;
		attached = false;
		detachControls();
		const list = hooks();
		const index = list.indexOf(applyRotation);
		if (index >= 0) list.splice(index, 1);
	};
}
