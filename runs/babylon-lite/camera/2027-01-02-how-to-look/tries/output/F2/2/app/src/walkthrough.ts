import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls steer by these two fields (defined with Object.defineProperty on the
// camera object). FreeCamera's public type does not declare them, so we reach them through this cast.
// Each write must go through the setter so the camera is marked dirty.
type HeadingFields = { _yaw: number; _pitch: number };

// Same pitch limit that attachFreeControl applies when the user turns the view.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;
    const detachControls = attachFreeControl(camera, canvas, scene);

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const dist = Math.hypot(dx, dy, dz) || 1;

        // Same heading convention as createFreeCamera and the controls' update():
        // forward = (sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));

        camera.position.set(newEye.x, newEye.y, newEye.z);

        // Rebuild the look point from the clamped heading, so it always matches what the controls
        // will compute on the next move or turn. Looking exactly straight up or down would be degenerate.
        const cosP = Math.cos(pitch);
        camera.target.set(
            newEye.x + Math.sin(yaw) * cosP * dist,
            newEye.y + Math.sin(pitch) * dist,
            newEye.z + Math.cos(yaw) * cosP * dist,
        );

        const heading = camera as unknown as HeadingFields;
        heading._yaw = yaw;
        heading._pitch = pitch;
    }

    let disposed = false;
    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detachControls();
    }

    return { camera, jumpTo, dispose };
}
