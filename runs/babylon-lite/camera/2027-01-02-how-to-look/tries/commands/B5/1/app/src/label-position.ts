import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn as an HTML label over the canvas.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner. They are extrapolated
 * past the edges for off-screen points, so an edge arrow can be placed from them.
 *
 * `visible` is true only when the point is in front of the camera and its projection
 * lands inside the picture. The far clipping distance is ignored on purpose: distant
 * points still count as visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // Fall back to the backing size if the canvas has no layout box yet.
    const cssWidth = canvas.clientWidth || backingWidth;
    const cssHeight = canvas.clientHeight || backingHeight;

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

    // Under floating origin the view matrix has no translation, so points must be
    // expressed relative to the camera position. The flag is internal, not in the public type.
    const floatingOrigin = (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const worldOrigin = floatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
    });

    return {
        x: projected.cssX,
        y: projected.cssY,
        // `offscreen` covers behind-camera, negative clip W, non-finite results, and
        // X/Y outside the viewport. It ignores the depth range, so far points stay visible.
        visible: !projected.offscreen,
    };
}
