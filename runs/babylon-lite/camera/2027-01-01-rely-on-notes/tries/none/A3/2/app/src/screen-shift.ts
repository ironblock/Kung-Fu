import {
    getEffectiveAspectRatio,
    getProjectionMatrix,
    getViewMatrix,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** The camera state needed to project a world point onto the canvas. */
interface Pose {
    /** Rotation part of the view matrix, column-major 3x3: eye = R * (p - c). */
    readonly rot: Float64Array;
    /** Camera world position (absolute, not rebased). */
    readonly cx: number;
    readonly cy: number;
    readonly cz: number;
    /** Projection matrix, column-major 4x4, copied out of the library cache. */
    readonly proj: Float64Array;
    /** Canvas size in CSS pixels at capture time. */
    readonly cssW: number;
    readonly cssH: number;
}

function capture(camera: Camera, canvas: HTMLCanvasElement): Pose {
    // The view and projection getters return cached arrays that the library
    // rewrites in place, so copy what we need now.
    const view = getViewMatrix(camera);
    const proj = getProjectionMatrix(
        camera,
        getEffectiveAspectRatio(camera, canvas.width, canvas.height),
    );
    const w = camera.worldMatrix;

    // View rotation columns live at view[0..2], view[4..6], view[8..10].
    // Copying them into rot[0..8] keeps the same column-major layout.
    // The view translation column is not used: it is zeroed under floating
    // origin, so we subtract the camera position ourselves instead.
    const rot = new Float64Array(9);
    for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 3; row++) {
            rot[col * 3 + row] = view[col * 4 + row];
        }
    }

    const p = new Float64Array(16);
    for (let i = 0; i < 16; i++) p[i] = proj[i];

    return {
        rot,
        cx: w[12],
        cy: w[13],
        cz: w[14],
        proj: p,
        cssW: canvas.clientWidth,
        cssH: canvas.clientHeight,
    };
}

/** Project a world point to CSS pixels (y down) under a captured pose. */
function toScreen(point: Vec, pose: Pose): { x: number; y: number } {
    const dx = point.x - pose.cx;
    const dy = point.y - pose.cy;
    const dz = point.z - pose.cz;
    const r = pose.rot;

    const ex = r[0] * dx + r[3] * dy + r[6] * dz;
    const ey = r[1] * dx + r[4] * dy + r[7] * dz;
    const ez = r[2] * dx + r[5] * dy + r[8] * dz;

    const P = pose.proj;
    const clipX = P[0] * ex + P[4] * ey + P[8] * ez + P[12];
    const clipY = P[1] * ex + P[5] * ey + P[9] * ez + P[13];
    const clipW = P[3] * ex + P[7] * ey + P[11] * ez + P[15];

    const ndcX = clipX / clipW;
    const ndcY = clipY / clipW;
    return {
        x: (ndcX + 1) * 0.5 * pose.cssW,
        y: (1 - ndcY) * 0.5 * pose.cssH,
    };
}

/**
 * Tracks how far the on-screen picture of a world point moves as the camera
 * changes. `mark()` records the camera now; `shift(p)` returns the movement of
 * p's picture since the last mark, in CSS pixels (dx right, dy down).
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);
    return {
        mark() {
            marked = capture(camera, canvas);
        },
        shift(point: Vec) {
            const now = capture(camera, canvas);
            const before = toScreen(point, marked);
            const after = toScreen(point, now);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
