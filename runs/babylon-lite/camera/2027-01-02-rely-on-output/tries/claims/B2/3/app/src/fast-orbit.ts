import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Same beta bounds the library's inertia step clamps to. */
const BETA_EPSILON = 0.01;

/**
 * The per-frame hook list that `attachControl` also uses. The public `SceneContext` type
 * does not declare it, so it is reached through this narrow local type.
 */
type FrameHookScene = { _beforeRender: Array<() => void> };

/**
 * Attach the library's standard orbit controls (mouse and touch rotate, right-drag pan,
 * wheel zoom, pinch zoom) with one change: rotation turns the camera twice as far.
 *
 * How it works: the library accumulates drag motion into `inertialAlphaOffset` and
 * `inertialBetaOffset`, then each frame applies them to alpha/beta and decays them.
 * The decay is independent of how far the camera has moved, so the glide after
 * release stops on the same frame as it would by default. This module wraps that
 * per-frame step: a hook just before it records alpha/beta, and a hook just after it
 * applies the same alpha/beta change once more. Every rotation step, including the
 * glide, is exactly doubled, and the offsets, the wheel, pinch, and the camera's
 * `angularSensibility` are not changed.
 *
 * Both hooks run on `scene._beforeRender` and are removed by the returned function.
 *
 * @returns A cleanup function that removes the canvas listeners and both frame hooks.
 * Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const frameHooks = (): Array<() => void> => (scene as unknown as FrameHookScene)._beforeRender;
    let alphaBefore = 0;
    let betaBefore = 0;

    // Runs immediately before the library's inertia step.
    const beforeInertia = (): void => {
        alphaBefore = camera.alpha;
        betaBefore = camera.beta;
    };
    // Runs immediately after the library's inertia step and repeats its rotation once more.
    const afterInertia = (): void => {
        const dAlpha = camera.alpha - alphaBefore;
        const dBeta = camera.beta - betaBefore;
        if (dAlpha === 0 && dBeta === 0) return;
        camera.alpha += dAlpha;
        camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + dBeta));
    };

    frameHooks().push(beforeInertia);
    const detachControls = attachControl(camera, canvas, scene);
    frameHooks().push(afterInertia);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        const hooks = frameHooks();
        for (const hook of [beforeInertia, afterInertia]) {
            const idx = hooks.indexOf(hook);
            if (idx >= 0) hooks.splice(idx, 1);
        }
    };
}
