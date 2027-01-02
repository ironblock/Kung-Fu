import {
    addToScene,
    isShadowGeneratorReady,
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
 * Creates a photo booth on a shared set. Every product photographed stays in the scene and keeps
 * casting its shadow into the sun's shadow map for all later pictures.
 */
export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    // Caster list for the sun's shadow generator. `setShadowTaskCasterMeshes` replaces the whole list,
    // so it always receives the set plus every product photographed so far.
    const casters: Mesh[] = [...set];

    // Photographs run one after another, so a second call cannot change the casters or draw a frame
    // while the first is still waiting for the shadow map and the scene builds.
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        if (!scene.meshes.includes(product)) {
            addToScene(scene, product);
        }
        if (!casters.includes(product)) {
            casters.push(product);
        }
        setShadowTaskCasterMeshes(shadows, [...casters]);

        // A new caster set is prepared asynchronously, and until it lands the shadow pass is skipped.
        // The new product's own mesh build can also be pending. Wait for both, and repeat in case one
        // of them started a new step while we were waiting.
        do {
            await whenShadowGeneratorReady(shadows);
            await whenSceneBuildsComplete(scene);
        } while (!isShadowGeneratorReady(shadows));

        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const run = queue.then(() => shoot(product));
            // Keep the chain alive after a failure, so one bad product does not block later ones.
            queue = run.catch(() => undefined);
            return run;
        },
    };
}
