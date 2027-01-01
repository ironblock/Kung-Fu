import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the origin, in scene units. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, wire up the
 * library's mouse and touch controls on `canvas`, and enable arrow-key control.
 * The camera is made the scene's active camera, and its controls are detached
 * automatically when the scene is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Arrow-key control only works after this opt-in is installed; attachControl
    // silently ignores `keyboard` otherwise. It is idempotent.
    enableArcRotateKeyboardControls();

    // alpha = -PI/2, beta = PI/2 places the eye on the -Z side looking at the origin,
    // the same pose createDefaultCamera uses.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));
    scene.camera = camera;

    // Passing `scene` is required for inertia; without it, drags and key presses
    // accumulate offsets that are never applied.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
