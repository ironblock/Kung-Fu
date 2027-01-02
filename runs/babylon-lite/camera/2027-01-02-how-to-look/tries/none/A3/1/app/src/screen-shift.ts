import {
    createIdentityMat4,
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    multiplyMat4,
    projectWorldToScreenToRef,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions, ScreenProjectionResult, Vec3 } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

/** A camera view the library has computed. Matrices are owned by the caller, not the library. */
interface View {
    view: Mat4;
    viewProjection: Mat4;
    /** Set only under floating origin. The view then carries no translation, so a world point
     *  must be taken relative to the camera position that produced this view. */
    origin: Vec3 | undefined;
}

/** `_useFloatingOrigin` is an internal flag the library sets on a camera when its scene uses
 *  floating origin. It is not in the public `Camera` type. */
function usesFloatingOrigin(camera: Camera): boolean {
    return (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

/** Read the camera's current view. The library reuses its cache buffers, so the returned matrices
 *  are only valid until the next library call: use them at once, or copy them with `copyView`. */
function readView(camera: Camera, canvas: HTMLCanvasElement): View {
    // Aspect follows the renderer's rule: backing-store size, scaled by the camera's viewport.
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    return {
        view: getViewMatrix(camera),
        viewProjection: getViewProjectionMatrix(camera, aspect),
        origin: usesFloatingOrigin(camera) ? getCameraPosition(camera) : undefined,
    };
}

/** Copy a view into storage the library will not overwrite. `multiplyMat4` allocates a fresh matrix
 *  in the library's own storage type, and multiplying by the identity is exact for finite values. */
function copyView(source: View): View {
    return {
        view: multiplyMat4(createIdentityMat4(), source.view),
        viewProjection: multiplyMat4(createIdentityMat4(), source.viewProjection),
        origin: source.origin ? { x: source.origin.x, y: source.origin.y, z: source.origin.z } : undefined,
    };
}

/**
 * Track how far the on-canvas picture of a world point moves as the camera changes.
 *
 * `mark()` stores the camera's current view. `shift(point)` projects `point` through the stored view and
 * through the camera's current view, both mapped onto the canvas as it is now, and returns the difference
 * in CSS pixels (`dx` right, `dy` down). Field of view, aspect, orthographic projection and handedness are
 * handled by the library's own view and projection functions, so the result follows them.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    let marked = copyView(readView(camera, canvas));

    function screenPosition(point: Vec, view: View, cssWidth: number, cssHeight: number): ScreenProjectionResult {
        const options: ScreenProjectionOptions = {
            viewport: resolveCameraViewport(camera, canvas.width, canvas.height),
            backingWidth: canvas.width,
            backingHeight: canvas.height,
            cssWidth,
            cssHeight,
            worldOrigin: view.origin,
        };
        const out: ScreenProjectionResult = {
            x: 0, y: 0, z: 0, cssX: 0, cssY: 0, clipW: 0, behindCamera: false, clipped: false, offscreen: false,
        };
        return projectWorldToScreenToRef(point, view.view, view.viewProjection, options, out);
    }

    return {
        mark(): void {
            marked = copyView(readView(camera, canvas));
        },

        shift(point: Vec): { dx: number; dy: number } {
            const rect = canvas.getBoundingClientRect();
            if (!(rect.width > 0 && rect.height > 0)) {
                throw new RangeError("trackScreenShift: the canvas has no CSS size, so its pixels cannot be converted to CSS pixels");
            }
            const now = readView(camera, canvas);

            const before = screenPosition(point, marked, rect.width, rect.height);
            const after = screenPosition(point, now, rect.width, rect.height);
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
