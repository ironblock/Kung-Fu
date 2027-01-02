import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls aim from `_yaw` / `_pitch` and rebuild `target` from them on every
// key move or drag. Those two fields are not in the public typings, so we reach them through this cast.
type SteerableFreeCamera = FreeCamera & { _yaw: number; _pitch: number };

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    const steer = camera as SteerableFreeCamera;
    const detachControls = attachFreeControl(camera, canvas, scene);
    scene.camera = camera;

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Keep the yaw/pitch the controls steer from in step with the new view. Without this,
            // the next W press or drag would rebuild `target` from the old angles and undo the jump.
            // These are the same formulas createFreeCamera uses.
            steer._yaw = Math.atan2(dx, dz);
            steer._pitch = Math.atan2(dy, Math.hypot(dx, dz));
        },

        dispose(): void {
            detachControls();
        },
    };
}
