import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls on `canvas` and arrow-key control enabled.
 * The camera is made the active camera of `scene`.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Keyboard support is opt-in: attachControl ignores `keyboard` until this is called.
    enableArcRotateKeyboardControls();

    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, 10, vec3(0, 0, 0));
    scene.camera = camera;

    // Attach controls and tie their removal to scene disposal.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
