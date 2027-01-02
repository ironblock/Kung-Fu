import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    type Camera,
    type ScreenProjectionOptions,
    type ScreenProjectionResult,
    type Vec3,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Matrix type as returned by the library's camera getters. */
type Mat = ReturnType<typeof getViewMatrix>;

/**
 * A frozen copy of everything needed to place a world point on the canvas as the
 * camera showed it at capture time. The library's camera getters return their own
 * cache objects, overwritten on the next change, so every matrix is copied here.
 */
interface ViewSnapshot {
    view: Mat;
    viewProjection: Mat;
    /** Absolute world position that the matrices treat as zero (floating origin only). */
    origin: Vec3 | undefined;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

const scratch: ScreenProjectionResult = {
    x: 0,
    y: 0,
    z: 0,
    cssX: 0,
    cssY: 0,
    clipW: 0,
    behindCamera: false,
    clipped: false,
    offscreen: false,
};

/** Copy a library matrix into private storage. The library's Mat4 is opaque, so copy by index. */
function copyMat(m: Mat): Mat {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    return out as unknown as Mat;
}

function capture(camera: Camera, canvas: HTMLCanvasElement): ViewSnapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const rect = canvas.getBoundingClientRect();

    // Read the view matrix first, then the view-projection, which reuses the same view cache.
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const view = copyMat(getViewMatrix(camera));
    const viewProjection = copyMat(getViewProjectionMatrix(camera, aspect));

    // With floating origin the view matrix has no translation, so points must be
    // taken relative to the camera position. The library reads this same flag.
    const floatingOrigin = (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const w = camera.worldMatrix;
    const origin = floatingOrigin ? { x: w[12], y: w[13], z: w[14] } : undefined;

    return {
        view,
        viewProjection,
        origin,
        backingWidth,
        backingHeight,
        cssWidth: rect.width,
        cssHeight: rect.height,
    };
}

function project(point: Vec, snap: ViewSnapshot): { x: number; y: number } {
    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: snap.backingWidth, height: snap.backingHeight },
        backingWidth: snap.backingWidth,
        backingHeight: snap.backingHeight,
        worldOrigin: snap.origin,
        cssWidth: snap.cssWidth,
        cssHeight: snap.cssHeight,
    };
    projectWorldToScreenToRef(point, snap.view, snap.viewProjection, options, scratch);
    return { x: scratch.cssX, y: scratch.cssY };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);

    return {
        mark(): void {
            marked = capture(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = project(point, marked);
            const after = project(point, capture(camera, canvas));
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
