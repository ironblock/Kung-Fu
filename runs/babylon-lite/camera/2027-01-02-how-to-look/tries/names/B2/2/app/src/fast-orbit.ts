import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * How many times farther a rotate drag turns the camera than the library's
 * default controls do for the same pointer movement.
 */
const ROTATE_SPEED_FACTOR = 2;

/**
 * Attach the library's standard orbit controls to `camera`, with rotation
 * drags (mouse, pen and touch, including the inertial glide after release)
 * turning the camera ROTATE_SPEED_FACTOR times as far. Wheel zoom and
 * pinch are unchanged.
 *
 * The library's controls read `camera.angularSensibility` on every pointer
 * move to turn a drag into a rotation offset (`dx / angularSensibility`), and
 * the glide is driven by those same offsets. Dividing the sensibility by the
 * factor therefore scales both. The library reads that field only through the
 * object it is given, so we pass it a view of the camera that reports the
 * divided value. The camera object itself is left untouched.
 *
 * Returns the library's detach function. It removes the canvas listeners and
 * the per-frame inertia hook that the library registered on `scene`; this
 * module adds no listeners or per-frame work of its own.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const view = new Proxy(camera, {
        get(target, key) {
            const value = Reflect.get(target, key, target);
            if (key === "angularSensibility") {
                return (value as number) / ROTATE_SPEED_FACTOR;
            }
            return value;
        },
        set(target, key, value) {
            return Reflect.set(target, key, value, target);
        },
    });

    return attachControl(view, canvas, scene);
}
