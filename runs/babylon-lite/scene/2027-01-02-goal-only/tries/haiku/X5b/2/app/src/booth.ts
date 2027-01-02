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
    // Products stay in the scene after their picture, so they remain shadow casters.
    const products: Mesh[] = [];
    // Shots run one at a time so each picture sees a settled caster set.
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        if (!scene.meshes.includes(product)) addToScene(scene, product);
        if (!products.includes(product)) products.push(product);

        // Always hand over a new array: the caster set is identity-checked.
        // The set's own meshes must stay casters, so they are included too.
        setShadowTaskCasterMeshes(shadows, Array.from(new Set<Mesh>([...set, ...products])));

        // Changing casters prepares the shadow pass asynchronously, and the
        // meshes added to the scene are built asynchronously; wait for both
        // before drawing, or the picture misses the shadow or the product.
        await Promise.all([whenShadowGeneratorReady(shadows), whenSceneBuildsComplete(scene)]);

        // Draw last, with nothing awaited after it, so the canvas still holds
        // this frame when the caller reads it.
        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const job = queue.then(() => shoot(product));
            queue = job.catch(() => undefined);
            return job;
        },
    };
}
