import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key orbiting on the canvas.
 *
 * Arrow keys only reach the camera while the canvas has focus. The library sets
 * `tabIndex = 0` on the canvas if it has none, so clicking the canvas focuses it.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, { x: 0, y: 0, z: 0 });

    // Arrow-key control is opt-in and process-global. It must be installed before
    // attachControl runs, because attachControl looks up the installed handler then.
    enableArcRotateKeyboardControls();
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
