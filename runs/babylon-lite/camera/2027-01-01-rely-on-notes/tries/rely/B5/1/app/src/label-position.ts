import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
    type Camera,
} from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, for positioning an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Offscreen points keep
 *   their extrapolated position (past the edge), so they can drive an arrow.
 * - `visible`: the point is in front of the camera and inside the picture.
 *   Points beyond the far clipping distance still count as visible. Points behind
 *   the camera are never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

    // Under floating origin (LWR) the view matrix has no translation; the library
    // then expects points relative to the camera position. The flag is internal
    // to the library, so it is read defensively.
    const cam = camera as Camera & { _useFloatingOrigin?: boolean };
    const worldOrigin = cam._useFloatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        worldOrigin,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });

    // `offscreen` already covers behind-camera points and points outside the
    // left/right/top/bottom bounds. It ignores the near/far depth range, so a
    // point beyond the far plane stays visible.
    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: !projected.offscreen,
    };
}
