import {
	getCameraPosition,
	getEffectiveAspectRatio,
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreen,
	resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where to draw an HTML label for a world-space point.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner. They are still
 * computed for points outside the picture (for edge arrows), but may lie past
 * the canvas edge. `visible` is true only when the point is in front of the
 * camera and inside the picture. Far-plane distance is deliberately ignored.
 */
export function labelPosition(
	camera: Camera,
	canvas: HTMLCanvasElement,
	point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
	const backingWidth = canvas.width;
	const backingHeight = canvas.height;

	// Use the same aspect and viewport the renderer uses for this camera.
	const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
	const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
	const view = getViewMatrix(camera);
	const viewProjection = getViewProjectionMatrix(camera, aspect);

	// With floating origin the view matrix has no translation, so the point must
	// be rebased to the camera position. Without it, the matrices are absolute.
	const floatingOrigin =
		(camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;

	// Passing CSS size maps backing pixels to CSS pixels. Both values must be
	// given together, and only when the canvas has a layout size.
	const cssWidth = canvas.clientWidth;
	const cssHeight = canvas.clientHeight;
	const hasCssSize = cssWidth > 0 && cssHeight > 0;

	const projected = projectWorldToScreen(point, view, viewProjection, {
		viewport,
		backingWidth,
		backingHeight,
		worldOrigin: floatingOrigin ? getCameraPosition(camera) : undefined,
		cssWidth: hasCssSize ? cssWidth : undefined,
		cssHeight: hasCssSize ? cssHeight : undefined,
	});

	// `offscreen` already covers behind-camera, negative clip W, and NDC x/y
	// outside [-1, 1]. It ignores NDC z, so far-plane distance does not hide a
	// point. `clipped` must not be used: it also fails on far-plane distance.
	const visible =
		!projected.behindCamera &&
		!projected.offscreen &&
		Number.isFinite(projected.cssX) &&
		Number.isFinite(projected.cssY);

	return { x: projected.cssX, y: projected.cssY, visible };
}
