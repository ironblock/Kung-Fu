import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

type FrameHook = (deltaMs: number) => void;

// The library's per-frame inertia hook lives on scene._beforeRender, which is not in the public
// typings. attachControl itself pushes onto this list, so we use it the same way.
function frameHooks(scene: SceneContext): FrameHook[] {
    return (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
}

// Same beta bounds the library's inertia step clamps to.
const BETA_MIN = 0.01;
const BETA_MAX = Math.PI - 0.01;

/**
 * Attach the library's standard orbit controls to `camera`, but turn the camera twice as far for
 * the same drag (mouse or touch rotation, including the glide after release). Wheel zoom, pinch
 * zoom and panning are unchanged.
 *
 * How: the library applies its inertia offset once per frame and then decays it. We record alpha
 * and beta just before that step and, just after it, apply the same change a second time. The
 * library's offsets, decay and epsilon cut-offs are untouched, so every frame's rotation is exactly
 * twice what the default controls would have produced.
 *
 * Returns a cleanup function that removes all canvas listeners and both per-frame hooks. It is
 * safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = frameHooks(scene);

    let alphaBefore = 0;
    let betaBefore = 0;

    // Must run before the library's inertia hook, so it is pushed first.
    const capture: FrameHook = () => {
        alphaBefore = camera.alpha;
        betaBefore = camera.beta;
    };

    // Must run after the library's inertia hook, so it is pushed after attachControl.
    const amplify: FrameHook = () => {
        const dAlpha = camera.alpha - alphaBefore;
        const dBeta = camera.beta - betaBefore;
        if (dAlpha !== 0) {
            camera.alpha += dAlpha;
        }
        if (dBeta !== 0) {
            camera.beta = Math.max(BETA_MIN, Math.min(BETA_MAX, camera.beta + dBeta));
        }
    };

    hooks.push(capture);
    const detachLibrary = attachControl(camera, canvas, scene);
    hooks.push(amplify);

    return () => {
        detachLibrary();
        for (const hook of [capture, amplify]) {
            const index = hooks.indexOf(hook);
            if (index >= 0) {
                hooks.splice(index, 1);
            }
        }
    };
}
