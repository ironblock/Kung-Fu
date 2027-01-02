import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library keeps the look direction as _yaw/_pitch on the FreeCamera object. These fields are
// not in the public typings, so they are reached through this local shape.
interface FreeCameraAngles {
    _yaw: number;
    _pitch: number;
}

// Same pitch clamp the library's free-camera controls apply on every turn.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera({ x: eye.x, y: eye.y, z: eye.z }, { x: target.x, y: target.y, z: target.z });
    scene.camera = camera;

    let detach: (() => void) | null = null;
    let disposed = false;

    // Put the camera at `e`, looking at `t`. The controls only recompute the target from
    // yaw/pitch when the user moves or turns, so the target is written here as well; the yaw and
    // pitch are set so that the first W press or drag continues from this same view.
    function place(e: Vec, t: Vec): void {
        const dx = t.x - e.x;
        const dy = t.y - e.y;
        const dz = t.z - e.z;
        const horizontal = Math.hypot(dx, dz);
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));
        // Look distance: the real distance to the target, or 1 when eye and target coincide.
        const dist = Math.hypot(dx, dy, dz) || 1;
        const cosP = Math.cos(pitch);

        camera.position.set(e.x, e.y, e.z);
        camera.target.set(
            e.x + Math.sin(yaw) * cosP * dist,
            e.y + Math.sin(pitch) * dist,
            e.z + Math.cos(yaw) * cosP * dist,
        );
        const angles = camera as unknown as FreeCameraAngles;
        angles._yaw = yaw;
        angles._pitch = pitch;
    }

    function attach(): void {
        detach = attachFreeControl(camera, canvas, scene);
    }

    place(eye, target);
    attach();

    return {
        camera,
        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (disposed) return;
            place(newEye, newTarget);
            // Reattach so that any glide left over from before the jump (held inertia) is dropped.
            detach?.();
            attach();
        },
        dispose(): void {
            if (disposed) return;
            disposed = true;
            detach?.();
            detach = null;
        },
    };
}
