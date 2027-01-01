import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

type BeforeRenderHook = (deltaMs: number) => void;

// The library clamps beta to this band after each inertial step (arc-rotate-controls.js, applyInertia).
const BETA_EPSILON = 0.01;

function clampBeta(beta: number): number {
    return Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, beta));
}

function removeHook(hooks: BeforeRenderHook[], hook: BeforeRenderHook): void {
    const index = hooks.indexOf(hook);
    if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's standard arc-rotate mouse and touch controls, with every
 * rotation (drag and its inertial glide) turning the camera twice as far.
 *
 * Mechanism: the library's drag handling and inertia stay untouched. Its per-frame
 * inertia step changes alpha/beta by some amount, and we apply that same amount a
 * second time in the same frame. Measuring the real step, instead of scaling
 * `angularSensibility`, keeps the glide exactly twice as long: the library stops a
 * glide when an offset decays below a fixed threshold, so doubling the offset would
 * not double the total turn. Measuring also keeps the library's limit clamps and
 * sign convention.
 *
 * Wheel zoom, right-button pan and pinch are left exactly as the library does them.
 *
 * @returns A function that removes the canvas listeners and both per-frame hooks.
 *          Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // The library registers its inertia step on scene._beforeRender (this is not part of the
    // public typings). Two hooks bracket it: one records the pose before the library's step,
    // the other, pushed after it, applies the step a second time.
    const hooks = (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;

    let alphaBefore = 0;
    let betaBefore = 0;

    const beforeLibraryStep: BeforeRenderHook = () => {
        alphaBefore = camera.alpha;
        betaBefore = camera.beta;
    };

    const afterLibraryStep: BeforeRenderHook = () => {
        const dAlpha = camera.alpha - alphaBefore;
        const dBeta = camera.beta - betaBefore;
        if (dAlpha !== 0) camera.alpha += dAlpha;
        if (dBeta !== 0) camera.beta = clampBeta(camera.beta + dBeta);
    };

    hooks.push(beforeLibraryStep);
    const detachControls = attachControl(camera, canvas, scene);
    hooks.push(afterLibraryStep);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        detachControls();
        removeHook(hooks, beforeLibraryStep);
        removeHook(hooks, afterLibraryStep);
    };
}
