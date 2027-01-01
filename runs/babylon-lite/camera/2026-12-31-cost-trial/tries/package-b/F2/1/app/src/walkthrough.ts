import {
    addToScene,
    attachFreeControl,
    createFreeCamera,
    type FreeCamera,
    type SceneContext,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

/**
 * The library's FreeCamera stores its view direction as `_yaw`/`_pitch`
 * (defined via Object.defineProperty, not in the public typings). The
 * controls rebuild `target` from those each frame, so they must be set too.
 */
type FreeCameraAngles = FreeCamera & { _yaw: number; _pitch: number };

/**
 * Create a free camera at `eye` looking at `target`, make it the scene's
 * active camera, and attach the library's standard keyboard and mouse controls.
 */
export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(
        { x: eye.x, y: eye.y, z: eye.z },
        { x: target.x, y: target.y, z: target.z },
    );
    addToScene(scene, camera);

    let detachControls: (() => void) | null = null;
    let disposed = false;

    const stopControls = (): void => {
        if (detachControls) {
            detachControls();
            detachControls = null;
        }
    };

    const startControls = (): void => {
        detachControls = attachFreeControl(camera, canvas, scene);
    };

    startControls();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // The controls keep their own inertia (held keys and drag velocity) in a
            // closure we cannot reach. Detach them so no motion carries over, set the
            // pose, then attach fresh controls so they continue from the new view.
            stopControls();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Same angle convention as createFreeCamera, so W flies toward newTarget.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const cam = camera as FreeCameraAngles;
            cam._yaw = Math.atan2(dx, dz);
            cam._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

            if (!disposed) startControls();
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            stopControls();
        },
    };
}
