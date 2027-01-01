import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** How much farther a drag turns the camera than the library's default controls do. */
const DRAG_TURN_MULTIPLIER = 2;

/** Beta bounds the library applies to its orbit inertia; the extra turn is kept inside them too. */
const BETA_MARGIN = 0.01;

type FrameCallback = () => void;

/**
 * Attach the library's standard orbit (arc-rotate) mouse and touch controls to
 * `camera`, except that a drag turns the camera twice as far as the defaults for
 * the same pointer movement. This covers left-right and up-down, and the inertial
 * glide after release. Wheel zoom, pinch zoom, and panning are unchanged.
 *
 * How it works: the library accumulates pointer movement into inertia offsets and,
 * once per frame, applies that frame's rotation to alpha/beta and decays the offsets.
 * The library's own decay and threshold logic is left untouched, so the sequence of
 * per-frame rotations is exactly the default one. This module measures the rotation
 * the library applied in each frame and applies the same amount again, so every
 * frame turns by exactly `DRAG_TURN_MULTIPLIER` times the default.
 *
 * The returned function removes the canvas listeners, the library's per-frame
 * inertia hook, and this module's two per-frame hooks. It is safe to call twice.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // The library's attachControl registers its per-frame inertia hook on this same
    // list. `_beforeRender` is not in the public SceneContext type, so it is reached
    // here the same way the library reaches it.
    const frameCallbacks = (scene as unknown as { _beforeRender: FrameCallback[] })._beforeRender;

    let alphaBeforeInertia = 0;
    let betaBeforeInertia = 0;

    const recordRotationBeforeInertia: FrameCallback = () => {
        alphaBeforeInertia = camera.alpha;
        betaBeforeInertia = camera.beta;
    };

    const applyExtraRotation: FrameCallback = () => {
        const dAlpha = camera.alpha - alphaBeforeInertia;
        const dBeta = camera.beta - betaBeforeInertia;
        if (dAlpha === 0 && dBeta === 0) return;

        const extra = DRAG_TURN_MULTIPLIER - 1;
        camera.alpha += dAlpha * extra;
        const beta = camera.beta + dBeta * extra;
        camera.beta = Math.max(BETA_MARGIN, Math.min(Math.PI - BETA_MARGIN, beta));
    };

    // The library's inertia hook is pushed by attachControl between these two, so the
    // "before" hook sees the pose before that frame's inertia and the "after" hook sees
    // the pose after it.
    frameCallbacks.push(recordRotationBeforeInertia);
    const detachControls = attachControl(camera, canvas, scene);
    frameCallbacks.push(applyExtraRotation);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        detachControls();
        for (const cb of [recordRotationBeforeInertia, applyExtraRotation]) {
            const idx = frameCallbacks.indexOf(cb);
            if (idx >= 0) frameCallbacks.splice(idx, 1);
        }
    };
}
