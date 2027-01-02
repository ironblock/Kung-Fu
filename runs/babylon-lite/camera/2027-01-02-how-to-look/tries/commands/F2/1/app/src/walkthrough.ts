import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library keeps the view heading in `_yaw` / `_pitch`. They are accessors on the camera
// object and are not in the public typings. The free-camera controls rebuild the target from
// them every frame they move or turn, so they must match the position/target we jump to.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch clamp that free-camera-controls applies when turning.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;
    const detach = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);

        // Same convention the controls use: target = position + (sin(yaw)cos(pitch), sin(pitch), cos(yaw)cos(pitch)).
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const heading = camera as HeadingCamera;
        heading._yaw = Math.atan2(dx, dz);
        heading._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detach();
    }

    return { camera, jumpTo, dispose };
}
