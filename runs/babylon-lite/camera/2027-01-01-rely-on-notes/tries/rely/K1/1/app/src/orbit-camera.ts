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
 * Creates an orbit camera looking at the origin from 10 units away, makes it the
 * scene's active camera, and wires up the library's mouse and touch controls on
 * `canvas` together with arrow-key control.
 *
 * The control listeners are removed automatically when the scene is disposed.
 *
 * @param canvas - The canvas that receives pointer, touch, and key input.
 * @param scene - The scene the camera belongs to.
 * @returns The new camera.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));
    addToScene(scene, camera);

    // Keyboard input is opt-in: attachControl ignores `keyboard` until this has run.
    enableArcRotateKeyboardControls();
    onSceneDispose(scene, attachControl(camera, canvas, scene, { keyboard: true }));

    return camera;
}
