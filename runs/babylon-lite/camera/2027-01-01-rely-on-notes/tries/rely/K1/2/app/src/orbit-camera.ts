import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the orbit target (the origin) to the camera. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key controls attached to `canvas`.
 *
 * The camera is returned but not made the scene's active camera.
 * The caller owns the controls' lifetime: to remove them, call
 * `attachControl`'s cleanup function, or register it with `onSceneDispose`.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // With alpha = -PI/2 and beta = PI/2 the eye sits at (0, 0, -radius), looking at the origin.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));

    // Arrow-key input is an opt-in that has to be installed before attachControl is given `keyboard`.
    enableArcRotateKeyboardControls();
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
