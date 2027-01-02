import {
    type ArcRotateCamera,
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    type SceneContext,
    vec3,
} from "@babylonjs/lite";

const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key rotation on the canvas.
 *
 * The controls are tied to the scene's lifetime: disposing the scene detaches
 * the canvas listeners.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, ORBIT_RADIUS, vec3(0, 0, 0));

    // Keyboard input only works if the opt-in module is installed before attachControl.
    enableArcRotateKeyboardControls();
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
