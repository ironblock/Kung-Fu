import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn for an HTML label over the canvas.
 *
 * `x` and `y` are CSS pixels from the canvas's top-left corner. They are not
 * clamped, so a point outside the picture gives its extrapolated position,
 * which is useful for placing an edge arrow.
 *
 * `visible` is true when the point is in front of the camera and inside the
 * picture. Distance does not matter: points beyond the far plane still count.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // Layout size of the canvas in CSS pixels (border excluded, padding included).
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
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

    const x = projected.cssX;
    const y = projected.cssY;

    // Checked directly rather than through the `offscreen`/`clipped` flags, so
    // that far-plane distance is ignored and NaN (point on the camera plane) is
    // treated as not visible.
    const inPicture =
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        x >= 0 &&
        x <= cssWidth &&
        y >= 0 &&
        y <= cssHeight;
    const visible = !projected.behindCamera && inPicture;

    return { x, y, visible };
}
