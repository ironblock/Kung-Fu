import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
    type Camera,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

/**
 * Where a world-space point appears on the canvas, for positioning an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Not clamped: a point
 *   off to the side, or behind the camera, keeps its extrapolated position.
 * - `visible`: the point is in front of the camera and inside the picture. Depth
 *   is not checked against the far plane, so distant terrain counts as visible.
 *   A point behind the camera is never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    if (!(backingWidth > 0) || !(backingHeight > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }

    // The backing store is stretched over the element's CSS box, so CSS coordinates
    // come from the CSS size. Fall back to the backing size if the canvas is not laid out.
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    // Same matrices and aspect the renderer uses for this camera.
    const view = getViewMatrix(camera);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    if (!(viewport.width > 0) || !(viewport.height > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }

    // A floating-origin camera has a view matrix with zero translation, so the matrices
    // are relative to the camera position. Detect that from the matrix itself: a normal
    // view matrix for a camera that is not at the origin always has a nonzero translation.
    const origin =
        view[12] === 0 && view[13] === 0 && view[14] === 0 ? getCameraPosition(camera) : undefined;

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
    projectWorldToScreenToRef(
        point,
        view,
        viewProjection,
        { viewport, backingWidth, backingHeight, cssWidth, cssHeight, worldOrigin: origin },
        result,
    );

    // Do not use `result.clipped` or `result.offscreen`. Both fold in the depth range,
    // which would hide distant points beyond the far plane. Check the picture rectangle
    // directly, in backing pixels. NaN comparisons are false, so non-finite points fail here.
    const inPicture =
        result.x >= viewport.x &&
        result.x <= viewport.x + viewport.width &&
        result.y >= viewport.y &&
        result.y <= viewport.y + viewport.height;

    return {
        x: result.cssX,
        y: result.cssY,
        visible: !result.behindCamera && inPicture,
    };
}
