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
 * library's standard mouse/touch controls and its arrow-key controls attached
 * to `canvas`. The controls are detached automatically when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, 10, vec3(0, 0, 0));

    // Keyboard support is an opt-in module in Babylon Lite: it must be installed
    // before attachControl, otherwise the `keyboard` option is silently ignored.
    enableArcRotateKeyboardControls();

    // Passing the scene enables inertia (which is also what applies keyboard input each frame).
    const detach = attachControl(camera, canvas, scene, { keyboard: true });

    // Canvas listeners aren't removed by disposeScene on their own; tie them to the scene.
    onSceneDispose(scene, detach);

    return camera;
}
