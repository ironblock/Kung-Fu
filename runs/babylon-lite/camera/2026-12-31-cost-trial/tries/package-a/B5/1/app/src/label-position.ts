import { getViewMatrix, getViewProjectionMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Screen position of a world-space point for an HTML overlay label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. Not clamped, so a point
 *   just off the edge gives a position past the edge (useful for edge arrows).
 * - `visible`: the point is in front of the camera and inside the picture. The far
 *   clipping distance is ignored, so distant points count as visible. Points behind
 *   the camera are never visible.
 *
 * The camera is assumed to render to the whole canvas.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    // Backing-store size drives the projection aspect ratio; CSS size drives the output.
    const aspect = canvas.width / canvas.height;
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);

    // With floating origin the view matrix has zero translation, so the point must be
    // made camera-relative first. Detect that from the public view matrix: a zero
    // translation column with a non-origin camera can only come from floating origin.
    const world = camera.worldMatrix;
    const floatingOrigin =
        view[12] === 0 && view[13] === 0 && view[14] === 0 &&
        (world[12] !== 0 || world[13] !== 0 || world[14] !== 0);
    const ox = floatingOrigin ? world[12] : 0;
    const oy = floatingOrigin ? world[13] : 0;
    const oz = floatingOrigin ? world[14] : 0;

    const x = point.x - ox;
    const y = point.y - oy;
    const z = point.z - oz;

    // Column-major matrices: transform a point by m as m*[x, y, z, 1].
    // viewZ is the view-space depth (positive in front of the camera).
    const viewZ = x * view[2] + y * view[6] + z * view[10] + view[14];
    const clipX = x * viewProjection[0] + y * viewProjection[4] + z * viewProjection[8] + viewProjection[12];
    const clipY = x * viewProjection[1] + y * viewProjection[5] + z * viewProjection[9] + viewProjection[13];
    const clipW = x * viewProjection[3] + y * viewProjection[7] + z * viewProjection[11] + viewProjection[15];

    // Do not use the full clip-space z: it is NaN for an infinite far plane, and the
    // far plane is not part of visibility.
    const invW = clipW !== 0 ? 1 / clipW : NaN;
    const ndcX = clipX * invW;
    const ndcY = clipY * invW;

    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    return {
        x: (ndcX + 1) * 0.5 * cssWidth,
        y: (1 - ndcY) * 0.5 * cssHeight,
        // Written as positive comparisons so NaN results are not visible.
        visible: viewZ > 0 && Math.abs(ndcX) <= 1 && Math.abs(ndcY) <= 1,
    };
}
