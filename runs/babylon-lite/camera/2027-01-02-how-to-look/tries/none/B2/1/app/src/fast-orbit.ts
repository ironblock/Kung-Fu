import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a drag turns the camera than the library's default controls do. */
const DRAG_SPEED_MULTIPLIER = 2;

/**
 * The library's inertia drops a rotation offset once it decays below this (its internal
 * ROTATION_EPSILON in arc-rotate-controls). Copied here because it is not exported.
 */
const LIBRARY_ROTATION_EPSILON = 0.001;

/** The engine's per-frame hook list. `attachControl` uses the same list for its inertia hook. */
type FrameHookHost = { _beforeRender: Array<() => void> };

/**
 * Attach the library's standard arc-rotate mouse/touch controls to `camera`, with
 * orbit drags turning the camera {@link DRAG_SPEED_MULTIPLIER} times as far.
 *
 * How it works:
 * - The library turns the camera by `pointerDelta / camera.angularSensibility`, and
 *   the post-release glide is built from the same offsets. Halving `angularSensibility`
 *   while attached doubles both the drag and the glide.
 * - The library also drops an offset once it decays below a fixed absolute threshold.
 *   Doubled offsets would therefore glide a little further than half of the default.
 *   A per-frame hook, run after the library's inertia step, drops offsets below twice
 *   that threshold, so the glide stops at the same point as the default's.
 * - Wheel zoom and pinch zoom do not read `angularSensibility` and are unchanged.
 *
 * `angularSensibility` is restored when the returned function is called. If the caller
 * has changed it in the meantime, that value is left in place.
 *
 * Side effect: the glide trim also applies to offsets from keyboard controls if those
 * are enabled on the same camera, so keyboard glides stop up to about 0.01 rad earlier.
 *
 * @returns A cleanup function that removes the canvas listeners and both per-frame
 * hooks, and restores `angularSensibility`. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const detachControls = attachControl(camera, canvas, scene);

    const baseSensibility = camera.angularSensibility;
    const fastSensibility = baseSensibility / DRAG_SPEED_MULTIPLIER;
    camera.angularSensibility = fastSensibility;

    // Runs after the library's inertia hook, which was pushed first by attachControl.
    const frameHooks = (scene as unknown as FrameHookHost)._beforeRender;
    const glideCutoff = LIBRARY_ROTATION_EPSILON * DRAG_SPEED_MULTIPLIER;
    const trimGlide = (): void => {
        if (Math.abs(camera.inertialAlphaOffset) < glideCutoff) camera.inertialAlphaOffset = 0;
        if (Math.abs(camera.inertialBetaOffset) < glideCutoff) camera.inertialBetaOffset = 0;
    };
    frameHooks.push(trimGlide);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        const index = frameHooks.indexOf(trimGlide);
        if (index >= 0) frameHooks.splice(index, 1);
        detachControls();
        if (camera.angularSensibility === fastSensibility) {
            camera.angularSensibility = baseSensibility;
        }
    };
}
