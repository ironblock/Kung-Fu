import { addToScene, isShadowGeneratorReady, renderFrame, setShadowTaskCasterMeshes, type EngineContext, type Mesh, type SceneContext, type ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

// Frames are drawn until the shadow map is ready, and then two more.
export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const all = [...set];
    const frame = async (): Promise<void> => {
        renderFrame(engine, 0);
        await new Promise((next) => setTimeout(next, 10));
    };
    return {
        async photograph(product) {
            addToScene(scene, product);
            all.push(product);
            setShadowTaskCasterMeshes(shadows, [...all]);
            do await frame();
            while (!isShadowGeneratorReady(shadows));
            for (let i = 0; i < 2; i++) await frame();
        },
    };
}
