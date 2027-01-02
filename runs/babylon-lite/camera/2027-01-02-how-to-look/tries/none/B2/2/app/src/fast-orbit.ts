import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Same cutoff the library uses when decaying rotation inertia
 * (arc-rotate-controls: ROTATION_EPSILON). Offsets smaller than this after
 * decay are dropped to zero.
 */
const ROTATION_EPSILON = 0.001;

/** Decay one rotation offset exactly the way the library's inertia step does. */
function decayRotation(offset: number, factor: number): number {
    const next = offset * factor;
    return Math.abs(next) < ROTATION_EPSILON ? 0 : next;
}

/**
 * The library's per-frame hook list. It is not part of the public typings, but
 * `attachControl` uses it to register its inertia step, so we need it to
 * register our own two hooks.
 */
type BeforeRenderHost = { _beforeRender: Array<() => void> };

/**
 * Attach the library's standard arc-rotate mouse/touch controls, but with orbit
 * rotation (drag and the inertial glide after release) turning the camera twice
 * as far for the same pointer movement. Wheel zoom and pinch are unchanged.
 *
 * How it works: the library accumulates drag into `inertialAlphaOffset` /
 * `inertialBetaOffset` and applies and decays them once per frame in its inertia
 * step. We add one hook just before that step that doubles the offsets, and one
 * just after it that restores the undoubled, decayed offsets. The library
 * therefore applies exactly twice the rotation every frame, and the glide decays
 * on the library's own curve, so the doubled glide is exactly twice the default
 * glide. The radius (wheel) and panning parts of the step are not touched.
 *
 * Returns a cleanup function that removes the controls and both hooks. Safe to
 * call more than once.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const hooks = (scene as unknown as BeforeRenderHost)._beforeRender;

    let pendingAlpha = 0;
    let pendingBeta = 0;

    // Registered before the library's inertia step, so it runs first.
    const beforeInertia = () => {
        pendingAlpha = camera.inertialAlphaOffset;
        pendingBeta = camera.inertialBetaOffset;
        camera.inertialAlphaOffset = 2 * pendingAlpha;
        camera.inertialBetaOffset = 2 * pendingBeta;
    };

    // Registered after the library's inertia step, so it runs last. Replace the
    // library's decay of the doubled values with the decay of the undoubled ones.
    const afterInertia = () => {
        camera.inertialAlphaOffset = decayRotation(pendingAlpha, camera.inertia);
        camera.inertialBetaOffset = decayRotation(pendingBeta, camera.inertia);
    };

    hooks.push(beforeInertia);
    const detachControls = attachControl(camera, canvas, scene);
    hooks.push(afterInertia);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        for (const hook of [beforeInertia, afterInertia]) {
            const idx = hooks.indexOf(hook);
            if (idx >= 0) hooks.splice(idx, 1);
        }
    };
}
