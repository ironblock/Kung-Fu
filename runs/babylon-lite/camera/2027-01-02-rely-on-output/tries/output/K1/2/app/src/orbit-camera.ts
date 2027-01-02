import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the origin to the camera, in scene units. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's standard mouse and touch controls and arrow-key control on the canvas.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // The arrow-key handler is opt-in: nothing is attached until this is called.
    // It is process-global and idempotent, so calling it here is safe.
    enableArcRotateKeyboardControls();

    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, ORBIT_RADIUS, vec3(0, 0, 0));

    // `keyboard: true` selects the library's default arrow-key mappings.
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
