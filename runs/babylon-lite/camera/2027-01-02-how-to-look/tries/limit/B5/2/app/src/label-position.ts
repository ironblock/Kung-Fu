import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point appears over the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For points outside the
 *   picture or behind the camera these are still the extrapolated position, so they
 *   can drive an edge arrow. They are NaN only when the projection is not finite.
 * - `visible`: the point is in front of the camera and inside the picture. Distance
 *   is not checked, so points beyond the far clipping plane still count as visible.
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

    // Backing pixels are what the projection works in; CSS pixels are what the caller wants.
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    // The camera renders to the whole canvas. Resolving its viewport and aspect ratio
    // through the library keeps this correct even if camera.viewport is set.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin, the library's matrices are relative to the camera position
    // (the view translation is zeroed), so the point must be made relative too.
    // `_useFloatingOrigin` is an internal flag of Babylon Lite 1.39.0, which is pinned.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const worldOrigin = floatingOrigin ? getCameraPosition(camera) : undefined;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
    });

    // `offscreen` is true for points behind the camera, outside the picture, or with a
    // non-finite projection. It does not test the depth range, so far-plane clipping
    // does not make a point invisible here.
    return { x: projected.cssX, y: projected.cssY, visible: !projected.offscreen };
}
