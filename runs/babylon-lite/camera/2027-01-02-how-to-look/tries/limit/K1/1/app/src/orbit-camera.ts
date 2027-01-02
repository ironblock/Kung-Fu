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
const ORBIT_ALPHA = -Math.PI / 2;
const ORBIT_BETA = Math.PI / 3;

/**
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key controls attached to `canvas`.
 *
 * The controls are detached automatically when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(ORBIT_ALPHA, ORBIT_BETA, ORBIT_RADIUS, vec3(0, 0, 0));

    // Arrow-key input is an opt-in module. It must be installed before
    // attachControl is given `keyboard`. Installing it is idempotent.
    enableArcRotateKeyboardControls();

    // The library listens for key events on the canvas itself, so the canvas
    // must be focusable for the arrow keys to reach it.
    if (!canvas.hasAttribute("tabindex")) {
        canvas.tabIndex = 0;
    }

    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
