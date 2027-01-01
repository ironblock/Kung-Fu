import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions } from "@babylonjs/lite";

/**
 * Where a world-space point lands on the canvas, in CSS pixels from the canvas's
 * top-left corner.
 *
 * `visible` is true when the point is in front of the camera and inside the picture.
 * Depth is ignored on purpose: points nearer than the near plane or beyond the far
 * plane still count as visible. Points in front of the camera but outside the picture
 * are not visible, and keep their unclamped, extrapolated `x`/`y` so an edge arrow can
 * point at them. Points behind the camera are never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    if (!(backingWidth > 0) || !(backingHeight > 0)) {
        // Nothing is drawn on a zero-size canvas (the library would throw a RangeError).
        return { x: NaN, y: NaN, visible: false };
    }

    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, getEffectiveAspectRatio(camera, backingWidth, backingHeight));

    const options: ScreenProjectionOptions = {
        viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
        backingWidth,
        backingHeight,
    };

    // Under large-world rendering (floating origin) getViewMatrix zeroes the view
    // translation, so the matrices are relative to the camera position. A view matrix
    // with a zero translation means exactly that: the camera is the frame's origin
    // (for a camera actually at the world origin this is a no-op).
    if (view[12] === 0 && view[13] === 0 && view[14] === 0) {
        const w = camera.worldMatrix;
        options.worldOrigin = { x: w[12], y: w[13], z: w[14] };
    }

    // The library sizes the backing store from clientWidth/clientHeight, so use the same
    // CSS box. An unlaid-out canvas (e.g. display: none) shows no picture.
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const laidOut = cssWidth > 0 && cssHeight > 0 && Number.isFinite(cssWidth) && Number.isFinite(cssHeight);
    if (laidOut) {
        options.cssWidth = cssWidth;
        options.cssHeight = cssHeight;
    }

    const r = projectWorldToScreen(point, view, viewProjection, options);

    // `offscreen` covers behind-camera, negative clip W, outside the 2D viewport rectangle,
    // and non-finite results. It ignores depth, unlike `clipped`, which is also set for
    // points past the far plane (or nearer than the near plane).
    const visible = laidOut && !r.offscreen && !r.behindCamera;

    return { x: r.cssX, y: r.cssY, visible };
}
