import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `camera`,
 * except that an orbit drag turns the camera twice as far as the default.
 *
 * The library turns a drag by `dx / camera.angularSensibility` (and `dy / ...` for
 * beta), and the glide after release is built from those same inertial offsets. So
 * halving the value the library reads doubles both the drag and the glide. The
 * library is given a forwarding proxy of the camera that reports half the real
 * `angularSensibility`; every other read and write goes straight to the real camera,
 * and the real camera's `angularSensibility` is not modified. Wheel zoom, pinch,
 * and panning are therefore unchanged.
 *
 * The returned function detaches the controls (canvas listeners and the per-frame
 * inertia hook). This module keeps no other state, so nothing else needs cleanup.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const fastOrbitView = new Proxy(camera, {
        get(target, key) {
            const value = Reflect.get(target, key, target);
            return key === "angularSensibility" ? (value as number) / 2 : value;
        },
        set(target, key, value) {
            return Reflect.set(target, key, value, target);
        },
    });

    return attachControl(fastOrbitView, canvas, scene);
}
