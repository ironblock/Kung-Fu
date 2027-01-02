import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
} from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Creates an orbit camera looking at the origin from 10 units away, with the
 * library's mouse and touch controls and arrow-key control attached to `canvas`.
 *
 * The controls are detached automatically when `scene` is disposed.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2.5, 10, vec3(0, 0, 0));

    // The keyboard option only takes effect once the keyboard module is installed.
    enableArcRotateKeyboardControls();

    const detachControls = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detachControls);

    return camera;
}
