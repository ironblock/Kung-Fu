import {
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    type Camera,
    type ScreenProjectionOptions,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

/**
 * Where a world-space point appears over a canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point outside
 *   the picture these are still the extrapolated position, so they can place an
 *   edge arrow. They are NaN only when the projection is not finite.
 * - `visible`: the point is in front of the camera (not behind it) and inside the
 *   canvas rectangle. Distance is not limited, so points beyond the far clipping
 *   plane can be visible.
 *
 * The camera is assumed to render to the whole canvas, so `camera.viewport` is ignored.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    // A canvas that has not been laid out (or is hidden) has no usable size yet.
    if (!(backingWidth > 0 && backingHeight > 0 && cssWidth > 0 && cssHeight > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }

    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, backingWidth / backingHeight);
    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    };
    const result: ScreenProjectionResult = {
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
    projectWorldToScreenToRef(point, view, viewProjection, options, result);

    const x = result.cssX;
    const y = result.cssY;
    // `offscreen` and `clipped` are not used: `clipped` also flags points past the
    // far plane, which must still count as visible. The picture is the canvas
    // rectangle, and the library already reports points behind the camera.
    const visible =
        !result.behindCamera &&
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        x >= 0 &&
        x <= cssWidth &&
        y >= 0 &&
        y <= cssHeight;

    return { x, y, visible };
}
