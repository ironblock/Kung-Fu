import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

/**
 * The library's free-camera controls read their view angles from these two
 * fields on every frame. They are not part of the public typings, so they are
 * reached through this shape (Babylon Lite 1.39.0).
 */
interface FreeCameraViewAngles {
    _yaw: number;
    _pitch: number;
}

/**
 * Create a free camera at `eye` looking at `target`, make it the scene's camera,
 * and attach the library's keyboard and mouse controls to it.
 */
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

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        if (disposed) return;

        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);

        // Same yaw/pitch formulas that createFreeCamera uses, so the controls
        // continue from the new view instead of snapping back to the old one.
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const angles = camera as unknown as FreeCameraViewAngles;
        angles._yaw = Math.atan2(dx, dz);
        angles._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

        // The controls keep movement and rotation momentum in closure state that
        // cannot be reached from outside. Reattaching clears it so the old flight
        // does not keep drifting after the jump.
        detachControls();
        detachControls = attachFreeControl(camera, canvas, scene);
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detachControls();
    }

    return { camera, jumpTo, dispose };
}
