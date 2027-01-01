import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

type BeforeRenderHook = (dt: number) => void;

/** Beta bounds the library's inertia step clamps to (see `applyInertia` in arc-rotate-controls). */
const BETA_EPSILON = 0.01;

/**
 * Attach the library's standard orbit controls to `camera`, with every turn doubled.
 *
 * The library applies rotation in its per-frame inertia hook: each frame it adds the
 * current alpha/beta inertial offsets to the camera, then decays the offsets. Drags
 * and the post-release glide both go through that step. This function wraps the
 * library's own hook, lets it run unchanged, and then applies the same alpha/beta
 * change once more. Each frame's turn is therefore exactly twice the library's, and
 * the offsets and their decay are identical to the library's, so drags and glide are
 * exactly 2x.
 *
 * Everything else is left to the library: pointer and touch mapping, pinch and wheel
 * zoom, panning and inertia. Pan and zoom are not changed here because the wrapper
 * only changes alpha and beta.
 *
 * Note: this reads and replaces the library's entry in `scene._beforeRender`, which the
 * library does not type publicly. This is pinned to Babylon Lite 1.39.0.
 *
 * @returns A function that detaches the controls, removes the wrapper hook and every canvas
 * listener, and leaves nothing running each frame. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooksOf = (): BeforeRenderHook[] => (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;

    const hooksBefore = hooksOf().length;
    const detachLibrary = attachControl(camera, canvas, scene);

    // attachControl pushes exactly one per-frame hook (the inertia step) when given a scene.
    const hooks = hooksOf();
    if (hooks.length !== hooksBefore + 1) {
        detachLibrary();
        throw new Error("attachFastOrbit: unexpected scene._beforeRender layout in this Babylon Lite release");
    }
    const libraryStep = hooks[hooks.length - 1];

    const doubledStep: BeforeRenderHook = (dt) => {
        const alpha0 = camera.alpha;
        const beta0 = camera.beta;
        libraryStep(dt);
        const dAlpha = camera.alpha - alpha0;
        const dBeta = camera.beta - beta0;
        if (dAlpha !== 0) camera.alpha += dAlpha;
        if (dBeta !== 0) {
            camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + dBeta));
        }
    };

    hooks[hooks.length - 1] = doubledStep;

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        const current = hooksOf();
        const index = current.indexOf(doubledStep);
        if (index >= 0) current[index] = libraryStep;
        detachLibrary();
    };
}
