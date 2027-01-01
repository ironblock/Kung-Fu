import {
	getCameraPosition,
	getEffectiveAspectRatio,
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreenToRef,
	type Camera,
	type Mat4,
	type ScreenProjectionResult,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
	mark(): void;
	shift(point: Vec): { dx: number; dy: number };
}

/** The camera state that decides where a world point lands on the canvas. */
interface ViewState {
	/** View matrix. Copied when marked; live (cache-owned) when read for "now". */
	view: Mat4;
	/** View-projection matrix built with the canvas aspect ratio. */
	viewProjection: Mat4;
	/** Set only when the camera is floating-origin: the view then ignores the camera position. */
	origin: Vec | undefined;
	/** Canvas size in CSS pixels. */
	cssWidth: number;
	cssHeight: number;
}

/** Floating-origin flag is internal to the library; read it without changing its type. */
function isFloatingOrigin(camera: Camera): boolean {
	return (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

/** Copy a matrix the library may overwrite in place on its next change. */
function copyMat(m: Mat4): Mat4 {
	const out = new Float32Array(16);
	for (let i = 0; i < 16; i++) out[i] = m[i];
	// Float32Array has no literal `length: 16` type, but it holds 16 numbers at runtime.
	return out as unknown as Mat4;
}

/** Read the camera's current matrices. The returned matrices may be library caches. */
function liveState(camera: Camera, canvas: HTMLCanvasElement): ViewState {
	const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
	return {
		view: getViewMatrix(camera),
		viewProjection: getViewProjectionMatrix(camera, aspect),
		origin: isFloatingOrigin(camera) ? { ...getCameraPosition(camera) } : undefined,
		cssWidth: canvas.clientWidth,
		cssHeight: canvas.clientHeight,
	};
}

/** Copy the camera's current state so later camera changes do not alter it. */
function snapshot(camera: Camera, canvas: HTMLCanvasElement): ViewState {
	const live = liveState(camera, canvas);
	return {
		view: copyMat(live.view),
		viewProjection: copyMat(live.viewProjection),
		origin: live.origin,
		cssWidth: live.cssWidth,
		cssHeight: live.cssHeight,
	};
}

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

/**
 * Where `point` lands on the canvas, in CSS pixels, under the given state.
 * Returns NaN coordinates when the canvas has no CSS size.
 */
function placeOnCanvas(point: Vec, state: ViewState): { x: number; y: number } {
	if (!(state.cssWidth > 0) || !(state.cssHeight > 0)) return { x: NaN, y: NaN };
	projectWorldToScreenToRef(
		point,
		state.view,
		state.viewProjection,
		{
			viewport: { x: 0, y: 0, width: state.cssWidth, height: state.cssHeight },
			backingWidth: state.cssWidth,
			backingHeight: state.cssHeight,
			worldOrigin: state.origin,
		},
		scratch,
	);
	return { x: scratch.cssX, y: scratch.cssY };
}

/**
 * Track how far world points move on the canvas as the camera changes.
 * `mark()` records the camera now; `shift(point)` compares the point's canvas
 * position at that mark with its position under the camera as it is at the call.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
	let marked = snapshot(camera, canvas);
	return {
		mark() {
			marked = snapshot(camera, canvas);
		},
		shift(point: Vec) {
			const before = placeOnCanvas(point, marked);
			const now = placeOnCanvas(point, liveState(camera, canvas));
			return { dx: now.x - before.x, dy: now.y - before.y };
		},
	};
}
