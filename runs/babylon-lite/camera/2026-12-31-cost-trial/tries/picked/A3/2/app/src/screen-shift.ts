import { getCameraPosition, getViewProjectionMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    /** Remember the camera's view as it is right now. */
    mark(): void;
    /** How far the picture of a world-space point moved on the canvas since the last mark, in CSS pixels. */
    shift(point: Vec): { dx: number; dy: number };
}

/**
 * The camera's view-projection state at one moment, copied out of the library.
 *
 * The library's matrix getters return the camera's own cache buffers, which are overwritten
 * in place on the next change, so the values must be copied to be kept.
 *
 * `ox/oy/oz` is the world point the matrix is relative to. It is zero normally. Under
 * floating origin the library zeroes the view translation and expects points rebased on the
 * camera position, so the origin is the camera position at that moment.
 */
interface Snapshot {
    vp: Float64Array;
    ox: number;
    oy: number;
    oz: number;
}

/** `_useFloatingOrigin` is set by the library's scene code; it is not part of the public type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean | null };

function takeSnapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    // The renderer projects with the backing-store aspect ratio (canvas.width / canvas.height).
    const vp = Float64Array.from(getViewProjectionMatrix(camera, canvas.width / canvas.height));
    const origin = (camera as FloatingOriginCamera)._useFloatingOrigin ? getCameraPosition(camera) : { x: 0, y: 0, z: 0 };
    return { vp, ox: origin.x, oy: origin.y, oz: origin.z };
}

/** Normalized device coordinates of a world point under a snapshot (x right, y up, both in [-1, 1] when on screen). */
function toNdc(snap: Snapshot, point: Vec): { x: number; y: number } {
    const x = point.x - snap.ox;
    const y = point.y - snap.oy;
    const z = point.z - snap.oz;
    // Column-major matrix: element (row r, column c) is at index c * 4 + r.
    const v = snap.vp;
    const clipX = x * v[0] + y * v[4] + z * v[8] + v[12];
    const clipY = x * v[1] + y * v[5] + z * v[9] + v[13];
    const clipW = x * v[3] + y * v[7] + z * v[11] + v[15];
    return { x: clipX / clipW, y: clipY / clipW };
}

/** CSS size of the canvas. Falls back to the backing size when the canvas has not been laid out. */
function cssSize(canvas: HTMLCanvasElement): { width: number; height: number } {
    return {
        width: canvas.clientWidth > 0 ? canvas.clientWidth : canvas.width,
        height: canvas.clientHeight > 0 ? canvas.clientHeight : canvas.height,
    };
}

/**
 * Track how far world points move on the canvas as the camera changes.
 *
 * The camera is marked once on creation. Call `mark()` to set a new reference view.
 * `shift(point)` projects `point` through the reference view and through the camera's current
 * view, and returns the difference in CSS pixels (dx right, dy down). Both projections use the
 * CSS size of the canvas at the time of the call, so the result is the camera's effect in
 * the canvas as it is now.
 *
 * The camera is assumed to render to the whole canvas, as the library's default viewport does.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = takeSnapshot(camera, canvas);

    return {
        mark(): void {
            marked = takeSnapshot(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const current = takeSnapshot(camera, canvas);
            const before = toNdc(marked, point);
            const after = toNdc(current, point);
            const size = cssSize(canvas);
            // NDC spans 2 units across the CSS box: cssX = (ndcX + 1) / 2 * width, cssY = (1 - ndcY) / 2 * height.
            return {
                dx: ((after.x - before.x) * size.width) / 2,
                dy: (-(after.y - before.y) * size.height) / 2,
            };
        },
    };
}
