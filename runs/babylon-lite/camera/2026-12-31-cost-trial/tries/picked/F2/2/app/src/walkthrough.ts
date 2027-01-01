import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// attachFreeControl steers the camera through its `_yaw` and `_pitch` fields, and it rebuilds
// `target` from them on every key move or drag. Those fields are not in the public typings, so they
// are reached through this narrow cast.
type SteeredCamera = FreeCamera & { _yaw: number; _pitch: number };

// The same pitch limit attachFreeControl applies when the mouse turns the view.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detachControls = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    return {
        camera,
        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (disposed) throw new Error("Walkthrough has been disposed");
            // Detaching drops the controls' inertia and drag state, so motion from before the jump
            // cannot keep moving the viewer away from the new eye. Attaching again makes the controls
            // read the new view.
            detachControls();
            aimCamera(camera, newEye, newTarget);
            detachControls = attachFreeControl(camera, canvas, scene);
        },
        dispose(): void {
            if (disposed) return;
            disposed = true;
            detachControls();
        },
    };
}

function aimCamera(camera: FreeCamera, eye: Vec, target: Vec): void {
    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);

    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const steered = camera as SteeredCamera;
    steered._yaw = Math.atan2(dx, dz);
    steered._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));
}
