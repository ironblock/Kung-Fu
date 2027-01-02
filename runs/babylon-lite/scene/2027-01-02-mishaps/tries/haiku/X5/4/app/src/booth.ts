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
 * A photo booth on a shared set. Each product is added to the scene once and keeps casting
 * a shadow for all later pictures. The camera and the sun are never touched here.
 */
export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    // Products photographed so far, in order. They stay in the scene and keep casting.
    const products: Mesh[] = [];
    // Serialises calls, so two photographs never interleave their caster updates or draws.
    let queue: Promise<void> = Promise.resolve();

    const shoot = async (product: Mesh): Promise<void> => {
        if (!products.includes(product) && !set.includes(product)) {
            addToScene(scene, product);
            products.push(product);
            // This call replaces the caster list, so pass the whole list every time and never mutate `set`.
            setShadowTaskCasterMeshes(shadows, [...set, ...products]);
        }
        // A new caster set is prepared asynchronously; until it lands the shadow map is not drawn.
        await whenShadowGeneratorReady(shadows);
        // Builds a newly added product's GPU state so the frame below actually draws it.
        await whenSceneBuildsComplete(scene);
        renderFrame(engine, 0);
    };

    return {
        photograph(product: Mesh): Promise<void> {
            const next = queue.then(() => shoot(product));
            queue = next.catch(() => undefined);
            return next;
        },
    };
}
