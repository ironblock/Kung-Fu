import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, in CSS pixels from the
 * canvas's top-left corner.
 *
 * `visible` is true when the point is in front of the camera and inside the
 * picture, however far away it is (points past the far clipping distance count).
 * `x`/`y` are still returned when the point is off-screen, so they can drive an
 * edge arrow; they are unclamped. A point behind the camera is never visible.
 *
 * Assumes the camera renders to the whole canvas and that the engine is not
 * using floating-origin (LWR) rendering, so no `worldOrigin` is needed.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // projectWorldToScreen throws RangeError on a zero-size viewport, which
    // happens before the canvas has been laid out. Report "not visible" instead.
    if (!(cssWidth > 0 && cssHeight > 0 && backingWidth > 0 && backingHeight > 0)) {
        return { x: 0, y: 0, visible: false };
    }

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    const p = projectWorldToScreen(point, view, viewProjection, {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    });

    const x = p.cssX;
    const y = p.cssY;

    // Do not use `p.clipped` or `p.offscreen` here: `clipped` is also set for
    // points past the far plane, which must count as visible, and the picture
    // test is done directly so it does not depend on how `offscreen` is defined.
    const inPicture =
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        x >= 0 &&
        x <= cssWidth &&
        y >= 0 &&
        y <= cssHeight;

    return { x, y, visible: !p.behindCamera && inPicture };
}
