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
 * Create an orbit camera that looks at the origin from 10 units away.
 *
 * Mouse and touch orbit/pan/zoom and the library's arrow-key control are all
 * attached to `canvas`. Keyboard events only reach the camera while the canvas
 * has focus; the library sets `tabIndex` on the canvas so it can take focus.
 *
 * The camera is returned but not assigned to `scene.camera`; the caller decides
 * when to activate it. The controls are detached automatically when the scene
 * is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // Keyboard support must be installed before attachControl is given `keyboard`.
    enableArcRotateKeyboardControls();
    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detachControls);

    return camera;
}
