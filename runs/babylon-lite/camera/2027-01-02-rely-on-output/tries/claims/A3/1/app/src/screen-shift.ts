import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    type Camera,
    type Mat4,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to project a point the way the camera did at one moment. */
interface Snapshot {
    view: Mat4;
    viewProjection: Mat4;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

/**
 * The library's matrix getters return the camera's shared cache objects, which the
 * next getter call overwrites in place. Copy each result before making another call.
 */
function copyMat(m: Mat4): Mat4 {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    // Float64Array has the same runtime shape as Mat4; the cast only bridges the
    // declared `length: 16` literal type.
    return out as unknown as Mat4;
}

function takeSnapshot(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = copyMat(getViewMatrix(camera));
    // getViewProjectionMatrix also refreshes the view cache internally; `view` is already a copy.
    const viewProjection = copyMat(getViewProjectionMatrix(camera, aspect));
    return {
        view,
        viewProjection,
        backingWidth,
        backingHeight,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    };
}

function project(point: Vec, s: Snapshot) {
    return projectWorldToScreen(point, s.view, s.viewProjection, {
        viewport: { x: 0, y: 0, width: s.backingWidth, height: s.backingHeight },
        backingWidth: s.backingWidth,
        backingHeight: s.backingHeight,
        cssWidth: s.cssWidth,
        cssHeight: s.cssHeight,
    });
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = takeSnapshot(camera, canvas);

    return {
        mark() {
            marked = takeSnapshot(camera, canvas);
        },
        shift(point: Vec) {
            const now = takeSnapshot(camera, canvas);
            const before = project(point, marked);
            const after = project(point, now);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
