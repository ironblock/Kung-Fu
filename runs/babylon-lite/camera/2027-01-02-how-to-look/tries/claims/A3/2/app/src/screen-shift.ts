import type { Camera } from "@babylonjs/lite";
import { getViewProjectionMatrix } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

interface Snapshot {
    // Copied values, never the camera's cache object: the getters overwrite
    // that object in place on the next call after a pose/fov/plane/aspect change.
    readonly viewProjection: Float64Array; // column-major, 16 elements
    readonly width: number; // canvas CSS width at capture time
    readonly height: number; // canvas CSS height at capture time
}

function capture(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    // The camera renders to the whole canvas, so its aspect is the canvas aspect.
    const m = getViewProjectionMatrix(camera, width / height);
    const viewProjection = new Float64Array(16);
    for (let i = 0; i < 16; i++) {
        viewProjection[i] = m[i];
    }
    return { viewProjection, width, height };
}

// Column-major: element (row r, column c) lives at index c * 4 + r.
function project(
    vp: Float64Array,
    p: Vec,
    width: number,
    height: number,
): { x: number; y: number } {
    const clipX = vp[0] * p.x + vp[4] * p.y + vp[8] * p.z + vp[12];
    const clipY = vp[1] * p.x + vp[5] * p.y + vp[9] * p.z + vp[13];
    const clipW = vp[3] * p.x + vp[7] * p.y + vp[11] * p.z + vp[15];
    const ndcX = clipX / clipW;
    const ndcY = clipY / clipW;
    // NDC y points up; canvas y points down.
    return {
        x: (ndcX * 0.5 + 0.5) * width,
        y: (1 - ndcY) * 0.5 * height,
    };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked: Snapshot = capture(camera, canvas);

    return {
        mark(): void {
            marked = capture(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            // Each side is projected with the canvas size it was captured at,
            // so a resize between mark and shift shows up as movement.
            const before = project(marked.viewProjection, point, marked.width, marked.height);
            const now = capture(camera, canvas);
            const after = project(now.viewProjection, point, now.width, now.height);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
