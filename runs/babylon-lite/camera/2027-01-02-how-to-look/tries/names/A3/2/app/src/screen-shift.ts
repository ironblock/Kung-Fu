import { getViewMatrix, getViewProjectionMatrix, projectWorldToScreen } from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/**
 * Everything needed to project a world point as the camera sees it at one moment.
 * The matrices are copies: the library's getters return shared cache buffers that
 * are overwritten in place when the camera changes.
 */
interface ViewSnapshot {
    view: Float64Array;
    viewProjection: Float64Array;
    /** Absolute camera position when the camera uses floating origin, else undefined. */
    origin: Vec | undefined;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

/** `_useFloatingOrigin` is internal to the library; read it through this shape. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

function copyMat4(m: Mat4): Float64Array {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    return out;
}

function capture(camera: Camera, canvas: HTMLCanvasElement): ViewSnapshot {
    // The camera renders to the whole canvas, so the aspect ratio is the canvas's own.
    const aspect = canvas.width / canvas.height;
    const w = camera.worldMatrix;
    const origin = (camera as FloatingOriginCamera)._useFloatingOrigin
        ? { x: w[12], y: w[13], z: w[14] }
        : undefined;
    return {
        view: copyMat4(getViewMatrix(camera)),
        viewProjection: copyMat4(getViewProjectionMatrix(camera, aspect)),
        origin,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        // Fall back to backing pixels divided by the device pixel ratio if the canvas has no layout.
        cssWidth: canvas.clientWidth || canvas.width / (window.devicePixelRatio || 1),
        cssHeight: canvas.clientHeight || canvas.height / (window.devicePixelRatio || 1),
    };
}

function project(s: ViewSnapshot, point: Vec) {
    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: s.backingWidth, height: s.backingHeight },
        backingWidth: s.backingWidth,
        backingHeight: s.backingHeight,
        worldOrigin: s.origin,
        cssWidth: s.cssWidth,
        cssHeight: s.cssHeight,
    };
    return projectWorldToScreen(
        point,
        s.view as unknown as Mat4,
        s.viewProjection as unknown as Mat4,
        options,
    );
}

/**
 * Tracks how far the on-screen picture of a world point moves as the camera changes.
 * `mark()` snapshots the camera; `shift(point)` compares the point's CSS-pixel position
 * under the marked snapshot with its position under the camera's current state.
 * Points behind the camera or off-screen are not clamped, so their values are extrapolated.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);
    return {
        mark() {
            marked = capture(camera, canvas);
        },
        shift(point) {
            const before = project(marked, point);
            const now = project(capture(camera, canvas), point);
            return { dx: now.cssX - before.cssX, dy: now.cssY - before.cssY };
        },
    };
}
