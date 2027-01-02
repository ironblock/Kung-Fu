import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** The picture of the world as it was at one instant. */
interface ViewSnapshot {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

/**
 * The library hands back shared cache buffers that are overwritten on the next call
 * (`getViewMatrix`, `getViewProjectionMatrix`), so every matrix kept across calls must be copied.
 */
function copyMat4(m: Mat4): Mat4 {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    return out as unknown as Mat4;
}

/** Floating-origin cameras (set by the scene) build their view matrix relative to the camera position. */
function isFloatingOrigin(camera: Camera): boolean {
    return !!(camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin;
}

/** Capture the camera's current view and projection, using the same aspect and viewport the renderer uses. */
function capture(camera: Camera, canvas: HTMLCanvasElement): ViewSnapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewProjection = copyMat4(getViewProjectionMatrix(camera, aspect));
    const view = copyMat4(getViewMatrix(camera));

    // Only the view-space translation is relative to the camera under floating origin; the
    // camera position is then the world point that maps to the origin of these matrices.
    let worldOrigin: Vec | undefined;
    if (isFloatingOrigin(camera)) {
        const w = camera.worldMatrix;
        worldOrigin = { x: w[12], y: w[13], z: w[14] };
    }

    // CSS size may be zero when the canvas is not laid out; the library then works in backing pixels.
    const hasCss = canvas.clientWidth > 0 && canvas.clientHeight > 0;
    return {
        view,
        viewProjection,
        options: {
            viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
            backingWidth,
            backingHeight,
            worldOrigin,
            cssWidth: hasCss ? canvas.clientWidth : undefined,
            cssHeight: hasCss ? canvas.clientHeight : undefined,
        },
    };
}

/**
 * Tracks how far the screen picture of a world point moves as the camera moves, turns or zooms.
 * The camera is captured on creation and on each `mark()`; `shift()` compares the projection of
 * `point` under that captured camera with its projection under the camera as it is now.
 * Results are in canvas CSS pixels, with `dx` to the right and `dy` down.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);
    return {
        mark() {
            marked = capture(camera, canvas);
        },
        shift(point) {
            const now = capture(camera, canvas);
            const before = projectWorldToScreen(point, marked.view, marked.viewProjection, marked.options);
            const after = projectWorldToScreen(point, now.view, now.viewProjection, now.options);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
