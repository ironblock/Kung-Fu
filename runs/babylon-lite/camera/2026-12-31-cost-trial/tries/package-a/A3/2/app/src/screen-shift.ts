import {
    getEffectiveAspectRatio,
    getProjectionMatrix,
    getViewMatrix,
    multiplyMat4,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to project a world point to CSS pixels, copied out of the engine's
 *  per-camera cache buffers so that later camera changes cannot alter a captured state. */
interface ViewState {
    view: Mat4;
    viewProjection: Mat4;
    options: ScreenProjectionOptions;
}

function copyMat4(source: ArrayLike<number>): Float64Array {
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = source[i];
    return out;
}

function captureViewState(camera: Camera, canvas: HTMLCanvasElement): ViewState {
    // worldMatrix is a lazy getter and worldMatrixVersion only advances once it is read,
    // so read it first so that the engine's caches see the current camera pose.
    const w = camera.worldMatrix;
    const cx = w[12];
    const cy = w[13];
    const cz = w[14];

    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    // The rotation part of getViewMatrix is correct in every mode. Its translation column is
    // zeroed while floating origin is active, so the translation is rebuilt from the camera
    // position here. The result matches getViewMatrix exactly when floating origin is off.
    const engineView = getViewMatrix(camera);
    const view = copyMat4(engineView);
    for (let r = 0; r < 3; r++) {
        view[12 + r] = -(engineView[r] * cx + engineView[4 + r] * cy + engineView[8 + r] * cz);
    }
    view[15] = 1;

    // Same order as the engine's getViewProjectionMatrix: projection times view.
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const projection = getProjectionMatrix(camera, aspect);
    const viewProjection = multiplyMat4(projection, view as unknown as Mat4);

    // The engine lays out CSS size with clientWidth and falls back to the backing size when
    // the canvas has no layout yet (see gizmo/pointer-drag.js). Follow the same rule.
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    return {
        view: view as unknown as Mat4,
        viewProjection,
        options: {
            viewport: { ...viewport },
            backingWidth,
            backingHeight,
            cssWidth: canvas.clientWidth || backingWidth,
            cssHeight: canvas.clientHeight || backingHeight,
        },
    };
}

/** Tracks how far the screen picture of a world point moves, in CSS pixels, between the last
 *  mark and the camera as it is now. A mark is taken on creation and on every `mark()` call.
 *  A change of canvas size since the mark counts as movement, because the canvas CSS size is
 *  part of the captured state. */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = captureViewState(camera, canvas);
    return {
        mark() {
            marked = captureViewState(camera, canvas);
        },
        shift(point: Vec) {
            const now = captureViewState(camera, canvas);
            const before = projectWorldToScreen(point, marked.view, marked.viewProjection, marked.options);
            const after = projectWorldToScreen(point, now.view, now.viewProjection, now.options);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
