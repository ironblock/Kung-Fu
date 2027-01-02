import { getViewMatrix, getViewProjectionMatrix, projectWorldToScreenToRef } from "@babylonjs/lite";
import type { Camera, ScreenProjectionResult } from "@babylonjs/lite";

const scratch: ScreenProjectionResult = {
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
 * Where a world-space point lands on a canvas that the camera renders to in full.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner. They are not clamped:
 * a point in front of the camera but outside the picture keeps its extrapolated
 * position, so it can drive an edge arrow. `visible` is true only when the point is
 * in front of the camera and inside the picture. The far clipping distance is
 * ignored, so distant points still count as visible. A point behind the camera is
 * never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const width = canvas.width;
    const height = canvas.height;

    // Under floating origin the view matrix has no translation. The renderer then
    // measures world positions from the camera's world position, so pass that as the origin.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const worldOrigin = floatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, width / height);
    projectWorldToScreenToRef(
        point,
        view,
        viewProjection,
        {
            viewport: { x: 0, y: 0, width, height },
            backingWidth: width,
            backingHeight: height,
            worldOrigin,
        },
        scratch,
    );

    // Backing pixels -> CSS pixels.
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? rect.width / width : 1;
    const scaleY = rect.height > 0 ? rect.height / height : 1;

    // `scratch` is in backing pixels. Depth is not tested, so the far plane does not clip.
    // `behindCamera` is the view-space depth test. NaN coordinates fail every comparison.
    const inPicture = scratch.x >= 0 && scratch.x <= width && scratch.y >= 0 && scratch.y <= height;
    const visible = !scratch.behindCamera && inPicture;

    return { x: scratch.x * scaleX, y: scratch.y * scaleY, visible };
}
