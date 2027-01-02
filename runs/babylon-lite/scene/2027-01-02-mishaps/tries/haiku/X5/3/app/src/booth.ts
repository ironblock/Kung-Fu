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
    // Products photographed so far, in order. They stay in the scene and keep casting shadows.
    const products: Mesh[] = [];

    // Every shadow caster: the set first, then each product. A new array is passed each time,
    // because the shadow task only re-records when the caster array changes identity.
    const casters = (): Mesh[] => [...new Set<Mesh>([...set, ...products])];

    // Photographs run one after another so that two overlapping calls cannot replace each
    // other's caster list or render each other's frame.
    let queue: Promise<void> = Promise.resolve();

    async function shoot(product: Mesh): Promise<void> {
        if (!scene.meshes.includes(product)) addToScene(scene, product);
        if (!products.includes(product)) products.push(product);

        setShadowTaskCasterMeshes(shadows, casters());

        // The product's material and the caster's shadow view may be built asynchronously.
        // Wait for both, so the frame drawn below already contains them.
        await whenShadowGeneratorReady(shadows);
        await whenSceneBuildsComplete(scene);

        // Draw the picture. The camera and the sun are not touched.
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
