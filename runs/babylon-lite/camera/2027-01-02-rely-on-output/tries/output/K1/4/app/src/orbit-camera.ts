import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Create an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key control attached to `canvas`.
 *
 * Keyboard input is opt-in in Babylon Lite: `enableArcRotateKeyboardControls()`
 * must run before `attachControl` is called with `keyboard` set, because
 * `attachControl` only picks up the keyboard handler that this call installs.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Process-global and idempotent; must come before attachControl.
    enableArcRotateKeyboardControls();

    const camera = createArcRotateCamera(0, Math.PI / 3, 10, vec3(0, 0, 0));

    // The returned cleanup function is not exposed by this API; the listeners
    // live as long as the canvas and scene do.
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
