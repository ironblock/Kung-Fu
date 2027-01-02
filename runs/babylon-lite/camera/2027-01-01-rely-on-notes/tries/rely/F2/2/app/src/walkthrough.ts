import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library keeps the look direction in _yaw/_pitch, which are not in the public typings.
// The controls aim from them, so a jump must set them as well as position and target.
type YawPitchCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit the library's controls clamp to.
const MAX_PITCH = Math.PI / 2 - 0.01;

function aim(camera: FreeCamera, eye: Vec, target: Vec): void {
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const horizontal = Math.sqrt(dx * dx + dz * dz);
    const yaw = Math.atan2(dx, dz);
    const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));

    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);
    const cam = camera as YawPitchCamera;
    cam._yaw = yaw;
    cam._pitch = pitch;
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    aim(camera, eye, target);
    scene.camera = camera;

    const detachControls = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    return {
        camera,
        jumpTo(newEye: Vec, newTarget: Vec): void {
            aim(camera, newEye, newTarget);
        },
        dispose(): void {
            if (disposed) return;
            disposed = true;
            detachControls();
        },
    };
}
