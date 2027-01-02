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
 * Creates an orbit camera that looks at the origin from 10 units away, wires up
 * the library's mouse and touch controls on `canvas`, and enables arrow-key
 * rotation. The camera is also assigned as the scene's active camera.
 *
 * Keyboard input is only active on the canvas, so it needs focus: the library
 * gives the canvas `tabIndex = 0` when it has no tabindex attribute.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // Must run before attachControl is given `keyboard`; idempotent.
    enableArcRotateKeyboardControls();

    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    // Tie the canvas listeners to the scene's lifetime so disposeScene removes them.
    onSceneDispose(scene, detach);

    scene.camera = camera;
    return camera;
}
