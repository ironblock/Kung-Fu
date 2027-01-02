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
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key rotation on the canvas.
 *
 * The camera is returned but not made the active camera; assign `scene.camera`
 * to use it for rendering.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, vec3(0, 0, 0));

    // Keyboard input is opt-in and must be installed before attachControl gets a
    // `keyboard` option; otherwise that option is silently ignored.
    enableArcRotateKeyboardControls();

    // Passing `scene` enables inertia, which is also where the keyboard input is applied.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });

    // attachControl does not tie its canvas listeners to the scene's lifetime,
    // so register the cleanup so disposeScene(scene) removes them.
    onSceneDispose(scene, detach);

    return camera;
}
