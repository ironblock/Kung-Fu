import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/** Floating-origin cameras (LWR) keep the view translation at zero and expect
 *  points relative to the camera position. The flag is internal to the engine. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

const HIDDEN = { x: NaN, y: NaN, visible: false };

/**
 * Where a world-space point lands over a canvas that the camera renders to in full.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner, even when the point is
 * outside the picture (useful for edge arrows). `visible` is true only when the point is
 * in front of the camera and inside the picture. The far clipping distance is ignored, so
 * distant terrain stays visible. Points behind the camera are never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number }
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    if (!(backingWidth > 0) || !(backingHeight > 0)) return { ...HIDDEN };

    // Pixel rectangle the camera draws into, with its origin at the top-left of the backing store.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    if (!(viewport.width > 0) || !(viewport.height > 0)) return { ...HIDDEN };

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // Canvas CSS size, falling back to the backing size when the canvas has no layout yet.
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;

    const cam = camera as FloatingOriginCamera;
    const worldOrigin = cam._useFloatingOrigin === true
        ? { x: cam.worldMatrix[12], y: cam.worldMatrix[13], z: cam.worldMatrix[14] }
        : undefined;

    const p = projectWorldToScreen(point, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
    });

    // Deliberately not using `p.offscreen` or `p.clipped`: `clipped` also tests depth against the
    // far plane, and the spec treats distant points as visible. Only the in-front test and the
    // picture rectangle decide visibility here. NaN coordinates fail every comparison.
    const inFront = !p.behindCamera;
    const inside =
        p.x >= viewport.x && p.x <= viewport.x + viewport.width &&
        p.y >= viewport.y && p.y <= viewport.y + viewport.height;

    return { x: p.cssX, y: p.cssY, visible: inFront && inside };
}
