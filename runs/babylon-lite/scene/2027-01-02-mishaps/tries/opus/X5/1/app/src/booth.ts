import { addToScene, renderFrame, setShadowTaskCasterMeshes, whenSceneBuildsComplete, whenShadowGeneratorReady } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode, ShadowGenerator } from "@babylonjs/lite";

export interface Booth {
    /** Adds `product` to the set and draws it with its shadow. Calls are handled one at a time, in order. */
    photograph(product: Mesh): Promise<void>;
}

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const casters = new Set<Mesh>(set);
    let previous: Promise<unknown> = Promise.resolve();

    /** A product can be the root of a hierarchy; every mesh in it throws a shadow. */
    function addCasters(node: SceneNode): void {
        const mesh = node as Mesh;
        if (scene.meshes.includes(mesh)) casters.add(mesh);
        for (const child of node.children) addCasters(child);
    }

    async function shoot(product: Mesh): Promise<void> {
        // addToScene does not deduplicate, so a product that is photographed again is not added again.
        if (!scene.meshes.includes(product)) addToScene(scene, product);
        addCasters(product);

        // Always a new array: the ESM generator ignores changes made inside the array it already has.
        setShadowTaskCasterMeshes(shadows, [...casters]);

        // A material family that is new to the scene, or new to the shadow pass, is loaded asynchronously.
        // Until then a frame silently lacks the product, or its shadow. Neither wait needs a frame drawn.
        await whenSceneBuildsComplete(scene);
        await whenShadowGeneratorReady(shadows);

        // Keep this last: a WebGPU canvas is only sure to hold the picture until the current task ends,
        // so nothing may be awaited between drawing and resolving.
        renderFrame(engine, 0);
    }

    return {
        photograph(product) {
            const picture = previous.then(() => shoot(product));
            // A failed picture is reported to its own caller and does not block the next one.
            previous = picture.catch(() => undefined);
            return picture;
        },
    };
}
