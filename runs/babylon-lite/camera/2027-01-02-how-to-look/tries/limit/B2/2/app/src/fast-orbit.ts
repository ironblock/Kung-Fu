import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attach the library's standard arc-rotate mouse and touch controls to `camera`,
 * with orbit drags turning the camera twice as far as the defaults.
 *
 * The library turns the camera by `dx / camera.angularSensibility` (and `dy` for
 * beta) on every pointer move, and the post-release glide is built from the same
 * inertial offsets. Halving the sensibility the controls read therefore doubles
 * both the drag and the glide. Wheel zoom, pinch zoom, panning and keyboard input
 * do not use that value and behave exactly as the library's defaults.
 *
 * The controls see a read-only view of the camera in which `angularSensibility`
 * is halved. Every other property, and every write, goes straight to the real
 * camera, so the camera itself is never modified and its `angularSensibility`
 * stays at whatever the app set. Changes made to it while attached still apply.
 *
 * @returns A cleanup function that removes every canvas listener and the
 * per-frame inertia hook that `attachControl` registered. Safe to call more than once.
 */
export function attachFastOrbit(
    camera: ArcRotateCamera,
    canvas: HTMLCanvasElement,
    scene: SceneContext,
): () => void {
    const controlView = new Proxy(camera, {
        get(target, prop) {
            const value = Reflect.get(target, prop);
            // Read by the library on every drag step: `dx / angularSensibility`.
            // Halving the value makes each step turn twice as far.
            return prop === "angularSensibility" ? (value as number) / 2 : value;
        },
        set(target, prop, value) {
            return Reflect.set(target, prop, value);
        },
    });

    return attachControl(controlView, canvas, scene);
}
