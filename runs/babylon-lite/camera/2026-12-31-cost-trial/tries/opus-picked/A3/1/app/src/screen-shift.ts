import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewProjectionMatrix,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to project a world point the way the camera did at one moment. */
interface ViewSnapshot {
    /** Private copy of the view-projection matrix (the library's own is a reused cache). */
    vp: Float64Array;
    /** World position the matrices are relative to (non-zero only under floating origin). */
    ox: number;
    oy: number;
    oz: number;
    /** Active viewport in CSS pixels, relative to the canvas's top-left corner. */
    left: number;
    top: number;
    width: number;
    height: number;
}

function snapshot(camera: Camera, canvas: HTMLCanvasElement, out: ViewSnapshot): ViewSnapshot {
    // Same aspect the renderer uses: backing-store size times the camera's viewport ratio.
    const bw = canvas.width;
    const bh = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, bw, bh);

    // getViewProjectionMatrix returns the camera's cache object, which is overwritten in place
    // on the next change, so copy its values. Its cache key includes fov/near/far and ortho
    // bounds, not only the camera transform, so zooming via fov is picked up.
    out.vp.set(getViewProjectionMatrix(camera, aspect));

    // Under floating origin (large-world rendering) the view matrix has its translation
    // forced to zero, i.e. it works on camera-relative coordinates.
    if ((camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin) {
        const p = getCameraPosition(camera);
        out.ox = p.x;
        out.oy = p.y;
        out.oz = p.z;
    } else {
        out.ox = out.oy = out.oz = 0;
    }

    // Viewport in backing pixels, then scaled to CSS pixels.
    const vpPx = resolveCameraViewport(camera, bw, bh);
    const cssW = canvas.clientWidth || bw;
    const cssH = canvas.clientHeight || bh;
    const sx = cssW / bw;
    const sy = cssH / bh;
    out.left = vpPx.x * sx;
    out.top = vpPx.y * sy;
    out.width = vpPx.width * sx;
    out.height = vpPx.height * sy;
    return out;
}

function newSnapshot(): ViewSnapshot {
    return { vp: new Float64Array(16), ox: 0, oy: 0, oz: 0, left: 0, top: 0, width: 0, height: 0 };
}

/** Project `point` through `s` into CSS pixels (x right, y down), writing into `out`. */
function project(s: ViewSnapshot, point: Vec, out: { x: number; y: number }): void {
    const m = s.vp;
    const x = point.x - s.ox;
    const y = point.y - s.oy;
    const z = point.z - s.oz;
    const cx = x * m[0] + y * m[4] + z * m[8] + m[12];
    const cy = x * m[1] + y * m[5] + z * m[9] + m[13];
    const cw = x * m[3] + y * m[7] + z * m[11] + m[15];
    out.x = s.left + (cx / cw + 1) * 0.5 * s.width;
    out.y = s.top + (1 - cy / cw) * 0.5 * s.height;
}

/**
 * Track how far a world-space point's on-canvas image moves between the last `mark()` and now.
 * Results are in CSS pixels, `dx` to the right and `dy` downward.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    const marked = newSnapshot();
    const current = newSnapshot();
    const a = { x: 0, y: 0 };
    const b = { x: 0, y: 0 };

    const tracker: ShiftTracker = {
        mark() {
            snapshot(camera, canvas, marked);
        },
        shift(point) {
            snapshot(camera, canvas, current);
            project(marked, point, a);
            project(current, point, b);
            return { dx: b.x - a.x, dy: b.y - a.y };
        },
    };
    tracker.mark();
    return tracker;
}
