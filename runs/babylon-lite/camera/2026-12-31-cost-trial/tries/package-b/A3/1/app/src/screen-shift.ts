import {
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/**
 * Everything needed to project a world point to CSS pixels for one camera state.
 * `options` is null when the canvas or viewport has no usable size; every projection is then NaN.
 */
interface Pose {
    view: ArrayLike<number>;
    viewProjection: ArrayLike<number>;
    options: ScreenProjectionOptions | null;
}

const NO_MATRIX = new Float64Array(16);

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

/**
 * Read the camera's current matrices and the canvas geometry.
 *
 * The matrices returned by the library are its own cached buffers, so the result is only
 * valid until the next library call. Use `snapshot` to keep a pose.
 */
function readPose(camera: Camera, canvas: HTMLCanvasElement): Pose {
    // The camera renders into the canvas backing store, so projection uses backing pixels.
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    // The result must be in CSS pixels, so the backing-to-CSS ratio comes from the laid-out box.
    const rect = canvas.getBoundingClientRect();
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);
    const sizes = [backingWidth, backingHeight, rect.width, rect.height, viewport.width, viewport.height];
    if (!sizes.every((s) => Number.isFinite(s) && s > 0)) {
        return { view: NO_MATRIX, viewProjection: NO_MATRIX, options: null };
    }

    const view = getViewMatrix(camera);
    // Aspect and projection come from the library, so fov, near/far and camera viewport all apply.
    const viewProjection = getViewProjectionMatrix(camera, getEffectiveAspectRatio(camera, backingWidth, backingHeight));

    // Under floating origin the library zeroes the view translation and expects points relative to
    // the camera position. Otherwise a camera away from the world origin has a non-zero translation,
    // and points are used as they are (origin 0).
    const rebased = view[12] === 0 && view[13] === 0 && view[14] === 0;

    return {
        view,
        viewProjection,
        options: {
            viewport,
            backingWidth,
            backingHeight,
            cssWidth: rect.width,
            cssHeight: rect.height,
            worldOrigin: rebased ? getCameraPosition(camera) : undefined,
        },
    };
}

/** Copy a pose into storage the library does not own or reuse. */
function snapshot(pose: Pose): Pose {
    return {
        view: Float64Array.from(pose.view),
        viewProjection: Float64Array.from(pose.viewProjection),
        options: pose.options,
    };
}

/** Project a world point to canvas-relative CSS pixels under a pose. */
function cssPosition(pose: Pose, point: Vec): { x: number; y: number } {
    const options = pose.options;
    if (options === null) return { x: NaN, y: NaN };
    // The view and view-projection are stored as plain numeric arrays; the library only reads them by index.
    projectWorldToScreenToRef(point, pose.view as Mat4, pose.viewProjection as Mat4, options, scratch);
    return { x: scratch.cssX, y: scratch.cssY };
}

/**
 * Track how far the screen picture of world points moves between marks.
 *
 * `mark()` records the camera's view as it is at that moment. `shift(point)` gives the change in the
 * point's canvas position, in CSS pixels (`dx` right, `dy` down), from the last mark to the camera's
 * current state. Changes to position, rotation, fov, or the canvas size all count. Returns NaN when
 * the canvas or viewport has no size.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = snapshot(readPose(camera, canvas));
    return {
        mark() {
            marked = snapshot(readPose(camera, canvas));
        },
        shift(point) {
            const now = readPose(camera, canvas);
            const before = cssPosition(marked, point);
            const after = cssPosition(now, point);
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
