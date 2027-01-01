import {
    type ArcRotateCamera,
    type SceneContext,
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
} from "@babylonjs/lite";

/** Distance from the origin at which the orbit camera sits. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, wire up
 * the library's mouse and touch controls on `canvas`, and enable arrow-key
 * orbiting. The camera is made the active camera of `scene`, and the control
 * listeners are removed automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Keyboard input must be installed before attachControl is called with
    // `keyboard`; otherwise that option is silently ignored. Idempotent.
    enableArcRotateKeyboardControls();

    // alpha = -PI/2, beta = PI/2 puts the eye on the -Z axis at the origin's
    // height, so the camera starts level with the origin.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));
    scene.camera = camera;

    // The scene is passed so that inertia, and with it the keyboard input
    // (which is applied from the same per-frame hook), runs each frame.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
