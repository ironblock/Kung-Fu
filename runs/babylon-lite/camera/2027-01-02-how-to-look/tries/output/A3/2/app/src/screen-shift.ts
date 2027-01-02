import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, PixelViewport, ScreenProjectionResult, Vec3 } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Floating-origin (LWR) cameras are flagged by the scene with this private field. It is not in the public `Camera` type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

/** A copy of everything needed to project a point the way the renderer did at one moment. */
interface ViewSnapshot {
    /** Copy of the view matrix. The library returns its cached array, which is overwritten on the next change. */
    view: Float64Array;
    /** Copy of the view-projection matrix, built with the same aspect ratio the renderer uses. */
    viewProjection: Float64Array;
    viewport: PixelViewport;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
    /** Set only for floating-origin cameras, whose matrices are relative to the camera position. */
    origin: Vec3 | undefined;
}

function createSnapshot(): ViewSnapshot {
    return {
        view: new Float64Array(16),
        viewProjection: new Float64Array(16),
        viewport: { x: 0, y: 0, width: 0, height: 0 },
        backingWidth: 0,
        backingHeight: 0,
        cssWidth: 0,
        cssHeight: 0,
        origin: undefined,
    };
}

function copyMat4(dst: Float64Array, src: ArrayLike<number>): void {
    for (let i = 0; i < 16; i++) dst[i] = src[i];
}

/**
 * The library's `Mat4` type is opaque and read-only, but its projection helpers only read elements by index.
 * Our private copies are plain Float64Arrays, so they are passed through this cast.
 */
function asMat4(a: Float64Array): Mat4 {
    return a as unknown as Mat4;
}

/** Capture the camera's current view as it will be drawn on the canvas, writing into `into`. */
function captureSnapshot(camera: Camera, canvas: HTMLCanvasElement, into: ViewSnapshot): void {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);

    // getViewProjectionMatrix refreshes the view cache as well, so both copies are current.
    copyMat4(into.viewProjection, getViewProjectionMatrix(camera, aspect));
    copyMat4(into.view, getViewMatrix(camera));

    into.viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    into.backingWidth = backingWidth;
    into.backingHeight = backingHeight;
    // CSS size is what the canvas occupies on the page. Fall back to the backing size if it has no layout yet.
    into.cssWidth = canvas.clientWidth || backingWidth;
    into.cssHeight = canvas.clientHeight || backingHeight;

    if ((camera as FloatingOriginCamera)._useFloatingOrigin) {
        const p = getCameraPosition(camera);
        into.origin = { x: p.x, y: p.y, z: p.z };
    } else {
        into.origin = undefined;
    }
}

function newResult(): ScreenProjectionResult {
    return { x: 0, y: 0, z: 0, cssX: 0, cssY: 0, clipW: 0, behindCamera: false, clipped: false, offscreen: false };
}

/** Project a world point into CSS pixels using one snapshot. Writes into `result` and returns it. */
function projectInto(point: Vec, snap: ViewSnapshot, result: ScreenProjectionResult): ScreenProjectionResult {
    return projectWorldToScreenToRef(
        point,
        asMat4(snap.view),
        asMat4(snap.viewProjection),
        {
            viewport: snap.viewport,
            backingWidth: snap.backingWidth,
            backingHeight: snap.backingHeight,
            worldOrigin: snap.origin,
            cssWidth: snap.cssWidth,
            cssHeight: snap.cssHeight,
        },
        result,
    );
}

/**
 * Track how far the on-canvas picture of a world point moves between the camera's view at the last
 * `mark()` and the camera as it is now. The camera is marked once when the tracker is created.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    const marked = createSnapshot();
    const current = createSnapshot();
    const resultA = newResult();
    const resultB = newResult();

    const mark = (): void => {
        captureSnapshot(camera, canvas, marked);
    };

    mark();

    return {
        mark,
        shift(point: Vec): { dx: number; dy: number } {
            captureSnapshot(camera, canvas, current);
            const before = projectInto(point, marked, resultA);
            const after = projectInto(point, current, resultB);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
