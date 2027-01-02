import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/** Drag speed multiplier: a drag turns the camera this many times as far as the default. */
const DRAG_SPEED_FACTOR = 2;

/**
 * Attaches the library's standard arc-rotate mouse and touch controls to `canvas`,
 * except that rotate drags (mouse, pen and one-finger touch, including the inertial
 * glide after release) move the camera twice as far as the default controls do.
 * Wheel zoom and pinch zoom are unchanged.
 *
 * The library reads `camera.angularSensibility` on every drag move and divides by it,
 * so dividing the value by DRAG_SPEED_FACTOR doubles the rotation. The value is
 * exposed through an accessor while the controls are attached, so writes to
 * `camera.angularSensibility` made in the meantime still take effect (scaled), and
 * the original data property is restored on cleanup.
 *
 * @returns A cleanup function that removes the canvas listeners, the per-frame inertia
 * hook and the sensitivity override. Safe to call more than once.
 */
export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // Library-default sensitivity. Writes while attached update this value.
    let baseSensibility = camera.angularSensibility;

    // The library computes rotation as dragDistance / angularSensibility. Reporting
    // base / DRAG_SPEED_FACTOR makes each drag pixel turn the camera DRAG_SPEED_FACTOR
    // times as far, for drags and for the inertial glide alike.
    Object.defineProperty(camera, "angularSensibility", {
        configurable: true,
        enumerable: true,
        get: () => baseSensibility / DRAG_SPEED_FACTOR,
        set: (value: number) => {
            baseSensibility = value;
        },
    });

    const detachControls = attachControl(camera, canvas, scene);
    let detached = false;

    return () => {
        if (detached) return;
        detached = true;
        detachControls();
        Object.defineProperty(camera, "angularSensibility", {
            value: baseSensibility,
            writable: true,
            enumerable: true,
            configurable: true,
        });
    };
}
