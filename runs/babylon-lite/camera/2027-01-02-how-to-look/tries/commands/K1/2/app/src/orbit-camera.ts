import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's standard mouse and touch controls and arrow-key control on the canvas.
 *
 * The returned cleanup function from `attachControl` is not returned here, so the
 * canvas listeners stay attached for the life of the page.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Registers the library's keyboard handler. Required before `keyboard` has any effect.
    enableArcRotateKeyboardControls();

    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, 10, vec3(0, 0, 0));

    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
