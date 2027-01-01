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
 * library's mouse and touch controls and arrow-key rotation on the canvas.
 *
 * The camera is returned but not assigned to `scene.camera`; the caller decides
 * whether it becomes the active camera.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });

    // Keyboard input is opt-in and process-global. It must be installed before
    // attachControl is called, or `keyboard` is silently ignored.
    enableArcRotateKeyboardControls();

    // Passing `scene` registers the per-frame inertia hook, which is also where
    // held arrow keys are applied. Without it the keyboard does nothing.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });

    // attachControl does not tie its canvas listeners to the scene, so register
    // the cleanup with the scene so disposeScene(scene) removes them.
    onSceneDispose(scene, detach);

    return camera;
}
