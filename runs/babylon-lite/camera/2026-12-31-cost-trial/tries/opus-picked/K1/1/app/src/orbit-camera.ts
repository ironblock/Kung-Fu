import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/**
 * Create an orbit camera that looks at the origin from 10 units away, with the
 * library's standard mouse/touch controls and its arrow-key controls attached
 * to `canvas`.
 *
 * Notes on Babylon Lite 1.39.0 behaviour:
 * - `keyboard: true` in attachControl is silently ignored unless
 *   enableArcRotateKeyboardControls() has been called first, so it is called
 *   here (it is global and idempotent).
 * - Key events are listened for on the canvas itself, which is made focusable
 *   (tabIndex = 0) if it has no tabindex attribute. The canvas must have focus
 *   (click or Tab to it) for the arrow keys to work.
 * - Inertia and held-key input are applied in the scene's per-frame hook, so
 *   the scene is passed to attachControl.
 * - The canvas listeners are not removed by disposeScene on their own, so the
 *   detach function is registered with onSceneDispose.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 3, 10, { x: 0, y: 0, z: 0 });

    enableArcRotateKeyboardControls();
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
