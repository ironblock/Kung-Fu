import { attachControl, createArcRotateCamera, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a drag turns the camera than the library's default controls do. */
const DRAG_GAIN = 2;

let alphaSign: number | undefined;

/**
 * Direction in which the library's per-frame step moves alpha for a positive alpha offset:
 * +1 for the left-handed build (the default), -1 for the right-handed one. The handedness
 * constant is not exported, so it is read once from the library itself: a throwaway camera
 * runs the real controls step against a private frame list and its own fake canvas.
 */
function libraryAlphaSign(): number {
	if (alphaSign === undefined) {
		const frame: Array<(deltaMs: number) => void> = [];
		const probeScene = { _beforeRender: frame } as unknown as SceneContext;
		const probeCanvas = {
			addEventListener() {},
			removeEventListener() {},
			setPointerCapture() {},
			releasePointerCapture() {},
		} as unknown as HTMLCanvasElement;
		const probe = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
		const detach = attachControl(probe, probeCanvas, probeScene);
		probe.inertialAlphaOffset = 1;
		for (const hook of frame) hook(0);
		detach();
		alphaSign = probe.alpha < 0 ? -1 : 1;
	}
	return alphaSign;
}

/**
 * Attach the library's standard orbit controls to `canvas`, with drags (mouse and touch,
 * including the glide after release) turning the camera {@link DRAG_GAIN} times as far.
 * Wheel zoom, pinch, panning and the rest of the controls are the library's own.
 *
 * How the gain is applied: each frame the library's inertia step adds the whole pending
 * alpha/beta offset to the camera and then decays the offset. A hook registered just before
 * that step adds the extra `(DRAG_GAIN - 1)` share of the offset to the camera first. The
 * frame therefore moves by `DRAG_GAIN` times the offset, while the offset itself is left
 * untouched, so its decay and its cut-off are exactly the library's.
 *
 * Inertia needs a per-frame hook, so `scene` must be the scene that renders the camera.
 *
 * @returns A cleanup function that removes the canvas listeners and the per-frame hooks.
 *   It is safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const sign = libraryAlphaSign();
	const extraShare = DRAG_GAIN - 1;

	// Registered before attachControl, so this runs immediately before the library's inertia
	// step in the same frame. The promise only resolves on completion or rejects on abort; an
	// abort is how it gets removed, so its rejection is expected and ignored.
	const stop = new AbortController();
	runFrameInterpolation(
		scene,
		() => {
			const alphaOffset = camera.inertialAlphaOffset;
			const betaOffset = camera.inertialBetaOffset;
			if (alphaOffset !== 0) camera.alpha += sign * extraShare * alphaOffset;
			if (betaOffset !== 0) camera.beta += extraShare * betaOffset;
			return true;
		},
		stop.signal,
	).catch(() => {});

	const detachControls = attachControl(camera, canvas, scene);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		detachControls();
		stop.abort();
	};
}
