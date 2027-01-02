import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
    type Camera,
} from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn over the canvas.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner, even when the point
 * is outside the picture, so they can place an edge arrow. `visible` is true only
 * when the point is in front of the camera and inside the picture. Points beyond
 * the far clipping distance are not clipped out here, so distant points still count
 * as visible. If the point lies exactly on the camera plane under perspective,
 * `x` and `y` are NaN and `visible` is false.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });

    // Only behind-camera and outside-the-picture make a point invisible.
    // Far-plane and near-plane clipping are deliberately ignored.
    const finite = Number.isFinite(projected.cssX) && Number.isFinite(projected.cssY);
    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: finite && !projected.behindCamera && !projected.offscreen,
    };
}
