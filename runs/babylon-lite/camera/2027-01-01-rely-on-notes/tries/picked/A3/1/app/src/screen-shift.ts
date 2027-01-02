import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
type Matrix = ReturnType<typeof getViewMatrix>;
type PixelViewport = ReturnType<typeof resolveCameraViewport>;

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A camera's projection state, copied out of the library's cache buffers. */
interface Snapshot {
    view: Matrix;
    viewProjection: Matrix;
    /** Eye position when the camera uses floating origin; undefined for absolute-world matrices. */
    worldOrigin: Vec | undefined;
    viewport: PixelViewport;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

/** Camera with the library's floating-origin flag (set by the scene; not in the public typings). */
type CameraWithFloatingOrigin = Camera & { _useFloatingOrigin?: boolean };

/**
 * Read the camera's current projection state. The returned matrices are the
 * camera's own cache buffers, overwritten on the next change, so callers
 * that keep them must copy them.
 */
function readState(camera: Camera, canvas: HTMLCanvasElement) {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const view = getViewMatrix(camera);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    // Canvas that has not been laid out reports 0 CSS size; fall back to backing size (scale 1).
    const cssWidth = canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth;
    const cssHeight = canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight;
    const floatingOrigin = (camera as CameraWithFloatingOrigin)._useFloatingOrigin === true;
    return {
        view,
        viewProjection,
        worldOrigin: floatingOrigin ? getCameraPosition(camera) : undefined,
        viewport,
        backingWidth,
        backingHeight,
        cssWidth,
        cssHeight,
    };
}

function copySnapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const s = readState(camera, canvas);
    return {
        ...s,
        view: s.view.slice() as Matrix,
        viewProjection: s.viewProjection.slice() as Matrix,
    };
}

function projectCss(
    point: Vec,
    view: Matrix,
    viewProjection: Matrix,
    state: Omit<Snapshot, "view" | "viewProjection">,
    result: ScreenProjectionResult,
): ScreenProjectionResult {
    return projectWorldToScreenToRef(point, view, viewProjection, {
        viewport: state.viewport,
        backingWidth: state.backingWidth,
        backingHeight: state.backingHeight,
        cssWidth: state.cssWidth,
        cssHeight: state.cssHeight,
        worldOrigin: state.worldOrigin,
    }, result);
}

const scratch: ScreenProjectionResult = {
    x: 0, y: 0, z: 0, cssX: 0, cssY: 0, clipW: 0, behindCamera: false, clipped: false, offscreen: false,
};

/**
 * Track how far the on-canvas picture of world points moves as the camera changes.
 * The camera is marked once on creation; call `mark()` to re-mark. `shift(point)`
 * returns the CSS-pixel change (dx right, dy down) of the point's projected position
 * from the last mark to the camera's current state.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked: Snapshot = copySnapshot(camera, canvas);

    return {
        mark(): void {
            marked = copySnapshot(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = projectCss(point, marked.view, marked.viewProjection, marked, scratch);
            const beforeX = before.cssX;
            const beforeY = before.cssY;
            const now = readState(camera, canvas);
            const after = projectCss(point, now.view, now.viewProjection, now, scratch);
            return { dx: after.cssX - beforeX, dy: after.cssY - beforeY };
        },
    };
}
