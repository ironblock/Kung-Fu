import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Orbit drags (and their glide) turn the camera this many times as far as the library default. */
const DRAG_SCALE = 2;

/** Cutoff the library uses when decaying rotation inertia (its internal ROTATION_EPSILON). */
const ROTATION_EPSILON = 0.001;

/**
 * Scene fields the library's input module uses for its per-frame inertia hook. `SceneContext`
 * does not declare them, so they are reached through this shape.
 */
interface BeforeRenderHost {
    _beforeRender: Array<() => void>;
}

/** Same decay the library applies to a rotation offset after each frame. */
function decayRotationOffset(offset: number, factor: number): number {
    const scaled = offset * factor;
    return Math.abs(scaled) < ROTATION_EPSILON ? 0 : scaled;
}

function removeHook(hooks: Array<() => void>, hook: () => void): void {
    const idx = hooks.indexOf(hook);
    if (idx >= 0) hooks.splice(idx, 1);
}

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `camera`, with orbit drags
 * (including the post-release glide) turning the camera `DRAG_SCALE` times as far. Wheel zoom,
 * pinch zoom and panning are left exactly as the library does them.
 *
 * The library accumulates drag input into `inertialAlphaOffset` / `inertialBetaOffset` and applies
 * and decays them once per frame in its own `_beforeRender` hook. Doubling the offsets before that
 * hook and restoring the stored offsets afterwards doubles every applied rotation step while keeping
 * the decay sequence identical to the library's, so the glide is exactly twice the default too.
 *
 * @returns A function that removes the canvas listeners and both per-frame hooks. Safe to call twice.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as unknown as BeforeRenderHost)._beforeRender;

    const libraryCount = hooks.length;
    const detachLibrary = attachControl(camera, canvas, scene);
    // The library appends its inertia hook during attachControl, so it sits at `libraryCount`.
    const inertiaIndex = libraryCount;

    let savedAlpha = 0;
    let savedBeta = 0;

    const scaleIn = (): void => {
        savedAlpha = camera.inertialAlphaOffset;
        savedBeta = camera.inertialBetaOffset;
        camera.inertialAlphaOffset = savedAlpha * DRAG_SCALE;
        camera.inertialBetaOffset = savedBeta * DRAG_SCALE;
    };

    const scaleOut = (): void => {
        camera.inertialAlphaOffset = decayRotationOffset(savedAlpha, camera.inertia);
        camera.inertialBetaOffset = decayRotationOffset(savedBeta, camera.inertia);
    };

    hooks.splice(inertiaIndex, 0, scaleIn);
    hooks.splice(inertiaIndex + 2, 0, scaleOut);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachLibrary();
        removeHook(hooks, scaleIn);
        removeHook(hooks, scaleOut);
    };
}
