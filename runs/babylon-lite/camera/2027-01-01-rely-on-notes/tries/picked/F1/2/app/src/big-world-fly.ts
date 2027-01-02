import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library's default the movement keys carry the camera. */
const MOVE_MULTIPLIER = 20;

type BeforeRenderCallback = (deltaMs: number) => void;

/**
 * The library runs `scene._beforeRender` callbacks once per frame, in array order.
 * The array is not part of the public typings, so it is reached through this type.
 */
type SceneWithBeforeRender = SceneContext & { _beforeRender: BeforeRenderCallback[] };

/**
 * Attach the library's free-camera keyboard and mouse controls to `camera`, with
 * every movement (WASD, arrows, rise/sink keys, including the inertia tail after a
 * key is released) scaled by {@link MOVE_MULTIPLIER}.
 *
 * Mouse look is not changed at all. The library's own controller handles it, so the
 * turn for a drag is identical to the default. `camera.speed` is not modified, because
 * the library also uses it for the look-inertia cutoff.
 *
 * How the scaling works: a hook runs just before the library's update each frame and
 * records the camera position. A second hook runs just after it and looks at how far
 * the library moved the camera this frame. That displacement is the movement the
 * library applied, so the camera is moved a further (MOVE_MULTIPLIER - 1) times that
 * amount. `target` gets the same shift so it keeps its offset from `position`.
 * Frames where the camera did not move are left alone, which keeps mouse-only turns
 * untouched.
 *
 * Returns a cleanup function that removes the library's listeners and both hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as SceneWithBeforeRender)._beforeRender;
    const extra = MOVE_MULTIPLIER - 1;

    let startX = 0;
    let startY = 0;
    let startZ = 0;

    // Runs before the library's update callback, which attachFreeControl pushes below.
    const before: BeforeRenderCallback = () => {
        startX = camera.position.x;
        startY = camera.position.y;
        startZ = camera.position.z;
    };

    // Runs after the library's update callback in the same frame.
    const after: BeforeRenderCallback = () => {
        const dx = camera.position.x - startX;
        const dy = camera.position.y - startY;
        const dz = camera.position.z - startZ;
        if (dx === 0 && dy === 0 && dz === 0) return;
        const sx = dx * extra;
        const sy = dy * extra;
        const sz = dz * extra;
        camera.position.x += sx;
        camera.position.y += sy;
        camera.position.z += sz;
        camera.target.x += sx;
        camera.target.y += sy;
        camera.target.z += sz;
    };

    hooks.push(before);
    const detachLibrary = attachFreeControl(camera, canvas, scene);
    hooks.push(after);

    return () => {
        detachLibrary();
        for (const hook of [before, after]) {
            const index = hooks.indexOf(hook);
            if (index >= 0) hooks.splice(index, 1);
        }
    };
}
