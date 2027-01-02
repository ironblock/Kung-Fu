import type { Camera, Mat4, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";
import { getViewMatrix, getViewProjectionMatrix, projectWorldToScreenToRef } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/**
 * Everything needed to place a world point on the canvas, copied at one instant.
 *
 * The library returns its view and view-projection matrices in cache arrays that are overwritten
 * on the next call, so they are copied here rather than kept by reference.
 */
interface ViewSnapshot {
    readonly view: Float64Array;
    readonly viewProjection: Float64Array;
    /** World-space point that the matrices treat as zero (the camera position under floating origin). */
    readonly origin: Vec;
    /** Projection options: full-canvas viewport in backing pixels, and the origin above. */
    readonly options: ScreenProjectionOptions;
    /** Multipliers that turn backing pixels into CSS pixels. */
    cssPerBackingX: number;
    cssPerBackingY: number;
}

/** The library types matrices as `Mat4`, a structural 16-entry array. Typed arrays hold the same entries. */
function asMat4(a: Float64Array): Mat4 {
    return a as unknown as Mat4;
}

/** Floating-origin cameras keep the view translation at zero, so their matrices are relative to the camera. */
function usesFloatingOrigin(camera: Camera): boolean {
    return (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

function createSnapshot(): ViewSnapshot {
    const origin = { x: 0, y: 0, z: 0 };
    return {
        view: new Float64Array(16),
        viewProjection: new Float64Array(16),
        origin,
        options: {
            viewport: { x: 0, y: 0, width: 1, height: 1 },
            backingWidth: 1,
            backingHeight: 1,
            worldOrigin: origin,
        },
        cssPerBackingX: 1,
        cssPerBackingY: 1,
    };
}

function captureSnapshot(camera: Camera, canvas: HTMLCanvasElement, s: ViewSnapshot): void {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // The camera fills the whole canvas, so its aspect ratio is the canvas backing-store ratio.
    // Reading the matrices now (not only at mark time) picks up fov, near/far and pose changes.
    s.view.set(getViewMatrix(camera));
    s.viewProjection.set(getViewProjectionMatrix(camera, backingWidth / backingHeight));

    if (usesFloatingOrigin(camera)) {
        const w = camera.worldMatrix;
        s.origin.x = w[12];
        s.origin.y = w[13];
        s.origin.z = w[14];
    } else {
        s.origin.x = 0;
        s.origin.y = 0;
        s.origin.z = 0;
    }

    s.options.viewport.width = backingWidth;
    s.options.viewport.height = backingHeight;
    s.options.backingWidth = backingWidth;
    s.options.backingHeight = backingHeight;

    // CSS pixels come from the layout box. If the canvas is not laid out, fall back to backing pixels.
    s.cssPerBackingX = canvas.clientWidth > 0 ? canvas.clientWidth / backingWidth : 1;
    s.cssPerBackingY = canvas.clientHeight > 0 ? canvas.clientHeight / backingHeight : 1;
}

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

/** Write where `point` lands on the canvas under snapshot `s`, in CSS pixels, y down. */
function projectToCss(point: Vec, s: ViewSnapshot, out: { x: number; y: number }): void {
    projectWorldToScreenToRef(point, asMat4(s.view), asMat4(s.viewProjection), s.options, scratch);
    out.x = scratch.x * s.cssPerBackingX;
    out.y = scratch.y * s.cssPerBackingY;
}

/**
 * Track how far the on-screen picture of a world point moves as the camera changes.
 *
 * The camera is marked when the tracker is created. `mark()` marks it again. `shift(point)` projects
 * `point` with the marked camera and with the camera as it is now, and returns the difference in CSS
 * pixels (`dx` right, `dy` down).
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    const marked = createSnapshot();
    const current = createSnapshot();
    const fromMark = { x: 0, y: 0 };
    const fromNow = { x: 0, y: 0 };

    const tracker: ShiftTracker = {
        mark() {
            captureSnapshot(camera, canvas, marked);
        },
        shift(point) {
            captureSnapshot(camera, canvas, current);
            projectToCss(point, marked, fromMark);
            projectToCss(point, current, fromNow);
            return { dx: fromNow.x - fromMark.x, dy: fromNow.y - fromMark.y };
        },
    };

    tracker.mark();
    return tracker;
}
