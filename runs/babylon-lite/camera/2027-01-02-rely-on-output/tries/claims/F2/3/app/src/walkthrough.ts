import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls keep their heading in these two fields, which are not in the
// public typings. While the view is moving or turning, they recompute the target from them
// every frame, so a jump has to set them as well as position and target.
// Forward is (sin yaw * cos pitch, sin pitch, cos yaw * cos pitch), matching atan2(dx, dz)
// and atan2(dy, horizontal distance) below.
type HeadingFields = { _yaw: number; _pitch: number };

// Same pitch clamp the controls apply.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    const heading = camera as unknown as HeadingFields;

    const look = (e: Vec, t: Vec): void => {
        camera.position.set(e.x, e.y, e.z);
        camera.target.set(t.x, t.y, t.z);

        const dx = t.x - e.x;
        const dy = t.y - e.y;
        const dz = t.z - e.z;
        heading._yaw = Math.atan2(dx, dz);
        heading._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));
    };

    look(eye, target);

    const detach = attachFreeControl(camera, canvas, scene);

    return {
        camera,
        jumpTo(newEye: Vec, newTarget: Vec): void {
            look(newEye, newTarget);
        },
        dispose(): void {
            detach();
        },
    };
}
