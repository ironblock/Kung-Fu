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

/** Everything needed to place a world point on the canvas as the camera was at one instant. */
interface Snapshot {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

/** Copy a camera matrix. The library returns its own cached buffers, which are overwritten
 *  on the next camera update, so a snapshot must hold its own copy. */
function copyMat(m: Mat4): Mat4 {
    return Float64Array.from({ length: 16 }, (_, i) => m[i]) as unknown as Mat4;
}

/** The library's view matrix drops the camera translation under floating origin (the frame is
 *  then relative to the camera position). That flag is not in the public typings. */
function usesFloatingOrigin(camera: Camera): boolean {
    return (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

/** CSS size of the canvas. Falls back to the backing size when the canvas has no layout box. */
function cssSize(canvas: HTMLCanvasElement): { width: number; height: number } {
    const rect = canvas.getBoundingClientRect();
    const dpr = globalThis.devicePixelRatio || 1;
    return {
        width: rect.width > 0 ? rect.width : canvas.width / dpr,
        height: rect.height > 0 ? rect.height : canvas.height / dpr,
    };
}

function capture(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const view = copyMat(getViewMatrix(camera));
    const viewProjection = copyMat(getViewProjectionMatrix(camera, aspect));

    let worldOrigin: Vec | undefined;
    if (usesFloatingOrigin(camera)) {
        const w = camera.worldMatrix;
        worldOrigin = { x: w[12], y: w[13], z: w[14] };
    }

    const css = cssSize(canvas);
    return {
        view,
        viewProjection,
        options: {
            viewport: { x: viewport.x, y: viewport.y, width: viewport.width, height: viewport.height },
            backingWidth,
            backingHeight,
            cssWidth: css.width,
            cssHeight: css.height,
            worldOrigin,
        },
    };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);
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

    /** Canvas CSS position of `point` under the given snapshot. */
    const project = (snap: Snapshot, point: Vec): { x: number; y: number } => {
        projectWorldToScreenToRef(point, snap.view, snap.viewProjection, snap.options, scratch);
        return { x: scratch.cssX, y: scratch.cssY };
    };

    return {
        mark(): void {
            marked = capture(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = project(marked, point);
            const after = project(capture(camera, canvas), point);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
