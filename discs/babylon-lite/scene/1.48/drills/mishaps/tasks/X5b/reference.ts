import { addToScene, renderFrame, setShadowTaskCasterMeshes, whenSceneBuildsComplete, whenShadowGeneratorReady, type EngineContext, type Mesh, type SceneContext, type ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const all = [...set];
    return {
        async photograph(product) {
            addToScene(scene, product);
            all.push(product);
            setShadowTaskCasterMeshes(shadows, [...all]);
            await whenSceneBuildsComplete(scene);
            await whenShadowGeneratorReady(shadows);
            renderFrame(engine, 0);
        },
    };
}
