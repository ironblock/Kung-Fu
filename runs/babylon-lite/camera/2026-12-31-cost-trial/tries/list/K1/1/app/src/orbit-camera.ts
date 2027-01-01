import {
    ArcRotateCamera,
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    type SceneContext,
} from "@babylonjs/lite";

const RADIUS = 10;
const ALPHA = 0;
const BETA = Math.PI / 3;

/**
 * Create an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls on `canvas` and arrow-key orbiting enabled.
 *
 * The controls are detached automatically when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(ALPHA, BETA, RADIUS, { x: 0, y: 0, z: 0 });

    // Keyboard input is ignored by attachControl unless this has run first.
    enableArcRotateKeyboardControls();

    onSceneDispose(scene, attachControl(camera, canvas, scene, { keyboard: true }));

    return camera;
}
