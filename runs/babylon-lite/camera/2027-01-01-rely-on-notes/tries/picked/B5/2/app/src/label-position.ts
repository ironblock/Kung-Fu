import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point appears on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point outside
 *   the picture these are still the extrapolated position, so they can drive an
 *   edge arrow. For a point behind the camera they are also extrapolated, but
 *   the point is never visible.
 * - `visible`: true when the point is in front of the camera and inside the
 *   picture. The far clipping distance is ignored, so distant points count.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // Use the same viewport and aspect ratio the library renders with. For a
    // camera with no normalized viewport, this is the whole canvas.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin, the view matrix has no translation and its origin
    // is the camera position, so the point must be expressed relative to that.
    const worldOrigin = camera._useFloatingOrigin
        ? { x: camera.worldMatrix[12]!, y: camera.worldMatrix[13]!, z: camera.worldMatrix[14]! }
        : undefined;

    // cssWidth/cssHeight throw if zero, as does a zero-size canvas backing store.
    // Both are left to throw so a broken layout is not drawn silently wrong.
    const result = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        worldOrigin,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });

    // `offscreen` covers points behind the camera and points outside the left,
    // right, top, or bottom edges. It ignores depth, so far-plane clipping does
    // not hide a point.
    const visible = !result.behindCamera && !result.offscreen;

    return { x: result.cssX, y: result.cssY, visible };
}
