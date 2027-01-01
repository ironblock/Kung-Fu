import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's keyboard/mouse controls aim the camera from `_yaw`/`_pitch`, which are not declared
// on the public FreeCamera type. Writing them is the only way to make the controls continue from a
// new view. The controls clamp pitch to this range, so jumpTo does too.
interface YawPitchState {
    _yaw: number;
    _pitch: number;
}
const MAX_PITCH = Math.PI / 2 - 0.01;

/**
 * Create a free-flying walkthrough camera at `eye` looking at `target`, wired to the library's
 * standard FreeCamera keyboard and mouse controls. The camera is also assigned to `scene.camera`.
 */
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
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);

        // Same yaw/pitch convention as createFreeCamera, so W flies toward newTarget and a drag
        // turns the view from there.
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const horizontal = Math.sqrt(dx * dx + dz * dz);
        const state = camera as unknown as YawPitchState;
        state._yaw = Math.atan2(dx, dz);
        state._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));
    }

    let disposed = false;
    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detachControls();
    }

    return { camera, jumpTo, dispose };
}
