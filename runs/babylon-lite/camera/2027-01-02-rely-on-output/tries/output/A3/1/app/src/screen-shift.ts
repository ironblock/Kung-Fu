import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewProjectionMatrix,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A copy of the camera's view-projection at one moment, plus the eye position when the
 *  library's floating origin is active (its view matrix then has no translation). */
interface Snapshot {
    vp: Float64Array;
    eye: Vec | null;
}

/** The library sets this internal flag for floating-origin (LWR) cameras. Their view matrix
 *  drops the translation, so world points must be made eye-relative by hand. */
function usesFloatingOrigin(camera: Camera): boolean {
    return (camera as unknown as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

/** Read the camera's current view-projection. The library returns a buffer it reuses, so the
 *  values are copied. The aspect ratio matches what the renderer uses for this canvas. */
function takeSnapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    return {
        vp: Float64Array.from(getViewProjectionMatrix(camera, aspect)),
        eye: usesFloatingOrigin(camera) ? getCameraPosition(camera) : null,
    };
}

/** Project a world-space point to CSS pixels on the canvas (y down).
 *  Row-vector convention: clip = [p, 1] * VP. */
function toCanvasPixels(
    vp: ArrayLike<number>,
    eye: Vec | null,
    p: Vec,
    width: number,
    height: number,
): { x: number; y: number } {
    const x = p.x - (eye ? eye.x : 0);
    const y = p.y - (eye ? eye.y : 0);
    const z = p.z - (eye ? eye.z : 0);
    const cx = x * vp[0] + y * vp[4] + z * vp[8] + vp[12];
    const cy = x * vp[1] + y * vp[5] + z * vp[9] + vp[13];
    const cw = x * vp[3] + y * vp[7] + z * vp[11] + vp[15];
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    return {
        x: (ndcX * 0.5 + 0.5) * width,
        y: (0.5 - ndcY * 0.5) * height,
    };
}

/**
 * Tracks how far the on-screen picture of a world point moves between a mark and now.
 *
 * Both the marked and the current camera are mapped onto the canvas's current CSS size, so the
 * result is the difference between two positions on the same canvas. `dx` is right and `dy` is down.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked: Snapshot = takeSnapshot(camera, canvas);

    return {
        mark(): void {
            marked = takeSnapshot(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const now = takeSnapshot(camera, canvas);
            const width = canvas.clientWidth;
            const height = canvas.clientHeight;
            const before = toCanvasPixels(marked.vp, marked.eye, point, width, height);
            const after = toCanvasPixels(now.vp, now.eye, point, width, height);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
