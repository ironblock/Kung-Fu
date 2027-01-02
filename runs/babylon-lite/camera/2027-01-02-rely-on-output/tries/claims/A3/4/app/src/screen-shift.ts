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
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Matrices captured at a mark. Owned copies, never the camera's shared caches. */
interface Snapshot {
    view: Mat4;
    viewProjection: Mat4;
}

/**
 * The camera's getViewMatrix / getViewProjectionMatrix return cache objects that the
 * next getter call overwrites in place, so every matrix kept across calls must be copied
 * immediately after it is read. Copy into Float64Array so no precision is lost when the
 * engine stores matrices as F64.
 */
function copyMat4(m: Mat4): Mat4 {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    // Float64Array has the same 16 indexed slots the Mat4 interface describes.
    return out as unknown as Mat4;
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    // Canvas-space options for the current canvas layout. Both the marked and the current
    // point are mapped through the same options, so the difference is a pure shift of the picture.
    const screenOptions = (): ScreenProjectionOptions => ({
        viewport: resolveCameraViewport(camera, canvas.width, canvas.height),
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });

    const emptyResult = (): ScreenProjectionResult => ({
        x: 0,
        y: 0,
        z: 0,
        cssX: 0,
        cssY: 0,
        clipW: 0,
        behindCamera: false,
        clipped: false,
        offscreen: false,
    });

    let marked: Snapshot | null = null;
    const markedResult = emptyResult();
    const currentResult = emptyResult();

    const capture = (): Snapshot => {
        const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
        // Copy each getter's result before calling the next getter, because the view getter
        // is also called inside getViewProjectionMatrix and overwrites its cache.
        const view = copyMat4(getViewMatrix(camera));
        const viewProjection = copyMat4(getViewProjectionMatrix(camera, aspect));
        return { view, viewProjection };
    };

    const mark = (): void => {
        marked = capture();
    };

    mark();

    return {
        mark,
        shift(point: Vec) {
            if (marked === null) throw new Error("screen-shift: no mark to compare against");

            const options = screenOptions();

            // Current camera state. Read directly from the getters and used immediately,
            // with no other camera getter call in between.
            const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
            const currentView = getViewMatrix(camera);
            const currentViewProjection = getViewProjectionMatrix(camera, aspect);
            const now = projectWorldToScreenToRef(point, currentView, currentViewProjection, options, currentResult);

            // Marked camera state, from the owned copies.
            const then = projectWorldToScreenToRef(
                point,
                marked.view,
                marked.viewProjection,
                options,
                markedResult,
            );

            return { dx: now.cssX - then.cssX, dy: now.cssY - then.cssY };
        },
    };
}
