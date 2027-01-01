import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to map a world point to CSS pixels for one camera state. */
interface Snapshot {
    /** Copies: the library returns cache objects that are overwritten in place. */
    view: Mat4;
    viewProjection: Mat4;
    /** World position that the matrices treat as zero (floating origin), or undefined. */
    origin: Vec | undefined;
    viewport: ReturnType<typeof resolveCameraViewport>;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

function copyMat(m: Mat4): Mat4 {
    return Float64Array.from(m) as unknown as Mat4;
}

function cssSize(canvas: HTMLCanvasElement): { cssWidth: number; cssHeight: number } {
    // Before layout, clientWidth/clientHeight are 0; the library rejects non-positive CSS sizes,
    // so fall back to the backing size (1 backing pixel = 1 CSS pixel).
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    return cw > 0 && ch > 0 ? { cssWidth: cw, cssHeight: ch } : { cssWidth: canvas.width, cssHeight: canvas.height };
}

function takeSnapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const W = canvas.width;
    const H = canvas.height;
    if (!(W > 0 && H > 0)) {
        throw new RangeError("trackScreenShift: canvas has no backing-store size");
    }
    const aspect = getEffectiveAspectRatio(camera, W, H);
    // Read the view first, then the view-projection; both are read-only caches that we copy.
    const view = copyMat(getViewMatrix(camera));
    const viewProjection = copyMat(getViewProjectionMatrix(camera, aspect));
    // Under floating origin the library zeroes the view translation, so the matrices are
    // relative to the camera position. The flag is internal; read it defensively.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const origin = floatingOrigin ? { ...getCameraPosition(camera) } : undefined;
    return {
        view,
        viewProjection,
        origin,
        viewport: resolveCameraViewport(camera, W, H),
        backingWidth: W,
        backingHeight: H,
        ...cssSize(canvas),
    };
}

function project(point: Vec, s: Snapshot, out: ScreenProjectionResult): ScreenProjectionResult {
    projectWorldToScreenToRef(
        point,
        s.view,
        s.viewProjection,
        {
            viewport: s.viewport,
            backingWidth: s.backingWidth,
            backingHeight: s.backingHeight,
            worldOrigin: s.origin,
            cssWidth: s.cssWidth,
            cssHeight: s.cssHeight,
        },
        out,
    );
    return out;
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = takeSnapshot(camera, canvas);
    const scratchA = newResult();
    const scratchB = newResult();

    return {
        mark() {
            marked = takeSnapshot(camera, canvas);
        },
        shift(point: Vec) {
            const now = takeSnapshot(camera, canvas);
            const before = project(point, marked, scratchA);
            const after = project(point, now, scratchB);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}

function newResult(): ScreenProjectionResult {
    return {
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
}
