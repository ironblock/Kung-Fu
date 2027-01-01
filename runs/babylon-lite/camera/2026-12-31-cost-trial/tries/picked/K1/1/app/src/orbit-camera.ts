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
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key control attached to `canvas`.
 *
 * The camera is assigned to `scene.camera`. The controls are detached when the
 * scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-(Math.PI / 2), Math.PI / 2, 10, vec3(0, 0, 0));
    scene.camera = camera;

    // Keyboard input is ignored by attachControl unless this has run first.
    // It is idempotent and process-global.
    enableArcRotateKeyboardControls();

    // Tie the canvas listeners and the inertia hook to the scene's lifetime.
    onSceneDispose(scene, attachControl(camera, canvas, scene, { keyboard: true }));

    return camera;
}
