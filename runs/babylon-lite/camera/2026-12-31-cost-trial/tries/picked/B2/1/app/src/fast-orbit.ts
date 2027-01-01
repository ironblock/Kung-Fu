import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

type FrameHook = (deltaMs: number) => void;

/**
 * The engine's per-frame hook list. It is not part of the public SceneContext type, so it is
 * reached through this cast (Babylon Lite 1.39.0 stores it as `scene._beforeRender`).
 */
interface SceneFrameHooks {
    _beforeRender: FrameHook[];
}

/** Same beta margin the library keeps away from the poles. */
const BETA_EPSILON = 0.01;

/**
 * Attach the library's standard orbit controls to `camera`, with drag rotation (mouse and touch)
 * doubled. Wheel zoom, pinch, and right-button panning are the library's own.
 *
 * The library applies inertial rotation once per frame inside its own before-render hook. This
 * function adds a hook just before it that records the pose, and one just after it that applies the
 * same alpha/beta movement again. The library's offsets and decay are untouched, so the doubled
 * turn includes the glide after release.
 *
 * @returns A cleanup function that detaches the library controls and removes both hooks.
 *   Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as unknown as SceneFrameHooks)._beforeRender;

    let alphaBefore = 0;
    let betaBefore = 0;

    // Runs before the library's inertia hook: remember where this frame starts.
    const recordPose: FrameHook = () => {
        alphaBefore = camera.alpha;
        betaBefore = camera.beta;
    };

    // Runs after the library's inertia hook: add the movement it just made once more.
    const repeatRotation: FrameHook = () => {
        const alphaStep = camera.alpha - alphaBefore;
        const betaStep = camera.beta - betaBefore;
        if (alphaStep !== 0) {
            camera.alpha += alphaStep;
        }
        if (betaStep !== 0) {
            camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + betaStep));
        }
    };

    // The library pushes its inertia hook during attachControl, so the record hook must be pushed first
    // and the repeat hook after it.
    hooks.push(recordPose);
    const detachControls = attachControl(camera, canvas, scene);
    hooks.push(repeatRotation);

    let attached = true;
    return () => {
        if (!attached) {
            return;
        }
        attached = false;
        detachControls();
        for (const hook of [recordPose, repeatRotation]) {
            const index = hooks.indexOf(hook);
            if (index >= 0) {
                hooks.splice(index, 1);
            }
        }
    };
}
