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

/** Distance from the orbit target (the origin) to the camera. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, wire up
 * the library's mouse and touch controls on `canvas`, and enable arrow-key
 * orbiting. The camera is made the active camera of `scene`.
 *
 * The returned camera's controls stay attached to `canvas` for as long as the
 * canvas listeners live; they are also detached when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));
    addToScene(scene, camera);

    // Keyboard input is an opt-in module; it must be installed before
    // attachControl is given `keyboard`. Calling it again is a no-op.
    enableArcRotateKeyboardControls();

    // Passing the scene enables inertia. The cleanup returned by attachControl
    // is tied to the scene, so disposeScene(scene) removes the canvas listeners.
    onSceneDispose(scene, attachControl(camera, canvas, scene, { keyboard: true }));
    return camera;
}
