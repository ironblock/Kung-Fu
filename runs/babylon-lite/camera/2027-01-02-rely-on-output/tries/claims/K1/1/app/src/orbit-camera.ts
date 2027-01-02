import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's mouse and touch controls on `canvas` and arrow-key control enabled.
 * The camera is made the active camera of `scene`, and its controls are detached
 * automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, 10, { x: 0, y: 0, z: 0 });

    // Keyboard input only works if this runs before attachControl is called with `keyboard`.
    enableArcRotateKeyboardControls();

    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    scene.camera = camera;
    return camera;
}
