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
const INITIAL_ALPHA = 0;
const INITIAL_BETA = Math.PI / 3;

/**
 * Create an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and its arrow-key controls attached to `canvas`.
 *
 * The controls are detached automatically when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(INITIAL_ALPHA, INITIAL_BETA, ORBIT_RADIUS, vec3(0, 0, 0));

    // attachControl reads the keyboard factory when it is called, so enable it first.
    // The library documents this as process-global and idempotent.
    enableArcRotateKeyboardControls();

    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
