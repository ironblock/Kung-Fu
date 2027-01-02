import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls read the view direction from `_yaw` and `_pitch`
// on the camera and rebuild `target` from them every frame. These fields are
// not in the public typings, so a jump has to set them directly.
interface FreeCameraAngles {
    _yaw: number;
    _pitch: number;
}

// Same pitch clamp the library's free-camera controls use.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Same convention as createFreeCamera and the controls' update:
            // target = position + (sin(yaw)cos(pitch), sin(pitch), cos(yaw)cos(pitch)).
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const angles = camera as unknown as FreeCameraAngles;
            angles._yaw = Math.atan2(dx, dz);
            angles._pitch = Math.max(
                -MAX_PITCH,
                Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))),
            );

            // The controls keep momentum and drag state in closures that we
            // cannot reach. Re-attaching drops any leftover inertia, so the
            // view does not keep drifting from before the jump.
            if (detach) {
                detach();
                detach = attachFreeControl(camera, canvas, scene);
            }
        },

        dispose(): void {
            if (detach) {
                detach();
                detach = null;
            }
        },
    };
}
