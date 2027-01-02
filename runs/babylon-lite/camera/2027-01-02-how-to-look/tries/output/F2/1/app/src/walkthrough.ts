import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls steer from the heading fields `_yaw` and `_pitch`, which the
// camera defines as accessors but does not declare in its public types. Every frame the controls
// read them to move and to rebuild `target`, so a jump must set them as well as position and target.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit the controls apply when the mouse turns the view.
const maxPitch = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target) as HeadingCamera;
    scene.camera = camera;
    const detach = attachFreeControl(camera, canvas, scene);

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);

        // Same heading convention the library uses in createFreeCamera and the controls use to
        // rebuild target: yaw = atan2(dx, dz), pitch = atan2(dy, horizontal distance).
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const horizontal = Math.sqrt(dx * dx + dz * dz);
        camera._yaw = Math.atan2(dx, dz);
        camera._pitch = Math.max(-maxPitch, Math.min(maxPitch, Math.atan2(dy, horizontal)));
    }

    function dispose(): void {
        // Removes the canvas listeners and the per-frame update hook the controls registered.
        detach();
    }

    return { camera, jumpTo, dispose };
}
