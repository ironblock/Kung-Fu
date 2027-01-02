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

/** Everything needed to place a world point on the canvas as it looked at one moment. */
interface Snapshot {
    /** Copy of the view-projection matrix (column-major, clip = vp * [x, y, z, 1]). */
    vp: Float64Array;
    /** Point is shifted by this before projecting (camera position under floating origin, else zero). */
    origin: Vec;
    /** Canvas size in CSS pixels, used to map NDC onto the canvas. */
    cssWidth: number;
    cssHeight: number;
}

/**
 * Tracks how far the on-screen picture of a world-space point moves as the camera
 * changes. `mark()` records the camera's current view and projection; `shift(p)`
 * reports the CSS-pixel displacement of `p` between that record and the camera now.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    // The library's getters return shared cache buffers that are overwritten on the
    // next change, so every snapshot copies the matrix rather than keeping a reference.
    const capture = (): Snapshot => {
        const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
        const src = getViewProjectionMatrix(camera, aspect);
        const vp = new Float64Array(16);
        for (let i = 0; i < 16; i++) vp[i] = src[i];

        // Under floating origin the library zeroes the view translation, so the matrix
        // expects points relative to the eye. The flag is internal, hence the cast.
        const floatingOrigin =
            (camera as unknown as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
        const origin: Vec = floatingOrigin
            ? (() => {
                  const c = getCameraPosition(camera);
                  return { x: c.x, y: c.y, z: c.z };
              })()
            : { x: 0, y: 0, z: 0 };

        return {
            vp,
            origin,
            cssWidth: canvas.clientWidth || canvas.width,
            cssHeight: canvas.clientHeight || canvas.height,
        };
    };

    let marked = capture();

    return {
        mark() {
            marked = capture();
        },
        shift(point) {
            const now = capture();
            const before = project(marked, point);
            const after = project(now, point);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}

/** Project a world point to CSS pixels (origin top-left, y down) using a snapshot. */
function project(s: Snapshot, p: Vec): { x: number; y: number } {
    const x = p.x - s.origin.x;
    const y = p.y - s.origin.y;
    const z = p.z - s.origin.z;
    const m = s.vp;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    return {
        x: (ndcX + 1) * 0.5 * s.cssWidth,
        y: (1 - ndcY) * 0.5 * s.cssHeight,
    };
}
