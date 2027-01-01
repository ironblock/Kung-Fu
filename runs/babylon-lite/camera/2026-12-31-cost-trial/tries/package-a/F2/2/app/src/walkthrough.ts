import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls steer with these two angles but do not
// declare them in the public typings (v1.39.0), so they are reached through a
// local type. They are defined as accessors on the camera object.
type FreeCameraAngles = FreeCamera & { _yaw: number; _pitch: number };

/**
 * Free-camera walkthrough with the library's standard keyboard and mouse controls.
 * `jumpTo` moves the viewer to a new eye/target pair and the controls continue from there.
 */
export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detachControls: (() => void) | null = null;
    let disposed = false;

    const attach = (): void => {
        detachControls = attachFreeControl(camera, canvas, scene);
    };
    const detach = (): void => {
        detachControls?.();
        detachControls = null;
    };

    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // The controls keep inertia velocity and held-key state in closure
            // variables with no reset API. Detaching and reattaching is the only
            // way to drop residual momentum, so the camera stops exactly at the new eye.
            detach();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Same angle convention as createFreeCamera, so forward motion
            // matches the new eye -> target direction.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const angles = camera as FreeCameraAngles;
            angles._yaw = Math.atan2(dx, dz);
            angles._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

            if (!disposed) attach();
        },

        dispose(): void {
            disposed = true;
            detach();
        },
    };
}
