import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, with
 * the library's mouse and touch controls and arrow-key controls on the canvas.
 * The camera is made the active camera of `scene`.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // alpha = -PI/2, beta = PI/2 puts the eye on the horizon, the same pose
    // the library's createDefaultCamera uses.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));
    scene.camera = camera;

    // Arrow-key input is silently ignored unless its module is installed first.
    // The call is idempotent, so it is safe to repeat.
    enableArcRotateKeyboardControls();

    // The scene is required so that keyboard and inertia updates run each frame.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    // The controls live on the canvas, not the scene, so tie their cleanup to the scene.
    onSceneDispose(scene, detach);

    return camera;
}
