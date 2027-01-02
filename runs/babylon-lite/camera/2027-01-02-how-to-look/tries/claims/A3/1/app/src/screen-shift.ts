import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
    type Camera,
    type Mat4,
    type PixelViewport,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to re-project a point as the camera was at capture time. */
interface Snapshot {
    view: Float64Array;
    viewProjection: Float64Array;
    viewport: PixelViewport;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

/**
 * The camera's matrix getters return a cache object that is overwritten in place on
 * the next getter call after a pose/lens change. Copy the values out immediately.
 */
function copyMat(m: Mat4): Float64Array {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    return out;
}

function capture(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // Fall back to the backing size if the canvas has no layout box yet.
    const cssWidth = canvas.clientWidth || backingWidth;
    const cssHeight = canvas.clientHeight || backingHeight;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);

    // Read the view-projection first, then the view, copying each right after reading it.
    const viewProjection = copyMat(getViewProjectionMatrix(camera, aspect));
    const view = copyMat(getViewMatrix(camera));

    return {
        view,
        viewProjection,
        viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    };
}

function projectWith(snap: Snapshot, point: Vec): ScreenProjectionResult {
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
    projectWorldToScreenToRef(
        point,
        snap.view as unknown as Mat4,
        snap.viewProjection as unknown as Mat4,
        {
            viewport: snap.viewport,
            backingWidth: snap.backingWidth,
            backingHeight: snap.backingHeight,
            cssWidth: snap.cssWidth,
            cssHeight: snap.cssHeight,
        },
        result,
    );
    return result;
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked: Snapshot = capture(camera, canvas);

    return {
        mark(): void {
            marked = capture(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = projectWith(marked, point);
            const now = projectWith(capture(camera, canvas), point);
            return { dx: now.cssX - before.cssX, dy: now.cssY - before.cssY };
        },
    };
}
