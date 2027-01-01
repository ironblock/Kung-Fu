import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library's default fly controls the camera travels per key-held frame. */
const FLY_TRAVEL_MULTIPLIER = 20;

type BeforeRenderHook = (deltaMs: number) => void;

/**
 * The library's per-frame hook list. It is not part of the public typings, but the library's own
 * free-camera controls register their per-frame update here, and that is the only way to sequence
 * code around them.
 */
interface SceneWithBeforeRender {
    _beforeRender: BeforeRenderHook[];
}

/**
 * Attach the library's keyboard and mouse fly controls to a FreeCamera, with every keyboard movement
 * (WASD, arrows, and the rise/sink keys) travelling {@link FLY_TRAVEL_MULTIPLIER} times as far.
 *
 * The library's own controls run unchanged, so mouse look and the library's inertia are identical to
 * the default. Each frame, a hook just before the library's update records the camera position, and a
 * hook just after it adds (multiplier - 1) times the displacement the library just applied. The
 * library's internal movement state stays at 1x, so the decay tail after a key release also scales by
 * exactly the multiplier.
 *
 * @returns A function that removes the library's listeners and both per-frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as unknown as SceneWithBeforeRender)._beforeRender;

    const detachLibrary = attachFreeControl(camera, canvas, scene);

    // attachFreeControl appends its per-frame update as the last hook. Put our "before" hook directly
    // in front of it and our "after" hook directly behind it, so nothing else runs between them.
    const libraryIndex = hooks.length - 1;
    let startX = 0;
    let startY = 0;
    let startZ = 0;

    const beforeLibrary: BeforeRenderHook = () => {
        const p = camera.position;
        startX = p.x;
        startY = p.y;
        startZ = p.z;
    };

    const afterLibrary: BeforeRenderHook = () => {
        const p = camera.position;
        const dx = p.x - startX;
        const dy = p.y - startY;
        const dz = p.z - startZ;
        if (dx === 0 && dy === 0 && dz === 0) return;

        const extra = FLY_TRAVEL_MULTIPLIER - 1;
        p.set(p.x + extra * dx, p.y + extra * dy, p.z + extra * dz);

        // The library aims the target at position + forward in the same update, so shift it by the same amount.
        const t = camera.target;
        t.set(t.x + extra * dx, t.y + extra * dy, t.z + extra * dz);
    };

    hooks.splice(libraryIndex, 0, beforeLibrary);
    hooks.push(afterLibrary);

    return () => {
        detachLibrary();
        removeHook(hooks, beforeLibrary);
        removeHook(hooks, afterLibrary);
    };
}

function removeHook(hooks: BeforeRenderHook[], hook: BeforeRenderHook): void {
    const index = hooks.indexOf(hook);
    if (index >= 0) hooks.splice(index, 1);
}
