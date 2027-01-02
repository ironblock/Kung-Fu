import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls clamp pitch to this same limit.
const MAX_PITCH = Math.PI / 2 - 0.01;

// The controls read the view direction from these fields every frame. They are
// defined on the camera object but are not part of the public FreeCamera typings.
interface FreeCameraAngles {
    _yaw: number;
    _pitch: number;
}

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = null;
    let disposed = false;

    function attach(): void {
        detach = attachFreeControl(camera, canvas, scene);
    }

    function detachControls(): void {
        if (detach) {
            detach();
            detach = null;
        }
    }

    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (disposed) {
                return;
            }
            // The controls keep inertia and drag state in their closure. Detaching and
            // re-attaching clears it, so the view does not keep coasting or turning
            // after the jump.
            detachControls();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Recompute yaw/pitch from the new direction, using the same convention as
            // createFreeCamera and the free-camera controls, so W moves toward the target
            // and mouse drags turn the view from here.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const horizontal = Math.hypot(dx, dz);
            const angles = camera as unknown as FreeCameraAngles;
            angles._yaw = Math.atan2(dx, dz);
            angles._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));

            attach();
        },

        dispose(): void {
            disposed = true;
            detachControls();
        },
    };
}
