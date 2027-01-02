import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** Camera fields the library reads internally (not part of the public `Camera` type). */
type CameraInternals = { _useFloatingOrigin?: boolean };

/**
 * Freeze the camera state the library's matrix functions read, so that
 * `getViewMatrix` / `getViewProjectionMatrix` can later compute the marked view
 * exactly as they do for the live camera (handedness, floating origin, ortho, fov).
 * The world matrix is copied because the library reuses its own buffers.
 */
function freezeCamera(camera: Camera): Camera {
    const internals = camera as Camera & CameraInternals;
    const frozen = {
        fov: camera.fov,
        nearPlane: camera.nearPlane,
        farPlane: camera.farPlane,
        ortho: camera.ortho ? { ...camera.ortho } : camera.ortho,
        children: [],
        worldMatrix: new Float64Array(camera.worldMatrix),
        // Fixed version: the frozen world matrix never changes, so the library caches stay valid.
        worldMatrixVersion: 0,
        _useFloatingOrigin: internals._useFloatingOrigin,
        // Cache slots the library fills in on first use.
        _viewCache: new Float64Array(16),
        _projCache: new Float64Array(16),
        _vpCache: new Float64Array(16),
    };
    return frozen as unknown as Camera;
}

function blankResult(): ScreenProjectionResult {
    return {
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
}

/**
 * Project `point` into CSS pixels on `canvas` using the matrices of `state`, with the
 * canvas geometry (aspect, viewport, CSS box) taken from the live camera, so a canvas
 * resize is not mistaken for camera motion.
 */
function projectInto(
    live: Camera,
    state: Camera,
    point: Vec,
    canvas: HTMLCanvasElement,
    out: ScreenProjectionResult,
): void {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const aspect = getEffectiveAspectRatio(live, backingWidth, backingHeight);
    // With floating origin the library's view matrix has no translation, so points
    // must be taken relative to the camera position of the matrices being used.
    const stateInternals = state as Camera & CameraInternals;
    const worldOrigin = stateInternals._useFloatingOrigin
        ? { x: state.worldMatrix[12], y: state.worldMatrix[13], z: state.worldMatrix[14] }
        : undefined;
    const options: ScreenProjectionOptions = {
        viewport: resolveCameraViewport(live, backingWidth, backingHeight),
        backingWidth,
        backingHeight,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
        worldOrigin,
    };
    projectWorldToScreenToRef(
        point,
        getViewMatrix(state),
        getViewProjectionMatrix(state, aspect),
        options,
        out,
    );
}

/**
 * Track how far the on-canvas picture of world points moves as the camera changes.
 * `mark()` records the camera's view; `shift(point)` reports the CSS-pixel displacement
 * of `point`'s projection from the last mark to the camera's current state.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked: Camera = camera;
    const nowResult = blankResult();
    const markedResult = blankResult();

    const tracker: ShiftTracker = {
        mark() {
            marked = freezeCamera(camera);
        },
        shift(point) {
            projectInto(camera, camera, point, canvas, nowResult);
            projectInto(camera, marked, point, canvas, markedResult);
            return {
                dx: nowResult.cssX - markedResult.cssX,
                dy: nowResult.cssY - markedResult.cssY,
            };
        },
    };

    tracker.mark();
    return tracker;
}
