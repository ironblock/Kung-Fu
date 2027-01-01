import {
    getCameraPosition,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    type Camera,
} from "@babylonjs/lite";

export interface LabelPosition {
    /** CSS pixels from the canvas's left edge (may lie outside the canvas). */
    x: number;
    /** CSS pixels from the canvas's top edge (may lie outside the canvas). */
    y: number;
    /** In front of the camera and inside the picture. Distance is not limited by the far plane. */
    visible: boolean;
}

/**
 * Where a world-space point lands on a canvas that the camera renders to in full.
 *
 * Only the X/Y position and the behind-camera test are used. The library's
 * `clipped` flag also fails points beyond the far plane, which must still count as
 * visible, so it is deliberately ignored here.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): LabelPosition {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const cssWidth = canvas.clientWidth || backingWidth;
    const cssHeight = canvas.clientHeight || backingHeight;

    // A canvas with no size yet has no picture to place the label in.
    if (!(backingWidth > 0 && backingHeight > 0 && cssWidth > 0 && cssHeight > 0)) {
        return { x: NaN, y: NaN, visible: false };
    }

    // The render target is the backing store, so the projection aspect comes from it, not from CSS size.
    const aspect = backingWidth / backingHeight;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin (large world rendering) the view matrix has no translation.
    // The matrices then describe the world relative to the camera position, so that
    // position must be passed as the origin.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin;
    const worldOrigin = floatingOrigin ? getCameraPosition(camera) : undefined;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin,
    });

    // `offscreen` is true for points behind the camera and for points outside the
    // left/right/top/bottom of the picture. It does not test depth against the near
    // or far planes, so it is the right basis for visibility here.
    const visible = !projected.behindCamera && !projected.offscreen;

    return { x: projected.cssX, y: projected.cssY, visible };
}
