import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Attaches the library's standard orbit controls to `camera`, but with drags
 * turning the camera twice as far for the same mouse/touch movement.
 *
 * The library computes each drag step as `dx / angularSensibility` (higher
 * sensibility = slower), and the glide after release is built from the same
 * offsets. Halving `angularSensibility` therefore doubles both the drag and the
 * glide. Wheel zoom uses `wheelPrecision` and is left untouched.
 *
 * The sensitivity is read at attach time as the baseline and restored by the
 * returned cleanup function, which also detaches all canvas listeners and the
 * library's per-frame inertia hook. This module registers nothing per frame.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const baseSensibility = camera.angularSensibility;
    camera.angularSensibility = baseSensibility / 2;

    const detach = attachControl(camera, canvas, scene);

    let attached = true;
    return () => {
        if (!attached) return;
        attached = false;
        detach();
        camera.angularSensibility = baseSensibility;
    };
}
