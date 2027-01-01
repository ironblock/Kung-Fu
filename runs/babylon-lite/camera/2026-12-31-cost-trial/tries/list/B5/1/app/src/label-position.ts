import {
    getCameraPosition,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    type Camera,
} from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point outside
 *   the picture these still give the extrapolated position, so they can drive
 *   an edge arrow.
 * - `visible`: the point is in front of the camera and inside the picture.
 *   Points beyond the far clipping distance still count as visible. Points
 *   closer than the near plane are not drawn, so they are not visible either.
 *   A point behind the camera is never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number }
): { x: number; y: number; visible: boolean } {
    // The camera renders to the whole canvas, so the viewport is the full
    // backing store and the projection aspect is the backing store's aspect.
    // camera.viewport is deliberately not used.
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    // Under floating origin the view matrix has no translation, so the point
    // must be made relative to the camera's world position.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;

    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, backingWidth / backingHeight);

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin: floatingOrigin ? getCameraPosition(camera) : undefined,
    });

    // `offscreen` covers behind-camera, non-finite, and outside the 2D picture.
    // `clipped` is not used: it also flags points beyond the far plane, which
    // should count as visible. Depth z is 1 at the near plane and 0 at the far
    // plane, so z > 1 means closer than the near plane.
    const visible = !projected.behindCamera && !projected.offscreen && projected.z <= 1;

    return { x: projected.cssX, y: projected.cssY, visible };
}
