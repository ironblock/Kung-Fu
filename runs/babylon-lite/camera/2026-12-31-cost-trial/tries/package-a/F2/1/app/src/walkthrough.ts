import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// attachFreeControl keeps the view direction in these two fields, which are not part of the
// public typings. Each frame it rebuilds `target` from them, so a jump has to set them as well.
interface FreeCameraAngles {
    _yaw: number;
    _pitch: number;
}

// Same pitch limit that attachFreeControl applies when the mouse changes pitch.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    const angles = camera as unknown as FreeCameraAngles;
    scene.camera = camera;

    // Passing the scene registers the per-frame update that moves the camera and handles drag.
    const detach = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;

            // Same angle convention as createFreeCamera and attachFreeControl:
            // forward = (sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).
            const yaw = Math.atan2(dx, dz);
            const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));

            // Keep the requested look distance. Fall back to 1 when eye and target coincide.
            const length = Math.hypot(dx, dy, dz) || 1;
            const cosPitch = Math.cos(pitch);

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(
                newEye.x + Math.sin(yaw) * cosPitch * length,
                newEye.y + Math.sin(pitch) * length,
                newEye.z + Math.cos(yaw) * cosPitch * length,
            );
            angles._yaw = yaw;
            angles._pitch = pitch;
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            // Removes the canvas listeners and the per-frame update hook.
            detach();
        },
    };
}
