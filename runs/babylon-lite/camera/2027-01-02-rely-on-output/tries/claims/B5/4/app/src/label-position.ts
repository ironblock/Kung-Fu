import {
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    type Camera,
    type PixelViewport,
    type ScreenProjectionOptions,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

// Reused scratch objects so repeated label updates do not allocate.
const viewport: PixelViewport = { x: 0, y: 0, width: 0, height: 0 };
const options: ScreenProjectionOptions = {
    viewport,
    backingWidth: 0,
    backingHeight: 0,
    cssWidth: 0,
    cssHeight: 0,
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

/**
 * Where a world-space point should be drawn as an HTML overlay on `canvas`.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Not clamped, so a
 *   point off the picture gives its extrapolated position (useful for arrows).
 * - `visible`: the point is in front of the camera and inside the picture.
 *   Distance is ignored, so points beyond the far clipping plane can be visible.
 *
 * The camera is assumed to render to the whole canvas.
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

    // Full-canvas viewport: the camera's own normalized viewport is not used.
    viewport.x = 0;
    viewport.y = 0;
    viewport.width = backingWidth;
    viewport.height = backingHeight;
    options.backingWidth = backingWidth;
    options.backingHeight = backingHeight;
    options.cssWidth = cssWidth;
    options.cssHeight = cssHeight;

    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, backingWidth / backingHeight);
    projectWorldToScreenToRef(point, view, viewProjection, options, result);

    const x = result.cssX;
    const y = result.cssY;
    const inPicture = x >= 0 && x <= cssWidth && y >= 0 && y <= cssHeight;
    // `clipped` is deliberately ignored: it also flags points past the far plane,
    // which must still count as visible. Points behind the camera are never visible.
    const visible = !result.behindCamera && Number.isFinite(x) && Number.isFinite(y) && inPicture;

    return { x, y, visible };
}
