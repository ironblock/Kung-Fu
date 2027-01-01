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
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Points outside the picture
 *   keep their extrapolated position (past the edge), so they can drive an arrow.
 * - `visible`: the point is in front of the camera and inside the picture. Distance is
 *   not checked, so points beyond the far clipping plane can still be visible.
 *   A point behind the camera is never visible.
 *
 * Throws RangeError (from the library) if the canvas has no backing size or no CSS size.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    // The camera renders to the whole canvas, so the viewport is the full backing store
    // and the aspect is the backing aspect (as getEffectiveAspectRatio gives with no viewport).
    const aspect = backingWidth / backingHeight;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin, the matrices are camera-relative, so the library needs the
    // absolute camera position to rebase the point (see getViewMatrix).
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;

    const result = projectWorldToScreen(point, view, viewProjection, {
        viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
        worldOrigin: floatingOrigin ? getCameraPosition(camera) : undefined,
    });

    const inFront = !result.behindCamera;
    const inPicture =
        result.cssX >= 0 && result.cssX <= cssWidth &&
        result.cssY >= 0 && result.cssY <= cssHeight;

    return {
        x: result.cssX,
        y: result.cssY,
        visible: inFront && inPicture,
    };
}
