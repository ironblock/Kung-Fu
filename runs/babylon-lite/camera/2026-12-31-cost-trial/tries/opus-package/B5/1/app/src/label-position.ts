import {
    getEffectiveAspectRatio,
    getProjectionMatrix,
    getViewMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

// Scratch state reused across calls so projecting many labels per frame does not allocate.
const view = new Float64Array(16);
const viewProjection = new Float64Array(16);
const origin = { x: 0, y: 0, z: 0 };
const options: ScreenProjectionOptions = {
    viewport: { x: 0, y: 0, width: 1, height: 1 },
    backingWidth: 1,
    backingHeight: 1,
    worldOrigin: origin,
};
const result: ScreenProjectionResult = {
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
 * Where a world-space point appears on the canvas, in CSS pixels from the canvas's top-left corner.
 *
 * `visible` is true when the point is in front of the camera and inside the picture. Depth is ignored,
 * so points beyond the camera's far plane (or nearer than its near plane) still count as visible.
 * Off-picture points in front of the camera keep their extrapolated `x`/`y` past the edge.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    if (!(backingWidth > 0 && backingHeight > 0)) return { x: NaN, y: NaN, visible: false };

    // Rendering uses the backing-store size; labels use the canvas's laid-out CSS size.
    // Without layout (e.g. not in the DOM yet) CSS and backing pixels are treated as the same.
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const hasCssSize = cssWidth > 0 && cssHeight > 0;

    // Camera-relative view matrix: same rotation as the renderer, translation removed, with the camera's
    // world position passed as `worldOrigin`. This is correct whether or not the scene uses floating
    // origin (which zeroes the library's view translation) and keeps precision for far-away points.
    const w = camera.worldMatrix;
    origin.x = w[12];
    origin.y = w[13];
    origin.z = w[14];
    const v = getViewMatrix(camera);
    for (let i = 0; i < 12; i++) view[i] = v[i];
    view[12] = 0;
    view[13] = 0;
    view[14] = 0;
    view[15] = 1;

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const p = getProjectionMatrix(camera, aspect);
    // viewProjection = projection * view (column-major).
    for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
            viewProjection[c * 4 + r] =
                p[r] * view[c * 4] + p[4 + r] * view[c * 4 + 1] + p[8 + r] * view[c * 4 + 2] + p[12 + r] * view[c * 4 + 3];
        }
    }

    options.viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    options.backingWidth = backingWidth;
    options.backingHeight = backingHeight;
    options.cssWidth = hasCssSize ? cssWidth : undefined;
    options.cssHeight = hasCssSize ? cssHeight : undefined;

    projectWorldToScreenToRef(point, view as unknown as Mat4, viewProjection as unknown as Mat4, options, result);

    // `offscreen` covers behind-camera, negative clip W and outside the 2D rectangle, but not depth.
    // (`clipped` would also reject points past the far plane, which must stay visible here.)
    return { x: result.cssX, y: result.cssY, visible: !result.offscreen };
}
