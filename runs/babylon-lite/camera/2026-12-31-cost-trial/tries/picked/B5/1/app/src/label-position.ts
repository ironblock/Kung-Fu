import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
    type Camera,
} from "@babylonjs/lite";

/** The library's floating-origin flag. It is internal, so it is read through this narrow type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

/**
 * Where a world-space point lands on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point outside the picture
 *   they are extrapolated past the edge, so they can be used to place an arrow.
 * - `visible`: true when the point is in front of the camera and inside the picture.
 *   Distance does not matter: a point beyond the far clipping plane can still be visible.
 *   A point behind the camera is never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // Follow the camera's own viewport, which is the whole canvas unless the camera sets one.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin on, the view matrix is relative to the camera position,
    // so the world-space point has to be rebased onto that same origin.
    const floatingOrigin = (camera as FloatingOriginCamera)._useFloatingOrigin === true;
    const worldOrigin = floatingOrigin ? getCameraPosition(camera) : undefined;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
        worldOrigin,
    });

    // `offscreen` covers behind-camera points and points outside the picture.
    // `clipped` also covers the near and far depth range, which must not hide distant points.
    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: !projected.offscreen,
    };
}
