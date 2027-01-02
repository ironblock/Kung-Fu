import { addToScene, renderFrame, setShadowTaskCasterMeshes, whenSceneBuildsComplete, type EngineContext, type Mesh, type SceneContext, type ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const all = [...set];
    return {
        async photograph(product) {
            addToScene(scene, product);
            all.push(product);
            setShadowTaskCasterMeshes(shadows, [...all]);
            await whenSceneBuildsComplete(scene);
            // The shadow map may be a frame or two behind.
            for (let i = 0; i < 3; i++) renderFrame(engine, 0);
        },
    };
}
