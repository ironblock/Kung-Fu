import {
    attachControl,
    createArcRotateCamera,
    enableArcRotateKeyboardControls,
    onSceneDispose,
    vec3,
    type ArcRotateCamera,
    type SceneContext,
} from "@babylonjs/lite";

/** Distance from the orbit target (the origin) to the camera. */
const ORBIT_RADIUS = 10;

/**
 * Create an orbit camera that looks at the origin from `ORBIT_RADIUS` units away.
 *
 * Mouse and touch orbit/pan/zoom controls are attached to `canvas`, and the
 * arrow-key controls are enabled as well. The keyboard controls respond only
 * while the canvas has focus; the library makes the canvas focusable if it
 * has no `tabindex`.
 *
 * The controls are detached automatically when `scene` is disposed.
 *
 * @returns The camera. It is not assigned to `scene.camera`; the caller decides
 *   whether to make it the active camera.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
    // alpha = -PI/2, beta = PI/2 places the eye on the horizontal plane at z = -10,
    // looking toward the origin.
    const camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, ORBIT_RADIUS, vec3(0, 0, 0));

    // Process-global and idempotent. Must run before attachControl so that the
    // `keyboard` option below takes effect.
    enableArcRotateKeyboardControls();

    // Passing `scene` enables inertia. The returned detach function is tied to the
    // scene's lifetime here, because the caller of this function has no handle for it.
    const detach = attachControl(camera, canvas, scene, { keyboard: true });
    onSceneDispose(scene, detach);

    return camera;
}
