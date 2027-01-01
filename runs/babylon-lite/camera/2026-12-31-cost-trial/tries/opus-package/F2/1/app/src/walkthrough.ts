import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

/**
 * The library's free-camera controls steer from the camera's internal yaw/pitch, which
 * `createFreeCamera` derives from position/target once and never re-reads. So writing
 * position/target alone would leave W and mouse-look working from the *old* view.
 * These are the same fields `attachFreeControl` reads and writes.
 */
type SteerableFreeCamera = FreeCamera & { _yaw: number; _pitch: number };

function assertDistinct(eye: Vec, target: Vec): void {
    if (eye.x === target.x && eye.y === target.y && eye.z === target.z) {
        throw new RangeError("walkthrough: eye and target must be different points");
    }
}

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    assertDistinct(eye, target);
    const camera = createFreeCamera(eye, target) as SteerableFreeCamera;
    scene.camera = camera;

    let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        assertDistinct(newEye, newTarget);
        // Re-attaching the controls drops their leftover inertia, drag and held-key state,
        // so the previous view's motion does not carry into the new one.
        if (detach) detach();
        detach = null;

        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);
        // Same formulas createFreeCamera uses, so the controls steer from the new view.
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        camera._yaw = Math.atan2(dx, dz);
        camera._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

        if (!disposed) detach = attachFreeControl(camera, canvas, scene);
    }

    function dispose(): void {
        disposed = true;
        if (detach) detach();
        detach = null;
    }

    return { camera, jumpTo, dispose };
}
