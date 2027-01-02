import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls read and write these fields. They are not in the public typings.
interface FreeCameraLookState {
    _yaw: number;
    _pitch: number;
}

// Same pitch limit the library's controls apply when the mouse turns the view.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera({ x: eye.x, y: eye.y, z: eye.z }, { x: target.x, y: target.y, z: target.z });
    scene.camera = camera;

    let detach: (() => void) | null = null;
    let disposed = false;

    // Point the camera's yaw and pitch along eye -> target, so the controls pick up this heading.
    // The library's controls rebuild the target from yaw and pitch, so these must match the target we set.
    function aim(e: Vec, t: Vec): void {
        const look = camera as unknown as FreeCameraLookState;
        const dx = t.x - e.x;
        const dy = t.y - e.y;
        const dz = t.z - e.z;
        look._yaw = Math.atan2(dx, dz);
        const pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
        look._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    }

    function attach(): void {
        if (disposed) return;
        detach = attachFreeControl(camera, canvas, scene);
    }

    function detachNow(): void {
        if (detach) {
            detach();
            detach = null;
        }
    }

    aim(eye, target);
    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // Reattaching clears the controls' inertia and held-key state, so glide from the old view does not carry into the new one.
            detachNow();
            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);
            aim(newEye, newTarget);
            attach();
        },

        dispose(): void {
            disposed = true;
            detachNow();
        },
    };
}
