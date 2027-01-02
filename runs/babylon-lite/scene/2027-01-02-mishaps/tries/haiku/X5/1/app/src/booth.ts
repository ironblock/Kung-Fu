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

/**
 * A photo booth on a fixed set. Each photographed product stays in the scene and keeps
 * casting a shadow in later pictures.
 *
 * The shadow generator's caster list is replaced as a whole by `setShadowTaskCasterMeshes`,
 * so it is rebuilt from the set plus every product photographed so far. Calls are queued
 * so that overlapping `photograph` calls cannot interleave their scene and shadow updates.
 */
export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const casters: Mesh[] = [...set];
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        addToScene(scene, product);
        if (!casters.includes(product)) {
            casters.push(product);
        }
        setShadowTaskCasterMeshes(shadows, [...casters]);

        // The new caster's material views and the scene's new GPU state are built asynchronously.
        // Wait for both, otherwise the frame below can show the product or its shadow missing.
        await whenShadowGeneratorReady(shadows);
        await whenSceneBuildsComplete(scene);

        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const run = queue.then(() => shoot(product));
            queue = run.catch(() => undefined);
            return run;
        },
    };
}
