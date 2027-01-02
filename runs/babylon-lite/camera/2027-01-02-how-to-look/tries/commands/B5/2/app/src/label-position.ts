import {
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    type Camera,
    type ScreenProjectionOptions,
} from "@babylonjs/lite";

/**
 * Where to draw an HTML label for a world-space point, in CSS pixels from the
 * canvas's top-left corner.
 *
 * - `visible` is true when the point is in front of the camera and inside the
 *   picture. Depth is ignored, so points beyond the far plane still count.
 * - `x` / `y` are always the projected position, even when the point is off
 *   screen or behind the camera, so they can be used to place an edge arrow.
 *   For points behind the camera the position is mirrored and not meaningful.
 *   Non-finite projections yield NaN coordinates.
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

    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
    };
    // cssWidth and cssHeight must be supplied together and be positive. If the
    // canvas has no layout yet, fall back to backing pixels.
    if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
        options.cssWidth = canvas.clientWidth;
        options.cssHeight = canvas.clientHeight;
    }

    const aspect = backingWidth / backingHeight;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const projected = projectWorldToScreen(point, view, viewProjection, options);

    return {
        x: projected.cssX,
        y: projected.cssY,
        // `offscreen` covers behind-camera, outside the picture, and non-finite
        // results. It ignores depth, so far-plane distance is not a factor.
        visible: !projected.offscreen,
    };
}
