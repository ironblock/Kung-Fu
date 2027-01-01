import {
    getCameraPosition,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/**
 * Everything needed to project a world point into CSS pixels as the camera
 * looked at one moment. The matrices are copies: the engine rewrites its own
 * cached matrices in place when the camera changes.
 */
interface Pose {
    view: Mat4;
    viewProjection: Mat4;
    /** World position that the matrices treat as zero (floating origin only). */
    origin: Vec | undefined;
    backingWidth: number;
    backingHeight: number;
    cssWidth: number;
    cssHeight: number;
}

/** Camera with the engine's internal floating-origin flag (see `getViewMatrix`). */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

function copyMat4(m: Mat4): Mat4 {
    return Float64Array.from(m) as unknown as Mat4;
}

function capturePose(camera: Camera, canvas: HTMLCanvasElement): Pose {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;
    const rect = canvas.getBoundingClientRect();
    // Fall back to backing size when the canvas has no layout box (scale 1).
    const cssWidth = rect.width > 0 ? rect.width : backingWidth;
    const cssHeight = rect.height > 0 ? rect.height : backingHeight;

    // The camera fills the whole canvas, so the aspect is the backing-store ratio.
    const aspect = backingWidth / backingHeight;
    const view = copyMat4(getViewMatrix(camera));
    const viewProjection = copyMat4(getViewProjectionMatrix(camera, aspect));
    const origin = (camera as FloatingOriginCamera)._useFloatingOrigin
        ? getCameraPosition(camera)
        : undefined;

    return { view, viewProjection, origin, backingWidth, backingHeight, cssWidth, cssHeight };
}

function projectWithPose(point: Vec, pose: Pose): { x: number; y: number } {
    const options: ScreenProjectionOptions = {
        viewport: { x: 0, y: 0, width: pose.backingWidth, height: pose.backingHeight },
        backingWidth: pose.backingWidth,
        backingHeight: pose.backingHeight,
        cssWidth: pose.cssWidth,
        cssHeight: pose.cssHeight,
        worldOrigin: pose.origin,
    };
    const r = projectWorldToScreen(point, pose.view, pose.viewProjection, options);
    return { x: r.cssX, y: r.cssY };
}

/**
 * Tracks how far the screen picture of world points moves as the camera changes.
 * Marks once on creation; call `mark()` to reset the reference to the current view.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let reference = capturePose(camera, canvas);

    return {
        mark(): void {
            reference = capturePose(camera, canvas);
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = projectWithPose(point, reference);
            const after = projectWithPose(point, capturePose(camera, canvas));
            return { dx: after.x - before.x, dy: after.y - before.y };
        },
    };
}
