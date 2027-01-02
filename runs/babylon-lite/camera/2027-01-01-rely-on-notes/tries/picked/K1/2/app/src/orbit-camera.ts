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
 * library's mouse and touch controls and arrow-key rotation on the canvas.
 *
 * The camera is returned but not assigned to `scene.camera`.
 * The canvas listeners are not detached by this function; the cleanup returned
 * by `attachControl` is discarded here.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, vec3(0, 0, 0));

    // Keyboard input is ignored by attachControl until this has run.
    enableArcRotateKeyboardControls();
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
