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
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key controls attached to `canvas`.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(0, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // Installs the opt-in keyboard module. Process-global and idempotent.
    enableArcRotateKeyboardControls();

    // Mouse and touch controls, plus arrow-key controls via `keyboard: true`.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });

    // Remove the canvas listeners when the scene is disposed.
    onSceneDispose(scene, detach);

    return camera;
}
