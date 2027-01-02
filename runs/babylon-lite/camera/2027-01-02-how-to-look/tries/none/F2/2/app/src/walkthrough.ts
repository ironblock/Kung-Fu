import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// Same pitch limit the library's free-camera controls apply.
const MAX_PITCH = Math.PI / 2 - 0.01;

// The library keeps a free camera's yaw and pitch in closure state. The only way to reach them is the
// `_yaw` / `_pitch` accessors on the camera object, which the controls read and write every frame. The
// public FreeCamera type does not declare them, so they are accessed through this cast.
interface FreeCameraAngles {
    _yaw: number;
    _pitch: number;
}

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    const angles = camera as unknown as FreeCameraAngles;
    scene.camera = camera;

    let detachControls: (() => void) | null = null;
    let disposed = false;

    function attach(): void {
        detachControls = attachFreeControl(camera, canvas, scene);
    }

    function detach(): void {
        detachControls?.();
        detachControls = null;
    }

    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // Detaching and reattaching resets the controls' internal velocity and turn accumulators
            // and its held-key state. Without this, the camera would keep drifting in the old direction
            // after the jump.
            detach();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Derive yaw and pitch from the new view. These match the formulas the library uses to
            // build target from position, so W flies toward the new target and drags turn from this view.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            angles._yaw = Math.atan2(dx, dz);
            angles._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));

            if (!disposed) {
                attach();
            }
        },

        dispose(): void {
            disposed = true;
            detach();
        },
    };
}
