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
 * Create an orbit camera that looks at the origin from 10 units away, wire up
 * the library's mouse and touch orbit controls on `canvas`, and enable arrow-key
 * control. The camera is assigned to `scene.camera`.
 *
 * The controls are detached automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, ORBIT_RADIUS, vec3(0, 0, 0));
    scene.camera = camera;

    // Keyboard input only takes effect if the keyboard module is installed
    // before attachControl is called with the `keyboard` option.
    enableArcRotateKeyboardControls();

    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
