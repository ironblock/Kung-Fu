import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library's default controls every movement key moves the camera. */
const MOVE_MULTIPLIER = 20;

type BeforeRenderCallback = (deltaMs: number) => void;

/**
 * Attach the library's FreeCamera keyboard + mouse fly controls, with movement scaled up for large worlds.
 *
 * The library's own controller (`attachFreeControl`) is used unchanged, so mouse look, key handling,
 * inertia and the stop threshold all behave exactly as the library does. The only change is on the
 * position: a hook runs just before the library's per-frame update and records the camera position,
 * and a hook just after it takes the displacement the library applied and multiplies it by
 * {@link MOVE_MULTIPLIER}. The camera's `target` is shifted by the same extra amount so the view
 * direction is unchanged. Rotation is never touched.
 *
 * The returned function removes both hooks from the scene's per-frame list and then runs the
 * library's cleanup, which removes its listeners and its own per-frame update.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // `_beforeRender` is the scene's per-frame callback list. The library reaches it the same way; it is not in the public typings.
    const frameHooks = (scene as unknown as { _beforeRender: BeforeRenderCallback[] })._beforeRender;

    const before = { x: 0, y: 0, z: 0 };

    const preUpdate: BeforeRenderCallback = () => {
        before.x = camera.position.x;
        before.y = camera.position.y;
        before.z = camera.position.z;
    };

    const postUpdate: BeforeRenderCallback = () => {
        const dx = camera.position.x - before.x;
        const dy = camera.position.y - before.y;
        const dz = camera.position.z - before.z;
        if (dx === 0 && dy === 0 && dz === 0) return;

        const extra = MOVE_MULTIPLIER - 1;
        camera.position.set(
            before.x + dx * MOVE_MULTIPLIER,
            before.y + dy * MOVE_MULTIPLIER,
            before.z + dz * MOVE_MULTIPLIER,
        );
        // The library sets target = (its position) + forward, so shifting it by the extra displacement keeps the view direction.
        camera.target.set(
            camera.target.x + dx * extra,
            camera.target.y + dy * extra,
            camera.target.z + dz * extra,
        );
    };

    // Pushed back to back around the library's update: preUpdate, then the library's update, then postUpdate.
    frameHooks.push(preUpdate);
    const detachLibraryControls = attachFreeControl(camera, canvas, scene);
    frameHooks.push(postUpdate);

    return () => {
        for (const hook of [preUpdate, postUpdate]) {
            const idx = frameHooks.indexOf(hook);
            if (idx >= 0) frameHooks.splice(idx, 1);
        }
        detachLibraryControls();
    };
}
