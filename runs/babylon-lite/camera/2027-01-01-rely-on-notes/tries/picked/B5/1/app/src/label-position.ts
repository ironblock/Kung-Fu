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
 * `x` / `y` are CSS pixels from the canvas's top-left corner. When `visible` is
 * false, `x` / `y` still give the unclamped position (past the edge of the canvas
 * for points in front of the camera), so they can drive an edge arrow.
 */
export interface LabelPosition {
    x: number;
    y: number;
    visible: boolean;
}

/**
 * Project a world-space point onto the canvas.
 *
 * `visible` is true when the point is in front of the camera and inside the
 * picture, regardless of distance. Depth is deliberately ignored: the far plane
 * does not hide distant terrain, and the near plane does not hide points in
 * front of the camera.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): LabelPosition {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    // A canvas that is not laid out, or has no backing store yet, cannot host
    // labels. The library throws RangeError for zero sizes, so report "not visible"
    // instead of failing inside a per-frame label update.
    if (!(backingWidth > 0 && backingHeight > 0 && cssWidth > 0 && cssHeight > 0)) {
        return { x: 0, y: 0, visible: false };
    }

    // resolveCameraViewport and getEffectiveAspectRatio honour camera.viewport, so
    // the projection stays correct even if the camera does not fill the canvas.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    if (!(viewport.width > 0 && viewport.height > 0)) {
        return { x: 0, y: 0, visible: false };
    }

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    });

    // `behindCamera` is the library's own view-space test, which also covers
    // orthographic cameras. `offscreen` is the in-picture test on the clip
    // X/Y range. `clipped` is not used, because it is also set beyond the far plane.
    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: !projected.behindCamera && !projected.offscreen,
    };
}
