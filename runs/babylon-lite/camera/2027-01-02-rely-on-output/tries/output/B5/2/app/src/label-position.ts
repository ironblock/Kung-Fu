import {
    getCameraPosition,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions, Vec3 } from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: canvas-relative CSS pixels from the top-left corner. If the point is
 *   in front of the camera but outside the picture, these are still its extrapolated
 *   position past the edge (useful for edge arrows).
 * - `visible`: the point is in front of the camera and inside the picture. Distance
 *   is not limited, so points beyond the far clipping plane can be visible.
 *   A point behind the camera is never visible.
 *
 * Assumes the camera renders to the whole canvas (its `viewport`, if any, is ignored).
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // Before layout, clientWidth/clientHeight are 0 and the library rejects zero CSS sizes.
    // Falling back to the backing size keeps the call safe; the label is not on screen then anyway.
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    const aspectRatio = backingWidth / backingHeight;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspectRatio);

    // With floating origin, the view matrix is relative to the camera position
    // (its translation column is zero), so the point must be given relative to that position too.
    // `_useFloatingOrigin` is internal to the library and not in its public types.
    const floatingOrigin = (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const worldOrigin: Vec3 | undefined = floatingOrigin ? getCameraPosition(camera) : undefined;

    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
    };

    const projected = projectWorldToScreen(point, view, viewProjection, options);

    // `clipped` is not used: it also fails points beyond the far plane, which must count as visible.
    // `offscreen` covers non-finite results, negative clip W, and the 2D picture bounds.
    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: !projected.behindCamera && !projected.offscreen,
    };
}
