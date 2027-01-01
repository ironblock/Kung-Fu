import {
	getCameraPosition,
	getEffectiveAspectRatio,
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreenToRef,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
	/** Remember the camera's view as it is at this moment. */
	mark(): void;
	/**
	 * How far the picture of a world-space point has moved on the canvas since the
	 * last mark, in CSS pixels: `dx` to the right, `dy` down.
	 */
	shift(point: Vec): { dx: number; dy: number };
}

/** Matrices and canvas sizes captured at one moment. Copies, not the camera's cache arrays. */
interface Snapshot {
	view: Mat4;
	viewProjection: Mat4;
	/** Set only under floating origin, where the view matrix has no translation. */
	origin: Vec | undefined;
	backingWidth: number;
	backingHeight: number;
	cssWidth: number;
	cssHeight: number;
}

/** `_useFloatingOrigin` is set by the scene on its active camera (see scene-core). It is not in the public type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

function capture(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
	const backingWidth = canvas.width;
	const backingHeight = canvas.height;
	// Same CSS-size rule the library's picking code uses.
	const cssWidth = canvas.clientWidth || backingWidth;
	const cssHeight = canvas.clientHeight || backingHeight;
	const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
	const view = getViewMatrix(camera);
	const viewProjection = getViewProjectionMatrix(camera, aspect);
	const origin = (camera as FloatingOriginCamera)._useFloatingOrigin ? getCameraPosition(camera) : undefined;
	return {
		view: Float64Array.from(view) as unknown as Mat4,
		viewProjection: Float64Array.from(viewProjection) as unknown as Mat4,
		origin: origin ? { x: origin.x, y: origin.y, z: origin.z } : undefined,
		backingWidth,
		backingHeight,
		cssWidth,
		cssHeight,
	};
}

/** Project a point with the matrices held in a snapshot. Returns canvas-relative CSS pixels. */
function projectWith(snapshot: Snapshot, point: Vec, scratch: ScreenProjectionResult): { x: number; y: number } {
	projectWorldToScreenToRef(
		point,
		snapshot.view,
		snapshot.viewProjection,
		{
			viewport: { x: 0, y: 0, width: snapshot.backingWidth, height: snapshot.backingHeight },
			backingWidth: snapshot.backingWidth,
			backingHeight: snapshot.backingHeight,
			cssWidth: snapshot.cssWidth,
			cssHeight: snapshot.cssHeight,
			worldOrigin: snapshot.origin,
		},
		scratch,
	);
	return { x: scratch.cssX, y: scratch.cssY };
}

/**
 * Track how far world-space points move on the canvas as the camera changes.
 * Marks once on creation. Call `mark()` again to re-base.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
	let marked = capture(camera, canvas);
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
			marked = capture(camera, canvas);
		},
		shift(point: Vec) {
			const before = projectWith(marked, point, scratch);
			const now = projectWith(capture(camera, canvas), point, scratch);
			return { dx: now.x - before.x, dy: now.y - before.y };
		},
	};
}
