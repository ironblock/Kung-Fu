import { getViewProjectionMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface ShiftTracker { mark(): void; shift(point: Vec): { dx: number; dy: number } }

/** A frozen copy of the camera's state at the moment of a mark. */
interface Snapshot {
    /** Copy of the view-projection matrix (the library's cache array is overwritten on change). */
    vp: Float64Array;
    /** Point subtracted before projecting (camera position under floating origin, else zero). */
    origin: Vec;
    cssWidth: number;
    cssHeight: number;
}

const NO_ORIGIN: Vec = { x: 0, y: 0, z: 0 };

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    /** Under floating origin the library's view matrix has no translation, so world points must be
     *  made camera-relative first. Otherwise the view matrix already contains the translation. */
    function originOf(): Vec {
        if ((camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin !== true) return NO_ORIGIN;
        const w = camera.worldMatrix;
        return { x: w[12], y: w[13], z: w[14] };
    }

    /** Backing-buffer aspect, which is what the renderer passes to the projection. */
    function viewProjection(): ArrayLike<number> {
        return getViewProjectionMatrix(camera, canvas.width / canvas.height);
    }

    function takeSnapshot(): Snapshot {
        const live = viewProjection();
        const vp = new Float64Array(16);
        for (let i = 0; i < 16; i++) vp[i] = live[i];
        return {
            vp,
            origin: originOf(),
            cssWidth: canvas.clientWidth || canvas.width,
            cssHeight: canvas.clientHeight || canvas.height,
        };
    }

    /** Project a world point to CSS pixels (y down) through a column-major view-projection matrix. */
    function project(vp: ArrayLike<number>, origin: Vec, p: Vec, cssWidth: number, cssHeight: number): { x: number; y: number } {
        const x = p.x - origin.x;
        const y = p.y - origin.y;
        const z = p.z - origin.z;
        const clipX = x * vp[0] + y * vp[4] + z * vp[8] + vp[12];
        const clipY = x * vp[1] + y * vp[5] + z * vp[9] + vp[13];
        const clipW = x * vp[3] + y * vp[7] + z * vp[11] + vp[15];
        const ndcX = clipX / clipW;
        const ndcY = clipY / clipW;
        return {
            x: (ndcX + 1) * 0.5 * cssWidth,
            y: (1 - ndcY) * 0.5 * cssHeight,
        };
    }

    let snap: Snapshot = takeSnapshot();

    return {
        mark() {
            snap = takeSnapshot();
        },
        shift(point: Vec) {
            const now = project(viewProjection(), originOf(), point, canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
            const then = project(snap.vp, snap.origin, point, snap.cssWidth, snap.cssHeight);
            return { dx: now.x - then.x, dy: now.y - then.y };
        },
    };
}
