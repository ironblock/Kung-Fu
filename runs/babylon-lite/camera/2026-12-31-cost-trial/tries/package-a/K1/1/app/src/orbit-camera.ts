import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the orbit target (the origin) to the camera. */
const ORBIT_RADIUS = 10;

/**
 * Create an ArcRotateCamera that orbits the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key controls attached to `canvas`.
 *
 * The controls are tied to `scene`: disposing the scene detaches the canvas listeners.
 * The camera is returned but not assigned to `scene.camera`.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, ORBIT_RADIUS, { x: 0, y: 0, z: 0 });

    // Keyboard input is ignored by attachControl unless this has been called first.
    enableArcRotateKeyboardControls();
    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detachControls);

    return camera;
}
