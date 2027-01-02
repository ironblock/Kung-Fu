import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
    type Camera,
    type Mat4,
    type ScreenProjectionOptions,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to re-project a world point the way the camera showed it at one moment. */
interface Snapshot {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

/** The library hands back its cached matrices by reference and overwrites them on the next change,
 *  so a mark must hold its own copy. Entries are read by index only, so a plain array is enough. */
function copyMat4(m: Mat4): Mat4 {
    const out = new Array<number>(16);
    for (let i = 0; i < 16; i++) out[i] = m[i];
    return out as unknown as Mat4;
}

function capture(camera: Camera, canvas: HTMLCanvasElement): Snapshot {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

    // Under floating origin the library zeroes the view's translation, so the matrices are relative
    // to the camera position. Passing that position as worldOrigin keeps the projection absolute.
    const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin;
    const worldOrigin = floatingOrigin
        ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
        : undefined;

    return {
        view: copyMat4(getViewMatrix(camera)),
        viewProjection: copyMat4(getViewProjectionMatrix(camera, aspect)),
        options: {
            viewport: { x: viewport.x, y: viewport.y, width: viewport.width, height: viewport.height },
            backingWidth,
            backingHeight,
            worldOrigin,
            cssWidth: canvas.clientWidth > 0 ? canvas.clientWidth : backingWidth,
            cssHeight: canvas.clientHeight > 0 ? canvas.clientHeight : backingHeight,
        },
    };
}

/**
 * Tracks how far the on-canvas picture of a world point moves between the last mark and now.
 * `shift` returns the CSS-pixel displacement (dx right, dy down) of the projected point.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = capture(camera, canvas);

    return {
        mark() {
            marked = capture(camera, canvas);
        },
        shift(point) {
            const before = projectWorldToScreen(point, marked.view, marked.viewProjection, marked.options);
            const now = capture(camera, canvas);
            const after = projectWorldToScreen(point, now.view, now.viewProjection, now.options);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
