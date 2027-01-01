import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A frozen copy of everything needed to project a point the way one camera pose drew it. */
interface ViewSnapshot {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

/**
 * Capture the camera's current view.
 *
 * `getViewMatrix` / `getViewProjectionMatrix` return the camera's own cache buffers, which
 * the library rewrites in place the next time the camera (or its fov / near / far / ortho
 * bounds) changes — so they must be copied, not kept by reference.
 */
function snapshot(camera: Camera, canvas: HTMLCanvasElement): ViewSnapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // CSS size of the canvas; fall back to the backing size if it has not been laid out.
    const cssWidth = canvas.clientWidth || backingWidth;
    const cssHeight = canvas.clientHeight || backingHeight;

    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = Float64Array.from(getViewMatrix(camera)) as unknown as Mat4;
    const viewProjection = Float64Array.from(getViewProjectionMatrix(camera, aspect)) as unknown as Mat4;

    const options: ScreenProjectionOptions = {
        viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    };
    // Under a floating origin (large-world rendering) the view matrix is camera-relative:
    // its origin stands for the camera's world position.
    if ((camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin) {
        const w = camera.worldMatrix;
        options.worldOrigin = { x: w[12], y: w[13], z: w[14] };
    }
    return { view, viewProjection, options };
}

function newResult(): ScreenProjectionResult {
    return { x: 0, y: 0, z: 0, cssX: 0, cssY: 0, clipW: 0, behindCamera: false, clipped: false, offscreen: false };
}

/**
 * Track how far world-space points move on the canvas (in CSS pixels, +x right, +y down)
 * between the last `mark()` and the camera's current state. Marks once on creation.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = snapshot(camera, canvas);
    const before = newResult();
    const after = newResult();

    return {
        mark(): void {
            marked = snapshot(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const now = snapshot(camera, canvas);
            projectWorldToScreenToRef(point, marked.view, marked.viewProjection, marked.options, before);
            projectWorldToScreenToRef(point, now.view, now.viewProjection, now.options, after);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
