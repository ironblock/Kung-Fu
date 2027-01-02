import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Cameras that currently have fast-orbit controls attached. Guards against a
 * second attach doubling the rotation again (which would make drags 4x).
 */
const attached = new WeakSet<ArcRotateCamera>();

/** The per-frame hook list the library's inertia also uses (not part of the public typings). */
type BeforeRenderHost = { _beforeRender: Array<() => void> };

/** Same clamp the library applies to beta, so the pole limits behave identically. */
const BETA_EPSILON = 0.01;

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `camera`,
 * with drag rotation running at twice the default speed.
 *
 * The library applies rotation once per frame from its inertial offsets (the drag
 * input and the glide after release both go through that step). Scaling the input
 * does not give exactly 2x for the glide, because the library drops offsets below
 * a fixed threshold. So instead this module measures the rotation the library
 * applies each frame and applies it once more. Both the drag and the glide end up
 * exactly 2x. Wheel zoom and pinch are left to the library and are unchanged.
 *
 * The per-frame hooks are placed immediately before and after the library's own
 * inertia hook, so nothing else can run between them and skew the measurement.
 *
 * @returns A cleanup function that removes the library's listeners and inertia
 * hook along with both of ours. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    if (attached.has(camera)) {
        throw new Error("attachFastOrbit: controls are already attached to this camera.");
    }
    attached.add(camera);

    const hooks = (scene as unknown as BeforeRenderHost)._beforeRender;
    let alphaBefore = 0;
    let betaBefore = 0;

    const beforeInertia = (): void => {
        alphaBefore = camera.alpha;
        betaBefore = camera.beta;
    };

    const afterInertia = (): void => {
        const dAlpha = camera.alpha - alphaBefore;
        const dBeta = camera.beta - betaBefore;
        if (dAlpha !== 0) camera.alpha += dAlpha;
        if (dBeta !== 0) {
            camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + dBeta));
        }
    };

    hooks.push(beforeInertia);
    const detachLibraryControls = attachControl(camera, canvas, scene);
    hooks.push(afterInertia);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachLibraryControls();
        for (const hook of [beforeInertia, afterInertia]) {
            const idx = hooks.indexOf(hook);
            if (idx >= 0) hooks.splice(idx, 1);
        }
        attached.delete(camera);
    };
}
