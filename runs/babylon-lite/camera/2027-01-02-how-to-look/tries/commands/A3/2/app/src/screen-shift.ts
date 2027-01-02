import {
    getEffectiveAspectRatio,
    getViewProjectionMatrix,
    type Camera,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** The camera's state at one moment.
 *
 *  `vp` is a private copy: the library's getters return shared cache buffers that are
 *  overwritten in place when the camera changes, so a reference would silently track the
 *  present instead of the mark.
 *
 *  `ox/oy/oz` is the rebase origin the matrix was built around. Under floating origin the
 *  library zeroes the view translation, so the matrix expects points relative to the camera
 *  position; otherwise the origin is the world origin. */
interface Snapshot {
    vp: Float64Array;
    ox: number;
    oy: number;
    oz: number;
    cssWidth: number;
    cssHeight: number;
}

type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    // Same aspect the renderer uses (backing-store size), so the projection matches the picture.
    const take = (): Snapshot => {
        const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
        const src = getViewProjectionMatrix(camera, aspect);
        const vp = new Float64Array(16);
        for (let i = 0; i < 16; i++) vp[i] = src[i];
        let ox = 0;
        let oy = 0;
        let oz = 0;
        if ((camera as FloatingOriginCamera)._useFloatingOrigin) {
            const w = camera.worldMatrix;
            ox = w[12];
            oy = w[13];
            oz = w[14];
        }
        return {
            vp,
            ox,
            oy,
            oz,
            cssWidth: canvas.clientWidth,
            cssHeight: canvas.clientHeight,
        };
    };

    // Picture position of a world point on the canvas, in CSS pixels (y down), using the
    // snapshot's own matrix and its own canvas CSS size.
    const toCss = (s: Snapshot, p: Vec): { x: number; y: number } => {
        const m = s.vp;
        const x = p.x - s.ox;
        const y = p.y - s.oy;
        const z = p.z - s.oz;
        const w = x * m[3] + y * m[7] + z * m[11] + m[15];
        const ndcX = (x * m[0] + y * m[4] + z * m[8] + m[12]) / w;
        const ndcY = (x * m[1] + y * m[5] + z * m[9] + m[13]) / w;
        return {
            x: (ndcX + 1) * 0.5 * s.cssWidth,
            y: (1 - ndcY) * 0.5 * s.cssHeight,
        };
    };

    let last: Snapshot = take();

    return {
        mark(): void {
            last = take();
        },
        shift(point: Vec): { dx: number; dy: number } {
            const now = take();
            const before = toCss(last, point);
            const after = toCss(now, point);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
