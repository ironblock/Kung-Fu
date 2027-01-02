import {
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn as an HTML label over the canvas.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point in front of
 *   the camera but outside the picture, these are the extrapolated position past the
 *   edge (useful for edge arrows). For a point behind the camera they are `NaN`, because
 *   the projection has no meaningful 2D position for it.
 * - `visible`: true when the point is in front of the camera and inside the picture.
 *   Distance does not matter, so points beyond the far clipping plane can be visible.
 */
export function labelPosition(
	camera: Camera,
	canvas: HTMLCanvasElement,
	point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
	const backingWidth = canvas.width;
	const backingHeight = canvas.height;

	// The camera renders to the whole canvas, so the viewport is the full backing store.
	// The aspect ratio is the canvas's own; camera.viewport is not applied.
	const view = getViewMatrix(camera);
	const viewProjection = getViewProjectionMatrix(camera, backingWidth / backingHeight);

	const projected = projectWorldToScreen(point, view, viewProjection, {
		viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
		backingWidth,
		backingHeight,
	});

	// Visible means in front of the camera and inside the picture. `offscreen` already covers
	// behind-camera points, negative clip W, and NDC x/y outside [-1, 1]. Depth (`clipped`) is
	// ignored on purpose, so points past the far plane still count as visible.
	const visible = !projected.offscreen;

	// Convert backing pixels to CSS pixels using the canvas's displayed size.
	const scaleX = canvas.clientWidth / backingWidth;
	const scaleY = canvas.clientHeight / backingHeight;

	return {
		x: projected.x * scaleX,
		y: projected.y * scaleY,
		visible,
	};
}
