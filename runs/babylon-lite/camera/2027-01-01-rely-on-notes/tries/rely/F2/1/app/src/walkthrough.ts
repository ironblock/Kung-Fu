import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's FreeCamera keeps its look direction in these two fields. They are not in the
// public typings. attachFreeControl aims from them on every key move and drag, so a jump has to
// set them, not only position and target.
interface LookDirection {
    _yaw: number;
    _pitch: number;
}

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

        // Same formulas createFreeCamera uses: yaw = atan2(dx, dz), pitch = atan2(dy, horizontal).
        const look = camera as unknown as LookDirection;
        look._yaw = Math.atan2(dx, dz);
        look._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

        // Setting these moves the view now. The controls rebuild target from yaw and pitch on their
        // next move, and that gives the same view direction.
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);
    }

    function dispose(): void {
        detachControls();
    }

    return { camera, jumpTo, dispose };
}
