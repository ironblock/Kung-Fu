import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn for an HTML label over the canvas.
 *
 * `x`/`y` are CSS pixels from the canvas's top-left corner. They are not clamped, so a point
 * outside the picture gives a position past the edge, usable for an off-screen arrow.
 * `visible` is true only when the point is in front of the camera and inside the picture.
 * Points beyond the far clipping distance still count as visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    const view = getViewMatrix(camera);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

    const options: ScreenProjectionOptions = { viewport, backingWidth, backingHeight };

    // CSS size must be given as a pair. Without a laid-out canvas, cssX/cssY fall back to backing pixels.
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    if (cssWidth > 0 && cssHeight > 0) {
        options.cssWidth = cssWidth;
        options.cssHeight = cssHeight;
    }

    // Under floating-origin rendering the view translation is forced to zero and the matrices are
    // relative to the camera position (world matrix column 3). For a normal view the translation is
    // -R * position, which is non-zero whenever the position is non-zero, so this test only fires
    // in the floating-origin case.
    const world = camera.worldMatrix;
    const rebased = view[12] === 0 && view[13] === 0 && view[14] === 0;
    const atNonZeroPosition = world[12] !== 0 || world[13] !== 0 || world[14] !== 0;
    if (rebased && atNonZeroPosition) {
        options.worldOrigin = { x: world[12], y: world[13], z: world[14] };
    }

    const projected = projectWorldToScreen(point, view, viewProjection, options);

    const inFront = !projected.behindCamera;
    const inPicture =
        Number.isFinite(projected.x) &&
        Number.isFinite(projected.y) &&
        projected.x >= viewport.x &&
        projected.x <= viewport.x + viewport.width &&
        projected.y >= viewport.y &&
        projected.y <= viewport.y + viewport.height;

    return {
        x: projected.cssX,
        y: projected.cssY,
        visible: inFront && inPicture,
    };
}
