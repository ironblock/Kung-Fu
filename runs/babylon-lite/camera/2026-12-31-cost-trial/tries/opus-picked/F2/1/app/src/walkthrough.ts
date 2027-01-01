import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

/**
 * attachFreeControl does not steer from camera.target: it keeps its own heading in the camera's
 * internal `_yaw`/`_pitch` and rebuilds target from them on the next key move or drag. So a jump
 * must write those too, or the first W press / drag would snap back to the old heading.
 * The formulas match createFreeCamera (yaw 0 looks along +Z).
 */
type FreeCameraAngles = FreeCamera & { _yaw: number; _pitch: number };

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;

        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);
        const cam = camera as FreeCameraAngles;
        cam._yaw = Math.atan2(dx, dz);
        cam._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

        // The controls keep movement/turn momentum (inertia) in private state. Left alone, a
        // flight or drag still coasting when the button is pressed would carry the viewer off the
        // new viewpoint. Re-attaching gives fresh controls with no momentum.
        if (!disposed) {
            detach?.();
            detach = attachFreeControl(camera, canvas, scene);
        }
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detach?.();
        detach = null;
    }

    return { camera, jumpTo, dispose };
}
