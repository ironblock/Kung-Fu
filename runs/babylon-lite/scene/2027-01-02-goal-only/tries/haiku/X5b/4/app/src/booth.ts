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
 * Creates a photo booth on an already registered, already drawn scene.
 *
 * Each `photograph` call adds the product to the scene, makes it a shadow caster of `shadows`
 * alongside the set, waits until the scene and the shadow map are ready, draws one frame, and
 * resolves. The frame is drawn synchronously as the last step before resolving, so the canvas
 * still holds it when the caller reads it. Products stay in the scene and keep casting for later
 * pictures. Calls are run one after another.
 */
export function makeBooth(
    engine: EngineContext,
    scene: SceneContext,
    shadows: ShadowGenerator,
    set: Mesh[],
): Booth {
    // Products that have been added to the scene, in the order they were photographed.
    const products: Mesh[] = [];
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        if (!scene.meshes.includes(product)) {
            addToScene(scene, product);
        }
        if (!products.includes(product) && !set.includes(product)) {
            products.push(product);
        }

        // Casters are the set plus every product so far. A new array is passed each time so the
        // shadow task sees the change.
        setShadowTaskCasterMeshes(shadows, [...set, ...products]);

        // A runtime caster update and a runtime mesh add both finish asynchronously. Wait for both
        // so the frame below includes the product and its shadow.
        await whenShadowGeneratorReady(shadows);
        await whenSceneBuildsComplete(scene);

        // Draw. Nothing is awaited after this, so the canvas still holds the frame when the
        // caller's continuation runs.
        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const shot = queue.then(() => shoot(product));
            // Keep the chain alive after a failed shot, so the next call still runs.
            queue = shot.catch(() => undefined);
            return shot;
        },
    };
}
