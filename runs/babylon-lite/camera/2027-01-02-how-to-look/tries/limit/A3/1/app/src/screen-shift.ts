import { getCameraPosition, getViewProjectionMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A view-projection matrix frozen at mark time, plus the world origin it is relative to. */
interface Snapshot {
    /** Column-major copy; the library's own matrix buffers are reused and would change underneath us. */
    vp: Float64Array;
    /**
     * Floating-origin (LWR) cameras get a view matrix with zero translation, so the matrix is
     * relative to the camera position rather than to the world origin. `null` means absolute.
     */
    origin: Vec | null;
}

/** Camera flag the scene sets in floating-origin mode. It is not part of the public `Camera` type. */
function floatingOriginOf(camera: Camera): Vec | null {
    const flagged = camera as Camera & { _useFloatingOrigin?: boolean };
    return flagged._useFloatingOrigin ? getCameraPosition(camera) : null;
}

/** Aspect ratio used by the canvas render target. The camera draws to the whole backing store. */
function aspectOf(canvas: HTMLCanvasElement): number {
    return canvas.width / canvas.height;
}

function snapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const live = getViewProjectionMatrix(camera, aspectOf(canvas));
    const vp = new Float64Array(16);
    for (let i = 0; i < 16; i++) vp[i] = live[i];
    return { vp, origin: floatingOriginOf(camera) };
}

/** Project a world point to normalized device coordinates (x right, y up) with the given matrix. */
function toNdc(vp: ArrayLike<number>, origin: Vec | null, p: Vec): { x: number; y: number } {
    const x = p.x - (origin?.x ?? 0);
    const y = p.y - (origin?.y ?? 0);
    const z = p.z - (origin?.z ?? 0);
    const clipX = x * vp[0] + y * vp[4] + z * vp[8] + vp[12];
    const clipY = x * vp[1] + y * vp[5] + z * vp[9] + vp[13];
    const clipW = x * vp[3] + y * vp[7] + z * vp[11] + vp[15];
    return { x: clipX / clipW, y: clipY / clipW };
}

/**
 * Track how far the on-screen picture of a world point moves as the camera changes.
 * The camera is marked once on creation; call `mark()` to reset the reference view.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = snapshot(camera, canvas);

    return {
        mark(): void {
            marked = snapshot(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const now = snapshot(camera, canvas);
            const before = toNdc(marked.vp, marked.origin, point);
            const after = toNdc(now.vp, now.origin, point);

            // Both positions are converted with the current CSS size, so the result is
            // the camera-driven movement in CSS pixels.
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            return {
                dx: ((after.x - before.x) * w) / 2,
                dy: ((before.y - after.y) * h) / 2,
            };
        },
    };
}
