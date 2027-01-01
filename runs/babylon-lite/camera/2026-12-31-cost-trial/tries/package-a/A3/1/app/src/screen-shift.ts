import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
    type Camera,
    type Mat4,
    type ScreenProjectionOptions,
    type ScreenProjectionResult,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    /** Remember the camera's current view. */
    mark(): void;
    /** Screen-space movement (CSS px, dx right, dy down) of `point` since the last mark. */
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to place a world point on the canvas for one camera state. */
interface Frame {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

/** Floating-origin cameras have a view matrix relative to the camera position (internal flag). */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

// The library returns shared cache buffers that are overwritten on the next camera change,
// so every matrix we keep has to be copied.
const copyMat4 = (m: Mat4): Mat4 => Float64Array.from(m) as unknown as Mat4;

function captureFrame(camera: Camera, canvas: HTMLCanvasElement): Frame {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);

    const w = camera.worldMatrix;
    const origin = (camera as FloatingOriginCamera)._useFloatingOrigin
        ? { x: w[12], y: w[13], z: w[14] }
        : undefined;

    return {
        view: copyMat4(getViewMatrix(camera)),
        viewProjection: copyMat4(getViewProjectionMatrix(camera, aspect)),
        options: {
            viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
            backingWidth,
            backingHeight,
            worldOrigin: origin,
            // Layout size may be 0 before the canvas is laid out; treat that as 1:1.
            cssWidth: canvas.clientWidth || backingWidth,
            cssHeight: canvas.clientHeight || backingHeight,
        },
    };
}

const scratch: ScreenProjectionResult = {
    x: 0, y: 0, z: 0, cssX: 0, cssY: 0, clipW: 0,
    behindCamera: false, clipped: false, offscreen: false,
};

function projectCss(point: Vec, frame: Frame): { x: number; y: number } {
    projectWorldToScreenToRef(point, frame.view, frame.viewProjection, frame.options, scratch);
    return { x: scratch.cssX, y: scratch.cssY };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = captureFrame(camera, canvas);

    return {
        mark() {
            marked = captureFrame(camera, canvas);
        },
        shift(point) {
            const now = captureFrame(camera, canvas);
            const before = projectCss(point, marked);
            const after = projectCss(point, now);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
