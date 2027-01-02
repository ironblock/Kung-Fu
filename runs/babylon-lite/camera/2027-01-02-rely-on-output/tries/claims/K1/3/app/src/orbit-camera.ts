import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key control attached to `canvas`.
 * The camera is made the scene's active camera.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // Keyboard input only takes effect if the opt-in module is installed
    // before attachControl is called with the `keyboard` option.
    enableArcRotateKeyboardControls();
    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });

    // Tie the canvas listeners to the scene's lifetime so disposeScene removes them.
    onSceneDispose(scene, detachControls);

    scene.camera = camera;
    return camera;
}
