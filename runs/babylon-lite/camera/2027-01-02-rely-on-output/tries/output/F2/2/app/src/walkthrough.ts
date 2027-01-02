import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls steer by the heading stored in the camera's `_yaw` and `_pitch`
// accessors (library 1.39.0). Those are not part of the public FreeCamera type, so they are
// reached through this narrow intersection. The app is pinned to 1.39.0, so this holds.
type HeadingAccessors = { _yaw: number; _pitch: number };

// Same clamp the controls apply when the user turns the view (free-camera-controls.js).
const MAX_PITCH = Math.PI / 2 - 0.01;

/** Put the camera at `eye`, looking at `target`, with the controls' heading matching that view. */
function applyView(camera: FreeCamera, eye: Vec, target: Vec): void {
    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);

    // Same formulas the FreeCamera constructor uses to derive its heading from position/target.
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const yaw = Math.atan2(dx, dz);
    const pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

    const heading = camera as FreeCamera & HeadingAccessors;
    heading._yaw = yaw;
    heading._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    applyView(camera, eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            applyView(camera, newEye, newTarget);
            // The controls keep decaying movement and turn inertia in closure state that cannot be
            // reset from outside. Re-attaching starts them from zero, so the previous view's drift
            // does not carry into the new one. This also removes the old listeners first.
            if (detach) {
                detach();
                detach = attachFreeControl(camera, canvas, scene);
            }
        },

        dispose(): void {
            if (detach) {
                detach();
                detach = null;
            }
        },
    };
}
