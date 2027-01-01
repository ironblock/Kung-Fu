import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

export interface LabelPosition {
    /** CSS pixels from the canvas's left edge. */
    x: number;
    /** CSS pixels from the canvas's top edge. */
    y: number;
    /** In front of the camera and inside the picture. Ignores the far clipping distance. */
    visible: boolean;
}

// Reused across calls so per-label projection does not allocate a result object.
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
 * Where a world-space point appears over a canvas, in CSS pixels from the canvas's top-left corner.
 *
 * `visible` is true only when the point is in front of the camera and inside the picture.
 * Points beyond the far clipping distance are not clipped here. Points that are in front of the
 * camera but outside the picture still get an `x`/`y` past the edge, for edge arrows.
 * For points behind the camera `visible` is always false, and `x`/`y` are the mirrored
 * projection, so do not use them to aim an arrow.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): LabelPosition {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width;
    const cssHeight = rect.height;
    if (!(backingWidth > 0 && backingHeight > 0 && cssWidth > 0 && cssHeight > 0)) {
        // Canvas has no size yet (not laid out, or hidden): there is no picture to place into.
        return { x: NaN, y: NaN, visible: false };
    }

    // Same viewport and aspect the renderer uses, so projected pixels match what is drawn.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    if (!(viewport.width > 0 && viewport.height > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // In large-world (floating-origin) mode the view translation is forced to zero and the
    // scene is rebased on the camera position, so the point must be rebased the same way.
    // A non-rebased view has a zero translation only when the camera sits exactly at the
    // origin, in which case the origin is zero anyway, so this test does not misfire.
    const cam = getCameraPosition(camera);
    const rebased =
        view[12] === 0 && view[13] === 0 && view[14] === 0 && (cam.x !== 0 || cam.y !== 0 || cam.z !== 0);

    const options: ScreenProjectionOptions = {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        ...(rebased ? { worldOrigin: cam } : {}),
    };

    projectWorldToScreenToRef(point, view, viewProjection, options, scratch);

    // `offscreen` covers only: behind the camera, non-finite, or outside the NDC x/y range.
    // It does not include depth, so the far clipping distance does not affect visibility.
    // `clipped` is not used because it does include depth.
    return {
        x: scratch.cssX,
        y: scratch.cssY,
        visible: !scratch.behindCamera && !scratch.offscreen,
    };
}
