import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a drag turns the camera than the library's default. */
const DRAG_SCALE = 2;

/** The library's cutoff below which a rotation glide is dropped (its `ROTATION_EPSILON`). */
const LIBRARY_ROTATION_EPSILON = 0.001;

/** Per-frame hook list that the library itself walks (`scene._beforeRender`). */
interface SceneWithBeforeRender {
    _beforeRender: Array<(deltaMs: number) => void>;
}

const attachedCameras = new WeakSet<ArcRotateCamera>();

/**
 * Attach the library's standard orbit controls (mouse, touch, wheel zoom, inertia)
 * to `camera`, with mouse and touch drags turning the camera {@link DRAG_SCALE} times as far.
 *
 * Why this is not just a smaller `angularSensibility`: the library's rotation glide
 * drops any offset once its decayed value falls below an absolute 0.001. Doubling the
 * input leaves that cutoff unchanged, so the glide would not come out exactly double.
 * Instead this module runs one hook before and one hook after the library's inertia step:
 *
 * - Before: take this frame's drag, which the library's pointer handler wrote into
 *   `inertialAlphaOffset`/`inertialBetaOffset` unscaled, scale it, and give the library the
 *   scaled glide to apply. The library does the rotation and its sign handling as usual.
 * - After: discard the library's write-back and decay the scaled glide with the same rule,
 *   cutting off at `DRAG_SCALE * 0.001`. Scaling by 2 is exact in floating point, so the
 *   glide stays exactly `DRAG_SCALE` times the library's own.
 *
 * Wheel zoom, pinch, and panning are not touched; they stay with the library. One caveat:
 * the library clamps beta to its pole limits, so a drag that reaches a pole turns the
 * camera less than twice as far.
 *
 * @returns A cleanup function that removes the canvas listeners and both per-frame hooks,
 * and hands any unfinished glide back to the library so the camera stops the way the
 * library's own detach would leave it. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    if (attachedCameras.has(camera)) {
        throw new Error("attachFastOrbit: this camera already has fast orbit attached");
    }
    attachedCameras.add(camera);

    const hooks = (scene as unknown as SceneWithBeforeRender)._beforeRender;

    // Scaled glide: always DRAG_SCALE times what the library itself would be holding.
    let glideAlpha = 0;
    let glideBeta = 0;

    const beforeInertia = () => {
        glideAlpha += DRAG_SCALE * camera.inertialAlphaOffset;
        glideBeta += DRAG_SCALE * camera.inertialBetaOffset;
        camera.inertialAlphaOffset = glideAlpha;
        camera.inertialBetaOffset = glideBeta;
    };

    const afterInertia = () => {
        glideAlpha = decay(glideAlpha, camera.inertia);
        glideBeta = decay(glideBeta, camera.inertia);
        camera.inertialAlphaOffset = 0;
        camera.inertialBetaOffset = 0;
    };

    // The library pushes its own inertia hook during attachControl, so these two must be
    // pushed on either side of that call for the order to be before, library, after.
    hooks.push(beforeInertia);
    const detachControls = attachControl(camera, canvas, scene);
    hooks.push(afterInertia);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        removeHook(hooks, beforeInertia);
        removeHook(hooks, afterInertia);
        // Hand back an unfinished glide in the library's own units, so that an
        // unattached camera carries the same pending rotation the library would.
        camera.inertialAlphaOffset += glideAlpha / DRAG_SCALE;
        camera.inertialBetaOffset += glideBeta / DRAG_SCALE;
        glideAlpha = 0;
        glideBeta = 0;
        attachedCameras.delete(camera);
    };
}

/** The library's rotation decay, with its cutoff scaled to the doubled glide. */
function decay(offset: number, factor: number): number {
    const next = offset * factor;
    return Math.abs(next) < DRAG_SCALE * LIBRARY_ROTATION_EPSILON ? 0 : next;
}

function removeHook(hooks: Array<(deltaMs: number) => void>, hook: (deltaMs: number) => void): void {
    const index = hooks.indexOf(hook);
    if (index >= 0) hooks.splice(index, 1);
}
