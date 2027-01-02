import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn as an HTML label over the canvas.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Not clamped, so a
 *   point outside the picture still gives its extrapolated position (for arrows).
 *   Both are NaN when the point lies exactly on the camera's plane (perspective
 *   has no direction to it).
 * - `visible`: the point is in front of the camera and inside the picture,
 *   regardless of distance beyond the far plane. Points nearer than the near
 *   plane are not drawn by the camera, so they are not visible either.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // Pass CSS size only when the canvas has been laid out; the library requires
    // both values together and both positive. Otherwise CSS pixels equal backing pixels.
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const hasCssSize = cssWidth > 0 && cssHeight > 0;

    const options: ScreenProjectionOptions = {
        viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
        backingWidth,
        backingHeight,
        ...(hasCssSize ? { cssWidth, cssHeight } : {}),
    };

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    const p = projectWorldToScreen(point, view, viewProjection, options);

    // Reverse-Z: z is 1 at the near plane and 0 at the far plane. z > 1 means nearer
    // than the near plane (clipped, not drawn). z < 0 means beyond the far plane,
    // which still counts as visible, so only the upper bound is checked.
    const finite = Number.isFinite(p.cssX) && Number.isFinite(p.cssY) && Number.isFinite(p.z);
    const visible = finite && !p.behindCamera && !p.offscreen && p.z <= 1;

    return { x: p.cssX, y: p.cssY, visible };
}
