import {
    getCameraPosition,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point lands on a canvas that the camera renders to in full.
 *
 * `x` and `y` are CSS pixels from the canvas's top-left corner. They are not clamped,
 * so a point off to the side keeps a coordinate past the edge, which suits an arrow.
 *
 * `visible` is true when the point is in front of the camera and inside the picture,
 * however far away it is. The camera's far plane is ignored on purpose.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // The camera renders to the whole canvas, so the viewport is the full backing store.
    const aspect = backingWidth / backingHeight;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // Under floating origin the view matrix has no translation, so the matrices are
    // relative to the camera. The projection then needs the camera's world position as origin.
    // `_useFloatingOrigin` is internal to the library; it is read here because the public
    // Camera type does not expose it.
    const floatingOrigin = (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;

    const projected = projectWorldToScreen(point, view, viewProjection, {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        ...(floatingOrigin ? { worldOrigin: getCameraPosition(camera) } : {}),
    });

    // `x`/`y` are backing-store pixels. Scale them to CSS pixels by hand rather than passing
    // cssWidth/cssHeight, because the library throws on a canvas that has no layout size yet.
    const scaleX = canvas.clientWidth / backingWidth;
    const scaleY = canvas.clientHeight / backingHeight;

    return {
        x: projected.x * scaleX,
        y: projected.y * scaleY,
        // `offscreen` covers behind-camera, negative clip W, and NDC x/y outside [-1, 1].
        // It ignores the depth range, so points beyond the far plane still count as visible.
        // (`clipped` is not used: it includes the depth test.)
        visible: !projected.offscreen,
    };
}
