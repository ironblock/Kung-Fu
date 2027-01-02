import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls rebuild `target` from the camera's view angles on every
// move or drag, so a jump has to set the angles too. They are not in the public typings.
type FreeCameraWithAngles = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit that attachFreeControl applies when the user drags.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detachControls: (() => void) | null = attachFreeControl(camera, canvas, scene);

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const horizontal = Math.sqrt(dx * dx + dz * dz);
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));

        const angles = camera as FreeCameraWithAngles;
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);
        angles._yaw = yaw;
        angles._pitch = pitch;

        // The controls keep inertia and held-key state in their closure. Re-attaching drops any
        // drift left over from the previous view, so the camera stops where the jump puts it.
        if (detachControls) {
            detachControls();
            detachControls = attachFreeControl(camera, canvas, scene);
        }
    }

    function dispose(): void {
        if (detachControls) {
            detachControls();
            detachControls = null;
        }
    }

    return { camera, jumpTo, dispose };
}
