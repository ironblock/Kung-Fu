import {
    addToScene,
    renderFrame,
    setShadowTaskCasterMeshes,
    whenSceneBuildsComplete,
    whenShadowGeneratorReady,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ShadowGenerator } from "@babylonjs/lite";

export interface Booth {
    photograph(product: Mesh): Promise<void>;
}

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    // The meshes that cast through `shadows`: the set, then each product photographed so far.
    const casters: Mesh[] = [...set];

    // Photographs run one after another, so a shot never overlaps the caster update of another.
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        // addToScene does not ignore a mesh that is already there; it would list it twice.
        if (!scene.meshes.includes(product)) {
            addToScene(scene, product);
        }
        if (!casters.includes(product)) {
            casters.push(product);
        }

        // The library keeps the array it is given and compares it by identity, so pass a new one.
        setShadowTaskCasterMeshes(shadows, [...casters]);

        // A runtime caster set is prepared asynchronously, and a mesh added to a registered
        // scene may be built in a later frame. Wait for both before drawing.
        await Promise.all([whenSceneBuildsComplete(scene), whenShadowGeneratorReady(shadows)]);

        // Nothing may be awaited after this call. The promise resolves in the same task, so the
        // canvas still holds this frame when the caller saves it.
        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const shot = queue.then(() => shoot(product));
            queue = shot.catch(() => undefined);
            return shot;
        },
    };
}
