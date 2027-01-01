import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const BETA_EPSILON = 0.01;

type FrameHook = (deltaMs: number) => void;

/**
 * The per-frame hook list that `attachControl` itself uses. It is not part of the
 * public typings, so it is reached through this narrow type. Babylon Lite is
 * pinned to 1.39.0, where the list is the scene's `_beforeRender` array.
 */
interface SceneWithBeforeRender {
    _beforeRender: FrameHook[];
}

/**
 * Attach the library's standard orbit/pan/zoom controls to an ArcRotateCamera,
 * with mouse and touch rotation turned up to twice the default speed.
 *
 * The library applies rotation in a per-frame hook: it adds the rotation offsets
 * to alpha/beta, then decays them, and stops them once they fall below a fixed
 * threshold. This module runs its own hooks immediately before and after that
 * one and doubles the rotation that the library applied in between. The offsets
 * are never scaled, so they decay and stop on the same frames as the default
 * controls, and the whole turn, glide included, is exactly twice as far.
 *
 * Pan, wheel zoom, pinch and `camera.angularSensibility` are left untouched.
 *
 * Returns a cleanup function that removes the canvas listeners and both
 * per-frame hooks. Calling it more than once is safe.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as unknown as SceneWithBeforeRender)._beforeRender;

    let alpha0 = 0;
    let beta0 = 0;
    let betaOffset = 0;
    let rotating = false;

    // Runs right before the library's inertia hook: record the pose and the offsets it is about to apply.
    const beforeInertia: FrameHook = () => {
        alpha0 = camera.alpha;
        beta0 = camera.beta;
        betaOffset = camera.inertialBetaOffset;
        rotating = camera.inertialAlphaOffset !== 0 || betaOffset !== 0;
    };

    // Runs right after the library's inertia hook: double the rotation it just applied.
    const afterInertia: FrameHook = () => {
        if (!rotating) return;
        camera.alpha = alpha0 + 2 * (camera.alpha - alpha0);
        const beta = beta0 + 2 * betaOffset;
        camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, beta));
    };

    hooks.push(beforeInertia);
    const detachControls = attachControl(camera, canvas, scene);
    hooks.push(afterInertia);

    return () => {
        detachControls();
        for (const hook of [beforeInertia, afterInertia]) {
            const index = hooks.indexOf(hook);
            if (index >= 0) hooks.splice(index, 1);
        }
    };
}
