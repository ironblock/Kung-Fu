import {
    addToScene,
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Create an orbit camera that looks at the origin from 10 units away.
 *
 * Mouse and touch controls are attached to the canvas, and the library's
 * arrow-key controls are enabled so the camera can also be turned from the
 * keyboard. The camera is made the scene's active camera, and its controls
 * are detached automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Same starting pose as the library's default camera: alpha -PI/2, beta PI/2.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, vec3(0, 0, 0));
    addToScene(scene, camera);

    // Must be installed before attachControl, which reads the keyboard factory at call time.
    enableArcRotateKeyboardControls();
    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detachControls);

    return camera;
}
