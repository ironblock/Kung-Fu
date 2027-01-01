import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the orbit target (the origin) to the camera. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera looking at the origin from 10 units away, wire up the
 * library's mouse and touch controls on `canvas`, and enable arrow-key control.
 *
 * The camera is assigned to `scene.camera`. The controls are detached
 * automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Same starting angles as the library's default camera (alpha = -π/2, beta = π/2).
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));
    scene.camera = camera;

    // Keyboard input must be installed before attachControl is given a `keyboard` option.
    // Calling it again is harmless.
    enableArcRotateKeyboardControls();
    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detachControls);

    return camera;
}
