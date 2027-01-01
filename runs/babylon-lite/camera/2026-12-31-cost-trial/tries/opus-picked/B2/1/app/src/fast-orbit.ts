import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Drag-rotation speed relative to the library's default controls. */
const DRAG_FACTOR = 2;

/** Same beta guard the library applies after every rotation step. */
const BETA_EPSILON = 0.01;

type FrameHook = (deltaMs: number) => void;

/**
 * Attach the library's standard arc-rotate mouse/touch controls, with drag
 * rotation (including the inertial glide after release) turning the camera
 * twice as far. Wheel zoom, pinch zoom and panning are left exactly as the
 * library does them.
 *
 * How: the library's `attachControl` does all input handling. We record how
 * much each pointermove adds to the camera's inertial alpha/beta offsets (the
 * "drag share"). Each frame, right after the library has applied its offsets
 * and decayed them, we apply the drag share once more and decay it the same
 * way, so the drag's total turn is exactly doubled.
 *
 * @returns A cleanup function that removes every canvas listener and frame
 * hook added here (ours and the library's). Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // `_beforeRender` is internal to the library but is the very list its own
    // attachControl uses for the inertia step; we need to sit right after it.
    const hooks = (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;

    // Inertial offset the pointer drag contributed and that has not yet died out.
    let dragAlpha = 0;
    let dragBeta = 0;

    // Sign the library uses when adding the alpha offset (flipped on
    // right-handed builds). Learned from the library's own step.
    let alphaSign = 1;

    // ---- pointer share tracking (listeners wrap the library's pointermove) ----
    let beforeAlpha = 0;
    let beforeBeta = 0;
    const onMoveBefore = (): void => {
        beforeAlpha = camera.inertialAlphaOffset;
        beforeBeta = camera.inertialBetaOffset;
    };
    const onMoveAfter = (): void => {
        dragAlpha += camera.inertialAlphaOffset - beforeAlpha;
        dragBeta += camera.inertialBetaOffset - beforeBeta;
    };

    // ---- per-frame: runs just before and just after the library's inertia step ----
    let frameAlpha = 0;
    let frameAlphaOffset = 0;
    const beforeInertia: FrameHook = () => {
        frameAlpha = camera.alpha;
        frameAlphaOffset = camera.inertialAlphaOffset;
    };
    const afterInertia: FrameHook = () => {
        const libAlphaStep = camera.alpha - frameAlpha;
        if (libAlphaStep !== 0 && frameAlphaOffset !== 0) {
            alphaSign = Math.sign(libAlphaStep) === Math.sign(frameAlphaOffset) ? 1 : -1;
        }
        if (dragAlpha === 0 && dragBeta === 0) return;

        const extra = DRAG_FACTOR - 1;
        if (dragAlpha !== 0) camera.alpha += alphaSign * dragAlpha * extra;
        if (dragBeta !== 0) {
            camera.beta = Math.max(BETA_EPSILON, Math.min(Math.PI - BETA_EPSILON, camera.beta + dragBeta * extra));
        }

        // Mirror the library's decay: the drag share shrinks by the same factor
        // and ends when the library's offset ends (epsilon cut-off or a limit).
        dragAlpha = camera.inertialAlphaOffset === 0 ? 0 : dragAlpha * camera.inertia;
        dragBeta = camera.inertialBetaOffset === 0 ? 0 : dragBeta * camera.inertia;
    };

    // Order matters: our "before" pieces must be registered before the
    // library's, our "after" pieces after them.
    canvas.addEventListener("pointermove", onMoveBefore);
    hooks.push(beforeInertia);
    const detachLibrary = attachControl(camera, canvas, scene);
    hooks.push(afterInertia);
    canvas.addEventListener("pointermove", onMoveAfter);

    return () => {
        detachLibrary();
        for (const hook of [beforeInertia, afterInertia]) {
            const i = hooks.indexOf(hook);
            if (i >= 0) hooks.splice(i, 1);
        }
        canvas.removeEventListener("pointermove", onMoveBefore);
        canvas.removeEventListener("pointermove", onMoveAfter);
        dragAlpha = 0;
        dragBeta = 0;
    };
}
