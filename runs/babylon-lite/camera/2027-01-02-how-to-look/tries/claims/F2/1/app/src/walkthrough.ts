import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// Same clamp the library's control code applies to pitch while turning.
const MAX_PITCH = Math.PI / 2 - 0.01;

/**
 * Point `camera` at `eye` looking at `target`.
 *
 * The library's controls rebuild the target from `_yaw`/`_pitch` every frame the
 * viewer moves or turns, so those two angles must carry the direction. They use
 * yaw = atan2(dx, dz) and pitch = atan2(dy, horizontal distance), matching
 * createFreeCamera.
 */
// `_yaw` and `_pitch` are @internal, so the published FreeCamera type omits them.
type AimableFreeCamera = FreeCamera & { _yaw: number; _pitch: number };

function aimCamera(camera: FreeCamera, eye: Vec, target: Vec): void {
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const horizontal = Math.sqrt(dx * dx + dz * dz);
    const aim = camera as AimableFreeCamera;

    camera.position.set(eye.x, eye.y, eye.z);
    aim._yaw = Math.atan2(dx, dz);
    aim._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));
    camera.target.set(target.x, target.y, target.z);
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    aimCamera(camera, eye, target);
    scene.camera = camera;

    let detachControls: (() => void) | null = attachFreeControl(camera, canvas, scene);

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (detachControls === null) return;
            // Rebuild the controls so drag and inertia left over from the previous
            // flight do not keep moving the camera after the jump.
            detachControls();
            aimCamera(camera, newEye, newTarget);
            detachControls = attachFreeControl(camera, canvas, scene);
        },

        dispose(): void {
            if (detachControls === null) return;
            detachControls();
            detachControls = null;
        },
    };
}
