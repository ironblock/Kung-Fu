import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How many times further a drag turns the camera than the library default. */
const ROTATION_GAIN = 2;

/** Must match ROTATION_EPSILON in the library's arc-rotate-controls.js (1.39.0). */
const ROTATION_EPSILON = 0.001;

type FrameHook = (deltaMs: number) => void;

/** `_beforeRender` is the (internal) per-frame hook list that `attachControl` uses. */
function frameHooks(scene: SceneContext): FrameHook[] {
    return (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
}

/** Same decay rule the library applies to its inertial offsets each frame. */
function decay(offset: number, factor: number): number {
    const next = offset * factor;
    return Math.abs(next) < ROTATION_EPSILON ? 0 : next;
}

/**
 * Attach the library's standard arc-rotate mouse/touch controls, except that
 * drag rotation (alpha and beta, including the inertial glide after release)
 * turns the camera twice as far. Wheel zoom, panning and pinch are untouched.
 *
 * How: the library's per-frame inertia step adds `inertialAlphaOffset` /
 * `inertialBetaOffset` to the camera and then decays them. We run a hook just
 * before it that doubles the offsets (so the step applies twice the turn, with
 * the library's own handedness and beta clamping), and a hook just after it
 * that puts back the offsets the default controls would have left, so the
 * glide decays and stops on exactly the same frames as the default.
 *
 * @returns A cleanup function that removes every canvas listener and every
 * per-frame hook installed here. Safe to call more than once.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const hooks = frameHooks(scene);
    const before = hooks.slice();
    const detachLibrary = attachControl(camera, canvas, scene);

    // Identify the inertia hook attachControl just registered.
    const added = hooks.filter((h) => !before.includes(h));
    if (added.length !== 1) {
        detachLibrary();
        throw new Error(`attachFastOrbit: expected attachControl to register 1 frame hook, found ${added.length}`);
    }
    const libraryInertia = added[0];

    // Offsets as the default controls hold them at the start of the frame.
    let savedAlpha = 0;
    let savedBeta = 0;
    let stepRan = false;

    const preStep: FrameHook = () => {
        savedAlpha = camera.inertialAlphaOffset;
        savedBeta = camera.inertialBetaOffset;
        // The library only touches rotation when one of these is non-zero.
        stepRan = savedAlpha !== 0 || savedBeta !== 0;
        if (!stepRan) return;
        camera.inertialAlphaOffset = savedAlpha * ROTATION_GAIN;
        camera.inertialBetaOffset = savedBeta * ROTATION_GAIN;
    };

    const postStep: FrameHook = () => {
        if (!stepRan) return;
        stepRan = false;
        // A zero here means the library (or a limit hit via setCameraLimits)
        // stopped that channel; keep it stopped, exactly as by default.
        if (camera.inertialAlphaOffset !== 0) camera.inertialAlphaOffset = decay(savedAlpha, camera.inertia);
        if (camera.inertialBetaOffset !== 0) camera.inertialBetaOffset = decay(savedBeta, camera.inertia);
    };

    // Place our hooks immediately around the library's inertia step.
    const idx = hooks.indexOf(libraryInertia);
    hooks.splice(idx, 1, preStep, libraryInertia, postStep);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        for (const hook of [preStep, postStep]) {
            const i = hooks.indexOf(hook);
            if (i >= 0) hooks.splice(i, 1);
        }
        detachLibrary();
    };
}
