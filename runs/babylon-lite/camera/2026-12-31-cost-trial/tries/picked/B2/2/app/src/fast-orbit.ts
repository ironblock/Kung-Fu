import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a rotation drag (and its glide) turns the camera than the library's default. */
const DRAG_SPEED = 2;

/** The library keeps beta this far from either pole when it applies inertia. */
const BETA_MARGIN = 0.01;

type FrameHook = () => void;

/**
 * Attach the library's standard orbit controls (mouse, touch, wheel, inertia)
 * to `camera`, with rotation turning the camera `DRAG_SPEED` times as far.
 *
 * The library applies rotation inertia once per frame from a per-frame hook.
 * That hook also applies radius and pan, and its decay thresholds act on the
 * offsets, so scaling the drag input would not give exactly double the glide.
 * Instead, the library's own hook runs unchanged, and this wrapper adds one more
 * copy of the alpha/beta change it just made. Pointer input, decay, wheel zoom and
 * pan are all the library's code; only the rotation amount per frame is doubled.
 *
 * Returns a cleanup that removes the canvas listeners and both per-frame hooks.
 * It is idempotent.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    // attachControl registers its inertia hook on whatever list it is given as
    // `_beforeRender`. Give it a private list so we can run the hook ourselves.
    const libraryHooks: FrameHook[] = [];
    const detachLibrary = attachControl(
        camera,
        canvas,
        { _beforeRender: libraryHooks } as unknown as SceneContext,
    );

    const doubleRotation: FrameHook = () => {
        const alpha0 = camera.alpha;
        const beta0 = camera.beta;
        for (const hook of libraryHooks.slice()) hook();
        const dAlpha = camera.alpha - alpha0;
        const dBeta = camera.beta - beta0;
        if (dAlpha !== 0) camera.alpha = alpha0 + 2 * dAlpha;
        if (dBeta !== 0) {
            camera.beta = Math.max(BETA_MARGIN, Math.min(Math.PI - BETA_MARGIN, beta0 + 2 * dBeta));
        }
    };

    // Runs on the real scene, in the same per-frame list the library uses.
    const sceneHooks = (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
    sceneHooks.push(doubleRotation);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        const idx = sceneHooks.indexOf(doubleRotation);
        if (idx >= 0) sceneHooks.splice(idx, 1);
        detachLibrary();
    };
}
