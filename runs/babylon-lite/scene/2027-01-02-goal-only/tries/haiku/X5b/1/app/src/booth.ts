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
 * A photo booth on a fixed set. Each `photograph` call puts the product into the
 * scene (it stays there), makes it cast shadows through the scene's shadow generator
 * together with the set and the products photographed before it, waits until the
 * scene and the shadow map are ready, and draws one frame. The promise resolves right
 * after that draw, so the canvas still holds the new picture when the caller reads it.
 *
 * Calls run one after another, so overlapping calls cannot race on the caster list.
 */
export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const products: Mesh[] = [];
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        // addToScene is not idempotent: a second call would add the mesh twice and draw it twice.
        if (!scene.meshes.includes(product)) addToScene(scene, product);
        if (!products.includes(product)) products.push(product);

        // The caster list is stored by reference and only re-read when a new array is supplied.
        setShadowTaskCasterMeshes(shadows, [...set, ...products]);

        // New meshes and new caster families are built asynchronously; draw only when both are ready.
        await whenSceneBuildsComplete(scene);
        await whenShadowGeneratorReady(shadows);

        renderFrame(engine, 0);
    }

    return {
        photograph(product: Mesh): Promise<void> {
            const run = queue.then(() => shoot(product));
            queue = run.catch(() => {});
            return run;
        },
    };
}
