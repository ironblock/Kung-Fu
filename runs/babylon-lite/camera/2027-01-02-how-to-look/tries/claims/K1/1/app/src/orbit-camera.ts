import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

const ORBIT_RADIUS = 10;

/**
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key control attached to `canvas`.
 *
 * The keyboard is enabled before `attachControl` is called, which the library
 * requires for the `keyboard` option to take effect.
 *
 * Note: the detach function returned by `attachControl` is not returned here.
 * The canvas listeners stay attached for the life of the page unless the caller
 * changes this function to keep and call that cleanup.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(
        Math.PI / 2,
        Math.PI / 2,
        ORBIT_RADIUS,
        { x: 0, y: 0, z: 0 },
    );

    enableArcRotateKeyboardControls();
    attachControl(camera, canvas, scene, { keyboard: true });

    return camera;
}
