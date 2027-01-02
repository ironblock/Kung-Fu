import type { Camera } from "@babylonjs/lite";
import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    type ScreenProjectionOptions,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Points outside the
 *   picture keep their extrapolated position (past the edge), so they can drive
 *   an edge arrow. Points behind the camera get a mirrored position that does
 *   not indicate a useful direction.
 * - `visible`: the point is in front of the camera and inside the picture.
 *   Depth is ignored on purpose: points beyond the far clipping distance count.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    // The camera renders to the whole canvas, so the picture is the full backing store.
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    if (!(backingWidth > 0) || !(backingHeight > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }

    // CSS size for output. Fall back to the backing size if the canvas has no layout box yet.
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    // Same matrices the renderer uses. Aspect comes from the render target, as the renderer does.
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // Under floating origin (LWR), the view matrix has no translation. The renderer expects
    // world points rebased by the camera position, so pass that position as the origin.
    // `_useFloatingOrigin` is an internal flag set by the LWR engine.
    const floatingOrigin = (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const worldOrigin = floatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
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

    // Do not use `result.clipped`: it also tests depth against the far plane. The conditions are
    // checked directly here rather than through `result.offscreen`, so the rule is explicit.
    const visible =
        !result.behindCamera &&
        result.clipW > 0 &&
        result.x >= 0 &&
        result.x <= backingWidth &&
        result.y >= 0 &&
        result.y <= backingHeight;

    return { x: result.cssX, y: result.cssY, visible };
}
