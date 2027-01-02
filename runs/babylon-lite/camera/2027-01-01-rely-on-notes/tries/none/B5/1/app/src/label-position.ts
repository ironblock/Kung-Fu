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
 * Where a world-space point appears on a canvas, in CSS pixels from the canvas's top-left corner.
 *
 * - `visible` is true when the point is in front of the camera and inside the picture. The far
 *   clipping distance is ignored, so distant points still count as visible.
 * - `x` and `y` are always the projected position, even when the point is off the picture, so they
 *   can drive an edge arrow. They are NaN only for degenerate points (non-finite, or exactly on the
 *   camera plane).
 * - A point behind the camera is never visible. Its `x` and `y` are whatever the projection
 *   yields and should not be used for an arrow direction.
 *
 * The camera is assumed to render to the full canvas (its `viewport` is ignored).
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const width = canvas.width;
    const height = canvas.height;

    // Under floating origin the view matrix has no translation, so the point must be made
    // camera-relative first. The camera position is the world-space origin in that case.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin;
    const worldOrigin = floatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    const projected = projectWorldToScreenToRef(
        point,
        getViewMatrix(camera),
        getViewProjectionMatrix(camera, width / height),
        {
            viewport: { x: 0, y: 0, width, height },
            backingWidth: width,
            backingHeight: height,
            worldOrigin,
        },
        scratch,
    );

    // `projected.clipped` is not used: it includes the near and far clip planes, which would hide
    // points beyond the far distance. `offscreen` covers behind-camera and the picture bounds only.
    const finite = Number.isFinite(projected.x) && Number.isFinite(projected.y);
    const visible = finite && !projected.behindCamera && !projected.offscreen;

    // Backing pixels to CSS pixels. The canvas is stretched by CSS, so scale by its laid-out size.
    const cssScaleX = canvas.clientWidth / width;
    const cssScaleY = canvas.clientHeight / height;

    return {
        x: projected.x * cssScaleX,
        y: projected.y * cssScaleY,
        visible,
    };
}
