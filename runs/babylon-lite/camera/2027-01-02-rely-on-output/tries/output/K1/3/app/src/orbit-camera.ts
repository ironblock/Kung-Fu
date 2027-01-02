import {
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
 * Create an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and its arrow-key controls attached to `canvas`.
 *
 * The pointer/touch listeners are tied to the scene: they are removed when
 * `disposeScene(scene)` runs.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // Arrow-key handling is opt-in. This installs the keyboard factory that
    // attachControl uses; it is safe to call more than once.
    enableArcRotateKeyboardControls();

    // Starting pose: a little above the horizon, looking at the origin.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // `keyboard: true` selects the library's default Arrow-key mappings.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
