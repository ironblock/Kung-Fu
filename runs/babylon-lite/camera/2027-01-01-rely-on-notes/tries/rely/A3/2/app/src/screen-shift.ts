import { getCameraPosition, getEffectiveAspectRatio, getProjectionMatrix, getViewMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A copy of the camera's view and projection at one moment. The library returns its own cache
 *  objects that are overwritten on the next change, so these must be copied. */
interface Pose {
    view: Float64Array;
    proj: Float64Array;
    cam: [number, number, number];
}

function snapshot(camera: Camera, canvas: HTMLCanvasElement): Pose {
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    const view = getViewMatrix(camera);
    const proj = getProjectionMatrix(camera, aspect);
    const c = getCameraPosition(camera);
    return { view: Float64Array.from(view), proj: Float64Array.from(proj), cam: [c.x, c.y, c.z] };
}

/** Normalized device coordinates of `point` under `pose`, or null when the point is not in front
 *  of the camera (clip w <= 0), where it has no picture. */
function toNdc(pose: Pose, point: Vec): { x: number; y: number } | null {
    const dx = point.x - pose.cam[0];
    const dy = point.y - pose.cam[1];
    const dz = point.z - pose.cam[2];
    // Only the rotation part of the view matrix is used, and the camera position is subtracted here.
    // The view matrix's translation is -R*cam, so this is the same with or without floating origin,
    // where the translation is zeroed.
    const v = pose.view;
    const p = pose.proj;
    const ex = v[0] * dx + v[4] * dy + v[8] * dz;
    const ey = v[1] * dx + v[5] * dy + v[9] * dz;
    const ez = v[2] * dx + v[6] * dy + v[10] * dz;
    const clipX = p[0] * ex + p[4] * ey + p[8] * ez + p[12];
    const clipY = p[1] * ex + p[5] * ey + p[9] * ez + p[13];
    const clipW = p[3] * ex + p[7] * ey + p[11] * ez + p[15];
    if (!(clipW > 0)) return null;
    return { x: clipX / clipW, y: clipY / clipW };
}

/** Track how far the on-canvas picture of a world point moves between the last mark and now. */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = snapshot(camera, canvas);
    return {
        mark() {
            marked = snapshot(camera, canvas);
        },
        shift(point: Vec) {
            const now = snapshot(camera, canvas);
            const before = toNdc(marked, point);
            const after = toNdc(now, point);
            if (!before || !after) return { dx: NaN, dy: NaN };
            // Screen x = (ndcX + 1) / 2 * width, screen y = (1 - ndcY) / 2 * height (y down).
            const cssW = canvas.clientWidth;
            const cssH = canvas.clientHeight;
            return {
                dx: ((after.x - before.x) * cssW) / 2,
                dy: (-(after.y - before.y) * cssH) / 2,
            };
        },
    };
}
