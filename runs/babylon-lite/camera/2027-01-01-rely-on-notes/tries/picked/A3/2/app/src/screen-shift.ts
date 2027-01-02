import {
	getEffectiveAspectRatio,
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreenToRef,
	resolveCameraViewport,
} from "@babylonjs/lite";
import type {
	Camera,
	Mat4,
	ScreenProjectionOptions,
	ScreenProjectionResult,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
	mark(): void;
	shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to place a world point on the canvas, taken at one moment. */
interface Frame {
	view: Mat4;
	viewProjection: Mat4;
	options: ScreenProjectionOptions;
}

/** Field the library sets on cameras in floating-origin (LWR) scenes. It is not in the public `Camera` type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

/** Copy a matrix out of the library's cache. The cache objects are overwritten in place on the next change. */
function copyMat4(m: Mat4): Mat4 {
	const out = new Float64Array(16);
	for (let i = 0; i < 16; i++) out[i] = m[i];
	// Float64Array is not assignable to Mat4 (its `length` is `number`), but it holds the same 16 indexed values.
	return out as unknown as Mat4;
}

/** Snapshot the camera as the renderer sees it, with the canvas size and CSS scale. */
function captureFrame(camera: Camera, canvas: HTMLCanvasElement): Frame {
	const backingWidth = canvas.width;
	const backingHeight = canvas.height;
	const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);

	const view = copyMat4(getViewMatrix(camera));
	const viewProjection = copyMat4(getViewProjectionMatrix(camera, aspect));

	const options: ScreenProjectionOptions = {
		viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
		backingWidth,
		backingHeight,
		cssWidth: canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth,
		cssHeight: canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight,
	};

	// In floating-origin mode the view translation is zeroed, so the matrices are relative to the camera position.
	if ((camera as FloatingOriginCamera)._useFloatingOrigin) {
		const w = camera.worldMatrix;
		options.worldOrigin = { x: w[12], y: w[13], z: w[14] };
	}

	return { view, viewProjection, options };
}

/** Screen position in CSS pixels of `point` under `frame`. */
function projectCss(frame: Frame, point: Vec, scratch: ScreenProjectionResult): { x: number; y: number } {
	projectWorldToScreenToRef(point, frame.view, frame.viewProjection, frame.options, scratch);
	return { x: scratch.cssX, y: scratch.cssY };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
	let marked = captureFrame(camera, canvas);
	const scratch: ScreenProjectionResult = {
		x: 0,
		y: 0,
		z: 0,
		cssX: 0,
		cssY: 0,
		clipW: 0,
		behindCamera: false,
		clipped: false,
		offscreen: false,
	};

	return {
		mark() {
			marked = captureFrame(camera, canvas);
		},
		shift(point) {
			const before = projectCss(marked, point, scratch);
			const after = projectCss(captureFrame(camera, canvas), point, scratch);
			return { dx: after.x - before.x, dy: after.y - before.y };
		},
	};
}
